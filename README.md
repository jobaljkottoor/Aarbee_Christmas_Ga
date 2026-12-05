# Santa's Christmas Run – The Journey to Aarbee Structures

An interactive 2D pixel-art side-scrolling Christmas runner and celebration invitation campaign built for **Aarbee Structures** with **Phaser 3**, **Vite**, CC0 pixel-art/audio packs, and a free **Google Apps Script + Google Sheets** backend—designed for **₹0 budget** deployment on **GitHub Pages**.

---

## 6-Scene Story & Features

- **Scene 1 – North Pole (`StoryIntroScene`):** Cinematic intro with Santa's workshop, damaged sleigh, small toy factory, and `START JOURNEY` trigger.
- **Scenes 2–4 – Auto-Runner (`RunnerScene`):** Smooth 2–3 minute run across **Snowy Forest**, **The Steel World** (with non-blocking educational cards for `BEAM`, `COLUMN`, `GUSSET PLATE`, `BOLTED CONNECTION`, `BRACING`, `GRATING`, `LADDER`, and `BASE PLATE`), and **The Fabrication Yard** leading to Aarbee Structures.
- **Scenes 5–6 – Arrival & Gift Finale (`ArrivalAssemblyScene`, `GiftFinaleScene`):** Steel sleigh & toy factory assembly montage, Santa's celebration message, and animated gift box unlocking a unique `SANTA-XXXX-XXXX` code.
- **Shared Leaderboard (`leaderboard.html`):** Top 3 podium and Top 20 employee standings ranked by fastest completion time, then highest XP.
- **Christmas Poster Unlock (`poster.html`):** Validates single-use `SANTA-XXXX-XXXX` codes and reveals the downloadable/printable Aarbee Christmas invitation (with placeholder details or replaceable official poster image).
- **Protected Admin Console (`admin.html`):** Passkey-protected dashboard (`ADMIN_PASSKEY` in Apps Script Properties) for viewing sessions, codes, CSV export, and competition controls.

---

## Controls

- **Desktop:** `Space` / `Up Arrow` = Jump • `Down Arrow` = Slide • `P` = Pause • `Enter` = Start
- **Mobile:** On-screen **▼ SLIDE** and **▲ JUMP** touch buttons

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
- [Game Design & Storyboard](docs/game-design.md)
- [Asset Collection & License Register](docs/asset-register.md)
- [Setup Guide](docs/setup-guide.md) — Google Sheets + Apps Script setup & invitation customization
- [Deployment Guide](docs/deployment-guide.md) — GitHub Pages CI/CD deployment
- [Game Rules](docs/game-rules.md) — Controls, scoring, and ranking
- [Asset Licenses](LICENSES.md) — CC0 downloaded packs + original project art/audio
