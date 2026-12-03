# 🎬 10-Minute Video Presentation Script — CIS046-3 Assignment 1

**Module:** CIS046-3 Software for Enterprise  
**Maximum Duration:** 10:00 (Aim for **9:15 – 9:45** so you have a safe buffer under the strict 10-minute limit)  
**Important Rule:** You **must speak in your own authentic voice** (AI voiceover is prohibited by the brief and caps your grade at 58%).

---

## Pre-Recording Checklist (Do Before Pressing Record)

1. Open terminal in `banana-puzzle-game/` and verify tests pass: `npm test`
2. Start the server: `npm start` (or `npm run dev`)
3. Open Chrome to `http://localhost:3000` (signed in as an **admin** account, or ready to log in) and open a second tab for `/profile.html` and `/admin.html`.
4. Open VS Code with these files ready in tabs:
   - `README.md` (shows the Mermaid diagrams)
   - `public/js/core/InputController.js` & `public/js/core/AudioController.js` & `public/js/game.js`
   - `src/services/BananaApiService.js` & `src/services/GameEngineService.js`
   - `src/models/User.js`, `src/config/session.js`, `src/middleware/auth.middleware.js`
5. Have a terminal ready to run `git log --oneline` and `git tag -n` on camera.

---

## ⏱️ 0:00 – 1:30 | Introduction & Live System Demo

**On Screen:** Browser at `http://localhost:3000` (playing 1–2 rounds, showing Profile & Admin portal).

> "Hello, my name is **[Your Name]**, and this is my distributed enterprise web application for CIS046-3: the **Banana Puzzle Challenge**, built with Node.js, Express, MongoDB Atlas, and vanilla modular JavaScript.
>
> Let's start with a live demonstration. After signing in, I select a difficulty tier—Easy gives 45 seconds, Medium gives 20 seconds with streak bonuses, and Hard gives 10 seconds. I can answer using either my physical keyboard or the on-screen touch numpad.
>
> *(Play one round, submit answer, let the Web Audio success chime play, then point to the mute button and leaderboard updating.)*
>
> Notice the sound feedback—there are zero MP3 files; it is synthesized live in the browser. On `/profile.html`, MongoDB tracks my persistent accuracy and reaction speed. And in `/admin.html`, as an admin user, I can inspect registered accounts, purge suspicious scores, and even toggle **Simulate API Failure** to demonstrate live failover to our 20-puzzle offline cache."

---

## ⏱️ 1:30 – 3:30 | Theme 1: Version Control & Modular Architecture

**On Screen:** Terminal (`git log --oneline`, `git tag -n`) $\rightarrow$ `README.md` Mermaid diagram $\rightarrow$ VS Code Explorer (`src/`).

> "My first theme is **Version Control** and industry-standard software evolution.
>
> Looking at my Git commit history and release tags—`v1.0` through `v4.0`—you can trace how the codebase evolved iteratively rather than in a single dump:
> - **v1.0** started as a prototype Express API consumer with basic UI controls.
> - **v2.0** introduced persistent virtual identity with MongoDB Atlas schemas and scrypt authentication.
> - **v3.0** refactored the entire backend into a decoupled **Controller–Service–Repository (CSR)** architecture—separating HTTP controllers in `src/controllers/` from business logic in `src/services/` and database queries in `src/repositories/`. It also added difficulty tiers and the 20-puzzle offline failover cache.
> - **v4.0** added Role-Based Access Control (`player` vs `admin`), the admin portal, performance analytics, and an automated unit and integration test suite run via `npm test` using Node's native `node:test` runner.
>
> Keeping layers decoupled via version-controlled milestones makes the code maintainable, testable, and safe for collaborative enterprise development."

---

## ⏱️ 3:30 – 5:30 | Theme 2: Event-Driven Programming (EDP)

**On Screen:** `public/js/core/InputController.js` $\rightarrow$ `public/js/game.js` $\rightarrow$ `public/js/core/AudioController.js`.

