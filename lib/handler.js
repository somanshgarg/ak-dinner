const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');

let cachedIndexHtml = null;
let cachedLoginHtml = null;
let cachedStyleCss = null;
let cachedScriptJs = null;
let cachedWordsJs = null;

function getIndexHtml() {
    if (cachedIndexHtml === null) {
        cachedIndexHtml = fs.readFileSync(
            path.join(__dirname, '..', 'views', 'index.html'),
            'utf8'
        );
    }
    return cachedIndexHtml;
}

function getLoginHtml() {
    if (cachedLoginHtml === null) {
        cachedLoginHtml = fs.readFileSync(
            path.join(__dirname, '..', 'views', 'login.html'),
            'utf8'
        );
    }
    return cachedLoginHtml;
}

function getStaticAsset(pathname) {
    if (pathname === '/style.css') {
        if (cachedStyleCss === null) {
            cachedStyleCss = fs.readFileSync(
                path.join(__dirname, '..', 'public', 'style.css'),
                'utf8'
            );
        }
        return { content: cachedStyleCss, contentType: MIME_TYPES['.css'] };
    }
    if (pathname === '/script.js') {
        if (cachedScriptJs === null) {
            cachedScriptJs = fs.readFileSync(
                path.join(__dirname, '..', 'public', 'script.js'),
                'utf8'
            );
        }
        return { content: cachedScriptJs, contentType: MIME_TYPES['.js'] };
    }
    if (pathname === '/words.js') {
        if (cachedWordsJs === null) {
            cachedWordsJs = fs.readFileSync(
                path.join(__dirname, '..', 'public', 'words.js'),
                'utf8'
            );
        }
        return { content: cachedWordsJs, contentType: MIME_TYPES['.js'] };
    }
    return null;
}

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon'
};

let supabaseClient = null;

function getSupabase() {
    if (supabaseClient) return supabaseClient;

    const url = process.env.SUPABASE_URL;
    const serviceRoleKey =
        process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !serviceRoleKey) {
        const err = new Error(
            'Missing SUPABASE_URL or SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) environment variable.'
        );
        err.statusCode = 500;
        throw err;
    }

    supabaseClient = createClient(url, serviceRoleKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    });
    return supabaseClient;
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return { salt, hash };
}

function verifyPassword(password, salt, storedHash) {
    const { hash } = hashPassword(password, salt);
    const a = Buffer.from(hash, 'hex');
    const b = Buffer.from(storedHash, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

function parseCookies(cookieHeader) {
    const cookies = {};
    if (!cookieHeader) return cookies;
    for (const part of cookieHeader.split(';')) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        const key = part.slice(0, idx).trim();
        const val = decodeURIComponent(part.slice(idx + 1).trim());
        cookies[key] = val;
    }
    return cookies;
}

function buildCookieString(req, value, maxAgeSeconds) {
    const isHttps =
        req.headers['x-forwarded-proto'] === 'https' ||
        Boolean(process.env.VERCEL);
    const parts = [
        `tp_session=${value}`,
        'HttpOnly',
        'SameSite=Lax',
        'Path=/',
        `Max-Age=${maxAgeSeconds}`
    ];
    if (isHttps) parts.push('Secure');
    return parts.join('; ');
}

async function getAuthenticatedUser(req) {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies.tp_session;
    if (!token) return null;

    const supabase = getSupabase();
    const { data: session, error } = await supabase
        .from('sessions')
        .select('token, user_id, expires_at, users(id, username, theme, prefs)')
        .eq('token', token)
        .maybeSingle();

    if (error) throw error;
    if (!session || !session.users) return null;

    if (new Date(session.expires_at).getTime() <= Date.now()) {
        await supabase.from('sessions').delete().eq('token', token);
        return null;
    }

    const userRow = Array.isArray(session.users) ? session.users[0] : session.users;
    if (!userRow) return null;

    return {
        token: session.token,
        id: userRow.id,
        username: userRow.username,
        theme: userRow.theme || 'midnight',
        prefs: userRow.prefs && typeof userRow.prefs === 'object' ? userRow.prefs : {}
    };
}

async function createSessionCookie(req, userId) {
    const supabase = getSupabase();
    const token = crypto.randomBytes(32).toString('hex');
    const maxAgeSeconds = 7 * 24 * 60 * 60;
    const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000).toISOString();

    const { error } = await supabase
        .from('sessions')
        .insert({ token, user_id: userId, expires_at: expiresAt });

    if (error) throw error;
    return buildCookieString(req, token, maxAgeSeconds);
}

