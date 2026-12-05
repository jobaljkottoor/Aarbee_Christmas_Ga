# Santa's Christmas Run – The Journey to Aarbee Structures

An interactive 2D pixel-art Christmas platformer and steel-detailing adventure campaign built for **Aarbee Structures** with **Phaser 3**, **Vite**, and a free **Google Apps Script + Google Sheets** backend—designed for **₹0 budget** deployment on **GitHub Pages**.

---

## Pages & Features

- **Main Game (`index.html`):** 5 progressive stages (*Snowy Starting Point → Steel Detailing Zone → Tekla Challenge → Fabrication Rush → Welcome to Aarbee Structures*), responsive desktop & mobile touch controls, pause-aware millisecond `RunTimer`, XP collectibles, steel-detailing puzzles, and Santa's Blessing with a unique `SANTA-XXXX-XXXX` unlock code.
- **Shared Leaderboard (`leaderboard.html`):** Top 3 podium and Top 20 employee standings ranked by fastest completion time, then highest XP, then earliest completion timestamp.
- **Christmas Poster Unlock (`poster.html`):** Validates single-use `SANTA-XXXX-XXXX` codes against Google Apps Script and reveals a downloadable/printable 1080×1350 (or 1080×1080) pixel-art invitation poster (or a supplied official poster image).
- **Protected Admin Console (`admin.html`):** Runtime passkey login (`ADMIN_PASSKEY` in Apps Script Properties—never in frontend code) to view players, sessions, unlock codes, error logs, export CSV, pause/resume sessions, and reset competition.
- **R&D Content Studio (`#/studio`):** Built-in visual editor for customizing levels, puzzles, Easter eggs, scoring, and settings.

---

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

Or run `localrun.bat` on Windows.

```bash
# Build & verify production output in ./dist
npm run verify
```

---

## Documentation
- [Setup Guide](docs/setup-guide.md) — Google Sheets + Apps Script setup & invitation customization
- [Deployment Guide](docs/deployment-guide.md) — GitHub Pages CI/CD deployment
- [Game Rules](docs/game-rules.md) — Controls, scoring, penalties, and ranking
- [Asset Licenses](LICENSES.md) — 100% original procedural art/audio + MIT engine attribution

