/**
 * TypePulse Pro - Core Typing Engine, Sound Synthesizer & Analytics
 * Developed following UI/UX Pro Max guidelines
 */

(function () {
    'use strict';

    // --------------------------------------------------
    // LocalStorage Keys
    // --------------------------------------------------
    const STORAGE_KEY = 'typepulse_records_v1';
    const THEME_KEY = 'typepulse_theme_v1';
    const PREFS_KEY = 'typepulse_prefs_v1';

    // --------------------------------------------------
    // Audio Synthesis Engine (Blue, Brown, Typewriter)
    // --------------------------------------------------
    class SoundEngine {
        constructor() {
            this.ctx = null;
            this.enabled = true;
            this.profile = 'blue'; // 'blue' (clicky), 'brown' (thocky), 'typewriter'
        }

        initContext() {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    this.ctx = new AudioCtx();
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        }

        playKey(type = 'char') {
            if (!this.enabled) return;
            try {
                this.initContext();
                if (!this.ctx) return;

                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                if (type === 'space') {
                    // Deep satisfying thud
                    const baseFreq = this.profile === 'brown' ? 95 : (this.profile === 'typewriter' ? 80 : 130);
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(baseFreq, now);
                    osc.frequency.exponentialRampToValueAtTime(30, now + 0.07);
                    gain.gain.setValueAtTime(0.2, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.07);
                } else if (type === 'backspace') {
                    // Tactile backspace sound
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(200, now);
                    osc.frequency.exponentialRampToValueAtTime(80, now + 0.05);
                    gain.gain.setValueAtTime(0.14, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.05);
                } else if (type === 'error') {
                    // Low muffled buzz
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(140, now);
                    osc.frequency.setValueAtTime(110, now + 0.04);
                    gain.gain.setValueAtTime(0.12, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.06);
                } else {
                    // Standard key sound depending on profile
                    if (this.profile === 'brown') {
                        // Thocky tactile
                        const freq = 220 + Math.random() * 40;
                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(freq, now);
                        osc.frequency.exponentialRampToValueAtTime(60, now + 0.04);
                        gain.gain.setValueAtTime(0.18, now);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
                    } else if (this.profile === 'typewriter') {
                        // Metallic lever clack
                        const freq = 420 + Math.random() * 100;
                        osc.type = 'sawtooth';
                        osc.frequency.setValueAtTime(freq, now);
                        osc.frequency.exponentialRampToValueAtTime(90, now + 0.05);
                        gain.gain.setValueAtTime(0.12, now);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
                    } else {
                        // Clicky Blue switch (default)
                        const freq = 360 + Math.random() * 80;
                        osc.type = 'sine';
                        osc.frequency.setValueAtTime(freq, now);
                        osc.frequency.exponentialRampToValueAtTime(70, now + 0.035);
                        gain.gain.setValueAtTime(0.15, now);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
                    }

                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.05);
                }
            } catch (e) {
                // Ignore audio context errors
            }
        }

        toggle() {
            this.enabled = !this.enabled;
            return this.enabled;
        }

        setProfile(profile) {
            this.profile = profile;
        }
    }

    const sound = new SoundEngine();

    // --------------------------------------------------
    // DOM Elements
    // --------------------------------------------------
    const wordsContainer = document.getElementById('wordsContainer');
    const wordsWrapper = document.getElementById('wordsWrapper');
    const typingInput = document.getElementById('typingInput');
    const typingCard = document.getElementById('typingCard');
    const focusNotice = document.getElementById('focusNotice');
    const capsWarning = document.getElementById('capsWarning');
    const timerDisplay = document.getElementById('timerDisplay');
    const primaryMetricLabel = document.getElementById('primaryMetricLabel');
    const liveWpm = document.getElementById('liveWpm');
    const liveAccuracy = document.getElementById('liveAccuracy');
    const liveHudBar = document.getElementById('liveHudBar');
    const restartBtn = document.getElementById('restartBtn');
    const testProgressFill = document.getElementById('testProgressFill');
    const streakBadge = document.getElementById('streakBadge');
    const streakCount = document.getElementById('streakCount');
    const quoteAuthorTag = document.getElementById('quoteAuthorTag');

    // Virtual Keyboard
    const keyboardToggleBtn = document.getElementById('keyboardToggleBtn');
    const virtualKeyboardSection = document.getElementById('virtualKeyboardSection');
    const virtualKeyboard = document.getElementById('virtualKeyboard');

    // Controls & Toggles
    const subOptionsGroup = document.getElementById('subOptionsGroup');
    const togglePunctuation = document.getElementById('togglePunctuation');
    const toggleNumbers = document.getElementById('toggleNumbers');
    const soundToggle = document.getElementById('soundToggle');
    const soundOnIcon = soundToggle.querySelector('.sound-on-icon');
    const soundOffIcon = soundToggle.querySelector('.sound-off-icon');

    // Theme Picker
    const themePickerBtn = document.getElementById('themePickerBtn');
    const themeMenu = document.getElementById('themeMenu');
    const currentThemeLabel = document.getElementById('currentThemeLabel');

    // Settings Modal
    const settingsBtn = document.getElementById('settingsBtn');
    const settingsModal = document.getElementById('settingsModal');
    const closeSettingsBtn = document.getElementById('closeSettingsBtn');
    const closeSettingsBtn2 = document.getElementById('closeSettingsBtn2');
    const caretSetting = document.getElementById('caretSetting');
    const soundProfileSetting = document.getElementById('soundProfileSetting');
    const fontSizeSetting = document.getElementById('fontSizeSetting');
    const liveHudToggle = document.getElementById('liveHudToggle');

    // Results Modal
    const resultsOverlay = document.getElementById('resultsOverlay');
    const resultsRankBadge = document.getElementById('resultsRankBadge');
    const resultWpm = document.getElementById('resultWpm');
    const resultAccuracy = document.getElementById('resultAccuracy');
    const resultMaxStreak = document.getElementById('resultMaxStreak');
    const resultRawWpm = document.getElementById('resultRawWpm');
    const resultCharacters = document.getElementById('resultCharacters');
    const resultConsistency = document.getElementById('resultConsistency');
    const resultTime = document.getElementById('resultTime');
    const pbBadge = document.getElementById('pbBadge');
    const retryTestBtn = document.getElementById('retryTestBtn');
    const practiceMissedBtn = document.getElementById('practiceMissedBtn');
    const copyResultBtn = document.getElementById('copyResultBtn');
    const copyResultText = document.getElementById('copyResultText');
    const closeResultBtn = document.getElementById('closeResultBtn');
    const speedCanvas = document.getElementById('speedCanvas');

    // History Modal
    const statsModalBtn = document.getElementById('statsModalBtn');
    const historyModal = document.getElementById('historyModal');
    const closeHistoryBtn = document.getElementById('closeHistoryBtn');
    const historyTableBody = document.getElementById('historyTableBody');
    const noHistoryMsg = document.getElementById('noHistoryMsg');
    const histBestWpm = document.getElementById('histBestWpm');
    const histAvgWpm = document.getElementById('histAvgWpm');
    const histTotalTests = document.getElementById('histTotalTests');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');

    // User Session Controls
    const currentUsernameEl = document.getElementById('currentUsername');
    const logoutBtn = document.getElementById('logoutBtn');

    // --------------------------------------------------
    // App State
    // --------------------------------------------------
    const state = {
        mode: 'time', // 'time', 'words', 'quote', 'code'
        modeVal: 30,  // seconds or word count
        includePunctuation: false,
        includeNumbers: false,
        isCustomMissedPractice: false,
        words: [],
        wordElements: [],
        currentWordIndex: 0,
        currentCharIndex: 0,
        startTime: null,
        timerInterval: null,
        timeElapsed: 0,
        timeRemaining: 30,
        isRunning: false,
        isFinished: false,
        currentStreak: 0,
        maxStreak: 0,
        missedWords: new Set(),
        idleTimer: null,
        stats: {
            correctChars: 0,
            incorrectChars: 0,
            extraChars: 0,
            totalChars: 0,
            errorsThisSecond: 0,
            history: [] // { time, wpm, rawWpm, errors }
        }
    };

    // User Preferences & Session Cache
    const prefs = {
        caret: 'line',
        fontSize: 'medium',
        soundProfile: 'blue',
        showKeyboard: false,
        showLiveHud: true
    };
    let currentUser = null;
    let historyCache = [];
    let currentTheme = 'midnight';

    // --------------------------------------------------
    // SQLite Backend Sync & Preferences
    // --------------------------------------------------
    function loadPreferences(serverPrefs) {
        try {
            const saved = serverPrefs && Object.keys(serverPrefs).length > 0
                ? serverPrefs
                : JSON.parse(localStorage.getItem(PREFS_KEY));
            if (saved) Object.assign(prefs, saved);
        } catch (e) {}

        // Apply attributes
        document.documentElement.setAttribute('data-caret', prefs.caret);
        document.documentElement.setAttribute('data-font-size', prefs.fontSize);
        sound.setProfile(prefs.soundProfile);

        if (!prefs.showLiveHud) {
            liveHudBar.classList.add('hidden');
            liveHudToggle.checked = false;
        } else {
            liveHudBar.classList.remove('hidden');
            liveHudToggle.checked = true;
        }

        if (prefs.showKeyboard) {
            virtualKeyboardSection.classList.remove('hidden');
            keyboardToggleBtn.classList.add('active');
        } else {
            virtualKeyboardSection.classList.add('hidden');
            keyboardToggleBtn.classList.remove('active');
        }

        // Update modal radio buttons
        updateSegmentUI(caretSetting, 'caret', prefs.caret);
        updateSegmentUI(soundProfileSetting, 'sound', prefs.soundProfile);
        updateSegmentUI(fontSizeSetting, 'size', prefs.fontSize);
    }

    function savePreferences() {
        try {
            localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
        } catch (e) {}
        if (currentUser) {
            fetch('/api/preferences', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ theme: currentTheme, prefs })
            }).catch(() => {});
        }
    }

    function updateSegmentUI(container, dataAttr, value) {
        container.querySelectorAll('.seg-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset[dataAttr] === value);
        });
    }

    function getHistory() {
        return historyCache;
    }

    async function fetchHistoryFromServer() {
        try {
            const res = await fetch('/api/history');
            if (res.ok) {
                const data = await res.json();
                historyCache = Array.isArray(data.records) ? data.records : [];
                return;
            }
        } catch (e) {}
        try {
            historyCache = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch {
            historyCache = [];
        }
    }

    function saveTestRecord(record) {
        historyCache.unshift(record);
        if (historyCache.length > 50) historyCache.pop();
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(historyCache));
        } catch (e) {
            console.error('Storage error', e);
        }
        if (currentUser) {
            fetch('/api/history', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(record)
            }).catch(err => console.error('Failed to save record to SQLite:', err));
        }
    }

    function getPersonalBest() {
        const history = getHistory();
        if (history.length === 0) return 0;
        return Math.max(...history.map(item => item.wpm || 0));
    }

    // --------------------------------------------------
    // Word Generator
    // --------------------------------------------------
    function generateWords() {
        if (state.isCustomMissedPractice && state.missedWords.size > 0) {
            quoteAuthorTag.classList.add('hidden');
            return Array.from(state.missedWords);
        }

        let list = [];
        const punctMarks = ['.', ',', '!', '?', ';', ':'];

        if (state.mode === 'quote') {
            const quotes = WORD_BANKS.quotes || [];
            const randomQuote = quotes[Math.floor(Math.random() * quotes.length)] || {
                text: "Simplicity is prerequisite for reliability.",
                author: "Edsger W. Dijkstra"
            };
            quoteAuthorTag.textContent = `— ${randomQuote.author}`;
            quoteAuthorTag.classList.remove('hidden');
            list = randomQuote.text.split(/\s+/);
        } else if (state.mode === 'code') {
            quoteAuthorTag.classList.add('hidden');
            const codes = WORD_BANKS.code || [];
            const snippet = codes[Math.floor(Math.random() * codes.length)] || "const run = () => true;";
            list = snippet.split(/\s+/);
        } else {
            quoteAuthorTag.classList.add('hidden');
            const targetCount = state.mode === 'words' ? Number(state.modeVal) : Math.max(80, state.modeVal * 3);
            const source = WORD_BANKS.common;

            for (let i = 0; i < targetCount; i++) {
                let word = source[Math.floor(Math.random() * source.length)];

                if (state.includeNumbers && Math.random() < 0.15) {
                    word = String(Math.floor(Math.random() * 900) + 10);
                }

                if (state.includePunctuation && isNaN(word)) {
                    if (Math.random() < 0.2) {
                        word = word.charAt(0).toUpperCase() + word.slice(1);
                    }
                    if (Math.random() < 0.25) {
                        const mark = punctMarks[Math.floor(Math.random() * punctMarks.length)];
                        word += mark;
                    }
                }

                list.push(word);
            }
        }

        return list;
    }

    // --------------------------------------------------
    // Rendering Words to DOM
    // --------------------------------------------------
    function renderWords() {
        wordsContainer.innerHTML = '';
        state.wordElements = [];

        state.words.forEach((wordStr, wIndex) => {
            const wordEl = document.createElement('div');
            wordEl.className = 'word';
            wordEl.dataset.wordIndex = wIndex;

            for (let cIndex = 0; cIndex < wordStr.length; cIndex++) {
                const charEl = document.createElement('span');
                charEl.className = 'char';
                charEl.textContent = wordStr[cIndex];
                charEl.dataset.charIndex = cIndex;
                wordEl.appendChild(charEl);
            }

            wordsContainer.appendChild(wordEl);
            state.wordElements.push(wordEl);
        });

        updateCaret();
    }

    function updateCaret() {
        const currentActive = wordsContainer.querySelectorAll('.char.current, .char.current-end, .word.active');
        currentActive.forEach(el => el.classList.remove('current', 'current-end', 'active'));

        const currentWordEl = state.wordElements[state.currentWordIndex];
        if (!currentWordEl) return;

        currentWordEl.classList.add('active');
        const charEls = currentWordEl.querySelectorAll('.char');

        let activeCharEl = null;
        if (state.currentCharIndex < charEls.length) {
            activeCharEl = charEls[state.currentCharIndex];
            activeCharEl.classList.add('current');
        } else {
            activeCharEl = charEls[charEls.length - 1];
            if (activeCharEl) {
                activeCharEl.classList.add('current-end');
            }
        }

        // Solid caret while typing, blinks when idle
        if (activeCharEl) {
            activeCharEl.classList.add('typing-active');
            clearTimeout(state.idleTimer);
            state.idleTimer = setTimeout(() => {
                activeCharEl.classList.remove('typing-active');
            }, 600);
        }

        adjustScroll(currentWordEl);
    }

    function adjustScroll(targetWordEl) {
        if (!targetWordEl) return;
        const wordOffset = targetWordEl.offsetTop;
        const relativeTop = wordOffset - wordsContainer.offsetTop;

        if (relativeTop > 45) {
            wordsContainer.style.transform = `translateY(-${relativeTop - 8}px)`;
        } else {
            wordsContainer.style.transform = `translateY(0px)`;
        }
    }

    // --------------------------------------------------
    // Virtual Keyboard Glow Animation
    // --------------------------------------------------
    function highlightVirtualKey(keyName, isError = false) {
        if (!prefs.showKeyboard) return;

        let queryKey = keyName.toLowerCase();
        if (queryKey === ' ') queryKey = ' ';
        else if (queryKey === 'backspace') queryKey = 'backspace';
        else if (queryKey === 'tab') queryKey = 'tab';
        else if (queryKey === 'enter') queryKey = 'enter';

        const keyEl = virtualKeyboard.querySelector(`.kb-key[data-key="${CSS.escape(queryKey)}"]`);
        if (keyEl) {
            const classToAdd = isError ? 'error' : 'active';
            keyEl.classList.add(classToAdd);
            setTimeout(() => {
                keyEl.classList.remove(classToAdd);
            }, 120);
        }
    }

    // --------------------------------------------------
    // Streak Counter Handling
    // --------------------------------------------------
    function incrementStreak() {
        state.currentStreak++;
        if (state.currentStreak > state.maxStreak) {
            state.maxStreak = state.currentStreak;
        }
        streakCount.textContent = state.currentStreak;
        if (state.currentStreak >= 15) {
            streakBadge.classList.add('fire');
        }
    }

    function resetStreak() {
        state.currentStreak = 0;
        streakCount.textContent = '0';
        streakBadge.classList.remove('fire');
    }

    // --------------------------------------------------
    // Test Initialization & Reset
    // --------------------------------------------------
    function resetTest(keepMissedFlag = false) {
        if (!keepMissedFlag) {
            state.isCustomMissedPractice = false;
        }
        clearInterval(state.timerInterval);
        clearTimeout(state.idleTimer);
        state.isRunning = false;
        state.isFinished = false;
        state.startTime = null;
        state.timeElapsed = 0;
        state.currentWordIndex = 0;
        state.currentCharIndex = 0;
        state.currentStreak = 0;
        state.maxStreak = 0;
        if (!state.isCustomMissedPractice) {
            state.missedWords = new Set();
        }
        state.words = generateWords();

        state.stats = {
            correctChars: 0,
            incorrectChars: 0,
            extraChars: 0,
            totalChars: 0,
            errorsThisSecond: 0,
            history: []
        };

        resetStreak();

        if (state.mode === 'time') {
            state.timeRemaining = Number(state.modeVal);
            timerDisplay.textContent = state.timeRemaining;
            primaryMetricLabel.textContent = 'TIME';
            testProgressFill.style.width = '100%';
        } else if (state.mode === 'words') {
            timerDisplay.textContent = state.modeVal;
            primaryMetricLabel.textContent = 'WORDS REMAINING';
            testProgressFill.style.width = '0%';
        } else {
            timerDisplay.textContent = '0s';
            primaryMetricLabel.textContent = 'TIME';
            testProgressFill.style.width = '0%';
        }

        liveWpm.textContent = '0';
        liveAccuracy.textContent = '100%';
        wordsContainer.style.transform = 'translateY(0px)';
        typingInput.value = '';
        resultsOverlay.classList.add('hidden');

        renderWords();
        focusInput();
    }

    // --------------------------------------------------
    // Timer & Live Telemetry
    // --------------------------------------------------
    function startTest() {
        state.isRunning = true;
        state.startTime = Date.now();

        state.timerInterval = setInterval(() => {
            state.timeElapsed++;

            if (state.mode === 'time') {
                state.timeRemaining--;
                timerDisplay.textContent = Math.max(0, state.timeRemaining);

                // Update Progress bar
                const pct = Math.max(0, (state.timeRemaining / state.modeVal) * 100);
                testProgressFill.style.width = `${pct}%`;

                if (state.timeRemaining <= 0) {
                    finishTest();
                    return;
                }
            } else {
                timerDisplay.textContent = state.timeElapsed + 's';
                if (state.mode === 'words') {
                    const pct = Math.min(100, (state.currentWordIndex / state.modeVal) * 100);
                    testProgressFill.style.width = `${pct}%`;
                }
            }

            // Real-time speed calculations
            const minutes = state.timeElapsed / 60;
            const currentNetWpm = minutes > 0 ? Math.round((state.stats.correctChars / 5) / minutes) : 0;
            const currentRawWpm = minutes > 0 ? Math.round((state.stats.totalChars / 5) / minutes) : 0;
            const accuracy = state.stats.totalChars > 0
                ? Math.round((state.stats.correctChars / state.stats.totalChars) * 100)
                : 100;

            liveWpm.textContent = currentNetWpm;
            liveAccuracy.textContent = `${accuracy}%`;

            state.stats.history.push({
                time: state.timeElapsed,
                wpm: currentNetWpm,
                rawWpm: currentRawWpm,
                errors: state.stats.errorsThisSecond
            });
            state.stats.errorsThisSecond = 0;

        }, 1000);
    }

    function classifyRank(wpm, accuracy) {
        if (wpm >= 90) return '⚡ GODSPEED TYPIST';
        if (wpm >= 70) return '🚀 SPEED DEMON';
        if (wpm >= 50) return '🎯 PRECISION TOUCH TYPIST';
        if (wpm >= 30) return '⌨️ STEADY RHYTHM';
        return '🌱 GROWING APPRENTICE';
    }

    function finishTest() {
        if (state.isFinished) return;
        state.isFinished = true;
        state.isRunning = false;
        clearInterval(state.timerInterval);

        const totalTime = Math.max(1, state.timeElapsed);
        const minutes = totalTime / 60;
        const netWpm = Math.max(0, Math.round((state.stats.correctChars / 5) / minutes));
        const rawWpm = Math.max(0, Math.round((state.stats.totalChars / 5) / minutes));
        const accuracy = state.stats.totalChars > 0
            ? Math.round((state.stats.correctChars / state.stats.totalChars) * 100)
            : 100;

        // Consistency calculation
        let consistency = 100;
        if (state.stats.history.length > 1) {
            const wpms = state.stats.history.map(h => h.wpm);
            const mean = wpms.reduce((a, b) => a + b, 0) / wpms.length;
            const variance = wpms.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / wpms.length;
            const stdDev = Math.sqrt(variance);
            const cov = mean > 0 ? (stdDev / mean) * 100 : 0;
            consistency = Math.max(0, Math.min(100, Math.round(100 - cov)));
        }

        // Rank Badge
        resultsRankBadge.textContent = classifyRank(netWpm, accuracy);

        // Check Personal Record
        const previousPb = getPersonalBest();
        const isNewPb = netWpm > previousPb && netWpm > 0;
        if (isNewPb) {
            pbBadge.classList.remove('hidden');
        } else {
            pbBadge.classList.add('hidden');
        }

        // Save to History
        saveTestRecord({
            date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
            mode: `${state.mode} ${state.mode === 'time' ? state.modeVal + 's' : (state.mode === 'words' ? state.modeVal + 'w' : '')}`.trim(),
            wpm: netWpm,
            rawWpm: rawWpm,
            accuracy: accuracy,
            time: totalTime
        });

        // Populate Results
        resultWpm.textContent = netWpm;
        resultAccuracy.textContent = `${accuracy}%`;
        resultMaxStreak.textContent = state.maxStreak;
        resultRawWpm.textContent = rawWpm;
        resultCharacters.textContent = `${state.stats.correctChars}/${state.stats.incorrectChars}/${state.stats.extraChars}`;
        resultConsistency.textContent = `${consistency}%`;
        resultTime.textContent = `${totalTime}s`;

        // Practice Missed Words Button
        if (state.missedWords.size > 0) {
            practiceMissedBtn.classList.remove('hidden');
        } else {
            practiceMissedBtn.classList.add('hidden');
        }

        resultsOverlay.classList.remove('hidden');
        renderSpeedGraph();
    }

    // --------------------------------------------------
    // High-Resolution Canvas Graph
    // --------------------------------------------------
    function renderSpeedGraph() {
        const ctx = speedCanvas.getContext('2d');
        const data = state.stats.history;
        if (!data || data.length === 0) return;

        const rect = speedCanvas.getBoundingClientRect();
        speedCanvas.width = rect.width * window.devicePixelRatio;
        speedCanvas.height = 160 * window.devicePixelRatio;
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

        const width = rect.width;
        const height = 160;
        const paddingLeft = 32;
        const paddingBottom = 24;
        const plotWidth = width - paddingLeft - 10;
        const plotHeight = height - paddingBottom - 10;

        ctx.clearRect(0, 0, width, height);

        const allWpms = [...data.map(d => d.wpm), ...data.map(d => d.rawWpm)];
        const maxWpm = Math.max(50, Math.ceil(Math.max(...allWpms) / 20) * 20);
        const stepX = plotWidth / Math.max(1, data.length - 1);

        // Draw horizontal grid lines & Y-axis labels
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.fillStyle = '#64748b';
        ctx.font = '10px JetBrains Mono';
        ctx.textAlign = 'right';

        const gridSteps = 4;
        for (let i = 0; i <= gridSteps; i++) {
            const val = Math.round((maxWpm / gridSteps) * i);
            const y = height - paddingBottom - (i / gridSteps) * plotHeight;
            ctx.beginPath();
            ctx.moveTo(paddingLeft, y);
            ctx.lineTo(width, y);
            ctx.stroke();
            ctx.fillText(val, paddingLeft - 8, y + 3);
        }

        // Draw Raw WPM Line (Dashed Secondary)
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 1.5;
        data.forEach((point, i) => {
            const x = paddingLeft + i * stepX;
            const y = height - paddingBottom - (point.rawWpm / maxWpm) * plotHeight;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]); // Reset line dash

        // Draw Net WPM Gradient Area
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, 'rgba(56, 189, 248, 0.4)');
        gradient.addColorStop(1, 'rgba(56, 189, 248, 0.0)');

        ctx.beginPath();
        ctx.moveTo(paddingLeft, height - paddingBottom);
        data.forEach((point, i) => {
            const x = paddingLeft + i * stepX;
            const y = height - paddingBottom - (point.wpm / maxWpm) * plotHeight;
            ctx.lineTo(x, y);
        });
        ctx.lineTo(paddingLeft + (data.length - 1) * stepX, height - paddingBottom);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();

        // Draw Net WPM Curve
        ctx.beginPath();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        data.forEach((point, i) => {
            const x = paddingLeft + i * stepX;
            const y = height - paddingBottom - (point.wpm / maxWpm) * plotHeight;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Draw Error Strike Pips
        data.forEach((point, i) => {
            if (point.errors > 0) {
                const x = paddingLeft + i * stepX;
                const y = height - paddingBottom - (point.wpm / maxWpm) * plotHeight;
                ctx.beginPath();
                ctx.arc(x, y, 4, 0, Math.PI * 2);
                ctx.fillStyle = '#f43f5e';
                ctx.fill();
                ctx.lineWidth = 1.5;
                ctx.strokeStyle = '#ffffff';
                ctx.stroke();
            }
        });
    }

    // --------------------------------------------------
    // Keystroke & Input Processing
    // --------------------------------------------------
    function processBackspace() {
        sound.playKey('backspace');
        highlightVirtualKey('backspace');

        const currentWordEl = state.wordElements[state.currentWordIndex];
        if (!currentWordEl) return;
        const charElements = currentWordEl.querySelectorAll('.char');

        if (state.currentCharIndex > 0) {
            state.currentCharIndex--;
            const charEl = charElements[state.currentCharIndex];
            if (charEl.classList.contains('extra')) {
                charEl.remove();
                state.stats.extraChars--;
            } else {
                charEl.classList.remove('correct', 'incorrect');
            }
        } else if (state.currentWordIndex > 0) {
            state.currentWordIndex--;
            const prevWordEl = state.wordElements[state.currentWordIndex];
            const prevChars = prevWordEl.querySelectorAll('.char');
            state.currentCharIndex = prevChars.length;
        }

        updateCaret();
    }

    function processSpace() {
        sound.playKey('space');
        highlightVirtualKey(' ');

        const currentWordStr = state.words[state.currentWordIndex];
        const currentWordEl = state.wordElements[state.currentWordIndex];
        if (!currentWordEl || !currentWordStr) return;
        const charElements = currentWordEl.querySelectorAll('.char');

        let wordHadError = false;

        // Check uncompleted letters
        for (let i = state.currentCharIndex; i < currentWordStr.length; i++) {
            charElements[i].classList.add('incorrect');
            state.stats.incorrectChars++;
            state.stats.totalChars++;
            state.stats.errorsThisSecond++;
            wordHadError = true;
        }

        // Check if word has any incorrect letters
        for (let i = 0; i < charElements.length; i++) {
            if (charElements[i].classList.contains('incorrect') || charElements[i].classList.contains('extra')) {
                wordHadError = true;
                break;
            }
        }

        if (wordHadError) {
            currentWordEl.classList.add('error-word');
            state.missedWords.add(currentWordStr);
            resetStreak();
        } else {
            incrementStreak();
        }

        state.currentWordIndex++;
        state.currentCharIndex = 0;

        // Word mode quota check
        if (state.mode === 'words') {
            const wordsLeft = Math.max(0, state.modeVal - state.currentWordIndex);
            timerDisplay.textContent = wordsLeft;
            const pct = Math.min(100, (state.currentWordIndex / state.modeVal) * 100);
            testProgressFill.style.width = `${pct}%`;

            if (state.currentWordIndex >= state.modeVal) {
                finishTest();
                return;
            }
        }

        // Quote / Code completion check
        if (state.currentWordIndex >= state.words.length) {
            finishTest();
            return;
        }

        updateCaret();
    }

    function processChar(char) {
        if (!state.isRunning && !state.isFinished) {
            startTest();
        }

        const currentWordStr = state.words[state.currentWordIndex];
        const currentWordEl = state.wordElements[state.currentWordIndex];
        if (!currentWordEl || !currentWordStr) return;
        const charElements = currentWordEl.querySelectorAll('.char');

        state.stats.totalChars++;

        if (state.currentCharIndex < currentWordStr.length) {
            const expectedChar = currentWordStr[state.currentCharIndex];
            const charEl = charElements[state.currentCharIndex];

            if (char === expectedChar) {
                charEl.classList.add('correct');
                state.stats.correctChars++;
                sound.playKey('char');
                highlightVirtualKey(char, false);
                incrementStreak();
            } else {
                charEl.classList.add('incorrect');
                state.stats.incorrectChars++;
                state.stats.errorsThisSecond++;
                state.missedWords.add(currentWordStr);
                sound.playKey('error');
                highlightVirtualKey(char, true);
                resetStreak();
            }
            state.currentCharIndex++;
        } else {
            // Extra letters
            if (currentWordEl.children.length < currentWordStr.length + 10) {
                const extraSpan = document.createElement('span');
                extraSpan.className = 'char extra';
                extraSpan.textContent = char;
                currentWordEl.appendChild(extraSpan);
                state.stats.extraChars++;
                state.stats.incorrectChars++;
                state.stats.errorsThisSecond++;
                state.missedWords.add(currentWordStr);
                state.currentCharIndex++;
                sound.playKey('error');
                highlightVirtualKey(char, true);
                resetStreak();
            }
        }

        const accuracy = Math.round((state.stats.correctChars / state.stats.totalChars) * 100);
        liveAccuracy.textContent = `${accuracy}%`;

        updateCaret();
    }

    function handleKeyDown(e) {
        if (e.getModifierState) {
            if (e.getModifierState('CapsLock')) {
                capsWarning.classList.remove('hidden');
            } else {
                capsWarning.classList.add('hidden');
            }
        }

        // Global shortcuts
        if (e.key === 'Tab') {
            e.preventDefault();
            resetTest();
            return;
        }
        if (e.key === 'Escape') {
            e.preventDefault();
            resultsOverlay.classList.add('hidden');
            settingsModal.classList.add('hidden');
            historyModal.classList.add('hidden');
            resetTest();
            return;
        }

        if (state.isFinished) {
            if (e.key === 'Enter') {
                resetTest();
            }
            return;
        }

        if (['Shift', 'Control', 'Alt', 'Meta', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
            return;
        }

        if (e.key === 'Backspace') {
            e.preventDefault();
            processBackspace();
            return;
        }

        if (e.key === ' ') {
            e.preventDefault();
            processSpace();
            return;
        }

        if (e.key.length === 1) {
            e.preventDefault();
            processChar(e.key);
        }
    }

    // --------------------------------------------------
    // Focus Management
    // --------------------------------------------------
    function focusInput() {
        typingInput.focus();
        typingCard.classList.add('focused');
        focusNotice.classList.add('hidden');
    }

    function blurInput() {
        typingCard.classList.remove('focused');
        if (!state.isFinished) {
            focusNotice.classList.remove('hidden');
        }
    }

    // --------------------------------------------------
    // Theme Management
    // --------------------------------------------------
    function setTheme(themeName, syncToServer = true) {
        currentTheme = themeName;
        document.documentElement.setAttribute('data-theme', themeName);
        try {
            localStorage.setItem(THEME_KEY, themeName);
        } catch (e) {}

        if (syncToServer && currentUser) {
            fetch('/api/preferences', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ theme: themeName, prefs })
            }).catch(() => {});
        }

        const option = document.querySelector(`.theme-option[data-theme="${themeName}"]`);
        if (option) {
            document.querySelectorAll('.theme-option').forEach(btn => btn.classList.remove('active'));
            option.classList.add('active');
            currentThemeLabel.textContent = option.textContent.replace(/[^\w\s]/gi, '').trim();
        }
        themeMenu.classList.add('hidden');
    }

    // --------------------------------------------------
    // History Modal
    // --------------------------------------------------
    function renderHistoryModal() {
        const history = getHistory();
        historyTableBody.innerHTML = '';

        if (history.length === 0) {
            noHistoryMsg.classList.remove('hidden');
            histBestWpm.textContent = '0';
            histAvgWpm.textContent = '0';
            histTotalTests.textContent = '0';
            return;
        }

        noHistoryMsg.classList.add('hidden');
        const best = Math.max(...history.map(h => h.wpm));
        const avg = Math.round(history.reduce((acc, h) => acc + h.wpm, 0) / history.length);

        histBestWpm.textContent = best;
        histAvgWpm.textContent = avg;
        histTotalTests.textContent = history.length;

        history.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.date}</td>
                <td><span class="version-tag">${item.mode}</span></td>
                <td><strong>${item.wpm}</strong></td>
                <td>${item.accuracy}%</td>
            `;
            historyTableBody.appendChild(tr);
        });
    }

    // --------------------------------------------------
    // Event Listeners Setup
    // --------------------------------------------------
    function setupEventListeners() {
        typingCard.addEventListener('click', focusInput);
        focusNotice.addEventListener('click', focusInput);
        typingInput.addEventListener('keydown', handleKeyDown);

        typingInput.addEventListener('input', (e) => {
            if (e.inputType === 'deleteContentBackward') {
                processBackspace();
            } else if (e.data) {
                for (const char of e.data) {
                    if (char === ' ') processSpace();
                    else processChar(char);
                }
            }
            typingInput.value = '';
        });

        typingInput.addEventListener('focus', () => {
            typingCard.classList.add('focused');
            focusNotice.classList.add('hidden');
        });
        typingInput.addEventListener('blur', blurInput);

        document.addEventListener('keydown', (e) => {
            if (document.activeElement !== typingInput && !['INPUT', 'BUTTON', 'TEXTAREA'].includes(document.activeElement.tagName)) {
                if (e.key.length === 1 || e.key === 'Backspace') {
                    typingInput.focus();
                }
            }
        });

        // Restart buttons
        restartBtn.addEventListener('click', () => resetTest(false));
        retryTestBtn.addEventListener('click', () => resetTest(false));
        closeResultBtn.addEventListener('click', () => {
            resultsOverlay.classList.add('hidden');
        });

        // Practice Missed Words Button
        practiceMissedBtn.addEventListener('click', () => {
            state.isCustomMissedPractice = true;
            resetTest(true);
        });

        // Copy / Share Results
        copyResultBtn.addEventListener('click', () => {
            const wpm = resultWpm.textContent;
            const acc = resultAccuracy.textContent;
            const streak = resultMaxStreak.textContent;
            const rank = resultsRankBadge.textContent;
            const textToCopy = `⚡ ${wpm} WPM | 🎯 ${acc} Accuracy | 🔥 ${streak} Streak on TypePulse [${rank}]`;
            navigator.clipboard.writeText(textToCopy).then(() => {
                copyResultText.textContent = 'Copied to Clipboard!';
                setTimeout(() => {
                    copyResultText.textContent = 'Share Result';
                }, 2000);
            });
        });

        // Virtual Keyboard Toggle
        keyboardToggleBtn.addEventListener('click', () => {
            prefs.showKeyboard = !prefs.showKeyboard;
            if (prefs.showKeyboard) {
                virtualKeyboardSection.classList.remove('hidden');
                keyboardToggleBtn.classList.add('active');
            } else {
                virtualKeyboardSection.classList.add('hidden');
                keyboardToggleBtn.classList.remove('active');
            }
            savePreferences();
        });

        // Sound Toggle
        soundToggle.addEventListener('click', () => {
            const isEnabled = sound.toggle();
            soundOnIcon.classList.toggle('hidden', !isEnabled);
            soundOffIcon.classList.toggle('hidden', isEnabled);
        });

        // Theme Dropdown
        themePickerBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            themeMenu.classList.toggle('hidden');
        });

        document.querySelectorAll('.theme-option').forEach(option => {
            option.addEventListener('click', () => {
                setTheme(option.dataset.theme);
            });
        });

        document.addEventListener('click', (e) => {
            if (!themePickerBtn.contains(e.target) && !themeMenu.contains(e.target)) {
                themeMenu.classList.add('hidden');
            }
        });

        // Mode Switching
        document.querySelectorAll('.modes-group .config-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.modes-group .config-btn').forEach(b => {
                    b.classList.remove('active');
                    b.setAttribute('aria-selected', 'false');
                });
                btn.classList.add('active');
                btn.setAttribute('aria-selected', 'true');
                state.mode = btn.dataset.mode;
                updateSubOptions();
                resetTest(false);
            });
        });

        // Toggles
        togglePunctuation.addEventListener('click', () => {
            state.includePunctuation = !state.includePunctuation;
            togglePunctuation.classList.toggle('active', state.includePunctuation);
            resetTest(false);
        });

        toggleNumbers.addEventListener('click', () => {
            state.includeNumbers = !state.includeNumbers;
            toggleNumbers.classList.toggle('active', state.includeNumbers);
            resetTest(false);
        });

        // Settings Modal
        settingsBtn.addEventListener('click', () => {
            settingsModal.classList.remove('hidden');
        });
        const closeSettings = () => {
            settingsModal.classList.add('hidden');
            focusInput();
        };
        closeSettingsBtn.addEventListener('click', closeSettings);
        closeSettingsBtn2.addEventListener('click', closeSettings);
        settingsModal.addEventListener('click', (e) => {
            if (e.target === settingsModal) closeSettings();
        });

        // Caret Preference
        caretSetting.querySelectorAll('.seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                prefs.caret = btn.dataset.caret;
                document.documentElement.setAttribute('data-caret', prefs.caret);
                updateSegmentUI(caretSetting, 'caret', prefs.caret);
                savePreferences();
            });
        });

        // Sound Profile Preference
        soundProfileSetting.querySelectorAll('.seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                prefs.soundProfile = btn.dataset.sound;
                sound.setProfile(prefs.soundProfile);
                sound.playKey('char');
                updateSegmentUI(soundProfileSetting, 'sound', prefs.soundProfile);
                savePreferences();
            });
        });

        // Font Size Preference
        fontSizeSetting.querySelectorAll('.seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                prefs.fontSize = btn.dataset.size;
                document.documentElement.setAttribute('data-font-size', prefs.fontSize);
                updateSegmentUI(fontSizeSetting, 'size', prefs.fontSize);
                savePreferences();
            });
        });

        // Live HUD Toggle
        liveHudToggle.addEventListener('change', (e) => {
            prefs.showLiveHud = e.target.checked;
            liveHudBar.classList.toggle('hidden', !prefs.showLiveHud);
            savePreferences();
        });

        // History Modal
        statsModalBtn.addEventListener('click', () => {
            renderHistoryModal();
            historyModal.classList.remove('hidden');
        });
        closeHistoryBtn.addEventListener('click', () => {
            historyModal.classList.add('hidden');
            focusInput();
        });
        historyModal.addEventListener('click', (e) => {
            if (e.target === historyModal) {
                historyModal.classList.add('hidden');
                focusInput();
            }
        });
        clearHistoryBtn.addEventListener('click', async () => {
            if (confirm('Clear your entire typing history?')) {
                historyCache = [];
                localStorage.removeItem(STORAGE_KEY);
                if (currentUser) {
                    try {
                        await fetch('/api/history', { method: 'DELETE' });
                    } catch (e) {}
                }
                renderHistoryModal();
            }
        });

        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                try {
                    await fetch('/api/logout', { method: 'POST' });
                } catch (e) {}
                window.location.href = '/login.html';
            });
        }
    }

    function updateSubOptions() {
        subOptionsGroup.innerHTML = '';
        if (state.mode === 'time') {
            const times = [15, 30, 60, 120];
            state.modeVal = 30;
            times.forEach(t => {
                const btn = document.createElement('button');
                btn.className = `config-btn sub-btn ${t === 30 ? 'active' : ''}`;
                btn.textContent = `${t}`;
                btn.dataset.val = t;
                btn.addEventListener('click', () => {
                    subOptionsGroup.querySelectorAll('.sub-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    state.modeVal = t;
                    resetTest(false);
                });
                subOptionsGroup.appendChild(btn);
            });
            subOptionsGroup.classList.remove('hidden');
            document.getElementById('togglesGroup').classList.remove('hidden');
        } else if (state.mode === 'words') {
            const counts = [10, 25, 50, 100];
            state.modeVal = 25;
            counts.forEach(c => {
                const btn = document.createElement('button');
                btn.className = `config-btn sub-btn ${c === 25 ? 'active' : ''}`;
                btn.textContent = `${c}`;
                btn.dataset.val = c;
                btn.addEventListener('click', () => {
                    subOptionsGroup.querySelectorAll('.sub-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    state.modeVal = c;
                    resetTest(false);
                });
                subOptionsGroup.appendChild(btn);
            });
            subOptionsGroup.classList.remove('hidden');
            document.getElementById('togglesGroup').classList.remove('hidden');
        } else {
            subOptionsGroup.classList.add('hidden');
            document.getElementById('togglesGroup').classList.add('hidden');
        }
    }

    // --------------------------------------------------
    // Initializer
    // --------------------------------------------------
    async function init() {
        try {
            const res = await fetch('/api/me');
            if (!res.ok) {
                window.location.href = '/login.html';
                return;
            }
            const data = await res.json();
            currentUser = data.user;
            if (currentUsernameEl && currentUser) {
                currentUsernameEl.textContent = currentUser.username;
            }

            const savedTheme = (currentUser && currentUser.theme) || localStorage.getItem(THEME_KEY) || 'midnight';
            setTheme(savedTheme, false);
            loadPreferences(currentUser ? currentUser.prefs : null);
            await fetchHistoryFromServer();
        } catch (err) {
            const savedTheme = localStorage.getItem(THEME_KEY) || 'midnight';
            setTheme(savedTheme, false);
            loadPreferences(null);
        }

        setupEventListeners();
        resetTest(false);
    }

    window.addEventListener('DOMContentLoaded', init);

})();
