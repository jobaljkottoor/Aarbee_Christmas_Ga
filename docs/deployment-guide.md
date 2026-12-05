# GitHub Pages Deployment Guide

## 1. Create & Upload Repository
1. Create a new public (or GitHub Pages-enabled) repository on GitHub (e.g. `santas-christmas-run`).
2. Push this project to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Deploy Santa's Christmas Run"
   git branch -M main
   git remote add origin https://github.com/<your-org>/<your-repo>.git
   git push -u origin main
   ```

## 2. Configure GitHub Pages
1. Open your repository on GitHub → **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. (Optional) Under **Settings → Secrets and variables → Actions → Variables**, add `VITE_APPS_SCRIPT_URL` with your Google Apps Script `/exec` URL (or keep it directly in `src/core/config.js`).

## 3. Automatic Build & Deploy
`.github/workflows/deploy.yml` runs automatically on every push to `main`:
- Installs dependencies (`npm install`)
- Builds with `VITE_BASE_PATH=./` (`npm run build`)
- Uploads and deploys `./dist` (`index.html`, `leaderboard.html`, `poster.html`, `admin.html`, `assets/`, `content/`)

## 4. Testing the Deployed Site
1. Open `https://<your-org>.github.io/<your-repo>/`.
2. Verify all 4 pages load cleanly with zero 404 asset errors:
   - `./index.html`
   - `./leaderboard.html`
   - `./poster.html`
   - `./admin.html`
3. Complete a full 5-stage test run on desktop and mobile, copy your `SANTA-XXXX-XXXX` code, unlock the poster on `poster.html`, verify the run appears on `leaderboard.html`, and verify `admin.html` shows the session and allows CSV export.
