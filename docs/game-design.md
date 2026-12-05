# Game Design & Storyboard – Santa's Christmas Run

**Title:** Santa's Christmas Run – The Journey to Aarbee Structures  
**Genre:** 2D Side-Scrolling Pixel-Art Auto-Runner (Interactive Holiday Invitation Campaign)  
**Target Duration:** ~2–3 minutes  
**Tech Stack:** Phaser 3, Vite, Vanilla JS, Web Audio + CC0 Audio, Google Apps Script + Google Sheets, GitHub Pages  

---

## 1. Storyboard & 6-Scene Sequence

### Scene 1 – North Pole (Cinematic Intro)
- **Visuals:** Santa's workshop cottage, snowy pine trees, twinkling Christmas lights, a damaged wooden sleigh, a small overflowing toy factory, and Santa looking concerned.
- **Narrative Text:**
  > "Christmas is almost here! But Santa has a problem. His old sleigh is damaged, and his toy factory cannot keep up with the Christmas rush. He needs a stronger sleigh and a bigger factory. Then he hears about Aarbee Structures! A team that can turn steel into something extraordinary. Santa packs his bags. His journey to Aarbee begins!"
- **CTA:** **START JOURNEY** button (`Enter` key supported).

### Scene 2 – Snowy Forest (Runner Zone 1)
- **Environment:** Snow-covered landscape, pine trees, snowfall particles, ice platforms, festive string lights, parallax snowy hills.
- **Obstacles:** Snow pits (gaps), fallen logs/trees, rolling snowballs, ice blocks, low hanging icicles (slide under).
- **Collectibles:** Golden Stars (`+50 XP`), Christmas Gifts (`+100 XP`), Candy Canes (`+20 XP`), Blueprint Fragments (`+75 XP`).

### Scene 3 – The Steel World (Runner Zone 2)
- **Environment:** Transition into an industrial steel structure yard with I-beams, steel columns, structural frames, gusset plates, bolted connections, and steel platforms.
- **Obstacles:** Fallen steel beams, gusset plate stacks, overhead diagonal bracing members (slide under), steel plates, protruding bolt assemblies.
- **Educational Integration (Non-blocking HUD Pop-ups):** As Santa passes visual steel markers, a compact HUD info card slides in with the term name, pixel/SVG diagram, and simple explanation while gameplay keeps moving:
  1. `BEAM`
  2. `COLUMN`
  3. `GUSSET PLATE`
  4. `BOLTED CONNECTION`
  5. `BRACING`
  6. `GRATING`
  7. `LADDER`
  8. `BASE PLATE`

### Scene 4 – The Fabrication Yard (Runner Zone 3)
- **Environment:** Steel fabrication workshop with overhead cranes, fabricated steel members, grating platforms, steel ladders, welding sparks, and construction equipment.
- **Gameplay:** Avoid moving crane hooks and spark carts, leap across grating platforms, collect remaining blueprint fragments, and run toward the **Aarbee Structures** sign growing in the distance.

### Scene 5 – Arrival at Aarbee (Cinematic Assembly Montage)
- **Visuals:** Santa arrives at Aarbee Structures headquarters, greeted by Aarbee engineers in hard hats with festive decorations.
- **4-Step Animated Montage:**
  1. Constructing a new steel sleigh frame.
  2. Erecting a bigger steel toy factory.
  3. Assembling structural frames, bracing, and grating platforms.
  4. Unveiling the completed Christmas production facility.

### Scene 6 – The Christmas Gift (Finale & Invitation Reveal)
- **Visuals:** Completed steel-framed sleigh and bustling toy factory producing gifts.
- **Santa's Message:**
  > "Ho Ho Ho! Aarbee Structures, you have saved Christmas! My sleigh is ready, my toy factory is complete, and children around the world will receive their gifts. But I have one more gift for you! You are invited to celebrate Christmas with us!"
- **Gift Box Reveal:** An animated gift box opens with confetti and fanfare, presenting the player's run stats, unique `SANTA-XXXX-XXXX` unlock code, and direct access to the Aarbee Christmas Invitation Poster (`poster.html`).

---

## 2. Controls & Scoring
- **Desktop:** `Space` / `Up Arrow` = Jump (hold for higher jump), `Down Arrow` = Slide (or fast-fall), `P` / `Esc` = Pause, `Enter` = Start.
- **Mobile:** On-screen **SLIDE** and **JUMP** touch buttons.
- **XP Values:** Star `+50`, Gift `+100`, Steel Bolt `+25`, Blueprint `+75`, Special Collectible `+150`, Candy Cane `+20`, Term Discovery `+25`.
- **Leaderboard Ranking:** 1. Fastest valid completion time (`mm:ss.ms`), 2. Highest XP tie-breaker, 3. Earlier completion timestamp.
