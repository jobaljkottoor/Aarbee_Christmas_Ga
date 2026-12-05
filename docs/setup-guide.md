# Setup Guide (₹0 Budget Local & Backend Setup)

## 1. Local Frontend Setup
**Prerequisites:** Node.js 20 LTS (`npm`).

```bash
npm install
npm run dev
```

Or double-click `localrun.bat` on Windows to launch `http://localhost:5173/`.

- **Game:** `http://localhost:5173/` (or `./index.html`)
- **Leaderboard:** `http://localhost:5173/leaderboard.html`
- **Poster Unlock:** `http://localhost:5173/poster.html`
- **Admin Console:** `http://localhost:5173/admin.html`
- **Content Studio:** `http://localhost:5173/#/studio`

---

## 2. Google Sheets + Google Apps Script Backend Setup (Free Tier)

1. Create a new **Google Sheet** in Google Drive (e.g. `Aarbee Christmas Run DB`).
2. Open **Extensions → Apps Script**.
3. Create three script files matching `backend/apps-script/`:
   - `Config.gs`
   - `Validation.gs`
   - `Code.gs`
4. Open **Project Settings → Script Properties** and add:
   - `HMAC_SECRET`: any random 32+ character string (e.g. generated UUID/passphrase).
   - `ADMIN_PASSKEY`: a strong secret passkey for `admin.html` (never commit this to GitHub!).
   - `COMPETITION_ENABLED`: `true`
5. Click **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Copy the generated Web App URL (`https://script.google.com/macros/s/.../exec`).
7. Paste the URL into `src/core/config.js` (`BACKEND_CONFIG.appsScriptUrl`) **or** set `VITE_APPS_SCRIPT_URL` as a GitHub Actions repository variable.

> The first GET/POST request automatically initializes the 6 sheets: `Players`, `GameSessions`, `Leaderboard`, `UnlockCodes`, `ChallengeRecords`, and `ErrorLogs`.

---

## 3. Customizing the Invitation Details & Poster
Edit `INVITATION_CONFIG` in `src/core/config.js`:
- `eventName`, `eventDate`, `eventTime`, `venue`, `rsvp`, `blessingQuote`
- To use an externally designed poster image instead of the built-in pixel-art Canvas generator, place your PNG/JPG in `public/assets/official-poster.png` and set `officialPosterUrl: './assets/official-poster.png'`.
