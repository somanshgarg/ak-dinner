# ⚡ TypePulse Pro — Ultimate Typing Speed & Precision App

A modern, high-polish typing test and training application crafted following **UI/UX Pro Max** design standards. Features responsive glassmorphic interfaces, high-definition canvas analytics, real-time procedural keyboard acoustics, customizable carets, an interactive virtual keyboard guide, and 8 color themes.

---

## ✨ What's New in the UI/UX Upgrade

1. **🔥 Streak & Combo Heat Engine**:
   - Live flame badge tracking consecutive error-free keystrokes.
   - Lights up with glowing flame animations when on a 15+ combo!
   - Peak streak recorded and analyzed in your post-test report.

2. **⌨️ Interactive Virtual Keyboard Guide**:
   - Real-time QWERTY guide with tactile home-row bumps on `F` and `J`.
   - Real-time key lighting on keypress with distinct feedback (accent glow for correct, crimson flash for errors).
   - Easily toggled on/off in the header.

3. **🎛️ App Preferences & Personalization**:
   - **3 Caret Styles**: Smooth Line, Retro Block, or Sleek Underline.
   - **3 Sound Profiles**: Clicky Blue switch, Thocky Brown switch, or Vintage Typewriter.
   - **3 Font Scaling Tiers**: Small, Medium, Large.
   - **Live Speed HUD Toggle**: Zen/focus mode capability.

4. **🎯 Missed Words Practice Mode**:
   - Any words missed during a test are tracked in memory.
   - A dedicated **"Practice Missed Words"** button appears in results to launch an instant drill of your problem words.

5. **📈 High-Resolution Canvas Velocity Graph**:
   - Dual-series velocity curves: **Net WPM** (smooth curve with area gradient) and **Raw WPM** (dashed secondary trend).
   - Y-axis speed intervals (20, 40, 60, 80...) and error strike indicators plotted along your timeline.
   - Rank classifier (e.g. *⚡ GODSPEED TYPIST*, *🚀 SPEED DEMON*, *🎯 PRECISION TOUCH TYPIST*).

6. **🎨 8 Balanced Color Themes**:
   - 🌌 **Midnight Neon** (Default)
   - ⚡ **Cyberpunk Matrix**
   - ❄️ **Nord Arctic**
   - 🔮 **Dracula Velvet**
   - 🍃 **Emerald Forest**
   - 🌅 **Solar Sunset**
   - 📟 **Retro Terminal**
   - ☀️ **Clean Minimal Light**

7. **♿ Accessibility & Performance**:
   - WCAG 2.2 AA contrast compliance.
   - Prominent `:focus-visible` keyboard rings.
   - Automatic `prefers-reduced-motion` compliance.

---

## 🚀 How to Run (with Login & SQLite)

Requires **Node.js v22.5+** (uses built-in `node:sqlite`, no external packages needed):

```bash
node server.js
```

Then open `http://localhost:3000` in your browser.
- Unauthenticated visitors are redirected to `/login.html` to sign in or create an account.
- User accounts, sessions, preferences, and typing history are stored locally in `typepulse.db` (SQLite).

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| <kbd>Tab</kbd> | Instant Restart Test |
| <kbd>Esc</kbd> | Close Modals / Reset Test |
| <kbd>Enter</kbd> (in results) | Rematch / Next Test |
| Start typing anywhere | Automatic input autofocus |
