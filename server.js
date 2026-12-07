const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;
const DB_PATH = path.join(ROOT_DIR, 'typepulse.db');

// --------------------------------------------------
// SQLite Database Setup
// --------------------------------------------------
const db = new DatabaseSync(DB_PATH);
db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        theme TEXT NOT NULL DEFAULT 'midnight',
        prefs TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        expires_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS test_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        mode TEXT NOT NULL,
        wpm INTEGER NOT NULL,
        raw_wpm INTEGER NOT NULL,
        accuracy INTEGER NOT NULL,
        time_sec INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
`);

// Prepared statements
const stmtInsertUser = db.prepare(
    'INSERT INTO users (username, password_hash, salt) VALUES (?, ?, ?)'
);
const stmtGetUserByUsername = db.prepare(
    'SELECT id, username, password_hash, salt, theme, prefs FROM users WHERE username = ?'
);
const stmtGetUserById = db.prepare(
    'SELECT id, username, theme, prefs FROM users WHERE id = ?'
);
const stmtInsertSession = db.prepare(
    'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)'
);
const stmtGetSession = db.prepare(
    `SELECT s.token, s.user_id, s.expires_at, u.username, u.theme, u.prefs
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ?`
);
const stmtDeleteSession = db.prepare('DELETE FROM sessions WHERE token = ?');
const stmtUpdatePrefs = db.prepare(
    'UPDATE users SET theme = ?, prefs = ? WHERE id = ?'
);
const stmtGetHistory = db.prepare(
    `SELECT id, date, mode, wpm, raw_wpm AS rawWpm, accuracy, time_sec AS time
     FROM test_records
     WHERE user_id = ?
     ORDER BY id DESC
     LIMIT 50`
);
const stmtInsertRecord = db.prepare(
    `INSERT INTO test_records (user_id, date, mode, wpm, raw_wpm, accuracy, time_sec)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
);
const stmtDeleteHistory = db.prepare('DELETE FROM test_records WHERE user_id = ?');

// --------------------------------------------------
// Security & Helpers
// --------------------------------------------------
const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon'
};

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

function getAuthenticatedUser(req) {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies.tp_session;
    if (!token) return null;

    const row = stmtGetSession.get(token);
    if (!row) return null;

    if (new Date(row.expires_at).getTime() <= Date.now()) {
        stmtDeleteSession.run(token);
        return null;
    }

    let parsedPrefs = {};
    try {
        parsedPrefs = JSON.parse(row.prefs || '{}');
    } catch {
        parsedPrefs = {};
    }

    return {
        token: row.token,
        id: row.user_id,
        username: row.username,
        theme: row.theme || 'midnight',
        prefs: parsedPrefs
    };
}

