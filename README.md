# SANTA'S STEEL HUNT – THE LOST CHRISTMAS BLUEPRINT

A 16-bit retro Christmas adventure game built with **Phaser 3**, **Vite**, and **JavaScript**, paired with a modern Windows-style visual management application (**SANTA'S STEEL HUNT – R&D STUDIO**) for steel detailing and engineering teams.

---

## Key Features

### 1. Player Experience (16-Bit Retro Christmas Adventure)
- **5 Unique Playable Levels**:
  1. **Level 1 – Santa's Workshop**: Explore welding machines, drawing tables, gift boxes, and unlock the first terminal puzzle.
  2. **Level 2 – The Frozen Steel Yard**: Platform across snowy crane girders, collect steel components, and beat the Steel Terminology Typing Challenge.
  3. **Level 3 – The Detailing Dungeon**: Solve connection component matching, bolt & weld checks, and gusset plate schematic puzzles.
  4. **Level 4 – The Hidden R&D Lab**: Audit fictional steel models to spot duplicate part numbers, missing UDAs, wrong work points, and model clashes.
  5. **Level 5 – Save Christmas**: Combine Vault Tokens from Levels 1–4, unlock the Master Christmas Vault, and trigger the celebration animation & completion certificate.
- **Individual Player Progression**:
  - Unique generated Player ID (e.g., `SSH-XXXX-123`) per registration.
  - Multiple independent saves in browser `localStorage` so teammates on different shifts never interfere with each other's progress.
  - Unlimited retries, optional hints, Clue Log, pause/resume, sound controls, reduced-animation accessibility, and mobile touch controls.
- **Easter Egg & Achievement System**:
  - Three categories: **Progression Clues**, **Bonus Easter Eggs**, and **Developer Easter Eggs**.
  - 7 default achievements plus configurable XP scoring.

### 2. Visual R&D Studio (`#/studio`)
Designed for non-programmers—no JavaScript, JSON, or code editing needed:
- **Dashboard**: Level, Easter egg, puzzle, achievement counts, and content health.
- **Level Manager**: Create/edit levels, drag-and-drop reorder, toggle active/inactive, and launch live level previews.
- **Easter Egg Manager**: Create/edit/delete Easter eggs, pick level/object/zone/category, preview clue cards live.
- **Questions & Puzzles Manager**: Visual forms for all 7 challenge types (Multiple-Choice, Typing, Word Scramble, Object-Finding Error Hunt, Connection Matching, Secret Code, Image Identification) plus an instant **Test Puzzle** button.
- **Rewards & Scoring Manager**: Customize XP values and achievement badges/unlock rules.
- **Asset Manager**: Upload, validate, preview, replace, and remove custom images and audio.
- **Game Settings**: Title, subtitle, audio defaults, difficulty, hints, registration, availability, mobile controls.
- **Player Statistics**: Clearly labeled local-device player metrics.
- **Backup, Validation & Publishing Workflow**: `DRAFT → PREVIEW → APPROVE → PUBLISH`, version history rollback, backup export/restore.

---

## Local Installation & Running

> **Prerequisite**: Install **Node.js 20 LTS** (includes `npm`) from https://nodejs.org/ and **Git** if deploying via command line.

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Build for production
npm run build

# 4. Preview production build locally
npm run preview
```

Open the URL printed by Vite in your browser:
- **Player Game**: `http://localhost:5173/`
- **R&D Studio**: `http://localhost:5173/#/studio` (also accessible from the discreet **R&D Studio** button in the game footer)

---

## Updating Content Without Coding (R&D Workflow)

Because GitHub Pages serves static files, edits made in one browser stay in **Local R&D Mode** on that browser until published to the repository:

1. Open **R&D Studio** (`#/studio`).
2. Edit levels, Easter eggs, puzzles, rewards, assets, or settings visually.
3. Click **Preview Game** to test your draft changes live.
4. Go to **Backup & Publish**, click **Validate Content**, then **Approve & Publish Locally**.
5. Click **Download Published Package (`published-content.json`)**.
6. In your GitHub repository, navigate to `public/content/published-content.json`, click **Add file → Upload files** (or replace the file), and commit to `main`.
7. GitHub Actions automatically rebuilds and updates the live website for all employees!

> **Security Note**: Never place GitHub personal access tokens or private credentials in frontend code. Browser `localStorage` saves are device-specific and intended for friendly internal holiday engagement.

---

## GitHub Pages Deployment

This repository includes `.github/workflows/deploy.yml` configured for automatic deployment:

1. Push the project to a GitHub repository on the `main` branch.
2. In GitHub, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Every push to `main` (or manual workflow dispatch) runs `npm install`, builds with `VITE_BASE_PATH=./`, and deploys `./dist` to GitHub Pages.
