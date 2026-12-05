import Phaser from 'phaser';
import { generatePixelTextures } from './pixelSprites.js';
import { audioEngine } from '../core/audioEngine.js';
import { RunTimer } from '../core/runTimer.js';

const WORLD_HEIGHT = 540;
const GROUND_Y = 508;

const COLLECTIBLE_VALUES = {
  star: { tex: 'collectible_star', xp: 50, label: 'STAR' },
  gift: { tex: 'collectible_gift_red', xp: 100, label: 'GIFT' },
  bolt: { tex: 'collectible_bolt', xp: 25, label: 'BOLT' },
  candy: { tex: 'collectible_candy', xp: 20, label: 'CANDY' },
  bonus: { tex: 'collectible_bonus', xp: 150, label: 'HIDDEN BONUS' },
};

export class LevelScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LevelScene' });
    this.touchState = { left: false, right: false, up: false, down: false, jump: false };
    this.isModalPaused = false;
    this.pauseReasons = new Set();
    this.runFinished = false;
    this.runTimer = null;
    this.callbacks = {};
    this.nearestInteractive = null;
    this.interactiveItems = [];
  }

  init(data) {
    this.ctxData = data || {};
    this.isModalPaused = false;
    this.pauseReasons = new Set();
    this.runFinished = false;
    this.callbacks = this.ctxData.callbacks || {};
    this.nearestInteractive = null;
    this.interactiveItems = [];
    this.touchState = { left: false, right: false, up: false, down: false, jump: false };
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

  getStageIndex() {
    const order = Number(this.levelData?.order || 0);
    if (order >= 1 && order <= 5) return order;
    const idMap = { 'level-1': 1, 'level-2': 2, 'level-3': 3, 'level-4': 4, 'level-5': 5 };
    return idMap[this.levelData?.id] || 1;
  }

  buildSceneContents() {
    const { level, player, content, callbacks, runTimer } = this.ctxData;
    this.levelData = level;
    this.playerProfile = player;
    this.contentData = content || {};
    this.callbacks = callbacks || {};
    this.runTimer = runTimer || new RunTimer();

    this.stageNum = this.getStageIndex();
    audioEngine.setMusicMood(this.stageNum === 1 ? 'village' : this.stageNum === 5 ? 'aarbee' : 'steel');
    this.worldWidth = [0, 2600, 2900, 2800, 3200, 2400][this.stageNum] || 2800;
    this.finishX = this.worldWidth - 190;

    this.giftsCollected = 0;
    this.totalGifts = 0;
    this.levelXpEarned = 0;
    this.bonusCollected = 0;
    this.maxHearts = 3;
    this.hearts = 3;
    this.collisionCount = 0;
    this.jumpsUsed = 0;
    this.coyoteUntil = 0;
    this.jumpBufferUntil = 0;
    this.invulnUntil = 0;
    this.knockbackUntil = 0;
    this.isClimbing = false;
    this.wasOnGround = false;
    this.prevTouchJump = false;
    this.springBoostActive = false;
    this.facingDir = 1;
    this.camLookAheadX = 85;
    this.lastPickupAtMs = -9999;
    this.pickupCombo = 0;
    this.shownHints = new Set();
    this.walkAnimTimer = 0;
    this.walkFrame = 0;
    this.respawnPos = { x: 80, y: 440 };
    this.powerState = { jumpUntil: 0, speedUntil: 0, hasShield: false };
    this.movingPlats = [];
    this.drones = [];
    this.fallingPlates = [];
    this.fireworksTimer = 0;
    this.currentZoneName = this.levelData?.shortTitle || this.levelData?.name || `Stage ${this.stageNum}`;
    this.gateLockedNoticeAt = -9999;

    generatePixelTextures(this, this.contentData.assets || []);

    this.physics.world.setBounds(0, 0, this.worldWidth, WORLD_HEIGHT + 80);
    this.cameras.main.setBounds(0, 0, this.worldWidth, WORLD_HEIGHT);

    // 1. Backdrop & Platforms
    this.drawStageBackdrop();
    this.platforms = this.physics.add.staticGroup();
    this.ladders = [];

    const stagePlan = this.getStagePlan(this.stageNum);
    this.buildPlatformsFromPlan(stagePlan);
    this.spawnMovingPlatforms(stagePlan.movingPlats || []);

    // 2. Player Physics + Visual Layer (must exist before overlap hooks)
    this.playerSprite = this.physics.add.sprite(80, 440, 'player_santa').setVisible(false);
    this.playerSprite.setCollideWorldBounds(true);
    this.playerSprite.setBounce(0);
    this.playerSprite.body.setSize(22, 38).setOffset(7, 5);
    this.playerVisual = this.add.sprite(80, 440 + 21, 'player_santa').setOrigin(0.5, 1).setDepth(6);

    this.physics.add.collider(this.playerSprite, this.platforms);
    this.movingPlats.forEach((mp) => {
      this.physics.add.collider(this.playerSprite, mp.sprite);
    });

    this.shieldAura = this.add.circle(80, 440, 26, 0x38bdf8, 0.16).setDepth(5).setVisible(false);
    this.shieldAura.setStrokeStyle(2, 0x38bdf8, 0.95);
    this.cameras.main.startFollow(this.playerSprite, true, 0.1, 0.12, -this.camLookAheadX, 16);

    // 3. Stage Objects, Collectibles, Powerups, Hazards, Interactives & Finish Gate
    this.spawnSprings(stagePlan.springs || []);
    this.spawnCheckpoints(stagePlan.checkpoints || []);
    this.spawnCollectibles(stagePlan.collectibles || []);
    this.spawnPowerups(stagePlan.powerups || []);
    this.spawnHazards(stagePlan);
    this.spawnInteractiveStations(stagePlan.stationSlots || []);
    this.spawnFinishGate();

    if (!this.isReducedMotion()) {
      this.createAmbientSnow();
    }

    // 4. Input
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
    this.input.keyboard.enableGlobalCapture?.();
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.input.on('pointerdown', () => {
      if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });

    this.input.keyboard.on('keydown-ESC', () => {
      if (!this.isModalPaused && !this.runFinished && this.callbacks.onPauseRequested) {
        this.callbacks.onPauseRequested();
      }
    });

    this.input.keyboard.on('keydown-E', () => {
      this.triggerNearestInteraction();
    });

    this.events.once('shutdown', () => {
      this.clearTouchState();
    });

    this.runTimer.start();
    this.refreshInteractiveBadges();
    this.notifyHud();
  }

  getStagePlan(stageNum) {
    if (stageNum === 1) {
      return {
        theme: 'village',
        groundSegments: [
          { x: 0, w: 720, theme: 'village' },
          { x: 840, w: 660, theme: 'village' },
          { x: 1620, w: 980, theme: 'village' },
        ],
        platforms: [
          { x: 260, w: 192, y: 392, theme: 'ice' },
          { x: 680, w: 192, y: 360, theme: 'ice' },
          { x: 1080, w: 256, y: 368, theme: 'village' },
          { x: 1460, w: 192, y: 344, theme: 'ice' },
          { x: 1860, w: 256, y: 310, theme: 'ice' },
        ],
        ladders: [{ x: 1060, topY: 356, botY: 496 }],
        springs: [1790],
        checkpoints: [{ x: 1360, label: 'SNOWY BRIDGE' }],
        icicles: [470, 1240, 2040],
        collectibles: [
          { type: 'candy', x: 180, y: 462 },
          { type: 'star', x: 320, y: 350 },
          { type: 'star', x: 400, y: 350 },
          { type: 'gift', x: 775, y: 316 },
          { type: 'candy', x: 960, y: 462 },
          { type: 'star', x: 1180, y: 328 },
          { type: 'gift', x: 1555, y: 298 },
          { type: 'bonus', x: 1980, y: 264 },
          { type: 'gift', x: 2220, y: 462 },
        ],
        powerups: [{ type: 'speed', x: 900, y: 462, tag: '⚡ TURBO' }],
        stationSlots: [
          { x: 1210, y: 338 },
          { x: 2120, y: 468 },
        ],
        hints: [
          { id: 's1-jump', triggerX: 340, x: 470, y: 432, text: 'JUMP! (Space / ▲)' },
          { id: 's1-pit', triggerX: 600, x: 780, y: 410, text: 'LEAP THE SNOW PIT!' },
        ],
      };
    }

    if (stageNum === 2) {
      return {
        theme: 'steel',
        groundSegments: [
          { x: 0, w: 1040, theme: 'steel' },
          { x: 1160, w: 860, theme: 'steel' },
          { x: 2140, w: 760, theme: 'steel' },
        ],
        platforms: [
          { x: 260, w: 256, y: 382, theme: 'steel' },
          { x: 680, w: 256, y: 300, theme: 'steel' },
          { x: 1000, w: 192, y: 368, theme: 'steel' },
          { x: 1460, w: 256, y: 372, theme: 'steel' },
          { x: 1980, w: 192, y: 340, theme: 'steel' },
          { x: 2320, w: 256, y: 292, theme: 'steel' },
        ],
        ladders: [
          { x: 536, topY: 370, botY: 496 },
          { x: 1440, topY: 360, botY: 496 },
        ],
        springs: [620, 2240],
        checkpoints: [{ x: 1380, label: 'STEEL YARD' }],
        bolts: [420, 880, 1680, 2460],
        drones: [{ x: 1820, y: 482, minX: 1730, maxX: 1960, speed: 95 }],
        collectibles: [
          { type: 'bolt', x: 320, y: 342 },
          { type: 'bolt', x: 420, y: 342 },
          { type: 'star', x: 780, y: 258 },
          { type: 'gift', x: 1100, y: 324 },
          { type: 'bolt', x: 1550, y: 332 },
          { type: 'star', x: 2075, y: 298 },
          { type: 'gift', x: 2440, y: 250 },
          { type: 'bonus', x: 2510, y: 250 },
        ],
        powerups: [
          { type: 'shield', x: 740, y: 262, tag: 'SHIELD' },
          { type: 'speed', x: 1620, y: 462, tag: '⚡ TURBO' },
        ],
        stationSlots: [
          { x: 1580, y: 342 },
          { x: 820, y: 270 },
          { x: 2300, y: 468 },
        ],
        hints: [
          { id: 's2-bolt', triggerX: 300, x: 420, y: 432, text: 'AVOID RED BOLTS!' },
          { id: 's2-act', triggerX: 1420, x: 1580, y: 292, text: 'PRESS E / TAP E ACT!' },
        ],
      };
    }

    if (stageNum === 3) {
      return {
        theme: 'dungeon',
        groundSegments: [{ x: 0, w: 2800, theme: 'dungeon' }],
        platforms: [
          { x: 240, w: 256, y: 382, theme: 'dungeon' },
          { x: 640, w: 320, y: 294, theme: 'steel' },
          { x: 1120, w: 256, y: 376, theme: 'dungeon' },
          { x: 1540, w: 320, y: 286, theme: 'steel' },
          { x: 2020, w: 256, y: 376, theme: 'dungeon' },
        ],
        ladders: [
          { x: 516, topY: 370, botY: 496 },
          { x: 1100, topY: 364, botY: 496 },
          { x: 1520, topY: 274, botY: 496 },
        ],
        springs: [590, 1940],
        checkpoints: [{ x: 1440, label: 'DETAILING BAY' }],
        bolts: [440, 1340, 2320],
        sparks: [920, 1780],
        drones: [{ x: 2150, y: 482, minX: 2020, maxX: 2260, speed: 110 }],
        collectibles: [
          { type: 'bolt', x: 340, y: 342 },
          { type: 'star', x: 760, y: 252 },
          { type: 'gift', x: 1240, y: 334 },
          { type: 'star', x: 1680, y: 244 },
          { type: 'bolt', x: 2100, y: 336 },
          { type: 'gift', x: 2440, y: 462 },
          { type: 'bonus', x: 860, y: 252 },
        ],
        powerups: [{ type: 'jump', x: 1200, y: 462, tag: '2x JUMP' }],
        stationSlots: [
          { x: 780, y: 264 },
          { x: 1700, y: 256 },
          { x: 2140, y: 346 },
          { x: 2420, y: 468 },
        ],
        hints: [
          { id: 's3-tekla', triggerX: 550, x: 780, y: 214, text: 'TEKLA AUDIT: PRESS E!' },
        ],
      };
    }

    if (stageNum === 4) {
      return {
        theme: 'grating',
        groundSegments: [
          { x: 0, w: 680, theme: 'steel' },
          { x: 820, w: 680, theme: 'grating' },
          { x: 1640, w: 720, theme: 'grating' },
          { x: 2500, w: 700, theme: 'steel' },
        ],
        platforms: [
          { x: 220, w: 256, y: 376, theme: 'grating' },
          { x: 640, w: 256, y: 332, theme: 'grating' },
          { x: 1140, w: 256, y: 276, theme: 'grating' },
          { x: 1940, w: 256, y: 364, theme: 'grating' },
          { x: 2320, w: 256, y: 280, theme: 'grating' },
        ],
        ladders: [
          { x: 496, topY: 364, botY: 496 },
          { x: 1120, topY: 264, botY: 496 },
          { x: 2216, topY: 352, botY: 496 },
        ],
        movingPlats: [
          { x: 1520, y: 340, minX: 1440, maxX: 1620, speed: 85, axis: 'x' },
          { x: 1840, y: 330, minY: 250, maxY: 420, speed: 75, axis: 'y' },
        ],
        springs: [600, 2260],
        checkpoints: [{ x: 1400, label: 'CRANE BAY' }],
        sparks: [980, 2060, 2720],
        drones: [
          { x: 1260, y: 482, minX: 1160, maxX: 1380, speed: 115 },
          { x: 2840, y: 482, minX: 2740, maxX: 2940, speed: 120 },
        ],
        fallingPlates: [
          { x: 410, delayMs: 0 },
          { x: 1040, delayMs: 900 },
          { x: 2620, delayMs: 500 },
        ],
        collectibles: [
          { type: 'bolt', x: 300, y: 336 },
          { type: 'star', x: 750, y: 290 },
          { type: 'gift', x: 1260, y: 234 },
          { type: 'bolt', x: 1540, y: 295 },
          { type: 'star', x: 2050, y: 322 },
          { type: 'gift', x: 2440, y: 238 },
          { type: 'bonus', x: 2520, y: 238 },
          { type: 'candy', x: 2780, y: 462 },
        ],
        powerups: [
          { type: 'shield', x: 340, y: 462, tag: 'SHIELD' },
          { type: 'speed', x: 1700, y: 462, tag: '⚡ TURBO' },
        ],
        stationSlots: [
          { x: 1240, y: 246 },
          { x: 2420, y: 250 },
          { x: 2680, y: 468 },
        ],
        hints: [
          { id: 's4-plate', triggerX: 240, x: 410, y: 120, text: 'WATCH FALLING PLATES!' },
          { id: 's4-crane', triggerX: 1350, x: 1520, y: 285, text: 'RIDE THE MOVING CRANE!' },
        ],
      };
    }

    // Stage 5: Welcome to Aarbee Structures (Finale)
    return {
      theme: 'hq',
      groundSegments: [{ x: 0, w: 2400, theme: 'hq' }],
      platforms: [
        { x: 280, w: 256, y: 382, theme: 'hq' },
        { x: 720, w: 256, y: 304, theme: 'hq' },
        { x: 1180, w: 256, y: 374, theme: 'hq' },
        { x: 1620, w: 256, y: 294, theme: 'hq' },
      ],
      ladders: [{ x: 1160, topY: 362, botY: 496 }],
      springs: [640, 1540],
      checkpoints: [{ x: 1080, label: 'AARBEE ARCH' }],
      sparks: [500, 1380],
      collectibles: [
        { type: 'candy', x: 200, y: 462 },
        { type: 'star', x: 380, y: 340 },
        { type: 'gift', x: 840, y: 262 },
        { type: 'star', x: 1280, y: 332 },
        { type: 'gift', x: 1740, y: 252 },
        { type: 'bonus', x: 1840, y: 252 },
      ],
      powerups: [{ type: 'speed', x: 420, y: 462, tag: '⚡ TURBO' }],
      stationSlots: [
        { x: 1940, y: 468 },
        { x: 860, y: 274 },
      ],
      hints: [
        { id: 's5-aarbee', triggerX: 1740, x: 1940, y: 416, text: 'SOLVE FINAL CHECK [E]!' },
      ],
    };
  }

  drawStageBackdrop() {
    const g = this.add.graphics().setDepth(0);
    const w = this.worldWidth;

    if (this.stageNum === 1) {
      g.fillGradientStyle(0x091634, 0x091634, 0x1a3466, 0x1a3466, 1);
      g.fillRect(0, 0, w, WORLD_HEIGHT);
      g.fillStyle(0xfef08a, 0.95);
      g.fillCircle(300, 82, 26);
      g.fillStyle(0x091634, 1);
      g.fillCircle(312, 76, 22);
      for (const mx of [180, 700, 1280, 1920]) {
        g.fillStyle(0x1e3a5f, 0.72);
        g.fillTriangle(mx - 190, 496, mx, 210, mx + 190, 496);
        g.fillStyle(0xe2e8f0, 0.65);
        g.fillTriangle(mx, 210, mx - 52, 286, mx + 52, 286);
      }
      for (const hx of [260, 960, 1740]) {
        g.fillStyle(0x451a03, 0.9);
        g.fillRect(hx, 412, 92, 84);
        g.fillStyle(0x991b1b, 0.95);
        g.fillTriangle(hx - 10, 412, hx + 46, 366, hx + 102, 412);
        g.fillStyle(0xfef08a, 0.85);
        g.fillRect(hx + 16, 434, 20, 20);
        g.fillRect(hx + 56, 434, 20, 20);
        this.add.image(hx + 128, 478, 'obj_christmas_tree').setScale(1.4).setAlpha(0.9).setDepth(1);
      }
    } else if (this.stageNum <= 4) {
      const topCol = this.stageNum === 3 ? 0x0b132b : 0x0d1729;
      const botCol = this.stageNum === 4 ? 0x292524 : 0x1e293b;
      g.fillGradientStyle(topCol, topCol, botCol, botCol, 1);
      g.fillRect(0, 0, w, WORLD_HEIGHT);

      // Blueprint grid
      g.lineStyle(1, 0x38bdf8, 0.11);
      for (let x = 0; x < w; x += 40) g.lineBetween(x, 0, x, WORLD_HEIGHT);
      for (let y = 0; y < WORLD_HEIGHT; y += 40) g.lineBetween(0, y, w, y);

      // Steel gantry & X-trusses
      g.fillStyle(0xd97706, 0.72);
      g.fillRect(40, 44, w - 80, 18);
      for (let cx = 120; cx < w - 120; cx += 440) {
        g.fillStyle(0x334155, 0.85);
        g.fillRect(cx, 44, 22, 452);
        g.lineStyle(2, 0x64748b, 0.5);
        g.strokeRect(cx + 22, 66, 200, 36);
        g.lineBetween(cx + 22, 66, cx + 222, 102);
        g.lineBetween(cx + 222, 66, cx + 22, 102);
      }
    } else {
      // Stage 5: Aarbee Structures Festive Plaza
      g.fillGradientStyle(0x131b3a, 0x131b3a, 0x2a1f45, 0x2a1f45, 1);
      g.fillRect(0, 0, w, WORLD_HEIGHT);
      g.fillStyle(0x1e3a8a, 0.82);
      g.fillRect(1020, 120, 24, 376);
      g.fillRect(1380, 120, 24, 376);
      g.fillStyle(0xfbbf24, 0.92);
      g.fillRect(1010, 110, 404, 24);
      this.add
        .text(1212, 122, '★ WELCOME TO AARBEE STRUCTURES ★', {
          fontFamily: 'monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#0b1426',
        })
        .setOrigin(0.5)
        .setDepth(2);
      this.add.image(360, 476, 'obj_christmas_tree').setScale(1.5).setDepth(1);
      this.add.image(1540, 476, 'obj_christmas_tree').setScale(1.6).setDepth(1);
      this.add.image(2340, 476, 'obj_christmas_tree').setScale(1.6).setDepth(1);
    }

    // Twinkling stars
    for (let i = 0; i < 95; i++) {
      g.fillStyle(0xffffff, i % 4 === 0 ? 0.9 : 0.55);
      g.fillRect((i * 239) % w, 16 + ((i * 73) % 180), 2, 2);
    }

    // Stage Banner Signpost
    this.add
      .text(140, 140, (this.levelData?.name || `STAGE ${this.stageNum}`).toUpperCase(), {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#fde047',
        backgroundColor: '#081224',
        padding: { x: 8, y: 4 },
      })
      .setDepth(1);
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
    this.ladders.push(new Phaser.Geom.Rectangle(x - 18, topY - 26, 36, botY - topY + 34));
  }

  buildPlatformsFromPlan(plan) {
    (plan.groundSegments || []).forEach((seg) => {
      this.addPlatformStrip(seg.x, seg.w, GROUND_Y, seg.theme, false);
    });
    (plan.platforms || []).forEach((p) => {
      this.addPlatformStrip(p.x, p.w, p.y, p.theme, true);
    });
    (plan.ladders || []).forEach((l) => {
      this.addLadder(l.x, l.topY, l.botY);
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
      if (cfg.axis === 'x') sp.body.setVelocityX(cfg.speed);
      else sp.body.setVelocityY(cfg.speed);
      this.movingPlats.push({
        sprite: sp,
        axis: cfg.axis,
        min: cfg.axis === 'y' ? cfg.minY : cfg.minX,
        max: cfg.axis === 'y' ? cfg.maxY : cfg.maxX,
        speed: cfg.speed,
        dir: 1,
      });
    });
  }

  spawnSprings(xs) {
    this.springGroup = this.physics.add.staticGroup();
    xs.forEach((sx) => {
      const pad = this.springGroup.create(sx, GROUND_Y - 20, 'spring_pad').setDepth(3);
      pad.refreshBody();
    });

    this.physics.add.overlap(this.playerSprite, this.springGroup, (_pl, pad) => {
      if (this.playerSprite.body.velocity.y >= -40) {
        this.isClimbing = false;
        this.springBoostActive = true;
        this.playerSprite.body.allowGravity = true;
        this.playerSprite.setVelocityY(-640);
        this.jumpsUsed = 1;
        this.playSquashStretch(0.84, 1.2, 160);
        audioEngine.playSfx('spring');
        this.spawnFloatingText(pad.x, pad.y - 24, 'BOING!', '#fde047');
        this.tweens.add({ targets: pad, scaleY: 0.65, duration: 90, yoyo: true });
      }
    });
  }

  spawnCheckpoints(points) {
    points.forEach((cp) => {
      const flag = this.physics.add.staticSprite(cp.x, GROUND_Y - 38, 'checkpoint_flag').setDepth(3);
      flag.refreshBody();
      let activated = false;
      const tag = this.add
        .text(cp.x, GROUND_Y - 72, cp.label, {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#e2e8f0',
          backgroundColor: '#081224',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(4);

      this.physics.add.overlap(this.playerSprite, flag, () => {
        if (activated) return;
        activated = true;
        this.respawnPos = { x: cp.x, y: GROUND_Y - 50 };
        flag.setTint(0x4ade80);
        tag.setText('✓ CHECKPOINT');
        tag.setColor('#6ef0a5');
        audioEngine.playSfx('checkpoint');
        this.spawnFloatingText(cp.x, GROUND_Y - 84, 'CHECKPOINT!', '#6ef0a5');
      });
    });
  }

  spawnCollectibles(items) {
    this.collectibleGroup = this.physics.add.group({ allowGravity: false });
    const giftTextures = ['collectible_gift_red', 'collectible_gift_green', 'collectible_gift_gold'];
    this.totalGifts = items.length;

    items.forEach((c, i) => {
      const cfg = COLLECTIBLE_VALUES[c.type] || COLLECTIBLE_VALUES.gift;
      const tex = c.type === 'gift' ? giftTextures[i % 3] : cfg.tex;
      const item = this.collectibleGroup.create(c.x, c.y, tex).setDepth(3);
      item.setData('cType', c.type);
      item.setData('xp', cfg.xp);
      item.setData('label', cfg.label);
      if (!this.isReducedMotion()) {
        this.tweens.add({
          targets: item,
          y: c.y - 6,
          duration: 700 + (i % 5) * 80,
          yoyo: true,
          repeat: -1,
        });
      }
    });

    this.physics.add.overlap(this.playerSprite, this.collectibleGroup, (_pl, item) => {
      const ix = item.x;
      const iy = item.y;
      const cType = item.getData('cType');
      const xp = Number(item.getData('xp') || 25);
      const label = item.getData('label') || 'ITEM';
      item.destroy();

      const now = this.getClockMs();
      this.pickupCombo = now - this.lastPickupAtMs <= 2400 ? this.pickupCombo + 1 : 1;
      this.lastPickupAtMs = now;
      this.giftsCollected += 1;
      this.levelXpEarned += xp;
      if (cType === 'bonus') this.bonusCollected += 1;

      audioEngine.playSfx(cType === 'bonus' ? 'powerup' : 'collect');
      this.spawnGiftSparkles(ix, iy);
      const msg = this.pickupCombo > 1 ? `${label} x${this.pickupCombo}! +${xp} XP` : `${label} +${xp} XP`;
      this.spawnFloatingText(ix, iy - 14, msg, '#fde047');
      this.callbacks.onScoreDelta?.(xp, `${label} collected (+${xp} XP)`);
      this.notifyHud({ justCollectedGift: true });
    });
  }

  spawnPowerups(items) {
    this.powerupGroup = this.physics.add.group({ allowGravity: false });
    items.forEach((p, idx) => {
      const sprite = this.powerupGroup.create(p.x, p.y, `power_${p.type}`).setDepth(4);
      sprite.setData('powerType', p.type);
      const tag = this.add
        .text(p.x, p.y - 22, p.tag, {
          fontFamily: 'monospace',
          fontSize: '10px',
          backgroundColor: '#081224',
          color: '#7dd3fc',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(4);
      sprite.setData('tag', tag);
      if (!this.isReducedMotion()) {
        this.tweens.add({ targets: [sprite, tag], y: '-=6', duration: 820 + idx * 70, yoyo: true, repeat: -1 });
      }
    });

    this.physics.add.overlap(this.playerSprite, this.powerupGroup, (_pl, item) => {
      const pType = item.getData('powerType');
      const tag = item.getData('tag');
      const ix = item.x;
      const iy = item.y;
      if (tag) tag.destroy();
      item.destroy();
      const now = this.getClockMs();
      audioEngine.playSfx('powerup');
      if (pType === 'jump') {
        this.powerState.jumpUntil = now + 22000;
        this.spawnFloatingText(ix, iy - 16, '2x JUMP!', '#7dd3fc');
        this.callbacks.onToast?.('Rocket Boots active (22s)! Press Space mid-air to Double Jump!');
      } else if (pType === 'speed') {
        this.powerState.speedUntil = now + 18000;
        this.spawnFloatingText(ix, iy - 16, 'TURBO SPEED!', '#38bdf8');
        this.callbacks.onToast?.('North Pole Turbo active (18s)!');
      } else if (pType === 'shield') {
        this.powerState.hasShield = true;
        this.spawnFloatingText(ix, iy - 16, 'SHIELD ON!', '#5eead4');
        this.callbacks.onToast?.('Safety Shield equipped — blocks 1 hit!');
      }
      this.notifyHud();
    });
  }

  spawnHazards(plan) {
    this.hazardsGroup = this.physics.add.staticGroup();

    (plan.icicles || []).forEach((x) => {
      const hz = this.hazardsGroup.create(x, GROUND_Y - 22, 'hazard_icicle').setDepth(3);
      hz.refreshBody();
    });
    (plan.bolts || []).forEach((x) => {
      const hz = this.hazardsGroup.create(x, GROUND_Y - 24, 'hazard_bolt').setDepth(3);
      hz.refreshBody();
    });
    (plan.sparks || []).forEach((x) => {
      const hz = this.hazardsGroup.create(x, GROUND_Y - 22, 'hazard_spark').setDepth(3);
      hz.refreshBody();
    });

    this.physics.add.overlap(this.playerSprite, this.hazardsGroup, (_pl, hz) => {
      this.handleHazardHit('Ouch! Hit an obstacle!', hz);
    });

    // Patrolling Arc Drones
    this.droneGroup = this.physics.add.group({ allowGravity: false });
    (plan.drones || []).forEach((cfg) => {
      const sp = this.droneGroup.create(cfg.x, cfg.y, 'hazard_drone').setDepth(4);
      sp.body.setSize(22, 18).setOffset(3, 3);
      this.drones.push({ sprite: sp, minX: cfg.minX, maxX: cfg.maxX, speed: cfg.speed, dir: 1 });
    });

    this.physics.add.overlap(this.playerSprite, this.droneGroup, (_pl, drone) => {
      this.handleHazardHit('Bumped into an arc drone!', drone);
    });

    // Falling Steel Plates (Level 4)
    this.fallingPlateGroup = this.physics.add.group({ allowGravity: false });
    (plan.fallingPlates || []).forEach((cfg) => {
      const plate = this.fallingPlateGroup.create(cfg.x, 76, 'hazard_plate').setDepth(4);
      plate.body.setSize(38, 16).setOffset(3, 2);
      const warn = this.add
        .text(cfg.x, 42, '⚠ PLATE', {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fca5a5',
          backgroundColor: '#7f1d1d',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(4);
      this.fallingPlates.push({
        sprite: plate,
        warn,
        baseX: cfg.x,
        startY: 76,
        state: 'waiting', // 'waiting' | 'telegraph' | 'falling'
        nextCycleAt: (cfg.delayMs || 0) + 900,
      });
    });

    this.physics.add.overlap(this.playerSprite, this.fallingPlateGroup, (_pl, plate) => {
      this.handleHazardHit('Dodged too late — falling steel plate!', plate);
    });
  }

  spawnInteractiveStations(slots) {
    const levelPuzzles = (this.contentData.puzzles || []).filter(
      (p) => p.active && p.levelId === this.levelData.id
    );
    const levelEggs = (this.contentData.easterEggs || []).filter(
      (e) => e.active && e.levelId === this.levelData.id
    );
    const defaultSlots = slots.length ? slots : [{ x: 900, y: GROUND_Y - 40 }];
    const itemsToPlace = [
      ...levelPuzzles.map((p) => ({ kind: 'puzzle', data: p, tex: `obj_${p.objectType || 'terminal'}` })),
      ...levelEggs.slice(0, Math.max(0, defaultSlots.length - levelPuzzles.length)).map((e) => ({
        kind: 'egg',
        data: e,
        tex: `obj_${e.hiddenObject || 'blueprint_rack'}`,
      })),
    ];

    itemsToPlace.forEach((entry, idx) => {
      const slot = defaultSlots[idx % defaultSlots.length];
      const offsetX = idx >= defaultSlots.length ? 90 : 0;
      const sx = slot.x + offsetX;
      const sy = slot.y;
      const tex = this.textures.exists(entry.tex) ? entry.tex : 'obj_terminal';
      const sprite = this.add.image(sx, sy, tex).setDepth(3);
      const badge = this.add
        .text(sx, sy - 28, '', {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fde047',
          backgroundColor: '#0b1633',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(5);
      this.interactiveItems.push({ ...entry, x: sx, y: sy, sprite, badge });
    });
  }

  isInteractiveCompleted(item) {
    const prog = this.playerProfile?.progress;
    if (!prog) return false;
    if (item.kind === 'puzzle') return (prog.solvedPuzzles || []).includes(item.data.id);
    if (item.kind === 'egg') return (prog.discoveredEggs || []).includes(item.data.id);
    return false;
  }

  hasUnsolvedGatekeepers() {
    return this.interactiveItems.some(
      (item) => item.kind === 'puzzle' && item.data.isGatekeeper && !this.isInteractiveCompleted(item)
    );
  }

  refreshInteractiveBadges() {
    this.interactiveItems.forEach((item) => {
      const done = this.isInteractiveCompleted(item);
      if (item.badge) {
        if (done) {
          item.badge.setText('✓ DONE');
          item.badge.setColor('#86efac');
        } else if (item.kind === 'puzzle') {
          item.badge.setText(item.data.isGatekeeper ? '★ KEY CHECK [E]' : '✨ BONUS [E]');
          item.badge.setColor(item.data.isGatekeeper ? '#fde047' : '#7dd3fc');
        } else {
          item.badge.setText('🥚 CLUE [E]');
          item.badge.setColor('#a7f3d0');
        }
      }
    });
    if (this.finishGateTag) {
      if (this.hasUnsolvedGatekeepers()) {
        this.finishGateTag.setText('🔒 SOLVE ★ CHECK');
        this.finishGateTag.setBackgroundColor('#7f1d1d');
      } else {
        this.finishGateTag.setText('GATE OPEN ★\n▼');
        this.finishGateTag.setBackgroundColor('#14532d');
      }
    }
    this.callbacks?.onNearestChanged?.(this.nearestInteractive || null);
  }

  updateNearestInteractive() {
    if (!this.playerSprite || this.interactiveItems.length === 0) return;
    let best = null;
    let bestDist = 66;
    for (const item of this.interactiveItems) {
      const dist = Phaser.Math.Distance.Between(this.playerSprite.x, this.playerSprite.y, item.x, item.y);
      if (dist <= bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    if (best !== this.nearestInteractive) {
      this.nearestInteractive = best;
      this.callbacks?.onNearestChanged?.(best);
    }
  }

  triggerNearestInteraction() {
    if (this.isModalPaused || this.runFinished || !this.nearestInteractive) return;
    const item = this.nearestInteractive;
    audioEngine.playSfx('interact');
    if (item.kind === 'puzzle') {
      this.callbacks?.onOpenPuzzle?.(item.data);
    } else if (item.kind === 'egg') {
      this.callbacks?.onOpenEgg?.(item.data);
    }
  }

  handleHazardHit(reason, hazardSprite = null) {
    const now = this.getClockMs();
    if (now < this.invulnUntil || this.runFinished) return;

    if (this.powerState.hasShield) {
      this.powerState.hasShield = false;
      this.invulnUntil = now + 2000;
      audioEngine.playSfx('shieldBreak');
      this.cameras.main.flash(180, 56, 189, 248);
      this.spawnFloatingText(this.playerSprite.x, this.playerSprite.y - 24, 'SHIELD SAVED YOU!', '#7dd3fc');
      this.callbacks.onToast?.('Safety Shield absorbed the hit!');
      this.notifyHud();
      return;
    }

    this.hearts = Math.max(0, this.hearts - 1);
    this.collisionCount += 1;
    this.invulnUntil = now + 1600;
    this.isClimbing = false;
    audioEngine.playSfx('hurt');
    this.cameras.main.shake(150, 0.007);
    this.cameras.main.flash(140, 239, 68, 68);

    if (this.hearts > 0) {
      const dir = hazardSprite && this.playerSprite.x < hazardSprite.x ? -1 : 1;
      this.knockbackUntil = now + 260;
      this.playerSprite.body.allowGravity = true;
      this.playerSprite.setVelocity(dir * 230, -290);
      this.playSquashStretch(1.18, 0.84, 130);
      this.spawnFloatingText(this.playerSprite.x, this.playerSprite.y - 28, `♥ ${this.hearts}/${this.maxHearts}`, '#fca5a5');
      this.callbacks.onToast?.(`${reason} (${this.hearts} hearts left)`);
    } else {
      this.respawnAtCheckpoint('Respawned at checkpoint with full hearts — keep going!');
    }
    this.notifyHud();
  }

  respawnAtCheckpoint(toastMsg) {
    this.hearts = this.maxHearts;
    this.knockbackUntil = 0;
    this.isClimbing = false;
    this.playerSprite.setPosition(this.respawnPos.x, this.respawnPos.y);
    this.playerSprite.setVelocity(0, 0);
    this.spawnFloatingText(this.respawnPos.x, this.respawnPos.y - 36, 'CHECKPOINT ♥♥♥', '#86efac');
    this.callbacks.onToast?.(toastMsg);
  }

  spawnFinishGate() {
    const hqX = this.finishX;
    if (this.stageNum === 5) {
      const hqY = GROUND_Y - 106;
      this.add.image(hqX, hqY, 'aarbee_hq').setDepth(2);
      this.add
        .text(hqX, hqY - 38, 'AARBEE\nSTRUCTURES', {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fde047',
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(3);
    }

    const beacon = this.add.image(hqX - (this.stageNum === 5 ? 92 : 0), GROUND_Y - 48, 'finish_flag_beacon').setDepth(3);
    this.finishGateTag = this.add
      .text(beacon.x, GROUND_Y - 98, 'GATE OPEN ★\n▼', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#14532d',
        padding: { x: 6, y: 3 },
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(4);
    if (!this.isReducedMotion()) {
      this.tweens.add({ targets: [beacon, this.finishGateTag], y: '-=6', duration: 650, yoyo: true, repeat: -1 });
    }

    const finishZone = this.add.zone(hqX, GROUND_Y - 40, 84, 88);
    this.physics.world.enable(finishZone);
    finishZone.body.setAllowGravity(false);
    finishZone.body.setImmovable(true);

    this.physics.add.overlap(this.playerSprite, finishZone, () => {
      if (this.runFinished) return;
      if (this.hasUnsolvedGatekeepers()) {
        const now = this.getClockMs();
        if (now - this.gateLockedNoticeAt > 2500) {
          this.gateLockedNoticeAt = now;
          audioEngine.playSfx('error');
          this.spawnFloatingText(hqX, GROUND_Y - 118, 'SOLVE ★ CHALLENGE FIRST!', '#fca5a5');
          this.callbacks.onToast?.('Complete the ★ Key Challenge in this stage (press E / E ACT) to unlock the gate!');
        }
        return;
      }

      this.runFinished = true;
      finishZone.body.enable = false;
      this.runTimer?.stop();
      const elapsedMs = this.getClockMs();
      const elapsedSeconds = Math.max(1, Math.round(elapsedMs / 1000));
      this.clearTouchState();
      this.setPausedState(true, 'finish');
      if (this.playerSprite?.body) {
        this.playerSprite.setVelocity(0, 0);
        this.playerSprite.body.moves = false;
      }
      audioEngine.playSfx('levelComplete');
      if (this.callbacks.onCollectFragment) {
        this.callbacks.onCollectFragment(this.levelData, elapsedSeconds, {
          elapsedMs,
          giftsCollected: this.giftsCollected,
          totalGifts: this.totalGifts,
          bonusCollected: this.bonusCollected,
          levelXpEarned: this.levelXpEarned,
          collisions: this.collisionCount,
          heartsRemaining: this.hearts,
        });
      }
    });
  }

  createAmbientSnow() {
    this.snowParticles = [];
    for (let i = 0; i < 45; i++) {
      const dot = this.add
        .rectangle(
          Phaser.Math.Between(0, this.worldWidth),
          Phaser.Math.Between(0, WORLD_HEIGHT),
          3,
          3,
          0xf8fafc,
          0.6
        )
        .setDepth(2);
      this.snowParticles.push({ dot, speed: Phaser.Math.FloatBetween(20, 48) });
    }
  }

  isReducedMotion() {
    return Boolean(
      this.contentData?.settings?.reducedAnimation ||
        (typeof document !== 'undefined' && document.body.classList.contains('reduced-motion'))
    );
  }

  playSquashStretch(scaleX, scaleY, duration = 120) {
    if (!this.playerVisual || this.isReducedMotion()) return;
    this.tweens.killTweensOf(this.playerVisual);
    this.playerVisual.setScale(scaleX, scaleY);
    this.tweens.add({
      targets: this.playerVisual,
      scaleX: 1,
      scaleY: 1,
      duration,
      ease: 'Back.easeOut',
    });
  }

  spawnDustPuff(x, y) {
    if (this.isReducedMotion()) return;
    for (let i = 0; i < 5; i++) {
      const p = this.add
        .image(x + Phaser.Math.Between(-10, 10), y - 2, 'fx_dust')
        .setDepth(5)
        .setAlpha(0.85)
        .setScale(Phaser.Math.FloatBetween(0.7, 1.2));
      this.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-22, 22),
        y: p.y - Phaser.Math.Between(6, 18),
        alpha: 0,
        scale: 0.3,
        duration: 280,
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  spawnGiftSparkles(x, y) {
    if (this.isReducedMotion()) return;
    for (let i = 0; i < 7; i++) {
      const angle = (Math.PI * 2 * i) / 7;
      const dist = Phaser.Math.Between(16, 30);
      const sp = this.add.image(x, y, 'fx_sparkle_gold').setDepth(9).setScale(1.1);
      this.tweens.add({
        targets: sp,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 8,
        alpha: 0,
        scale: 0.4,
        duration: 360,
        ease: 'Cubic.easeOut',
        onComplete: () => sp.destroy(),
      });
    }
  }

  spawnOneTimeHint(id, x, y, message) {
    if (this.shownHints.has(id)) return;
    this.shownHints.add(id);
    const hint = this.add
      .text(x, y, message, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef08a',
        backgroundColor: '#0b1633',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(11);
    this.tweens.add({
      targets: hint,
      y: y - 16,
      alpha: 0,
      delay: 1900,
      duration: 500,
      onComplete: () => hint.destroy(),
    });
  }

  spawnFloatingText(x, y, text, color = '#fde047') {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color,
        stroke: '#060c18',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(12);

    this.tweens.add({
      targets: label,
      y: y - 30,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  getClockMs() {
    return this.runTimer ? this.runTimer.getElapsedMs() : 0;
  }

  setTouchState(partial) {
    if (this.isModalPaused || this.runFinished) return;
    this.touchState = { ...this.touchState, ...partial };
  }

  clearTouchState() {
    this.touchState = { left: false, right: false, up: false, down: false, jump: false };
    this.prevTouchJump = false;
    this.callbacks?.onTouchCleared?.();
  }

  setPausedState(paused, reason = 'modal') {
    if (this.runFinished && !paused) return;
    if (paused) {
      this.pauseReasons.add(reason);
    } else {
      this.pauseReasons.delete(reason);
    }
    const shouldPause = this.runFinished || this.pauseReasons.size > 0;
    this.isModalPaused = shouldPause;
    if (shouldPause) {
      this.runTimer?.pause(reason);
      this.clearTouchState();
    } else {
      this.runTimer?.resume(reason);
    }
    if (this.input?.keyboard) {
      this.input.keyboard.enabled = !shouldPause;
      if (this.input.keyboard.manager) {
        this.input.keyboard.manager.enabled = !shouldPause;
      }
      if (shouldPause) {
        this.input.keyboard.disableGlobalCapture?.();
        this.input.keyboard.resetKeys?.();
      } else {
        this.input.keyboard.enableGlobalCapture?.();
        if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }
    }
    if (shouldPause && this.playerSprite?.body) {
      this.playerSprite.setVelocity(0, 0);
    }
    this.physics.world.isPaused = shouldPause;
  }

  notifyHud(extra = {}) {
    if (!this.callbacks?.onHudUpdate || !this.playerSprite) return;
    const now = this.getClockMs();
    const activePowers = [];
    if (this.powerState?.hasShield) activePowers.push('🛡️ Shield');
    if (this.powerState?.jumpUntil > now) {
      activePowers.push(`🪽 2x Jump ${Math.ceil((this.powerState.jumpUntil - now) / 1000)}s`);
    }
    if (this.powerState?.speedUntil > now) {
      activePowers.push(`⚡ Turbo ${Math.ceil((this.powerState.speedUntil - now) / 1000)}s`);
    }
    const progressRatio = Phaser.Math.Clamp((this.playerSprite.x - 80) / ((this.finishX || 2400) - 80), 0, 1);
    this.callbacks.onHudUpdate({
      collectedCount: this.giftsCollected,
      collectiblesTarget: this.totalGifts || 0,
      giftsCollected: this.giftsCollected,
      totalGifts: this.totalGifts || 0,
      bonusCollected: this.bonusCollected,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      comboCount: this.pickupCombo,
      progressRatio,
      stageNum: this.stageNum,
      zoneName: this.currentZoneName,
      elapsedMs: now,
      elapsedSeconds: Math.floor(now / 1000),
      activePowers,
      ...extra,
    });
  }

  update(_time, delta) {
    if (this.isModalPaused || this.runFinished || !this.playerSprite?.body) return;

    const dt = Math.min(delta, 50) / 1000;
    const now = this.getClockMs();
    const pxPos = this.playerSprite.x;

    const plan = this.getStagePlan(this.stageNum);
    (plan.hints || []).forEach((h) => {
      if (pxPos >= h.triggerX) this.spawnOneTimeHint(h.id, h.x, h.y, h.text);
    });

    // Stage 5 festive fireworks
    if (this.stageNum === 5 && !this.isReducedMotion()) {
      this.fireworksTimer += delta;
      if (this.fireworksTimer >= 1200) {
        this.fireworksTimer = 0;
        const fx = Phaser.Math.Between(Math.max(200, pxPos - 260), Math.min(this.worldWidth - 100, pxPos + 360));
        const fy = Phaser.Math.Between(80, 190);
        this.spawnGiftSparkles(fx, fy);
      }
    }

    // Pit fall protection (infinite lives: lose 1 heart or respawn at safe checkpoint)
    if (this.playerSprite.y > WORLD_HEIGHT - 6) {
      this.hearts = Math.max(0, this.hearts - 1);
      this.collisionCount += 1;
      this.invulnUntil = now + 1500;
      audioEngine.playSfx('hurt');
      if (this.hearts <= 0) {
        this.respawnAtCheckpoint('Fell in gap — respawned at checkpoint with full hearts!');
      } else {
        this.isClimbing = false;
        this.playerSprite.setPosition(this.respawnPos.x, this.respawnPos.y);
        this.playerSprite.setVelocity(0, 0);
        this.spawnFloatingText(this.respawnPos.x, this.respawnPos.y - 30, `♥ ${this.hearts}/${this.maxHearts}`, '#fca5a5');
        this.callbacks.onToast?.(`Watch the gap! (${this.hearts} hearts left)`);
      }
      this.notifyHud();
      return;
    }

    if (this.snowParticles) {
      for (const p of this.snowParticles) {
        p.dot.y += p.speed * dt;
        if (p.dot.y > WORLD_HEIGHT) {
          p.dot.y = -4;
          p.dot.x = Phaser.Math.Between(0, this.worldWidth);
        }
      }
    }

    // Falling plates cycle
    for (const fp of this.fallingPlates) {
      if (fp.state === 'waiting' && now >= fp.nextCycleAt) {
        fp.state = 'telegraph';
        fp.nextCycleAt = now + 750;
        fp.warn.setVisible(true);
        fp.sprite.setTint(0xfef08a);
      } else if (fp.state === 'telegraph' && now >= fp.nextCycleAt) {
        fp.state = 'falling';
        fp.sprite.clearTint();
        fp.sprite.body.setVelocityY(320);
      } else if (fp.state === 'falling' && fp.sprite.y > WORLD_HEIGHT + 30) {
        fp.state = 'waiting';
        fp.sprite.setPosition(fp.baseX, fp.startY);
        fp.sprite.body.setVelocityY(0);
        fp.nextCycleAt = now + 1300;
      }
    }

    // Velocity-driven moving platforms + carry velocity
    let carryVx = 0;
    let carryVy = 0;
    const pb = this.playerSprite.body;
    for (const mp of this.movingPlats) {
      if (mp.axis === 'x') {
        if (mp.sprite.x >= mp.max && mp.dir > 0) mp.dir = -1;
        else if (mp.sprite.x <= mp.min && mp.dir < 0) mp.dir = 1;
        mp.sprite.body.setVelocity(mp.speed * mp.dir, 0);
      } else {
        if (mp.sprite.y >= mp.max && mp.dir > 0) mp.dir = -1;
        else if (mp.sprite.y <= mp.min && mp.dir < 0) mp.dir = 1;
        mp.sprite.body.setVelocity(0, mp.speed * mp.dir);
      }

      const mb = mp.sprite.body;
      const onThisPlat =
        (pb.blocked.down || pb.touching.down) &&
        Math.abs(pb.bottom - mb.top) <= 10 &&
        pb.right > mb.left &&
        pb.left < mb.right;
      if (onThisPlat) {
        carryVx = mb.velocity.x;
        carryVy = mb.velocity.y;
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

    this.updateNearestInteractive();

    const moveLeft = this.cursors.left.isDown || this.keys.a.isDown || this.touchState.left;
    const moveRight = this.cursors.right.isDown || this.keys.d.isDown || this.touchState.right;
    const moveUp = this.cursors.up.isDown || this.keys.w.isDown || this.touchState.up;
    const moveDown = this.cursors.down.isDown || this.keys.s.isDown || this.touchState.down;

    const touchJumpJustPressed = Boolean(this.touchState.jump && !this.prevTouchJump);
    this.prevTouchJump = Boolean(this.touchState.jump);
    const spaceJustPressed = Phaser.Input.Keyboard.JustDown(this.keys.space) || touchJumpJustPressed;
    const upJustPressed =
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w);
    const jumpHeld =
      this.keys.space.isDown ||
      this.cursors.up.isDown ||
      this.keys.w.isDown ||
      this.touchState.jump;

    const pRect = this.playerSprite.getBounds();
    const onLadder = this.ladders.some((r) => Phaser.Geom.Rectangle.Overlaps(r, pRect));
    const onGround = this.playerSprite.body.blocked.down || this.playerSprite.body.touching.down;

    if (!this.wasOnGround && onGround && !this.isClimbing) {
      this.spawnDustPuff(this.playerSprite.x, pb.bottom);
      this.playSquashStretch(1.2, 0.82, 120);
    }
    this.wasOnGround = onGround;

    if (pb.velocity.y >= 0) {
      this.springBoostActive = false;
    }

    if (!onLadder) {
      this.isClimbing = false;
    } else if (!this.isClimbing && (moveUp || (moveDown && !onGround))) {
      this.isClimbing = true;
      this.springBoostActive = false;
    }

    if (spaceJustPressed || (!this.isClimbing && !onLadder && upJustPressed)) {
      this.jumpBufferUntil = now + 120;
    }

    const hasTurbo = this.powerState.speedUntil > now;
    const hasDoubleJump = this.powerState.jumpUntil > now;
    const speed = hasTurbo ? 375 : 265;
    const inKnockback = now < this.knockbackUntil;

    if (!inKnockback) {
      if (moveLeft) {
        this.playerSprite.setVelocityX(-speed + carryVx);
        this.facingDir = -1;
      } else if (moveRight) {
        this.playerSprite.setVelocityX(speed + carryVx);
        this.facingDir = 1;
      } else {
        this.playerSprite.setVelocityX(carryVx);
      }
    }

    if (carryVy > 0 && pb.velocity.y >= 0 && !this.isClimbing) {
      this.playerSprite.setVelocityY(Math.max(pb.velocity.y, carryVy));
    }

    if (onGround || this.isClimbing) {
      this.jumpsUsed = 0;
      this.coyoteUntil = now + 115;
    }

    const jumpPower = hasDoubleJump ? -500 : -475;
    const wantsJump = now <= this.jumpBufferUntil;

    if (this.isClimbing) {
      this.playerSprite.body.allowGravity = false;
      this.playerSprite.body.setGravityY(0);
      if (spaceJustPressed) {
        this.isClimbing = false;
        this.jumpBufferUntil = 0;
        this.playerSprite.body.allowGravity = true;
        this.playerSprite.setVelocityY(jumpPower);
        this.jumpsUsed = 1;
        this.playSquashStretch(0.86, 1.16, 120);
        audioEngine.playSfx('jump');
      } else if (moveUp) {
        this.playerSprite.setVelocityY(-215);
      } else if (moveDown) {
        if (onGround) {
          this.isClimbing = false;
          this.playerSprite.body.allowGravity = true;
        } else {
          this.playerSprite.setVelocityY(215);
        }
      } else {
        this.playerSprite.setVelocityY(0);
      }
    } else {
      this.playerSprite.body.allowGravity = true;
      this.playerSprite.body.setGravityY(pb.velocity.y > 0 ? 420 : 0);

      const canFirstJump = this.jumpsUsed === 0 && (onGround || now <= this.coyoteUntil);
      const canDoubleJump = hasDoubleJump && this.jumpsUsed === 1 && (spaceJustPressed || upJustPressed);
      if ((wantsJump && canFirstJump) || canDoubleJump) {
        this.jumpBufferUntil = 0;
        this.springBoostActive = false;
        this.playerSprite.setVelocityY(jumpPower);
        this.jumpsUsed += 1;
        this.playSquashStretch(0.86, 1.16, 120);
        audioEngine.playSfx(this.jumpsUsed === 2 ? 'powerup' : 'jump');
      } else if (!jumpHeld && pb.velocity.y < -150 && !this.springBoostActive) {
        this.playerSprite.setVelocityY(pb.velocity.y * 0.52);
      }
    }

    if (this.playerVisual) {
      this.playerVisual.setPosition(this.playerSprite.x, this.playerSprite.y + 21);
      this.playerVisual.setFlipX(this.facingDir < 0);
      if (moveLeft || moveRight) {
        this.walkAnimTimer += delta;
        if (this.walkAnimTimer >= 130) {
          this.walkAnimTimer = 0;
          this.walkFrame = 1 - this.walkFrame;
          this.playerVisual.setTexture(this.walkFrame ? 'player_santa_walk' : 'player_santa');
        }
      } else {
        this.playerVisual.setTexture('player_santa');
      }
      if (now < this.invulnUntil) {
        this.playerVisual.setAlpha(Math.floor(now / 85) % 2 === 0 ? 0.4 : 1);
      } else {
        this.playerVisual.setAlpha(1);
      }
      this.playerVisual.setTint(hasTurbo ? 0xfef08a : 0xffffff);
    }

    const targetOffset = this.facingDir * 85;
    this.camLookAheadX = Phaser.Math.Linear(this.camLookAheadX, targetOffset, Math.min(1, dt * 4.5));
    this.cameras.main.setFollowOffset(-this.camLookAheadX, 16);

    if (this.shieldAura) {
      this.shieldAura.setVisible(this.powerState.hasShield);
      if (this.powerState.hasShield) {
        this.shieldAura.setPosition(this.playerSprite.x, this.playerSprite.y);
      }
    }
  }
}
