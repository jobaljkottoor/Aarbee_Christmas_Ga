import Phaser from 'phaser';
import { generatePixelTextures } from './pixelSprites.js';
import { audioEngine } from '../core/audioEngine.js';

const WORLD_WIDTH = 1280;
const WORLD_HEIGHT = 540;
const GROUND_Y = 508;

// 44x44 object sits flush on top of 26px platform centered at platY (top = platY - 13, obj half = 22 -> platY - 35)
const onPlat = (platY) => platY - 35;

const ENV_LAYOUTS = {
  workshop: {
    platforms: [
      { x: 64, w: 256, y: 376 }, // Left Workshop Loft
      { x: 420, w: 256, y: 336 }, // Center Drafting Mezzanine
      { x: 770, w: 256, y: 376 }, // Right Toy & Gift Deck
      { x: 1040, w: 192, y: 256 }, // High Secret Gift Alcove
    ],
    ladders: [
      { x: 344, topY: 363, botY: 495 },
      { x: 400, topY: 323, botY: 495 },
      { x: 748, topY: 363, botY: 495 },
      { x: 1018, topY: 243, botY: 376 },
    ],
    springs: [{ x: 695, y: 484 }],
    checkpoint: { x: 730, y: 468 },
    zones: {
      'Left Corner': { x: 115, y: onPlat(GROUND_Y) },
      'Left Floor': { x: 255, y: onPlat(GROUND_Y) },
      'Center Floor': { x: 560, y: onPlat(GROUND_Y) },
      'Right Floor': { x: 925, y: onPlat(GROUND_Y) },
      'Left Upper Ledge': { x: 192, y: onPlat(376) },
      'Upper Left Ledge': { x: 192, y: onPlat(376) },
      'Upper Mezzanine': { x: 548, y: onPlat(336) },
      'Center Platform': { x: 548, y: onPlat(336) },
      'Right Platform': { x: 898, y: onPlat(376) },
      'Secret Alcove': { x: 1136, y: onPlat(256) },
    },
    collectibles: [
      { x: 192, y: 330 },
      { x: 485, y: 290 },
      { x: 615, y: 290 },
      { x: 695, y: 370 }, // Arc above spring!
      { x: 830, y: 330 },
      { x: 1136, y: 210 },
    ],
    hazards: [],
    powerups: [
      { type: 'speed', x: 375, y: 472 },
      { type: 'jump', x: 640, y: 294 },
    ],
    movingPlatforms: [],
    // Patrols open gap between Left Floor (255) and Right Floor (925) - safe from all stations!
    drones: [{ x: 520, y: 480, minX: 425, maxX: 655, speed: 75 }],
    fragmentPos: { x: 1165, y: onPlat(GROUND_Y) },
    secretLabelPos: { x: 1136, y: 192 },
  },

  yard: {
    platforms: [
      { x: 70, w: 256, y: 376 }, // Left Crane Deck
      { x: 440, w: 256, y: 268 }, // High Gantry Catwalk
      { x: 770, w: 256, y: 376 }, // Right Yard Platform
      { x: 1050, w: 192, y: 248 }, // Crane Tower Secret Alcove
    ],
    ladders: [
      { x: 348, topY: 363, botY: 495 },
      { x: 718, topY: 255, botY: 376 },
      { x: 748, topY: 363, botY: 495 },
      { x: 1030, topY: 235, botY: 376 },
    ],
    springs: [
      { x: 410, y: 484 },
      { x: 990, y: 352 },
    ],
    checkpoint: { x: 745, y: 468 },
    zones: {
      'Left Corner': { x: 115, y: onPlat(GROUND_Y) },
      'Left Floor': { x: 215, y: onPlat(GROUND_Y) },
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
      { x: 130, y: 330 },
      { x: 410, y: 340 },
      { x: 495, y: 220 },
      { x: 640, y: 220 },
      { x: 830, y: 330 },
      { x: 1146, y: 202 },
    ],
    hazards: [460, 825],
    powerups: [
      { type: 'shield', x: 265, y: 332 },
      { type: 'jump', x: 370, y: 472 },
    ],
    movingPlatforms: [{ x: 385, y: 318, minX: 335, maxX: 435, speed: 65, axis: 'x' }],
    // Patrols open walkways clear of stations (590, 686)
    drones: [
      { x: 330, y: 480, minX: 250, maxX: 425, speed: 95 },
      { x: 960, y: 480, minX: 870, maxX: 1085, speed: 105 },
    ],
    fragmentPos: { x: 1170, y: onPlat(GROUND_Y) },
    secretLabelPos: { x: 1146, y: 184 },
  },

  dungeon: {
    platforms: [
      { x: 64, w: 256, y: 368 }, // Left Catwalk
      { x: 455, w: 320, y: 304 }, // Center Gusset Bridge
      { x: 860, w: 256, y: 368 }, // Right Steel Arch
      { x: 1060, w: 192, y: 244 }, // Underground Blueprint Alcove
    ],
    ladders: [
      { x: 342, topY: 355, botY: 495 },
      { x: 434, topY: 291, botY: 495 },
      { x: 838, topY: 355, botY: 495 },
      { x: 1040, topY: 231, botY: 368 },
    ],
    springs: [{ x: 385, y: 484 }],
    checkpoint: { x: 805, y: 468 },
    zones: {
      'Left Floor': { x: 190, y: onPlat(GROUND_Y) },
      'Center Floor': { x: 615, y: onPlat(GROUND_Y) },
      'Right Floor': { x: 980, y: onPlat(GROUND_Y) },
      'Left Platform': { x: 135, y: onPlat(368) },
      'Left Upper Ledge': { x: 245, y: onPlat(368) },
      'Upper Left Ledge': { x: 245, y: onPlat(368) },
      'Center Platform': { x: 615, y: onPlat(304) },
      'Right Platform': { x: 960, y: onPlat(368) },
      'Secret Alcove': { x: 1156, y: onPlat(244) },
    },
    collectibles: [
      { x: 190, y: 320 },
      { x: 385, y: 350 },
      { x: 525, y: 256 },
      { x: 705, y: 256 },
      { x: 960, y: 320 },
      { x: 1156, y: 198 },
    ],
    hazards: [460],
    powerups: [
      { type: 'shield', x: 295, y: 472 },
      { type: 'speed', x: 530, y: 262 },
    ],
    movingPlatforms: [{ x: 812, y: 330, minY: 258, maxY: 420, speed: 68, axis: 'y' }],
    // Patrols open center floor clear of Right Floor (980)
    drones: [{ x: 610, y: 480, minX: 495, maxX: 765, speed: 115 }],
    fragmentPos: { x: 1175, y: onPlat(GROUND_Y) },
    secretLabelPos: { x: 1156, y: 180 },
  },

  lab: {
    platforms: [
      { x: 70, w: 256, y: 368 }, // Left Server Deck
      { x: 470, w: 256, y: 268 }, // Center Holo-Gantry
      { x: 850, w: 256, y: 356 }, // Right Lab Deck
      { x: 1060, w: 192, y: 236 }, // High R&D Macro Alcove
    ],
    ladders: [
      { x: 348, topY: 355, botY: 495 },
      { x: 450, topY: 255, botY: 495 },
      { x: 830, topY: 343, botY: 495 },
      { x: 1040, topY: 223, botY: 356 },
    ],
    springs: [{ x: 410, y: 484 }],
    checkpoint: { x: 745, y: 468 },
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
      { x: 130, y: 320 },
      { x: 410, y: 340 },
      { x: 525, y: 222 },
      { x: 675, y: 222 },
      { x: 905, y: 310 },
      { x: 1156, y: 190 },
    ],
    hazards: [480, 790],
    powerups: [
      { type: 'jump', x: 280, y: 472 },
      { type: 'shield', x: 530, y: 226 },
      { type: 'speed', x: 905, y: 314 },
    ],
    movingPlatforms: [{ x: 785, y: 305, minX: 735, maxX: 840, speed: 80, axis: 'x' }],
    // Safe patrol zone between Left Start and Center Audit (600)
    drones: [{ x: 310, y: 480, minX: 200, maxX: 430, speed: 125 }],
    fragmentPos: { x: 1175, y: onPlat(GROUND_Y) },
    secretLabelPos: { x: 1156, y: 172 },
  },

  vault: {
    platforms: [
      { x: 90, w: 256, y: 376 }, // Left Golden Balcony
      { x: 480, w: 320, y: 304 }, // Center Master Blueprint Pedestal
      { x: 934, w: 256, y: 376 }, // Right Golden Balcony
    ],
    ladders: [
      { x: 368, topY: 363, botY: 495 },
      { x: 460, topY: 291, botY: 495 },
      { x: 820, topY: 291, botY: 495 },
      { x: 914, topY: 363, botY: 495 },
    ],
    springs: [
      { x: 320, y: 484 },
      { x: 880, y: 484 },
    ],
    checkpoint: { x: 430, y: 468 },
    zones: {
      'Left Vault Floor': { x: 210, y: onPlat(GROUND_Y) },
      'Left Floor': { x: 210, y: onPlat(GROUND_Y) },
      'Center Floor': { x: 640, y: onPlat(GROUND_Y) },
      'Right Floor': { x: 1020, y: onPlat(GROUND_Y) },
      'Left Upper Ledge': { x: 218, y: onPlat(376) },
      'Center Platform': { x: 560, y: onPlat(304) },
      'Right Platform': { x: 1062, y: onPlat(376) },
      'Right Alcove': { x: 1062, y: onPlat(376) },
      'Secret Alcove': { x: 1062, y: onPlat(376) },
    },
    collectibles: [
      { x: 218, y: 330 },
      { x: 540, y: 258 },
      { x: 740, y: 258 },
      { x: 1000, y: 330 },
    ],
    hazards: [],
    powerups: [
      { type: 'shield', x: 150, y: 332 },
      { type: 'jump', x: 280, y: 472 },
      { type: 'speed', x: 980, y: 332 },
    ],
    movingPlatforms: [
      { x: 412, y: 340, minY: 280, maxY: 440, speed: 75, axis: 'y' },
      { x: 868, y: 340, minY: 280, maxY: 440, speed: 75, axis: 'y' },
    ],
    // Safe patrol zones clear of Left Tree (210) and Center Vault (640)
    drones: [
      { x: 420, y: 480, minX: 340, maxX: 525, speed: 130 },
      { x: 920, y: 480, minX: 760, maxX: 1085, speed: 135 },
    ],
    fragmentPos: { x: 640, y: onPlat(304) },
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
          fontFamily: 'sans-serif',
          fontSize: '16px',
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
    this.coyoteUntil = 0;
    this.jumpBufferUntil = 0;
    this.invulnUntil = 0;
    this.respawnPos = { x: 70, y: 440 };
    this.powerState = { jumpUntil: 0, speedUntil: 0, hasShield: false };
    this.movingPlats = [];
    this.drones = [];
    this.envId = ENV_LAYOUTS[level.environment] ? level.environment : 'workshop';
    this.layout = ENV_LAYOUTS[this.envId];

    generatePixelTextures(this, content.assets || []);

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    this.drawEnvironmentBackdrop(this.envId);

    // Platforms & Ladders
    this.platforms = this.physics.add.staticGroup();
    this.ladders = [];
    this.buildLevelLayout(this.envId);

    this.spawnMovingPlatforms(this.layout.movingPlatforms || []);
    this.spawnSprings(this.layout.springs || []);
    if (this.layout.checkpoint) {
      this.spawnCheckpoint(this.layout.checkpoint);
    }

    // Player Hero Sprite + Safety Shield Ring
    const charKey = `player_${player?.characterId || 'holly'}`;
    const texKey = this.textures.exists(charKey) ? charKey : 'player_holly';
    this.playerSprite = this.physics.add.sprite(70, 440, texKey).setDepth(6);
    this.playerSprite.setCollideWorldBounds(true);
    this.playerSprite.setBounce(0.02);
    this.playerSprite.body.setSize(24, 42).setOffset(10, 10);
    this.physics.add.collider(this.playerSprite, this.platforms);
    this.movingPlats.forEach((mp) => {
      this.physics.add.collider(this.playerSprite, mp.sprite);
    });

    this.shieldAura = this.add.circle(70, 440, 28, 0x38bdf8, 0.18).setDepth(5).setVisible(false);
    this.shieldAura.setStrokeStyle(3, 0x38bdf8, 0.95);

    this.cameras.main.startFollow(this.playerSprite, true, 0.1, 0.1);

    // Interactive Items, Coins, Powerups, Hazards, Drones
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

  spawnFloatingText(x, y, text, color = '#fde047') {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#0b1426',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(12);

    this.tweens.add({
      targets: label,
      y: y - 34,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  drawEnvironmentBackdrop(env) {
    const g = this.add.graphics().setDepth(0);
    const bgColors = {
      workshop: [0x172554, 0x3b1d4a],
      yard: [0x0c1e42, 0x1e40af],
      dungeon: [0x111827, 0x263147],
      lab: [0x082f49, 0x0f172a],
      vault: [0x2e1065, 0x7c2d12],
    };
    const [topC, botC] = bgColors[env] || bgColors.workshop;
    g.fillGradientStyle(topC, topC, botC, botC, 1);
    g.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Mario-Run style soft rounded rolling hills in background
    const hillColors = {
      workshop: [0x1e3a5f, 0x284770],
      yard: [0x1e3a8a, 0x2563eb],
      dungeon: [0x1e293b, 0x334155],
      lab: [0x0c4a6e, 0x0369a1],
      vault: [0x4c1d95, 0x6d28d9],
    };
    const [h1, h2] = hillColors[env] || hillColors.workshop;
    g.fillStyle(h1, 0.45);
    g.fillEllipse(200, 500, 420, 210);
    g.fillEllipse(680, 505, 480, 240);
    g.fillEllipse(1120, 500, 420, 200);
    g.fillStyle(h2, 0.35);
    g.fillEllipse(420, 510, 380, 160);
    g.fillEllipse(940, 510, 400, 175);

    if (env === 'workshop') {
      // Warm cozy workshop wainscot + bright arched windows + glowing string lights
      g.fillStyle(0x451a03, 0.45);
      g.fillRect(0, 424, WORLD_WIDTH, 84);
      g.lineStyle(3, 0xb45309, 0.8);
      g.lineBetween(0, 424, WORLD_WIDTH, 424);

      for (let x = 130; x < WORLD_WIDTH; x += 320) {
        g.fillStyle(0x0f172a, 0.75);
        g.fillRoundedRect(x, 96, 92, 114, 14);
        g.fillStyle(0xfef08a, 0.24);
        g.fillRoundedRect(x + 7, 103, 78, 100, 10);
        g.lineStyle(4, 0xb45309, 0.95);
        g.strokeRoundedRect(x, 96, 92, 114, 14);
      }

      const bulbColors = [0xef4444, 0x22c55e, 0xfbbf24, 0x38bdf8];
      for (let x = 35, i = 0; x < WORLD_WIDTH; x += 46, i++) {
        g.fillStyle(bulbColors[i % 4], 0.95);
        g.fillCircle(x, 42 + (i % 2) * 8, 5);
      }

      this.add.image(715, 466, 'obj_christmas_tree').setScale(1.7).setAlpha(0.85).setDepth(1);
    } else if (env === 'yard') {
      // Bright Arctic Moon, Snow Peaks & Overhead Yellow Crane
      g.fillStyle(0xfef08a, 0.95);
      g.fillCircle(1040, 86, 30);
      g.fillStyle(topC, 1);
      g.fillCircle(1053, 78, 25);
      for (let i = 0; i < 48; i++) {
        g.fillStyle(0xffffff, 0.8);
        g.fillCircle((i * 197) % WORLD_WIDTH, 18 + ((i * 89) % 180), i % 3 === 0 ? 2 : 1.3);
      }
      g.fillStyle(0xd97706, 0.9);
      g.fillRoundedRect(60, 46, 1160, 26, 8);
      g.fillStyle(0x475569, 0.85);
      g.fillRect(110, 56, 22, 440);
      g.fillRect(1148, 56, 22, 440);
    } else if (env === 'dungeon') {
      for (let x = 70; x < WORLD_WIDTH; x += 260) {
        g.fillStyle(0x1e293b, 0.9);
        g.fillRoundedRect(x, 28, 36, 468, 6);
        g.fillStyle(0xf59e0b, 0.9);
        g.fillCircle(x + 48, 165, 10);
        g.fillStyle(0xfef08a, 1);
        g.fillCircle(x + 48, 165, 5);
      }
      g.lineStyle(2, 0x38bdf8, 0.4);
      g.strokeRoundedRect(510, 96, 190, 104, 10);
    } else if (env === 'lab') {
      for (let x = 100; x < WORLD_WIDTH; x += 290) {
        g.fillStyle(0x0f172a, 0.92);
        g.fillRoundedRect(x, 116, 72, 174, 10);
        g.lineStyle(2, 0x38bdf8, 0.7);
        g.strokeRoundedRect(x, 116, 72, 174, 10);
        g.fillStyle(0x38bdf8, 0.65);
        g.fillRoundedRect(x + 12, 134, 48, 14, 4);
        g.fillStyle(0x22c55e, 0.9);
        g.fillCircle(x + 20, 166, 4);
        g.fillStyle(0xfbbf24, 0.9);
        g.fillCircle(x + 36, 166, 4);
      }
      g.fillStyle(0x082f49, 0.65);
      g.fillRoundedRect(490, 68, 240, 120, 12);
      g.lineStyle(2, 0x38bdf8, 0.85);
      g.strokeRoundedRect(490, 68, 240, 120, 12);
      this.add
        .text(610, 128, 'R&D HOLO-MODEL\nCHECK: ACTIVE', {
          fontFamily: 'Nunito, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#7dd3fc',
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(1);
    } else if (env === 'vault') {
      for (let x = 80; x < WORLD_WIDTH; x += 270) {
        g.fillStyle(0x92400e, 0.8);
        g.fillRoundedRect(x, 38, 34, 458, 8);
        g.fillStyle(0xfde047, 0.85);
        g.fillRoundedRect(x - 6, 38, 46, 14, 5);
      }
      g.lineStyle(6, 0xfde047, 0.55);
      g.strokeCircle(640, 175, 112);
      g.fillStyle(0xfbbf24, 0.12);
      g.fillCircle(640, 175, 112);
    }
  }

  addPlatformStrip(xStart, width, y, theme, isOneWay = true) {
    const tex = `plat_${theme}`;
    const count = Math.ceil(width / 64);
    for (let i = 0; i < count; i++) {
      const tile = this.platforms.create(xStart + i * 64 + 32, y, tex).setDepth(2);
      tile.refreshBody();
      if (isOneWay && tile.body) {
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
    this.ladders.push(new Phaser.Geom.Rectangle(x - 22, topY - 28, 44, botY - topY + 38));
  }

  buildLevelLayout(env) {
    this.addPlatformStrip(0, WORLD_WIDTH, GROUND_Y, env, false);
    for (const p of this.layout.platforms) {
      this.addPlatformStrip(p.x, p.w, p.y, env, true);
    }
    for (const l of this.layout.ladders) {
      this.addLadder(l.x, l.topY, l.botY);
    }
    if (this.layout.secretLabelPos) {
      this.add
        .text(this.layout.secretLabelPos.x, this.layout.secretLabelPos.y, '★ SECRET ALCOVE', {
          fontFamily: 'Nunito, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fde047',
          backgroundColor: 'rgba(11,20,38,0.85)',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(2);
    }
  }

  spawnSprings(spots) {
    this.springGroup = this.physics.add.staticGroup();
    spots.forEach((s) => {
      const pad = this.springGroup.create(s.x, s.y, 'spring_pad').setDepth(3);
      pad.refreshBody();
    });

    this.physics.add.overlap(this.playerSprite, this.springGroup, (_pl, pad) => {
      if (this.playerSprite.body.velocity.y >= -50) {
        this.playerSprite.setVelocityY(-650);
        this.jumpsUsed = 1;
        audioEngine.playSfx('spring');
        this.spawnFloatingText(pad.x, pad.y - 24, 'BOING! 🚀', '#fde047');
        this.tweens.add({
          targets: pad,
          scaleY: 0.65,
          duration: 90,
          yoyo: true,
        });
      }
    });
  }

  spawnCheckpoint(cp) {
    const flag = this.physics.add.staticSprite(cp.x, cp.y, 'checkpoint_flag').setDepth(3);
    flag.refreshBody();
    let activated = false;
    const tag = this.add
      .text(cp.x, cp.y - 36, 'CHECKPOINT', {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#e2e8f0',
        backgroundColor: 'rgba(11,20,38,0.8)',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(4);

    this.physics.add.overlap(this.playerSprite, flag, () => {
      if (activated) return;
      activated = true;
      this.respawnPos = { x: cp.x, y: cp.y - 16 };
      flag.setTint(0x4ade80);
      tag.setText('✓ CHECKPOINT!');
      tag.setColor('#6ef0a5');
      audioEngine.playSfx('success');
      this.spawnFloatingText(cp.x, cp.y - 48, 'CHECKPOINT SAVED! 🚩', '#6ef0a5');
    });
  }

  allocatePosition(zoneName) {
    const base =
      this.layout.zones[zoneName] ||
      this.layout.zones['Center Floor'] || { x: 640, y: onPlat(GROUND_Y) };
    const count = this.zoneUsage[zoneName] || 0;
    this.zoneUsage[zoneName] = count + 1;
    const offset = count === 0 ? 0 : (count % 2 === 1 ? 1 : -1) * Math.ceil(count / 2) * 98;
    return {
      x: Phaser.Math.Clamp(base.x + offset, 65, WORLD_WIDTH - 65),
      y: base.y,
    };
  }

  spawnLevelInteractives() {
    const lvlId = this.levelData.id;
    const puzzles = (this.contentData.puzzles || []).filter((p) => p.active && p.levelId === lvlId);
    const eggs = (this.contentData.easterEggs || []).filter((e) => e.active && e.levelId === lvlId);

    const makeInteractiveItem = (kind, data, pos, texKey, badgeText, badgeColor) => {
      const sprite = this.add
        .sprite(pos.x, pos.y, this.textures.exists(texKey) ? texKey : 'obj_terminal')
        .setDepth(3)
        .setInteractive({ useHandCursor: true });

      const badge = this.add
        .text(pos.x, pos.y - 34, badgeText, {
          fontFamily: 'Nunito, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          backgroundColor: 'rgba(11,20,38,0.9)',
          color: badgeColor,
          padding: { x: 7, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(4);

      const item = { kind, data, sprite, badge, x: pos.x, y: pos.y };
      sprite.on('pointerdown', () => {
        if (this.isModalPaused) return;
        const d = Phaser.Math.Distance.Between(this.playerSprite.x, this.playerSprite.y, pos.x, pos.y);
        if (d <= 130) {
          this.nearestInteractive = item;
          this.triggerNearestInteraction();
        } else {
          this.spawnFloatingText(pos.x, pos.y - 52, 'Walk closer to open!', '#fde047');
        }
      });

      this.interactives.push(item);
      return item;
    };

    puzzles.forEach((puz) => {
      const pos = this.allocatePosition(puz.zone || 'Center Floor');
      const solved = this.playerProfile.progress.solvedPuzzles.includes(puz.id);
      makeInteractiveItem(
        'puzzle',
        puz,
        pos,
        `obj_${puz.objectType || 'terminal'}`,
        solved ? '✓ SOLVED' : puz.isGatekeeper ? '★ MAIN PUZZLE' : '? PUZZLE',
        solved ? '#6ef0a5' : '#fde047'
      );
    });

    eggs.forEach((egg) => {
      const pos = this.allocatePosition(egg.zone || 'Left Upper Ledge');
      const found = this.playerProfile.progress.discoveredEggs.includes(egg.id);
      const labelColor =
        egg.category === 'progression' ? '#38bdf8' : egg.category === 'developer' ? '#d8b4fe' : '#fde047';
      makeInteractiveItem(
        'egg',
        egg,
        pos,
        `obj_${egg.hiddenObject || 'gift_box'}`,
        found ? '✓ FOUND' : egg.category === 'progression' ? '🔑 CLUE' : '🥚 SECRET',
        found ? '#6ef0a5' : labelColor
      );
    });

    const fragPos = this.layout.fragmentPos || { x: 1165, y: onPlat(GROUND_Y) };
    const fragItem = makeInteractiveItem(
      'fragment',
      { id: `frag-${lvlId}`, name: this.levelData.fragmentName },
      fragPos,
      'blueprint_fragment',
      'BLUEPRINT FRAGMENT',
      '#fde047'
    );
    this.fragmentSprite = fragItem.sprite;
    this.fragmentBadge = fragItem.badge;
    this.fragmentSprite.setDepth(4);
    this.fragmentBadge.setDepth(5);

    this.tweens.add({
      targets: this.fragmentSprite,
      y: fragPos.y - 8,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  spawnCollectibles(count) {
    this.collectibleGroup = this.physics.add.group({ allowGravity: false });
    const spots = this.layout.collectibles || [];
    const targetCount = Math.min(count, spots.length);

    for (let i = 0; i < targetCount; i++) {
      const s = spots[i];
      const item = this.collectibleGroup.create(s.x, s.y, 'collectible_steel').setDepth(3);
      this.tweens.add({
        targets: item,
        y: s.y - 7,
        scaleX: 0.85,
        duration: 650 + i * 70,
        yoyo: true,
        repeat: -1,
      });
    }

    this.physics.add.overlap(this.playerSprite, this.collectibleGroup, (_player, item) => {
      const ix = item.x;
      const iy = item.y;
      item.destroy();
      this.collectedCount += 1;
      audioEngine.playSfx('collect');
      let bonus = 25;
      let msg = 'Star Bolt collected! +25 XP';
      if (targetCount > 0 && this.collectedCount === targetCount) {
        bonus += 100;
        msg = 'All Star Bolts collected! +125 XP Collector Bonus!';
        audioEngine.playSfx('powerup');
        this.spawnFloatingText(ix, iy - 16, 'ALL COINS! +125 XP 🌟', '#6ef0a5');
      } else {
        this.spawnFloatingText(ix, iy - 12, '+25 XP ★', '#fde047');
      }
      if (this.callbacks.onScoreDelta) {
        this.callbacks.onScoreDelta(bonus, msg);
      } else {
        this.playerProfile.progress.score += bonus;
      }
      this.notifyHud();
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
        .text(p.x, p.y - 24, labels[p.type] || 'POWERUP', {
          fontFamily: 'Nunito, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          backgroundColor: 'rgba(11,20,38,0.88)',
          color: '#7dd3fc',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(4);
      sprite.setData('tag', tag);

      this.tweens.add({
        targets: [sprite, tag],
        y: `-=7`,
        duration: 820 + idx * 90,
        yoyo: true,
        repeat: -1,
      });
    });

    this.physics.add.overlap(this.playerSprite, this.powerupGroup, (_player, item) => {
      const pType = item.getData('powerType');
      const tag = item.getData('tag');
      const ix = item.x;
      const iy = item.y;
      if (tag) tag.destroy();
      item.destroy();

      const now = Date.now();
      audioEngine.playSfx('powerup');

      if (pType === 'jump') {
        this.powerState.jumpUntil = now + 22000;
        this.spawnFloatingText(ix, iy - 16, '2x JUMP! 🪽', '#7dd3fc');
        this.callbacks.onToast?.('🪽 Rocket Boots active (22s)! Press Space mid-air to Double Jump!');
      } else if (pType === 'speed') {
        this.powerState.speedUntil = now + 18000;
        this.spawnFloatingText(ix, iy - 16, 'TURBO SPEED! ⚡', '#fb923c');
        this.callbacks.onToast?.('⚡ North Pole Turbo Cocoa active (18s)! Super Speed!');
      } else if (pType === 'shield') {
        this.powerState.hasShield = true;
        this.spawnFloatingText(ix, iy - 16, 'SHIELD ON! 🛡️', '#5eead4');
        this.callbacks.onToast?.('🛡️ Hard-Hat Safety Shield equipped! Blocks 1 hazard hit!');
      }
      this.notifyHud();
    });
  }

  spawnHazards(spots) {
    this.hazardsGroup = this.physics.add.staticGroup();
    spots.forEach((x) => {
      const hz = this.hazardsGroup.create(x, GROUND_Y - 24, 'hazard_spark').setDepth(3);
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
      sp.body.setSize(24, 20).setOffset(5, 4);
      this.drones.push({
        sprite: sp,
        minX: cfg.minX,
        maxX: cfg.maxX,
        speed: cfg.speed || 100,
        dir: 1,
      });
    });

    this.physics.add.overlap(this.playerSprite, this.droneGroup, () => {
      this.handleHazardHit('Bumped into a patrolling arc drone!');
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
      this.spawnFloatingText(this.playerSprite.x, this.playerSprite.y - 26, 'SHIELD SAVED YOU! 🛡️', '#7dd3fc');
      this.callbacks.onToast?.('🛡️ Safety Shield absorbed the hit! (2s protection)');
      this.notifyHud();
      return;
    }

    this.invulnUntil = now + 1800;
    audioEngine.playSfx('error');
    this.playerSprite.setPosition(this.respawnPos.x, this.respawnPos.y);
    this.playerSprite.setVelocity(0, 0);
    this.cameras.main.shake(150, 0.006);
    this.callbacks.onToast?.(`${reason} Returned to safe checkpoint — unlimited retries!`);
  }

  createAmbientParticles(env) {
    const color = env === 'vault' ? 0xfde047 : env === 'lab' ? 0x38bdf8 : 0xffffff;
    this.snowParticles = [];
    for (let i = 0; i < 40; i++) {
      const dot = this.add
        .circle(
          Phaser.Math.Between(0, WORLD_WIDTH),
          Phaser.Math.Between(0, WORLD_HEIGHT),
          Phaser.Math.FloatBetween(1.5, 3),
          color,
          0.6
        )
        .setDepth(2);
      this.snowParticles.push({ dot, speed: Phaser.Math.FloatBetween(18, 44) });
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
    this.fragmentSprite.setAlpha(unlocked ? 1 : 0.45);
    this.fragmentBadge.setText(
      unlocked ? '★ COLLECT FRAGMENT [E]' : '🔒 SOLVE MAIN PUZZLE FIRST'
    );
    this.fragmentBadge.setColor(unlocked ? '#6ef0a5' : '#fde047');
  }

  refreshInteractiveBadges() {
    this.interactives.forEach((item) => {
      if (item.kind === 'puzzle') {
        const solved = this.playerProfile.progress.solvedPuzzles.includes(item.data.id);
        item.badge.setText(solved ? '✓ SOLVED' : item.data.isGatekeeper ? '★ MAIN PUZZLE' : '? PUZZLE');
        item.badge.setColor(solved ? '#6ef0a5' : '#fde047');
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

    if (spaceJump || upJump) {
      this.jumpBufferUntil = now + 115;
    }

    const hasTurbo = this.powerState.speedUntil > now;
    const hasDoubleJump = this.powerState.jumpUntil > now;
    const speed = hasTurbo ? 370 : 255;

    if (moveLeft) {
      this.playerSprite.setVelocityX(-speed);
      this.playerSprite.setFlipX(true);
      this.playerSprite.setRotation(-0.06);
    } else if (moveRight) {
      this.playerSprite.setVelocityX(speed);
      this.playerSprite.setFlipX(false);
      this.playerSprite.setRotation(0.06);
    } else {
      this.playerSprite.setVelocityX(0);
      this.playerSprite.setRotation(0);
    }

    if (now < this.invulnUntil) {
      this.playerSprite.setAlpha(Math.floor(now / 90) % 2 === 0 ? 0.45 : 1);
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
      this.coyoteUntil = now + 110;
    }

    const maxJumps = hasDoubleJump ? 2 : 1;
    const jumpPower = hasDoubleJump ? -500 : -475;
    const wantsJump = now <= this.jumpBufferUntil;

    if (onLadder) {
      if (spaceJump) {
        this.jumpBufferUntil = 0;
        this.playerSprite.body.allowGravity = true;
        this.playerSprite.setVelocityY(jumpPower);
        this.jumpsUsed = 1;
        audioEngine.playSfx('jump');
        this.touchState.jump = false;
      } else if (moveUp) {
        this.playerSprite.body.allowGravity = false;
        this.playerSprite.setVelocityY(-215);
      } else if (moveDown) {
        this.playerSprite.body.allowGravity = false;
        this.playerSprite.setVelocityY(215);
      } else if (!onGround) {
        this.playerSprite.body.allowGravity = false;
        this.playerSprite.setVelocityY(0);
      } else {
        this.playerSprite.body.allowGravity = true;
      }
    } else {
      this.playerSprite.body.allowGravity = true;
      const canFirstJump = this.jumpsUsed === 0 && (onGround || now <= this.coyoteUntil);
      const canDoubleJump = hasDoubleJump && this.jumpsUsed === 1 && (spaceJump || upJump);
      if ((wantsJump && canFirstJump) || canDoubleJump) {
        this.jumpBufferUntil = 0;
        this.playerSprite.setVelocityY(jumpPower);
        this.jumpsUsed += 1;
        audioEngine.playSfx(this.jumpsUsed === 2 ? 'powerup' : 'jump');
        this.touchState.jump = false;
      }
    }

    // Nearest Interactive Detection
    let closest = null;
    let bestDist = 78;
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
