import Phaser from 'phaser';
import { generatePixelTextures } from './pixelSprites.js';
import { audioEngine } from '../core/audioEngine.js';

const WORLD_WIDTH = 1280;
const WORLD_HEIGHT = 540;
const GROUND_Y = 508;

// Helper so 36x36 interactive objects sit flush on top of a 24px-tall platform centered at platY
const onPlat = (platY) => platY - 30;

const ENV_LAYOUTS = {
  workshop: {
    platforms: [
      { x: 64, w: 256, y: 376 }, // Left Workshop Loft
      { x: 420, w: 256, y: 336 }, // Center Drafting Mezzanine
      { x: 770, w: 256, y: 376 }, // Right Toy & Gift Deck
      { x: 1040, w: 192, y: 256 }, // High Secret Gift Alcove
    ],
    ladders: [
      { x: 342, topY: 364, botY: 496 },
      { x: 400, topY: 324, botY: 496 },
      { x: 750, topY: 364, botY: 496 },
      { x: 1020, topY: 244, botY: 376 },
    ],
    zones: {
      'Left Corner': { x: 110, y: onPlat(GROUND_Y) },
      'Left Floor': { x: 245, y: onPlat(GROUND_Y) },
      'Center Floor': { x: 600, y: onPlat(GROUND_Y) },
      'Right Floor': { x: 920, y: onPlat(GROUND_Y) },
      'Left Upper Ledge': { x: 192, y: onPlat(376) },
      'Upper Left Ledge': { x: 192, y: onPlat(376) },
      'Upper Mezzanine': { x: 548, y: onPlat(336) },
      'Center Platform': { x: 548, y: onPlat(336) },
      'Right Platform': { x: 898, y: onPlat(376) },
      'Secret Alcove': { x: 1136, y: onPlat(256) },
    },
    collectibles: [
      { x: 190, y: 334 },
      { x: 548, y: 294 },
      { x: 898, y: 334 },
      { x: 700, y: 468 },
      { x: 1136, y: 214 },
      { x: 430, y: 468 },
    ],
    hazards: [],
    powerups: [
      { type: 'speed', x: 375, y: 472 },
      { type: 'jump', x: 645, y: 300 },
    ],
    movingPlatforms: [],
    drones: [{ x: 540, y: 482, minX: 430, maxX: 740, speed: 75 }],
    fragmentPos: { x: 1165, y: onPlat(GROUND_Y) },
    secretLabelPos: { x: 1136, y: 196 },
  },

  yard: {
    platforms: [
      { x: 70, w: 256, y: 376 }, // Left Crane Deck
      { x: 440, w: 256, y: 268 }, // High Gantry Catwalk
      { x: 770, w: 256, y: 376 }, // Right Yard Platform
      { x: 1050, w: 192, y: 248 }, // Crane Tower Secret Alcove
    ],
    ladders: [
      { x: 348, topY: 364, botY: 496 },
      { x: 718, topY: 256, botY: 376 },
      { x: 750, topY: 364, botY: 496 },
      { x: 1032, topY: 236, botY: 376 },
    ],
    zones: {
      'Left Corner': { x: 110, y: onPlat(GROUND_Y) },
      'Left Floor': { x: 220, y: onPlat(GROUND_Y) },
      'Center Floor': { x: 590, y: onPlat(GROUND_Y) },
      'Right Floor': { x: 960, y: onPlat(GROUND_Y) },
      'Left Upper Ledge': { x: 198, y: onPlat(376) },
      'Upper Left Ledge': { x: 198, y: onPlat(376) },
      'Upper Crane Platform': { x: 568, y: onPlat(268) },
      'Center Platform': { x: 568, y: onPlat(268) },
      'Right Platform': { x: 898, y: onPlat(376) },
      'Secret Alcove': { x: 1146, y: onPlat(248) },
    },
    collectibles: [
      { x: 198, y: 334 },
      { x: 500, y: 226 },
      { x: 635, y: 226 },
      { x: 898, y: 334 },
      { x: 1146, y: 206 },
      { x: 310, y: 468 },
    ],
    hazards: [430, 820],
    powerups: [
      { type: 'shield', x: 145, y: 342 },
      { type: 'jump', x: 385, y: 472 },
    ],
    movingPlatforms: [{ x: 385, y: 320, minX: 335, maxX: 435, speed: 65, axis: 'x' }],
    drones: [
      { x: 580, y: 482, minX: 465, maxX: 785, speed: 105 },
      { x: 895, y: 350, minX: 785, maxX: 1010, speed: 95 },
    ],
    fragmentPos: { x: 1170, y: onPlat(GROUND_Y) },
    secretLabelPos: { x: 1146, y: 188 },
  },

  dungeon: {
    platforms: [
      { x: 64, w: 256, y: 368 }, // Left Catwalk
      { x: 455, w: 320, y: 304 }, // Center Gusset Bridge
      { x: 860, w: 256, y: 368 }, // Right Steel Arch
      { x: 1060, w: 192, y: 244 }, // Underground Blueprint Alcove
    ],
    ladders: [
      { x: 342, topY: 356, botY: 496 },
      { x: 434, topY: 292, botY: 496 },
      { x: 840, topY: 356, botY: 496 },
      { x: 1042, topY: 232, botY: 368 },
    ],
    zones: {
      'Left Floor': { x: 200, y: onPlat(GROUND_Y) },
      'Center Floor': { x: 615, y: onPlat(GROUND_Y) },
      'Right Floor': { x: 980, y: onPlat(GROUND_Y) },
      'Left Platform': { x: 140, y: onPlat(368) },
      'Left Upper Ledge': { x: 245, y: onPlat(368) },
      'Upper Left Ledge': { x: 245, y: onPlat(368) },
      'Center Platform': { x: 615, y: onPlat(304) },
      'Right Platform': { x: 960, y: onPlat(368) },
      'Secret Alcove': { x: 1156, y: onPlat(244) },
    },
    collectibles: [
      { x: 190, y: 326 },
      { x: 540, y: 262 },
      { x: 690, y: 262 },
      { x: 960, y: 326 },
      { x: 520, y: 468 },
      { x: 1156, y: 202 },
    ],
    hazards: [390],
    powerups: [
      { type: 'shield', x: 400, y: 472 },
      { type: 'speed', x: 615, y: 270 },
    ],
    movingPlatforms: [{ x: 820, y: 330, minY: 260, maxY: 420, speed: 65, axis: 'y' }],
    drones: [
      { x: 560, y: 482, minX: 425, maxX: 810, speed: 115 },
      { x: 615, y: 278, minX: 475, maxX: 755, speed: 95 },
    ],
    fragmentPos: { x: 1175, y: onPlat(GROUND_Y) },
    secretLabelPos: { x: 1156, y: 184 },
  },

  lab: {
    platforms: [
      { x: 70, w: 256, y: 368 }, // Left Server Deck
      { x: 470, w: 256, y: 268 }, // Center Holo-Gantry
      { x: 850, w: 256, y: 356 }, // Right Lab Deck
      { x: 1060, w: 192, y: 236 }, // High R&D Macro Alcove
    ],
    ladders: [
      { x: 348, topY: 356, botY: 496 },
      { x: 450, topY: 256, botY: 496 },
      { x: 830, topY: 344, botY: 496 },
      { x: 1042, topY: 224, botY: 356 },
    ],
    zones: {
      'Left Floor': { x: 190, y: onPlat(GROUND_Y) },
      'Center Floor': { x: 600, y: onPlat(GROUND_Y) },
      'Right Floor': { x: 970, y: onPlat(GROUND_Y) },
      'Left Upper Ledge': { x: 198, y: onPlat(368) },
      'Upper Left Ledge': { x: 198, y: onPlat(368) },
      'Upper Center': { x: 598, y: onPlat(268) },
      'Center Platform': { x: 598, y: onPlat(268) },
      'Right Lab Platform': { x: 978, y: onPlat(356) },
      'Right Platform': { x: 978, y: onPlat(356) },
      'Secret Alcove': { x: 1156, y: onPlat(236) },
    },
    collectibles: [
      { x: 198, y: 326 },
      { x: 598, y: 226 },
      { x: 978, y: 314 },
      { x: 700, y: 468 },
      { x: 1156, y: 194 },
      { x: 290, y: 468 },
    ],
    hazards: [405, 785],
    powerups: [
      { type: 'jump', x: 320, y: 472 },
      { type: 'shield', x: 598, y: 234 },
      { type: 'speed', x: 910, y: 322 },
    ],
    movingPlatforms: [{ x: 785, y: 305, minX: 735, maxX: 840, speed: 80, axis: 'x' }],
    drones: [
      { x: 580, y: 482, minX: 440, maxX: 750, speed: 135 },
      { x: 960, y: 330, minX: 865, maxX: 1090, speed: 115 },
    ],
    fragmentPos: { x: 1175, y: onPlat(GROUND_Y) },
    secretLabelPos: { x: 1156, y: 176 },
  },

  vault: {
    platforms: [
      { x: 90, w: 256, y: 376 }, // Left Golden Balcony
      { x: 480, w: 320, y: 304 }, // Center Master Blueprint Pedestal
      { x: 934, w: 256, y: 376 }, // Right Golden Balcony
    ],
    ladders: [
      { x: 368, topY: 364, botY: 496 },
      { x: 460, topY: 292, botY: 496 },
      { x: 820, topY: 292, botY: 496 },
      { x: 914, topY: 364, botY: 496 },
    ],
    zones: {
      'Left Vault Floor': { x: 220, y: onPlat(GROUND_Y) },
      'Left Floor': { x: 220, y: onPlat(GROUND_Y) },
      'Center Floor': { x: 640, y: onPlat(GROUND_Y) },
      'Right Floor': { x: 1020, y: onPlat(GROUND_Y) },
      'Left Upper Ledge': { x: 218, y: onPlat(376) },
      'Center Platform': { x: 570, y: onPlat(304) },
      'Right Platform': { x: 1062, y: onPlat(376) },
      'Right Alcove': { x: 1062, y: onPlat(376) },
      'Secret Alcove': { x: 1062, y: onPlat(376) },
    },
    collectibles: [
      { x: 218, y: 334 },
      { x: 560, y: 262 },
      { x: 720, y: 262 },
      { x: 1062, y: 334 },
    ],
    hazards: [],
    powerups: [
      { type: 'shield', x: 150, y: 342 },
      { type: 'jump', x: 310, y: 472 },
      { type: 'speed', x: 980, y: 342 },
    ],
    movingPlatforms: [
      { x: 415, y: 340, minY: 280, maxY: 440, speed: 75, axis: 'y' },
      { x: 865, y: 340, minY: 280, maxY: 440, speed: 75, axis: 'y' },
    ],
    drones: [
      { x: 640, y: 482, minX: 450, maxX: 830, speed: 150 },
      { x: 215, y: 350, minX: 110, maxX: 330, speed: 110 },
    ],
    fragmentPos: { x: 640, y: onPlat(304) }, // Right atop the Master Vault Pedestal!
    secretLabelPos: null,
  },
};

