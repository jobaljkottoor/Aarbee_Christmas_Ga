# Asset Collection & License Register

All assets are locally hosted under `public/assets/packs/` or generated procedurally in `src/game/pixelSprites.js` and `src/core/audioEngine.js`. No external hotlinks, paid assets, or copyrighted characters/music are used.

## 1. Downloaded Online CC0 Assets

| Asset / Pack | Original Source | Author | License | Local Path (`public/assets/packs/...`) | Usage in Game |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Pixel Platformer** (`tilemap_packed.png`, `tilemap-backgrounds_packed.png`) | https://kenney.nl/assets/pixel-platformer | Kenney | CC0 1.0 Universal | `kenney-pixel-platformer/` | Snowy ground tiles, winter trees, snowman, coins/stars, hearts, parallax snow hills |
| **Pixel Platformer: Industrial Expansion** (`tilemap_packed.png`) | https://kenney.nl/assets/pixel-platformer-industrial-expansion | Kenney | CC0 1.0 Universal | `kenney-pixel-platformer-industrial/` | Steel I-beams, columns, bracing, base plates, crane hooks, steel ladders, warning signs |
| **Christmas Village Asset Pack** (`christmas-lights.png`, `main-tree.png`, `small-tree.png`, `house1.png`, `house2.png`, `snowman1.png`, `sign-post.png`, `lamp-post.png`) | https://opengameart.org/content/christmas-village-asset-pack | HaywardMorihara | CC0 1.0 Universal | `oga-christmas-village/` | North Pole workshop, pine trees, festive Christmas lights, snowmen, signposts |
| **Music Jingles** (`jingles_NES03.ogg`, `jingles_NES06.ogg`, `jingles_NES10.ogg`, `jingles_NES13.ogg`) | https://kenney.nl/assets/music-jingles | Kenney | CC0 1.0 Universal | `kenney-music-jingles/` | Zone clear, arrival montage, and gift-opening victory jingles |
| **SFX: The Ultimate 2017 8-bit Mini Pack** (`Jump__001.ogg`, `Pickup__004.ogg`, `Powerup__002.ogg`, `Ouch__002.ogg`, `Menu__001.ogg`) | https://opengameart.org/content/sfx-the-ultimate-2017-8-bit-mini-pack | phoenix1291 | CC0 1.0 Universal | `oga-8bit-sfx/` | Jump, collectible pickup, power-up, hazard hit, UI click SFX |
| **Cheerful Christmas Time** (`christmass_0.mp3`) | https://opengameart.org/content/cheerful-christmas-time | Tarush Singhal | CC0 1.0 Universal | `oga-christmas-music/` | Festive background music option |
| **Jingle Bells** (`JingleBells_0.mp3`) | https://opengameart.org/content/jingle-bells | ChristmasSongs | CC0 1.0 Universal | `oga-christmas-music/` | Holiday theme / finale celebration music |

## 2. Asset Gaps & Compatible Free Alternatives

During online research on Kenney, OpenGameArt, and itch.io, the following specialized assets were not available in a matching CC0 16-bit side-scrolling pixel-art format:

1. **Animated Pixel-Art Santa Sprite Sheet (Idle, Concerned, 4-Frame Run, Jump, Slide, Cheering):**
   - *Evaluated Online Packs:* OpenGameArt `santa-sprite-sheet-8-bit` (16×16 minimal, lacks slide/jump/concerned poses), `santa-claus-no-animation` (static pose only), `santa-claus-free-sprites` (vector DragonBones art, incompatible with crisp pixel-art style), `santa-claus-2` (3D `.blend`/`.glb`, incompatible with 2D pixel art).
   - *Compatible Alternative Implemented:* Original bespoke 16-bit pixel-art Santa sprite frames (`src/game/pixelSprites.js`, CC0/MIT project-owned) drawn on integer pixel grids matching Kenney's 18px-tile visual scale with nearest-neighbor filtering.
2. **Domain-Specific Steel Detailing & Aarbee Montage Props:**
   - *Items:* Damaged wooden sleigh, new steel-framed sleigh, Aarbee engineers in hard hats, gusset plate / base plate / bolted connection educational diagrams, blueprint fragments, Aarbee HQ facade, and animated gift box.
   - *Compatible Alternative Implemented:* Original procedural pixel-art sprites in `src/game/pixelSprites.js` and crisp SVG/pixel schematics for the educational terminology cards.
3. **Web Audio Chiptune Fallback:**
   - *Implemented in `src/core/audioEngine.js` (MIT):* Synthesizes immediate zero-latency fallback SFX and holiday chiptune loops if audio decoding is blocked or muted.