function createSessionCookie(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    stmtInsertSession.run(token, userId, expiresAt);
    return `tp_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${7 * 24 * 60 * 60}`;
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

function serveStatic(res, filePath) {
    const resolved = path.resolve(ROOT_DIR, filePath);
    if (!resolved.startsWith(ROOT_DIR)) {
        res.writeHead(403);
        return res.end('Forbidden');
    }

    fs.readFile(resolved, (err, content) => {
        if (err) {
            res.writeHead(err.code === 'ENOENT' ? 404 : 500, { 'Content-Type': 'text/plain' });
            return res.end(err.code === 'ENOENT' ? 'Not Found' : 'Server Error');
        }
        const ext = path.extname(resolved).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(content);
    });
}

// --------------------------------------------------
// HTTP Server & Router
// --------------------------------------------------
const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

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

            const existing = stmtGetUserByUsername.get(username);
            if (existing) {
                return sendJson(res, 409, { error: 'Username is already taken.' });
            }

            const { salt, hash } = hashPassword(password);
            const info = stmtInsertUser.run(username, hash, salt);
            const user = stmtGetUserById.get(info.lastInsertRowid);
            const cookie = createSessionCookie(user.id);

            return sendJson(
                res,
                201,
                {
                    user: {
                        id: user.id,
                        username: user.username,
                        theme: user.theme,
                        prefs: {}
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

            const user = stmtGetUserByUsername.get(username);
            if (!user || !verifyPassword(password, user.salt, user.password_hash)) {
                return sendJson(res, 401, { error: 'Invalid username or password.' });
            }

            const cookie = createSessionCookie(user.id);
            let parsedPrefs = {};
            try {
                parsedPrefs = JSON.parse(user.prefs || '{}');
            } catch {
                parsedPrefs = {};
            }

            return sendJson(
                res,
                200,
                {
                    user: {
                        id: user.id,
                        username: user.username,
                        theme: user.theme,
                        prefs: parsedPrefs
                    }
                },
                { 'Set-Cookie': cookie }
            );
        }

        if (pathname === '/api/logout' && req.method === 'POST') {
            const cookies = parseCookies(req.headers.cookie);
            if (cookies.tp_session) {
                stmtDeleteSession.run(cookies.tp_session);
            }
            return sendJson(
                res,
                200,
                { ok: true },
                { 'Set-Cookie': 'tp_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' }
            );
        }

        if (pathname === '/api/me' && req.method === 'GET') {
            const user = getAuthenticatedUser(req);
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
            const user = getAuthenticatedUser(req);
            if (!user) return sendJson(res, 401, { error: 'Not authenticated' });

            const body = await readJsonBody(req);
            const nextTheme = typeof body.theme === 'string' ? body.theme : user.theme;
            const nextPrefs = body.prefs && typeof body.prefs === 'object' ? body.prefs : user.prefs;

            stmtUpdatePrefs.run(nextTheme, JSON.stringify(nextPrefs), user.id);
            return sendJson(res, 200, { ok: true, theme: nextTheme, prefs: nextPrefs });
        }

        // --- Typing History Endpoints ---
        if (pathname === '/api/history' && req.method === 'GET') {
            const user = getAuthenticatedUser(req);
            if (!user) return sendJson(res, 401, { error: 'Not authenticated' });

            const records = stmtGetHistory.all(user.id);
            return sendJson(res, 200, { records });
        }

        if (pathname === '/api/history' && req.method === 'POST') {
            const user = getAuthenticatedUser(req);
            if (!user) return sendJson(res, 401, { error: 'Not authenticated' });

            const body = await readJsonBody(req);
            const date = String(body.date || new Date().toLocaleDateString());
            const mode = String(body.mode || 'time 30s');
            const wpm = Number(body.wpm) || 0;
            const rawWpm = Number(body.rawWpm) || 0;
            const accuracy = Number(body.accuracy) || 0;
            const timeSec = Number(body.time) || 0;

            stmtInsertRecord.run(user.id, date, mode, wpm, rawWpm, accuracy, timeSec);
            return sendJson(res, 201, { ok: true });
        }

        if (pathname === '/api/history' && req.method === 'DELETE') {
            const user = getAuthenticatedUser(req);
            if (!user) return sendJson(res, 401, { error: 'Not authenticated' });

            stmtDeleteHistory.run(user.id);
            return sendJson(res, 200, { ok: true });
        }

        // --- Page & Static File Routes ---
        if (pathname === '/' || pathname === '/index.html') {
            const user = getAuthenticatedUser(req);
            if (!user) {
                res.writeHead(302, { Location: '/login.html' });
                return res.end();
            }
            return serveStatic(res, 'index.html');
        }

        if (pathname === '/login' || pathname === '/login.html') {
            const user = getAuthenticatedUser(req);
            if (user) {
                res.writeHead(302, { Location: '/' });
                return res.end();
            }
            return serveStatic(res, 'login.html');
        }

        // Only serve allowed frontend assets
        const allowedFiles = new Set(['/style.css', '/script.js', '/words.js']);
        if (allowedFiles.has(pathname)) {
            return serveStatic(res, pathname.slice(1));
        }

        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
    } catch (err) {
        console.error('Request error:', err);
        sendJson(res, 500, { error: err.message || 'Internal Server Error' });
    }
});

server.listen(PORT, () => {
    console.log(`TypePulse Pro server running at http://localhost:${PORT}`);
    console.log(`SQLite database: ${DB_PATH}`);
});