export class LevelScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LevelScene' });
    this.touchState = { left: false, right: false, up: false, down: false, jump: false };
    this.isModalPaused = false;
    this.nearestInteractive = null;
    this.levelStartTime = 0;
  }

  init(data) {
    this.ctxData = data || {};
    this.isModalPaused = false;
    this.nearestInteractive = null;
  }

  create() {
    if (!this.ctxData?.level) return;
    try {
      this.buildSceneContents();
    } catch (err) {
      console.error('LevelScene error:', err);
      this.add
        .text(480, 270, `Scene Error: ${err?.message || err}`, {
          fontFamily: 'monospace',
          fontSize: '15px',
          color: '#ff7680',
          wordWrap: { width: 880 },
          align: 'center',
        })
        .setOrigin(0.5);
    }
  }

  buildSceneContents() {
    const { level, player, content, callbacks } = this.ctxData;
    this.levelData = level;
    this.playerProfile = player;
    this.contentData = content;
    this.callbacks = callbacks || {};
    this.levelStartTime = Date.now();
    this.collectedCount = 0;
    this.jumpsUsed = 0;
    this.invulnUntil = 0;
    this.powerState = { jumpUntil: 0, speedUntil: 0, hasShield: false };
    this.movingPlats = [];
    this.drones = [];
    this.envId = ENV_LAYOUTS[level.environment] ? level.environment : 'workshop';
    this.layout = ENV_LAYOUTS[this.envId];

    generatePixelTextures(this, content.assets || []);

    // World & Camera
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    this.drawEnvironmentBackdrop(this.envId);

    // Platforms & Ladders
    this.platforms = this.physics.add.staticGroup();
    this.ladders = [];
    this.buildLevelLayout(this.envId);

    // Moving Platforms
    this.spawnMovingPlatforms(this.layout.movingPlatforms || []);

    // Player Sprite & Safety Shield Ring
    const charKey = `player_${player?.characterId || 'holly'}`;
    const texKey = this.textures.exists(charKey) ? charKey : 'player_holly';
    this.playerSprite = this.physics.add.sprite(70, 440, texKey).setDepth(5);
    this.playerSprite.setCollideWorldBounds(true);
    this.playerSprite.setBounce(0.03);
    this.playerSprite.body.setSize(22, 34).setOffset(5, 5);
    this.physics.add.collider(this.playerSprite, this.platforms);
    this.movingPlats.forEach((mp) => {
      this.physics.add.collider(this.playerSprite, mp.sprite);
    });

    this.shieldAura = this.add.circle(70, 440, 24, 0x38bdf8, 0.16).setDepth(4).setVisible(false);
    this.shieldAura.setStrokeStyle(2, 0x38bdf8, 0.9);

    this.cameras.main.startFollow(this.playerSprite, true, 0.12, 0.12);

    // Interactive Items (Puzzles, Easter Eggs, Fragment)
    this.interactives = [];
    this.zoneUsage = {};
    this.spawnLevelInteractives();
    this.spawnCollectibles(Number(level.collectiblesTarget || 4));
    this.spawnPowerups(this.layout.powerups || []);

    if (level.hasHazards && this.layout.hazards.length) {
      this.spawnHazards(this.layout.hazards);
    }
    if ((this.layout.drones || []).length) {
      this.spawnDrones(this.layout.drones);
    }

    if (!content.settings?.reducedAnimation) {
      this.createAmbientParticles(this.envId);
    }

    // Input
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys(
      {
        a: Phaser.Input.Keyboard.KeyCodes.A,
        d: Phaser.Input.Keyboard.KeyCodes.D,
        w: Phaser.Input.Keyboard.KeyCodes.W,
        s: Phaser.Input.Keyboard.KeyCodes.S,
        e: Phaser.Input.Keyboard.KeyCodes.E,
        space: Phaser.Input.Keyboard.KeyCodes.SPACE,
        esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      },
      false
    );
    this.input.keyboard.disableGlobalCapture?.();

    this.input.keyboard.on('keydown-E', () => {
      if (!this.isModalPaused) this.triggerNearestInteraction();
    });

    this.input.keyboard.on('keydown-ESC', () => {
      if (!this.isModalPaused && this.callbacks.onPauseRequested) {
        this.callbacks.onPauseRequested();
      }
    });

    this.updateFragmentState();
    this.notifyHud();
  }

  setTouchState(partial) {
    this.touchState = { ...this.touchState, ...partial };
  }

  setPausedState(paused) {
    this.isModalPaused = paused;
    if (this.input?.keyboard) {
      this.input.keyboard.enabled = !paused;
      if (this.input.keyboard.manager) {
        this.input.keyboard.manager.enabled = !paused;
      }
      if (paused) {
        this.input.keyboard.resetKeys?.();
      }
    }
    if (paused && this.playerSprite?.body) {
      this.playerSprite.setVelocity(0, 0);
    }
    this.physics.world.isPaused = paused;
  }

  drawEnvironmentBackdrop(env) {
    const g = this.add.graphics().setDepth(0);
    const bgColors = {
      workshop: [0x131d38, 0x261a36],
      yard: [0x07142b, 0x152c4e],
      dungeon: [0x0e131f, 0x1b2336],
      lab: [0x061726, 0x0d2b47],
      vault: [0x1c112b, 0x331c3d],
    };
    const [topC, botC] = bgColors[env] || bgColors.workshop;
    g.fillGradientStyle(topC, topC, botC, botC, 1);
    g.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Subtle structural blueprint grid
    g.lineStyle(1, 0x3b82f6, env === 'lab' ? 0.16 : 0.07);
    for (let x = 0; x < WORLD_WIDTH; x += 40) {
      g.lineBetween(x, 0, x, WORLD_HEIGHT);
    }
    for (let y = 0; y < WORLD_HEIGHT; y += 40) {
      g.lineBetween(0, y, WORLD_WIDTH, y);
    }

    if (env === 'workshop') {
      // Warm timber dado wall & roof steel trusses
      g.fillStyle(0x2d1d18, 0.55);
      g.fillRect(0, 420, WORLD_WIDTH, 88);
      g.lineStyle(3, 0x78350f, 0.8);
      g.lineBetween(0, 420, WORLD_WIDTH, 420);

      // Steel roof trusses
      g.lineStyle(3, 0x64748b, 0.55);
      for (let x = 20; x < WORLD_WIDTH; x += 160) {
        g.strokeRect(x, 18, 144, 40);
        g.lineBetween(x, 18, x + 72, 58);
        g.lineBetween(x + 72, 58, x + 144, 18);
      }

      // Festive string lights under trusses
      const bulbColors = [0xff4757, 0x2ed573, 0xf5c542, 0x70a1ff];
      for (let x = 35, i = 0; x < WORLD_WIDTH; x += 48, i++) {
        g.fillStyle(bulbColors[i % 4], 0.9);
        g.fillCircle(x, 66 + (i % 2) * 5, 4);
      }

      // Cozy snowy arched workshop windows
      for (let x = 130; x < WORLD_WIDTH; x += 320) {
        g.fillStyle(0x0b162c, 0.9);
        g.fillRect(x, 105, 86, 105);
        g.fillStyle(0xfef08a, 0.16);
        g.fillRect(x + 6, 111, 74, 93);
        g.lineStyle(3, 0x92400e, 0.9);
        g.strokeRect(x, 105, 86, 105);
        g.lineBetween(x + 43, 105, x + 43, 210);
        g.lineBetween(x, 155, x + 86, 155);
      }

      // Decorative workshop Christmas tree in background
      this.add.image(715, 478, 'obj_christmas_tree').setScale(1.6).setAlpha(0.7).setDepth(1);
    } else if (env === 'yard') {
      // Starry Arctic night & crescent moon
      g.fillStyle(0xfef9c3, 0.9);
      g.fillCircle(1040, 88, 28);
      g.fillStyle(0x09162e, 1);
      g.fillCircle(1052, 82, 24);
      for (let i = 0; i < 40; i++) {
        g.fillStyle(0xffffff, 0.65);
        g.fillRect((i * 197) % WORLD_WIDTH, 18 + ((i * 89) % 170), 2, 2);
      }
      // Snow mountains
      g.fillStyle(0x1e3a5f, 0.72);
      g.fillTriangle(40, 496, 260, 210, 480, 496);
      g.fillTriangle(380, 496, 650, 165, 920, 496);
      g.fillTriangle(780, 496, 1040, 220, 1280, 496);
      // Snow caps
      g.fillStyle(0xe2e8f0, 0.65);
      g.fillTriangle(260, 210, 210, 275, 310, 275);
      g.fillTriangle(650, 165, 595, 235, 705, 235);
      // Overhead steel gantry crane girder
      g.fillStyle(0xd97706, 0.8);
      g.fillRect(70, 52, 1140, 24);
      g.fillStyle(0x475569, 0.85);
      g.fillRect(120, 52, 20, 444);
      g.fillRect(1140, 52, 20, 444);
    } else if (env === 'dungeon') {
      // Underground stone arches, riveted steel columns & warm torches
      for (let x = 70; x < WORLD_WIDTH; x += 260) {
        g.fillStyle(0x1e293b, 0.88);
        g.fillRect(x, 30, 34, 466);
        g.fillStyle(0x334155, 0.9);
        g.fillRect(x - 10, 30, 54, 18);
        // Torch sconce
        g.fillStyle(0x78350f, 1);
        g.fillRect(x + 44, 175, 8, 18);
        g.fillStyle(0xf59e0b, 0.85);
        g.fillCircle(x + 48, 168, 9);
        g.fillStyle(0xfef08a, 0.9);
        g.fillCircle(x + 48, 168, 4);
      }
      // Blueprint wall murals
      g.lineStyle(2, 0x38bdf8, 0.35);
      g.strokeRect(520, 100, 180, 100);
      g.lineBetween(535, 175, 685, 125);
      g.lineBetween(535, 125, 685, 175);
    } else if (env === 'lab') {
      // Server cabinets, cyan holo blueprint sleigh & blinking status LEDs
      for (let x = 100; x < WORLD_WIDTH; x += 290) {
        g.fillStyle(0x0f172a, 0.95);
        g.fillRect(x, 120, 68, 170);
        g.lineStyle(2, 0x0284c7, 0.65);
        g.strokeRect(x, 120, 68, 170);
        g.fillStyle(0x38bdf8, 0.55);
        g.fillRect(x + 10, 136, 48, 12);
        g.fillStyle(0x22c55e, 0.75);
        g.fillRect(x + 12, 162, 12, 6);
        g.fillStyle(0xf5c542, 0.75);
        g.fillRect(x + 30, 162, 12, 6);
      }
      // Central Holographic Blueprint Display
      g.fillStyle(0x082f49, 0.55);
      g.fillRect(490, 72, 240, 118);
      g.lineStyle(2, 0x38bdf8, 0.75);
      g.strokeRect(490, 72, 240, 118);
      this.add
        .text(610, 130, 'R&D HOLO-MODEL\nCHECK: ACTIVE', {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#7dd3fc',
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(1);
    } else if (env === 'vault') {
      // Golden Christmas Vault pillars, royal arch & master blueprint seal
      for (let x = 80; x < WORLD_WIDTH; x += 270) {
        g.fillStyle(0x78350f, 0.75);
        g.fillRect(x, 40, 32, 456);
        g.fillStyle(0xf5c542, 0.6);
        g.fillRect(x - 6, 40, 44, 14);
      }
      g.lineStyle(5, 0xf5c542, 0.45);
      g.strokeCircle(640, 175, 108);
      g.lineStyle(2, 0xfef08a, 0.4);
      g.strokeCircle(640, 175, 84);
      g.fillStyle(0xf5c542, 0.08);
      g.fillCircle(640, 175, 108);
    }
  }

  addPlatformStrip(xStart, width, y, theme, isOneWay = true) {
    const tex = `plat_${theme}`;
    const count = Math.ceil(width / 64);
    for (let i = 0; i < count; i++) {
      const tile = this.platforms.create(xStart + i * 64 + 32, y, tex).setDepth(2);
      tile.refreshBody();
      if (isOneWay && tile.body) {
        // One-way platform: solid on top, passable when climbing ladder or jumping up from below!
        tile.body.checkCollision.down = false;
        tile.body.checkCollision.left = false;
        tile.body.checkCollision.right = false;
      }
    }
  }

  addLadder(x, topY, botY) {
    for (let y = topY; y < botY; y += 32) {
      this.add.image(x, y + 16, 'ladder_tile').setDepth(2);
    }
    // Extend climbable hitbox slightly above topY so player steps smoothly onto the platform top
    this.ladders.push(new Phaser.Geom.Rectangle(x - 20, topY - 26, 40, botY - topY + 34));
  }

  buildLevelLayout(env) {
    // Solid ground floor
    this.addPlatformStrip(0, WORLD_WIDTH, GROUND_Y, env, false);

    // Environment-specific one-way platforms & edge ladders
    for (const p of this.layout.platforms) {
      this.addPlatformStrip(p.x, p.w, p.y, env, true);
    }
    for (const l of this.layout.ladders) {
      this.addLadder(l.x, l.topY, l.botY);
    }

    if (this.layout.secretLabelPos) {
      this.add
        .text(this.layout.secretLabelPos.x, this.layout.secretLabelPos.y, '★ SECRET ALCOVE', {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#f5c542',
          backgroundColor: '#081224',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(2);
    }
  }

  allocatePosition(zoneName) {
    const base =
      this.layout.zones[zoneName] ||
      this.layout.zones['Center Floor'] || { x: 640, y: onPlat(GROUND_Y) };
    const count = this.zoneUsage[zoneName] || 0;
    this.zoneUsage[zoneName] = count + 1;
    // Generous 96px horizontal offset so badges never overlap
    const offset = count === 0 ? 0 : (count % 2 === 1 ? 1 : -1) * Math.ceil(count / 2) * 96;
    return {
      x: Phaser.Math.Clamp(base.x + offset, 65, WORLD_WIDTH - 65),
      y: base.y,
    };
  }

  spawnLevelInteractives() {
    const lvlId = this.levelData.id;
    const puzzles = (this.contentData.puzzles || []).filter((p) => p.active && p.levelId === lvlId);
    const eggs = (this.contentData.easterEggs || []).filter((e) => e.active && e.levelId === lvlId);

    // Spawn Puzzle Stations
    puzzles.forEach((puz) => {
      const pos = this.allocatePosition(puz.zone || 'Center Floor');
      const spriteKey = `obj_${puz.objectType || 'terminal'}`;
      const sprite = this.add
        .sprite(pos.x, pos.y, this.textures.exists(spriteKey) ? spriteKey : 'obj_terminal')
        .setDepth(3);

      const solved = this.playerProfile.progress.solvedPuzzles.includes(puz.id);
      const badge = this.add
        .text(pos.x, pos.y - 30, solved ? '✓ SOLVED' : puz.isGatekeeper ? '★ MAIN PUZZLE' : '? PUZZLE', {
          fontFamily: 'monospace',
          fontSize: '11px',
          backgroundColor: '#081224',
          color: solved ? '#6ef0a5' : '#f5c542',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(4);

      this.interactives.push({
        kind: 'puzzle',
        data: puz,
        sprite,
        badge,
        x: pos.x,
        y: pos.y,
      });
    });

    // Spawn Easter Eggs
    eggs.forEach((egg) => {
      const pos = this.allocatePosition(egg.zone || 'Left Upper Ledge');
      const spriteKey = `obj_${egg.hiddenObject || 'gift_box'}`;
      const sprite = this.add
        .sprite(pos.x, pos.y, this.textures.exists(spriteKey) ? spriteKey : 'obj_gift_box')
        .setDepth(3);

      const found = this.playerProfile.progress.discoveredEggs.includes(egg.id);
      const labelColor =
        egg.category === 'progression' ? '#38bdf8' : egg.category === 'developer' ? '#c084fc' : '#f5c542';
      const badge = this.add
        .text(
          pos.x,
          pos.y - 30,
          found ? '✓ FOUND' : egg.category === 'progression' ? '🔑 CLUE' : '🥚 SECRET',
          {
            fontFamily: 'monospace',
            fontSize: '11px',
            backgroundColor: '#081224',
            color: found ? '#6ef0a5' : labelColor,
            padding: { x: 5, y: 2 },
          }
        )
        .setOrigin(0.5)
        .setDepth(4);

      this.interactives.push({
        kind: 'egg',
        data: egg,
        sprite,
        badge,
        x: pos.x,
        y: pos.y,
      });
    });

    // Spawn Blueprint Fragment Exit Pedestal
    const fragPos = this.layout.fragmentPos || { x: 1165, y: onPlat(GROUND_Y) };
    this.fragmentSprite = this.add.sprite(fragPos.x, fragPos.y, 'blueprint_fragment').setDepth(4);
    this.fragmentBadge = this.add
      .text(fragPos.x, fragPos.y - 32, 'BLUEPRINT FRAGMENT', {
        fontFamily: 'monospace',
        fontSize: '11px',
        backgroundColor: '#081224',
        color: '#f5c542',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(5);

    this.tweens.add({
      targets: this.fragmentSprite,
      y: fragPos.y - 7,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.interactives.push({
      kind: 'fragment',
      data: { id: `frag-${lvlId}`, name: this.levelData.fragmentName },
      sprite: this.fragmentSprite,
      badge: this.fragmentBadge,
      x: fragPos.x,
      y: fragPos.y,
    });
  }

  spawnCollectibles(count) {
    this.collectibleGroup = this.physics.add.group({ allowGravity: false });
    const spots = this.layout.collectibles || [];
    for (let i = 0; i < Math.min(count, spots.length); i++) {
      const s = spots[i];
      const item = this.collectibleGroup.create(s.x, s.y, 'collectible_steel').setDepth(3);
      this.tweens.add({
        targets: item,
        y: s.y - 6,
        duration: 750 + i * 80,
        yoyo: true,
        repeat: -1,
      });
    }

    const targetCount = Math.min(count, spots.length);
    this.physics.add.overlap(this.playerSprite, this.collectibleGroup, (_player, item) => {
      item.destroy();
      this.collectedCount += 1;
      audioEngine.playSfx('collect');
      let bonus = 25;
      let msg = 'Steel component collected! +25 XP';
      if (targetCount > 0 && this.collectedCount === targetCount) {
        bonus += 100;
        msg = 'All steel components collected! +125 XP Collector Bonus!';
        audioEngine.playSfx('powerup');
      }
      this.playerProfile.progress.score += bonus;
      this.notifyHud();
      if (this.callbacks.onScoreDelta) {
        this.callbacks.onScoreDelta(bonus, msg);
      }
    });
  }

  spawnMovingPlatforms(configs) {
    configs.forEach((cfg) => {
      const sp = this.physics.add.image(cfg.x, cfg.y, 'plat_moving').setDepth(2);
      sp.body.setAllowGravity(false);
      sp.body.setImmovable(true);
      sp.body.checkCollision.down = false;
      sp.body.checkCollision.left = false;
      sp.body.checkCollision.right = false;
      this.movingPlats.push({
        sprite: sp,
        axis: cfg.axis || 'x',
        min: cfg.axis === 'y' ? cfg.minY : cfg.minX,
        max: cfg.axis === 'y' ? cfg.maxY : cfg.maxX,
        speed: cfg.speed || 70,
        dir: 1,
        prevX: cfg.x,
        prevY: cfg.y,
      });
    });
  }

  spawnPowerups(items) {
    this.powerupGroup = this.physics.add.group({ allowGravity: false });
    const labels = {
      jump: '🪽 2x JUMP',
      speed: '⚡ TURBO',
      shield: '🛡️ SHIELD',
    };

    items.forEach((p, idx) => {
      const sprite = this.powerupGroup.create(p.x, p.y, `power_${p.type}`).setDepth(4);
      sprite.setData('powerType', p.type);
      const tag = this.add
        .text(p.x, p.y - 22, labels[p.type] || 'POWERUP', {
          fontFamily: 'monospace',
          fontSize: '10px',
          backgroundColor: '#081224',
          color: '#38bdf8',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(4);
      sprite.setData('tag', tag);

      this.tweens.add({
        targets: [sprite, tag],
        y: `-=6`,
        duration: 850 + idx * 90,
        yoyo: true,
        repeat: -1,
      });
    });

    this.physics.add.overlap(this.playerSprite, this.powerupGroup, (_player, item) => {
      const pType = item.getData('powerType');
      const tag = item.getData('tag');
      if (tag) tag.destroy();
      item.destroy();

      const now = Date.now();
      audioEngine.playSfx('powerup');

      if (pType === 'jump') {
        this.powerState.jumpUntil = now + 22000;
        this.callbacks.onToast?.('🪽 Rocket Boots active (22s)! Press Space mid-air to Double Jump!');
      } else if (pType === 'speed') {
        this.powerState.speedUntil = now + 18000;
        this.callbacks.onToast?.('⚡ North Pole Turbo Cocoa active (18s)! Super Speed!');
      } else if (pType === 'shield') {
        this.powerState.hasShield = true;
        this.callbacks.onToast?.('🛡️ Hard-Hat Safety Shield equipped! Blocks 1 hazard hit!');
      }
      this.notifyHud();
    });
  }

  spawnHazards(spots) {
    this.hazardsGroup = this.physics.add.staticGroup();
    spots.forEach((x) => {
      const hz = this.hazardsGroup.create(x, GROUND_Y - 22, 'hazard_spark').setDepth(3);
      hz.refreshBody();
    });

    this.physics.add.overlap(this.playerSprite, this.hazardsGroup, () => {
      this.handleHazardHit('Zapped by an icy floor spark!');
    });
  }

  spawnDrones(configs) {
    this.droneGroup = this.physics.add.group({ allowGravity: false });
    configs.forEach((cfg) => {
      const sp = this.droneGroup.create(cfg.x, cfg.y, 'hazard_drone').setDepth(4);
      sp.body.setSize(22, 18).setOffset(3, 3);
      this.drones.push({
        sprite: sp,
        minX: cfg.minX,
        maxX: cfg.maxX,
        speed: cfg.speed || 100,
        dir: 1,
      });
    });

    this.physics.add.overlap(this.playerSprite, this.droneGroup, () => {
      this.handleHazardHit('Hit by a patrolling arc drone!');
    });
  }

  handleHazardHit(reason) {
    const now = Date.now();
    if (now < this.invulnUntil) return;

    if (this.powerState.hasShield) {
      this.powerState.hasShield = false;
      this.invulnUntil = now + 2200;
      audioEngine.playSfx('shieldBreak');
      this.cameras.main.flash(180, 56, 189, 248);
      this.callbacks.onToast?.('🛡️ Safety Shield absorbed the hit! (2s protection)');
      this.notifyHud();
      return;
    }

    this.invulnUntil = now + 1800;
    audioEngine.playSfx('error');
    this.playerSprite.setPosition(70, 440);
    this.playerSprite.setVelocity(0, 0);
    this.cameras.main.shake(150, 0.007);
    this.callbacks.onToast?.(`${reason} Safe respawn — unlimited retries!`);
  }

  createAmbientParticles(env) {
    const color = env === 'vault' ? 0xf5c542 : env === 'lab' ? 0x38bdf8 : 0xf4f7fb;
    this.snowParticles = [];
    for (let i = 0; i < 38; i++) {
      const dot = this.add
        .rectangle(
          Phaser.Math.Between(0, WORLD_WIDTH),
          Phaser.Math.Between(0, WORLD_HEIGHT),
          3,
          3,
          color,
          0.55
        )
        .setDepth(2);
      this.snowParticles.push({ dot, speed: Phaser.Math.FloatBetween(18, 46) });
    }
  }

  isLevelGateSatisfied() {
    const lvlId = this.levelData.id;
    const gatePuzzles = (this.contentData.puzzles || []).filter(
      (p) => p.active && p.levelId === lvlId && p.isGatekeeper
    );
    return gatePuzzles.every((p) => this.playerProfile.progress.solvedPuzzles.includes(p.id));
  }

  updateFragmentState() {
    if (!this.fragmentSprite || !this.fragmentBadge) return;
    const unlocked = this.isLevelGateSatisfied();
    this.fragmentSprite.setAlpha(unlocked ? 1 : 0.42);
    this.fragmentBadge.setText(
      unlocked ? '★ COLLECT FRAGMENT [E]' : '🔒 SOLVE MAIN PUZZLE FIRST'
    );
    this.fragmentBadge.setColor(unlocked ? '#6ef0a5' : '#fbbf24');
  }

  refreshInteractiveBadges() {
    this.interactives.forEach((item) => {
      if (item.kind === 'puzzle') {
        const solved = this.playerProfile.progress.solvedPuzzles.includes(item.data.id);
        item.badge.setText(solved ? '✓ SOLVED' : item.data.isGatekeeper ? '★ MAIN PUZZLE' : '? PUZZLE');
        item.badge.setColor(solved ? '#6ef0a5' : '#f5c542');
      } else if (item.kind === 'egg') {
        const found = this.playerProfile.progress.discoveredEggs.includes(item.data.id);
        if (found) {
          item.badge.setText('✓ FOUND');
          item.badge.setColor('#6ef0a5');
        }
      }
    });
    this.updateFragmentState();
    this.notifyHud();
  }

  notifyHud() {
    if (this.callbacks.onHudUpdate) {
      const now = Date.now();
      const activePowers = [];
      if (this.powerState?.hasShield) activePowers.push('🛡️ Shield');
      if (this.powerState?.jumpUntil > now) {
        activePowers.push(`🪽 2x Jump ${Math.ceil((this.powerState.jumpUntil - now) / 1000)}s`);
      }
      if (this.powerState?.speedUntil > now) {
        activePowers.push(`⚡ Turbo ${Math.ceil((this.powerState.speedUntil - now) / 1000)}s`);
      }

      this.callbacks.onHudUpdate({
        collectedCount: this.collectedCount,
        collectiblesTarget: Number(this.levelData.collectiblesTarget || 4),
        elapsedSeconds: Math.floor((now - this.levelStartTime) / 1000),
        activePowers,
      });
    }
  }

  triggerNearestInteraction() {
    if (!this.nearestInteractive) return;
    audioEngine.playSfx('interact');
    const item = this.nearestInteractive;
    if (item.kind === 'puzzle' && this.callbacks.onOpenPuzzle) {
      this.callbacks.onOpenPuzzle(item.data);
    } else if (item.kind === 'egg' && this.callbacks.onOpenEgg) {
      this.callbacks.onOpenEgg(item.data);
    } else if (item.kind === 'fragment') {
      if (!this.isLevelGateSatisfied()) {
        audioEngine.playSfx('error');
        if (this.callbacks.onToast) {
          this.callbacks.onToast(
            'Solve the ★ MAIN PUZZLE in this level first to unlock the Blueprint Fragment!'
          );
        }
        return;
      }
      const elapsedSeconds = Math.floor((Date.now() - this.levelStartTime) / 1000);
      if (this.callbacks.onCollectFragment) {
        this.callbacks.onCollectFragment(this.levelData, elapsedSeconds);
      }
    }
  }

  update(_time, delta) {
    if (this.isModalPaused || !this.playerSprite?.body) return;

    const dt = delta / 1000;
    const now = Date.now();

    if (this.snowParticles) {
      for (const p of this.snowParticles) {
        p.dot.y += p.speed * dt;
        if (p.dot.y > WORLD_HEIGHT) {
          p.dot.y = -4;
          p.dot.x = Phaser.Math.Between(0, WORLD_WIDTH);
        }
      }
    }

    // Update Moving Platforms and carry player smoothly when standing on top
    for (const mp of this.movingPlats) {
      mp.prevX = mp.sprite.x;
      mp.prevY = mp.sprite.y;
      if (mp.axis === 'x') {
        mp.sprite.x += mp.speed * mp.dir * dt;
        if (mp.sprite.x >= mp.max) {
          mp.sprite.x = mp.max;
          mp.dir = -1;
        } else if (mp.sprite.x <= mp.min) {
          mp.sprite.x = mp.min;
          mp.dir = 1;
        }
      } else {
        mp.sprite.y += mp.speed * mp.dir * dt;
        if (mp.sprite.y >= mp.max) {
          mp.sprite.y = mp.max;
          mp.dir = -1;
        } else if (mp.sprite.y <= mp.min) {
          mp.sprite.y = mp.min;
          mp.dir = 1;
        }
      }
      mp.sprite.body.updateFromGameObject();

      // Carry player if resting on top of this moving platform
      const pb = this.playerSprite.body;
      const mb = mp.sprite.body;
      const onThisPlat =
        (pb.blocked.down || pb.touching.down) &&
        Math.abs(pb.bottom - mb.top) <= 8 &&
        pb.right > mb.left &&
        pb.left < mb.right;
      if (onThisPlat) {
        this.playerSprite.x += mp.sprite.x - mp.prevX;
        this.playerSprite.y += mp.sprite.y - mp.prevY;
      }
    }

    // Update Patrolling Spark / Security Drones
    for (const d of this.drones) {
      d.sprite.x += d.speed * d.dir * dt;
      if (d.sprite.x >= d.maxX) {
        d.sprite.x = d.maxX;
        d.dir = -1;
        d.sprite.setFlipX(true);
      } else if (d.sprite.x <= d.minX) {
        d.sprite.x = d.minX;
        d.dir = 1;
        d.sprite.setFlipX(false);
      }
    }

    const moveLeft = this.cursors.left.isDown || this.keys.a.isDown || this.touchState.left;
    const moveRight = this.cursors.right.isDown || this.keys.d.isDown || this.touchState.right;
    const moveUp = this.cursors.up.isDown || this.keys.w.isDown || this.touchState.up;
    const moveDown = this.cursors.down.isDown || this.keys.s.isDown || this.touchState.down;
    const spaceJump = Phaser.Input.Keyboard.JustDown(this.keys.space) || this.touchState.jump;
    const upJump =
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w);

    const hasTurbo = this.powerState.speedUntil > now;
    const hasDoubleJump = this.powerState.jumpUntil > now;
    const speed = hasTurbo ? 365 : 250;

    if (moveLeft) {
      this.playerSprite.setVelocityX(-speed);
      this.playerSprite.setFlipX(true);
    } else if (moveRight) {
      this.playerSprite.setVelocityX(speed);
      this.playerSprite.setFlipX(false);
    } else {
      this.playerSprite.setVelocityX(0);
    }

    // Visual feedback for Turbo & Invulnerability
    if (now < this.invulnUntil) {
      this.playerSprite.setAlpha(Math.floor(now / 90) % 2 === 0 ? 0.4 : 1);
    } else {
      this.playerSprite.setAlpha(1);
    }
    this.playerSprite.setTint(hasTurbo ? 0xfef08a : 0xffffff);

    if (this.shieldAura) {
      this.shieldAura.setVisible(this.powerState.hasShield);
      if (this.powerState.hasShield) {
        this.shieldAura.setPosition(this.playerSprite.x, this.playerSprite.y);
      }
    }

    const pRect = this.playerSprite.getBounds();
    const onLadder = this.ladders.some((r) => Phaser.Geom.Rectangle.Overlaps(r, pRect));
    const onGround = this.playerSprite.body.blocked.down || this.playerSprite.body.touching.down;

    if (onGround || onLadder) {
      this.jumpsUsed = 0;
    }

    const maxJumps = hasDoubleJump ? 2 : 1;
    const jumpPower = hasDoubleJump ? -495 : -465;

    if (onLadder) {
      if (spaceJump) {
        this.playerSprite.body.allowGravity = true;
        this.playerSprite.setVelocityY(jumpPower);
        this.jumpsUsed = 1;
        audioEngine.playSfx('jump');
        this.touchState.jump = false;
      } else if (moveUp) {
        this.playerSprite.body.allowGravity = false;
        this.playerSprite.setVelocityY(-210);
      } else if (moveDown) {
        this.playerSprite.body.allowGravity = false;
        this.playerSprite.setVelocityY(210);
      } else if (!onGround) {
        this.playerSprite.body.allowGravity = false;
        this.playerSprite.setVelocityY(0);
      } else {
        this.playerSprite.body.allowGravity = true;
      }
    } else {
      this.playerSprite.body.allowGravity = true;
      if ((spaceJump || upJump) && this.jumpsUsed < maxJumps) {
        this.playerSprite.setVelocityY(jumpPower);
        this.jumpsUsed += 1;
        audioEngine.playSfx(this.jumpsUsed === 2 ? 'powerup' : 'jump');
        this.touchState.jump = false;
      }
    }

    // Nearest Interactive Detection
    let closest = null;
    let bestDist = 72;
    for (const item of this.interactives) {
      const dist = Phaser.Math.Distance.Between(
        this.playerSprite.x,
        this.playerSprite.y,
        item.x,
        item.y
      );
      if (dist < bestDist) {
        bestDist = dist;
        closest = item;
      }
    }

    if (closest !== this.nearestInteractive) {
      this.nearestInteractive = closest;
      if (this.callbacks.onNearestChanged) {
        this.callbacks.onNearestChanged(closest);
      }
    }
  }
}