> "My second theme is **Event-Driven Programming**. Because this is an interactive real-time game, execution reacts continuously to asynchronous user, timer, and audio events rather than running purely sequentially.
>
> First, in `InputController.js`, I decouple input handling into two parallel event listeners: a global `window.addEventListener('keydown', ...)` capturing physical digit keys `0–9`, `Backspace`, and `Enter`, alongside a delegated `document.addEventListener('click', ...)` listener for the `[data-numpad-val]` touch numpad buttons.
>
> Second, in `game.js`, each puzzle starts a `setInterval` countdown timer ticking every second. When the countdown reaches zero, a timeout event fires automatically—halting user input and dispatching an explicit timeout payload (`999`) to the backend so players cannot bypass time limits client-side.
>
> Third, `AudioController.js` handles audio feedback events using the browser's **Web Audio API**. For example, `playSuccess()` creates dual sine-wave oscillators at 587.33 Hz and 880 Hz with exponential gain ramps, `playError()` synthesizes a low 130.81 Hz sawtooth tone, and `playStreakBonus()` triggers an ascending four-note arpeggio—giving instant, zero-latency feedback with a mute toggle."

---

## ⏱️ 5:30 – 7:30 | Theme 3: Interoperability

**On Screen:** `src/services/BananaApiService.js` $\rightarrow$ `src/services/GameEngineService.js` $\rightarrow$ `src/data/marc_cache.json`.

> "My third theme is **Interoperability**—how heterogeneous systems communicate across network boundaries using standard protocols.
>
> The Node.js backend consumes Marc Conrad's external Banana Puzzle API using HTTP and HTTPS `GET` requests returning JSON (`?out=json`). In `BananaApiService.js`, I implemented a **three-tier fault-tolerant cascade**:
> 1. It first requests the primary HTTPS endpoint on `sanfoh.com` with an 8-second timeout.
> 2. If that fails or times out, it automatically cascades to the HTTP mirror on `marcconrad.com`.
> 3. If both remote servers fail—or when `simulateFailure` is toggled on for testing—it seamlessly serves one of 20 verified Marc Conrad puzzles persisted in `src/data/marc_cache.json`.
>
> Two architectural details are critical here:
> - **Image Proxying (`fetchImageAsDataUri`):** Rather than passing external HTTP image URLs straight to the browser—which can trigger mixed-content or CORS issues—the Express server downloads the image bytes and encodes them into a base64 Data URI.
> - **Anti-Cheat Solution Hiding (`GameEngineService.js`):** The browser never calls the Banana API directly. Our server strips the `solution` field, stores it privately in `req.session.currentPuzzle` with a server timestamp, and validates answers server-side."

---

## ⏱️ 7:30 – 9:30 | Theme 4: Virtual Identity & Security

**On Screen:** `src/models/User.js` $\rightarrow$ `src/config/session.js` $\rightarrow$ `src/middleware/auth.middleware.js`.

> "My fourth theme is **Virtual Identity**—establishing trustworthy user identities, persistent state, and access boundaries across stateless HTTP requests.
>
> In `User.js`, passwords are never stored in plain text. `User.generateSalt()` creates a unique 16-byte random salt per user, and `User.hashPassword()` derives a 64-byte key using Node's `crypto.scryptSync`. During login, `verifyPassword()` validates credentials using `crypto.timingSafeEqual` to defend against timing side-channel attacks.
>
> Once authenticated, `src/config/session.js` issues a signed session cookie named `banana_sid` with `httpOnly: true`—preventing client-side JavaScript from reading the cookie via XSS—and `sameSite: 'lax'` for CSRF mitigation.
>
> Finally, `auth.middleware.js` enforces **Role-Based Access Control (RBAC)** using `requireAuth` (returning HTTP 401 if unauthenticated) and `requireRole('admin')` (returning HTTP 403 if a standard `player` tries to reach administrative routes like `/api/admin/users`). Every user's virtual identity also links to persistent MongoDB records tracking scores, streaks, and solve times."

---

## ⏱️ 9:30 – 10:00 | Critical Appraisal & Conclusion

**On Screen:** Terminal showing `npm test` passing (13/13 tests) or `README.md`.

> "To conclude with a critical appraisal: while binding Express to `0.0.0.0` enables multi-device play across a local network and our CSR separation keeps components modular, an enterprise production deployment would replace the default in-memory `express-session` fallback with a shared **Redis** or full MongoDB session store (`connect-mongo`) to support horizontal scaling across multiple server instances, and enforce `cookie.secure: true` behind an HTTPS reverse proxy.
>
> All 13 automated tests in `tests/app.test.js` pass, verifying hashing, RBAC, offline failover, and anti-cheat session validation. Thank you for watching."