function sendJson(res, statusCode, data, extraHeaders = {}) {
    res.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...extraHeaders
    });
    res.end(JSON.stringify(data));
}

function readJsonBody(req) {
    if (req.body && typeof req.body === 'object') {
        return Promise.resolve(req.body);
    }

    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => {
            body += chunk;
            if (body.length > 1e6) {
                reject(new Error('Payload too large'));
                req.destroy();
            }
        });
        req.on('end', () => {
            if (!body) return resolve({});
            try {
                resolve(JSON.parse(body));
            } catch {
                reject(new Error('Invalid JSON'));
            }
        });
        req.on('error', reject);
    });
}

function sanitizeUsername(raw) {
    return typeof raw === 'string' ? raw.trim() : '';
}

function sendHtml(res, html) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
}

module.exports = async function handler(req, res) {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.searchParams.get('__path') || url.pathname;

    try {
        // --- Auth Endpoints ---
        if (pathname === '/api/register' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const username = sanitizeUsername(body.username);
            const password = typeof body.password === 'string' ? body.password : '';

            if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
                return sendJson(res, 400, {
                    error: 'Username must be 3–24 characters (letters, numbers, underscores).'
                });
            }
            if (password.length < 4) {
                return sendJson(res, 400, {
                    error: 'Password must be at least 4 characters.'
                });
            }

            const supabase = getSupabase();
            const { data: existing, error: lookupError } = await supabase
                .from('users')
                .select('id')
                .eq('username', username)
                .maybeSingle();

            if (lookupError) throw lookupError;
            if (existing) {
                return sendJson(res, 409, { error: 'Username is already taken.' });
            }

            const { salt, hash } = hashPassword(password);
            const { data: user, error: insertError } = await supabase
                .from('users')
                .insert({ username, password_hash: hash, salt })
                .select('id, username, theme, prefs')
                .single();

            if (insertError) {
                if (insertError.code === '23505') {
                    return sendJson(res, 409, { error: 'Username is already taken.' });
                }
                throw insertError;
            }

            const cookie = await createSessionCookie(req, user.id);

            return sendJson(
                res,
                201,
                {
                    user: {
                        id: user.id,
                        username: user.username,
                        theme: user.theme || 'midnight',
                        prefs: user.prefs || {}
                    }
                },
                { 'Set-Cookie': cookie }
            );
        }

        if (pathname === '/api/login' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const username = sanitizeUsername(body.username);
            const password = typeof body.password === 'string' ? body.password : '';

            if (!username || !password) {
                return sendJson(res, 400, { error: 'Username and password are required.' });
            }

            const supabase = getSupabase();
            const { data: user, error: lookupError } = await supabase
                .from('users')
                .select('id, username, password_hash, salt, theme, prefs')
                .eq('username', username)
                .maybeSingle();

            if (lookupError) throw lookupError;

            if (!user || !verifyPassword(password, user.salt, user.password_hash)) {
                return sendJson(res, 401, { error: 'Invalid username or password.' });
            }

            const cookie = await createSessionCookie(req, user.id);

            return sendJson(
                res,
                200,
                {
                    user: {
                        id: user.id,
                        username: user.username,
                        theme: user.theme || 'midnight',
                        prefs: user.prefs && typeof user.prefs === 'object' ? user.prefs : {}
                    }
                },
                { 'Set-Cookie': cookie }
            );
        }

        if (pathname === '/api/logout' && req.method === 'POST') {
            const cookies = parseCookies(req.headers.cookie);
            if (cookies.tp_session) {
                const supabase = getSupabase();
                await supabase.from('sessions').delete().eq('token', cookies.tp_session);
            }
            return sendJson(
                res,
                200,
                { ok: true },
                { 'Set-Cookie': buildCookieString(req, '', 0) }
            );
        }

        if (pathname === '/api/me' && req.method === 'GET') {
            const user = await getAuthenticatedUser(req);
            if (!user) {
                return sendJson(res, 401, { error: 'Not authenticated' });
            }
            return sendJson(res, 200, {
                user: {
                    id: user.id,
                    username: user.username,
                    theme: user.theme,
                    prefs: user.prefs
                }
            });
        }

        // --- Preferences Endpoint ---
        if (pathname === '/api/preferences' && req.method === 'PUT') {
            const user = await getAuthenticatedUser(req);
            if (!user) return sendJson(res, 401, { error: 'Not authenticated' });

            const body = await readJsonBody(req);
            const nextTheme = typeof body.theme === 'string' ? body.theme : user.theme;
            const nextPrefs = body.prefs && typeof body.prefs === 'object' ? body.prefs : user.prefs;

            const supabase = getSupabase();
            const { error } = await supabase
                .from('users')
                .update({ theme: nextTheme, prefs: nextPrefs })
                .eq('id', user.id);

            if (error) throw error;
            return sendJson(res, 200, { ok: true, theme: nextTheme, prefs: nextPrefs });
        }

        // --- Typing History Endpoints ---
        if (pathname === '/api/history' && req.method === 'GET') {
            const user = await getAuthenticatedUser(req);
            if (!user) return sendJson(res, 401, { error: 'Not authenticated' });

            const supabase = getSupabase();
            const { data, error } = await supabase
                .from('test_records')
                .select('id, date, mode, wpm, raw_wpm, accuracy, time_sec')
                .eq('user_id', user.id)
                .order('id', { ascending: false })
                .limit(50);

            if (error) throw error;

            const records = (data || []).map(row => ({
                id: row.id,
                date: row.date,
                mode: row.mode,
                wpm: row.wpm,
                rawWpm: row.raw_wpm,
                accuracy: row.accuracy,
                time: row.time_sec
            }));

            return sendJson(res, 200, { records });
        }

        if (pathname === '/api/history' && req.method === 'POST') {
            const user = await getAuthenticatedUser(req);
            if (!user) return sendJson(res, 401, { error: 'Not authenticated' });

            const body = await readJsonBody(req);
            const date = String(body.date || new Date().toLocaleDateString());
            const mode = String(body.mode || 'time 30s');
            const wpm = Number(body.wpm) || 0;
            const rawWpm = Number(body.rawWpm) || 0;
            const accuracy = Number(body.accuracy) || 0;
            const timeSec = Number(body.time) || 0;

            const supabase = getSupabase();
            const { error } = await supabase.from('test_records').insert({
                user_id: user.id,
                date,
                mode,
                wpm,
                raw_wpm: rawWpm,
                accuracy,
                time_sec: timeSec
            });

            if (error) throw error;
            return sendJson(res, 201, { ok: true });
        }

        if (pathname === '/api/history' && req.method === 'DELETE') {
            const user = await getAuthenticatedUser(req);
            if (!user) return sendJson(res, 401, { error: 'Not authenticated' });

            const supabase = getSupabase();
            const { error } = await supabase
                .from('test_records')
                .delete()
                .eq('user_id', user.id);

            if (error) throw error;
            return sendJson(res, 200, { ok: true });
        }

        // --- Page & Static File Routes ---
        if (pathname === '/' || pathname === '/index.html') {
            const user = await getAuthenticatedUser(req);
            if (!user) {
                res.writeHead(302, { Location: '/login.html' });
                return res.end();
            }
            return sendHtml(res, getIndexHtml());
        }

        if (pathname === '/login' || pathname === '/login.html') {
            const user = await getAuthenticatedUser(req);
            if (user) {
                res.writeHead(302, { Location: '/' });
                return res.end();
            }
            return sendHtml(res, getLoginHtml());
        }

        // Static frontend assets (explicitly loaded so serverless bundlers trace them)
        const asset = getStaticAsset(pathname);
        if (asset) {
            res.writeHead(200, { 'Content-Type': asset.contentType });
            return res.end(asset.content);
        }

        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
    } catch (err) {
        console.error('Request error:', err);
        const status = err.statusCode || 500;
        sendJson(res, status, { error: err.message || 'Internal Server Error' });
    }
};
