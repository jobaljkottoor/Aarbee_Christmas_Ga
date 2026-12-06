import Phaser from 'phaser';
import { applyNearestFiltering, generatePixelTextures, preloadCC0Packs } from './pixelSprites.js';
import { audioEngine } from '../core/audioEngine.js';
import { RunTimer } from '../core/runTimer.js';
import { STEEL_TERMS } from '../core/steelTerms.js';

const WORLD_HEIGHT = 540;
const GROUND_Y = 472;
const SCENE_2_END = 11200;
const SCENE_3_END = 23600;
const WORLD_WIDTH = 36000;
const FINISH_X = 35450;

const XP_VALUES = {
  star: { xp: 50, tex: 'collectible_star', label: 'STAR' },
  gift: { xp: 100, tex: 'collectible_gift_red', label: 'GIFT' },
  bolt: { xp: 25, tex: 'collectible_bolt', label: 'BOLT' },
  blueprint: { xp: 75, tex: 'collectible_blueprint', label: 'BLUEPRINT' },
  special: { xp: 150, tex: 'collectible_special', label: 'SPECIAL' },
  candy: { xp: 20, tex: 'collectible_candy', label: 'CANDY' },
};

export class RunnerScene extends Phaser.Scene {
  constructor() {
    super({ key: 'RunnerScene' });
    this.touchState = { jump: false, slide: false };
    this.isPaused = false;
    this.pauseReasons = new Set();
    this.runFinished = false;
  }

  init(data) {
    this.ctxData = data || {};
    this.callbacks = this.ctxData.callbacks || {};
    this.runTimer = this.ctxData.runTimer || new RunTimer();
    this.touchState = { jump: false, slide: false };
    this.isPaused = false;
    this.pauseReasons = new Set();
    this.runFinished = false;
  }

  preload() {
    preloadCC0Packs(this);
  }

  create() {
    applyNearestFiltering(this);
    generatePixelTextures(this, this.ctxData?.content?.assets || []);

    this.stats = {
      xp: 0,
      giftsCollected: 0,
      starsCollected: 0,
      boltsCollected: 0,
      blueprintsCollected: 0,
      specialsCollected: 0,
      obstaclesAvoided: 0,
      collisions: 0,
      timePenaltyMs: 0,
      comboCount: 0,
      termsLearned: [],
    };

    this.currentZone = 2;
    this.zonesCleared = new Set();

    this.coyoteUntil = 0;
    this.jumpBufferUntil = 0;
    this.invulnUntil = 0;
    this.stumbleUntil = 0;
    this.slideUntil = 0;
    this.lastPickupAtMs = -9999;
    this.slideFxTimer = 0;
    this.turboFxTimer = 0;
    this.fireworkTimer = 0;
    this.hudSyncTimer = 0;
    this.countdownActive = true;
    this.countdownMs = 1500;
    this.lastFsExitAt = 0;
    this.isSliding = false;
    this.bodyMode = 'stand';
    this.jumpCutApplied = false;
    this.wasOnGround = false;
    this.jumpsUsed = 0;
    this.prevTouchJump = false;
    this.runAnimTimer = 0;
    this.runFrame = 0;
    this.powerState = { jumpUntil: 0, speedUntil: 0, magnetUntil: 0, hasShield: false };
    this.safeX = 140;

    this.obstacles = [];
    this.slideObstacles = [];
    this.movingObstacles = [];
    this.termMarkers = [];
    this.snowDots = [];
    this.swingingHooks = [];
    this.cullables = [];

    this.physics.world.fixedStep = false;
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT + 120);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.roundPixels = false;

    this.ensureBackdropTextures();
    this.buildSkyAndParallax();
    this.buildCourse();
    this.createPlayer();
    this.setupColliders();
    this.setupInput();
    this.createAmbientSnow();
    this.createHazardTelegraph();
    this.showControlsPill();
    this.createCountdownOverlay();

    this.events.on('postupdate', this.onPostUpdate, this);
    this.events.once('shutdown', () => {
      this.events.off('postupdate', this.onPostUpdate, this);
    });

    audioEngine.setMusicMood('village');
    this.physics.world.isPaused = true;
    this.callbacks?.onScenePhase?.('scene-2', 'Scene 2 – Snowy Forest');
    this.notifyHud();
  }

  createCountdownOverlay() {
    this.countdownText = this.add
      .text(480, 210, '3', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '72px',
        fontStyle: 'bold',
        color: '#fde047',
        stroke: '#060c18',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(25);
    this.countdownSubText = this.add
      .text(480, 268, 'GET READY!', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#e0f2fe',
        backgroundColor: '#09132b',
        padding: { x: 14, y: 5 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(25);
    this._lastCountdownLabel = '3';
  }

  createHazardTelegraph() {
    this.hazardTelegraph = this.add.container(916, 424).setScrollFactor(0).setDepth(18).setVisible(false);
    const bg = this.add.rectangle(0, 0, 74, 34, 0x991b1b, 0.92).setStrokeStyle(2, 0xfde047);
    const lbl = this.add
      .text(0, 0, '⚠ AHEAD', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5);
    this.hazardTelegraph.add([bg, lbl]);
    this.hazardTelegraphLabel = lbl;
  }

  ensureBackdropTextures() {
    const makeTex = (key, w, h, draw) => {
      if (this.textures.exists(key)) return;
      const tex = this.textures.createCanvas(key, w, h);
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = false;
      draw(ctx, w, h);
      tex.refresh();
      this.textures.get(key)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    };

    makeTex('bg_stars_tile', 480, 220, (ctx) => {
      for (let i = 0; i < 28; i++) {
        const sx = (i * 73 + 19) % 476;
        const sy = (i * 47 + 11) % 200;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.42)';
        ctx.fillRect(sx, sy, 2, 2);
      }
    });

    makeTex('bg_mountains_tile', 720, 260, (ctx) => {
      const peaks = [
        { cx: 180, h: 210, w: 190 },
        { cx: 540, h: 175, w: 190 },
      ];
      peaks.forEach((p) => {
        const baseY = 260;
        const topY = baseY - p.h;
        ctx.fillStyle = 'rgba(22, 46, 98, 0.68)';
        ctx.beginPath();
        ctx.moveTo(p.cx - p.w, baseY);
        ctx.lineTo(p.cx, topY);
        ctx.lineTo(p.cx + p.w, baseY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
        ctx.beginPath();
        ctx.moveTo(p.cx, topY);
        ctx.lineTo(p.cx - 52, topY + 62);
        ctx.lineTo(p.cx + 52, topY + 62);
        ctx.closePath();
        ctx.fill();
      });
    });

    makeTex('bg_blueprint_tile', 48, 48, (ctx) => {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0.5, 0);
      ctx.lineTo(0.5, 48);
      ctx.moveTo(0, 0.5);
      ctx.lineTo(48, 0.5);
      ctx.stroke();
    });

    makeTex('bg_gantry_steel', 64, 18, (ctx) => {
      ctx.fillStyle = 'rgba(51, 65, 85, 0.88)';
      ctx.fillRect(0, 0, 64, 18);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.fillRect(0, 0, 64, 3);
      ctx.fillRect(0, 15, 64, 3);
    });

    makeTex('bg_gantry_yard', 64, 18, (ctx) => {
      ctx.fillStyle = 'rgba(217, 119, 6, 0.84)';
      ctx.fillRect(0, 0, 64, 18);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.fillRect(0, 0, 64, 3);
      ctx.fillRect(0, 15, 64, 3);
    });
  }

  buildSkyAndParallax() {
    // Fixed viewport sky layers (replaces giant 36,000px Graphics commandBuffer)
    this.skyZone2 = this.add.graphics().setScrollFactor(0).setDepth(0);
    this.skyZone2.fillGradientStyle(0x091634, 0x091634, 0x1e3a8a, 0x1d4ed8, 1);
    this.skyZone2.fillRect(0, 0, 960, WORLD_HEIGHT);
    this.skyZone2.fillStyle(0x22c55e, 0.06);
    this.skyZone2.fillEllipse(290, 140, 560, 96);
    this.skyZone2.fillStyle(0x38bdf8, 0.06);
    this.skyZone2.fillEllipse(650, 118, 480, 74);

    this.skyZone3 = this.add.graphics().setScrollFactor(0).setDepth(0).setVisible(false);
    this.skyZone3.fillGradientStyle(0x0b132b, 0x0b132b, 0x1e293b, 0x263449, 1);
    this.skyZone3.fillRect(0, 0, 960, WORLD_HEIGHT);

    this.skyZone4 = this.add.graphics().setScrollFactor(0).setDepth(0).setVisible(false);
    this.skyZone4.fillGradientStyle(0x111827, 0x111827, 0x292524, 0x3b3532, 1);
    this.skyZone4.fillRect(0, 0, 960, WORLD_HEIGHT);

    this.starsTile = this.add
      .tileSprite(480, 125, 960, 220, 'bg_stars_tile')
      .setScrollFactor(0)
      .setDepth(0.2);

    this.mtnTile = this.add
      .tileSprite(480, GROUND_Y - 130, 960, 260, 'bg_mountains_tile')
      .setScrollFactor(0)
      .setDepth(0.4);

    this.gridTile = this.add
      .tileSprite(480, WORLD_HEIGHT / 2, 960, WORLD_HEIGHT, 'bg_blueprint_tile')
      .setScrollFactor(0)
      .setDepth(0.5)
      .setVisible(false);

    this.gantryTile = this.add
      .tileSprite(480, 45, 960, 18, 'bg_gantry_steel')
      .setScrollFactor(0)
      .setDepth(0.8)
      .setVisible(false);

    // Distant Aarbee Structures Signpost in Scene 4 (placed top-left so right look-ahead stays clear)
    this.distantAarbee = this.add.container(146, 84).setScrollFactor(0).setDepth(2).setAlpha(0);
    const signBg = this.add.rectangle(0, 0, 214, 38, 0x0b1633, 0.94).setStrokeStyle(2, 0xfbbf24);
    const signTxt = this.add
      .text(0, 0, '★ AARBEE STRUCTURES →', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5);
    this.distantAarbee.add([signBg, signTxt]);
  }

  buildCourse() {
    this.groundGroup = this.physics.add.staticGroup();
    this.platformGroup = this.physics.add.staticGroup();
    this.springGroup = this.physics.add.staticGroup();
    this.collectibleGroup = this.physics.add.group({ allowGravity: false });
    this.powerupGroup = this.physics.add.group({ allowGravity: false });
    this.obstacleGroup = this.physics.add.group({ allowGravity: false, immovable: true });

    this.gaps = [
      [1550, 1675],
      [3450, 3580],
      [5600, 5735],
      [7850, 7985],
      [9800, 9935],
      [13100, 13240],
      [16400, 16540],
      [19600, 19740],
      [22100, 22240],
      [25200, 25345],
      [28100, 28245],
      [30900, 31045],
      [33400, 33545],
    ];

    let cursor = 0;
    this.gaps.forEach(([gStart, gEnd]) => {
      this.createGroundSegment(cursor, gStart);
      this.createPitWarning(gStart, gEnd);
      cursor = gEnd;
    });
    this.createGroundSegment(cursor, WORLD_WIDTH);

    this.decorateEnvironments();
    this.populateZone2SnowyForest();
    this.populateZone3SteelWorld();
    this.populateZone4FabricationYard();
    this.spawnAarbeeEntrance();
  }

  trackCullable(obj, x = obj?.x ?? 0) {
    if (obj) this.cullables.push({ obj, x });
    return obj;
  }

  isOverGap(x, margin = 75) {
    return (this.gaps || []).some(([a, b]) => x >= a - margin && x <= b + margin);
  }

  getSafeGroundX(x) {
    let candidate = Phaser.Math.Clamp(x, 140, WORLD_WIDTH - 240);
    for (const [a, b] of this.gaps || []) {
      if (candidate >= a - 30 && candidate <= b + 30) {
        candidate = b + 56;
      }
    }
    // Avoid landing directly onto an obstacle
    for (const obs of this.obstacles || []) {
      if (obs.active && Math.abs(obs.x - candidate) < 64) {
        candidate = obs.x + 88;
      }
    }
    for (const [a, b] of this.gaps || []) {
      if (candidate >= a - 30 && candidate <= b + 30) {
        candidate = b + 56;
      }
    }
    return Phaser.Math.Clamp(candidate, 140, WORLD_WIDTH - 240);
  }

  createPitWarning(gStart, gEnd) {
    const pitW = gEnd - gStart;
    const midX = (gStart + gEnd) / 2;

    // Dark chasm depth gradient so pits contrast unmistakably against the sky
    const chasm = this.add.graphics().setDepth(1.5);
    chasm.fillGradientStyle(0x020617, 0x020617, 0x7f1d1d, 0x7f1d1d, 0.92);
    chasm.fillRect(gStart, GROUND_Y, pitW, WORLD_HEIGHT - GROUND_Y);
    // Hazard yellow/red edge lips on left & right of pit
    chasm.fillStyle(0xfde047, 1);
    chasm.fillRect(gStart - 6, GROUND_Y, 6, 22);
    chasm.fillRect(gEnd, GROUND_Y, 6, 22);
    chasm.fillStyle(0xef4444, 1);
    chasm.fillRect(gStart - 6, GROUND_Y + 6, 6, 10);
    chasm.fillRect(gEnd, GROUND_Y + 6, 6, 10);
    this.trackCullable(chasm, midX);

    this.trackCullable(this.add.image(gStart - 12, GROUND_Y, 'pit_marker').setOrigin(0.5, 1).setScale(1.2).setDepth(3), gStart - 12);
    this.trackCullable(this.add.image(gEnd + 12, GROUND_Y, 'pit_marker').setOrigin(0.5, 1).setScale(1.2).setDepth(3), gEnd + 12);
    this.trackCullable(
      this.add
        .text(midX, GROUND_Y + 12, '⚠ JUMP PIT ▲', {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '12.5px',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: '#991b1b',
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(4),
      midX
    );
  }

  createGroundSegment(xStart, xEnd) {
    const width = xEnd - xStart;
    if (width <= 0) return;

    const zone = this.add.zone(xStart + width / 2, GROUND_Y + 34, width, 68);
    this.physics.world.enable(zone, Phaser.Physics.Arcade.STATIC_BODY);
    this.groundGroup.add(zone);

    const segs = [
      { from: Math.max(xStart, 0), to: Math.min(xEnd, SCENE_2_END), tex: 'plat_village' },
      { from: Math.max(xStart, SCENE_2_END), to: Math.min(xEnd, SCENE_3_END), tex: 'plat_steel' },
      { from: Math.max(xStart, SCENE_3_END), to: Math.min(xEnd, WORLD_WIDTH), tex: 'plat_grating' },
    ];
    segs.forEach((s) => {
      const w = s.to - s.from;
      if (w <= 0) return;
      this.add.tileSprite(s.from + w / 2, GROUND_Y + 12, w, 24, s.tex).setDepth(2);
      const fillColor = s.tex === 'plat_village' ? 0x451a03 : s.tex === 'plat_steel' ? 0x0f172a : 0x1e293b;
      this.add.rectangle(s.from + w / 2, GROUND_Y + 46, w, 46, fillColor).setDepth(2);
    });
  }

  addElevatedPlatform(x, y, width, theme = 'ice') {
    const tex = `plat_${theme}`;
    this.trackCullable(this.add.tileSprite(x + width / 2, y, width, 24, tex).setDepth(2), x + width / 2);
    const zone = this.add.zone(x + width / 2, y, width, 20);
    this.physics.world.enable(zone, Phaser.Physics.Arcade.STATIC_BODY);
    zone.body.checkCollision.down = false;
    zone.body.checkCollision.left = false;
    zone.body.checkCollision.right = false;
    this.platformGroup.add(zone);
  }

  addSpringPad(x) {
    if (this.isOverGap(x, 45)) return;
    const pad = this.springGroup.create(x, GROUND_Y - 10, 'spring_pad').setDepth(4);
    pad.refreshBody();
    this.trackCullable(
      this.add
        .text(x, GROUND_Y - 30, 'BOING!', {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fde047',
        })
        .setOrigin(0.5)
        .setDepth(4),
      x
    );
  }

  decorateEnvironments() {
    // Scene 2: Dimmed Snowy Forest trees, cottages, snowmen so foreground obstacles pop
    for (let x = 260; x < SCENE_2_END - 200; x += 520) {
      if (!this.isOverGap(x, 70) && this.textures.exists('oga_main_tree')) {
        this.trackCullable(
          this.add.image(x, GROUND_Y, 'oga_main_tree').setOrigin(0.5, 1).setScale(1.85).setAlpha(0.45).setDepth(1),
          x
        );
      }
      if (!this.isOverGap(x + 210, 50) && this.textures.exists('oga_small_tree')) {
        this.trackCullable(
          this.add.image(x + 210, GROUND_Y, 'oga_small_tree').setOrigin(0.5, 1).setScale(1.85).setAlpha(0.45).setDepth(1),
          x + 210
        );
      }
      if (x % 1560 === 260 && !this.isOverGap(x + 140, 80) && this.textures.exists('oga_house2')) {
        this.trackCullable(
          this.add.image(x + 140, GROUND_Y, 'oga_house2').setOrigin(0.5, 1).setScale(1.55).setAlpha(0.46).setDepth(1),
          x + 140
        );
      }
      if (x % 1040 === 260 && !this.isOverGap(x + 310, 50) && this.textures.exists('oga_snowman')) {
        this.trackCullable(
          this.add.image(x + 310, GROUND_Y, 'oga_snowman').setOrigin(0.5, 1).setScale(1.85).setAlpha(0.48).setDepth(1),
          x + 310
        );
      }
      if (!this.isOverGap(x + 370, 50) && this.textures.exists('oga_lamp')) {
        this.trackCullable(
          this.add.image(x + 370, GROUND_Y, 'oga_lamp').setOrigin(0.5, 1).setScale(1.85).setAlpha(0.5).setDepth(1),
          x + 370
        );
        this.trackCullable(
          this.add.circle(x + 370, GROUND_Y - 52, 20, 0xfef08a, 0.1).setDepth(1),
          x + 370
        );
      }
    }

    // Scene 3: Dimmed structural steel bays + festive Christmas wreaths on girders
    if (this.textures.exists('kenney_industrial')) {
      for (let x = SCENE_2_END + 240; x < SCENE_3_END - 300; x += 560) {
        const bayW = 216;
        if (this.isOverGap(x, 40) || this.isOverGap(x + bayW, 40)) continue;
        for (const cx of [x, x + bayW]) {
          this.trackCullable(
            this.add.image(cx, GROUND_Y, 'kenney_industrial', 69).setOrigin(0.5, 1).setScale(2).setAlpha(0.4).setDepth(1),
            cx
          );
          for (let cy = GROUND_Y - 36; cy >= 72; cy -= 36) {
            this.trackCullable(
              this.add.image(cx, cy, 'kenney_industrial', 37).setOrigin(0.5, 1).setScale(2).setAlpha(0.38).setDepth(1),
              cx
            );
          }
        }
        for (let bx = x + 36; bx < x + bayW; bx += 36) {
          this.trackCullable(
            this.add.image(bx, 92, 'kenney_industrial', 5).setScale(2).setAlpha(0.42).setDepth(1),
            bx
          );
        }
        this.trackCullable(
          this.add.image(x + bayW / 2, 94, 'christmas_wreath').setScale(1.15).setAlpha(0.7).setDepth(2),
          x + bayW / 2
        );
      }
    }

    // Scene 4: Overhead crane rails & gently swinging crane hooks anchored to gantry y=54
    if (this.textures.exists('kenney_industrial')) {
      for (let x = SCENE_3_END + 280; x < FINISH_X - 420; x += 620) {
        if (!this.isOverGap(x, 40)) {
          this.trackCullable(
            this.add.image(x, GROUND_Y, 'kenney_industrial', 69).setOrigin(0.5, 1).setScale(2).setAlpha(0.38).setDepth(1),
            x
          );
          for (let cy = GROUND_Y - 36; cy >= 72; cy -= 36) {
            this.trackCullable(
              this.add.image(x, cy, 'kenney_industrial', 37).setOrigin(0.5, 1).setScale(2).setAlpha(0.36).setDepth(1),
              x
            );
          }
        }
        const chain = this.add.image(x + 260, 72, 'kenney_industrial', 25).setScale(2).setAlpha(0.65).setDepth(1);
        const hook = this.add.image(x + 260, 108, 'kenney_industrial', 41).setScale(2).setAlpha(0.7).setDepth(1);
        this.swingingHooks.push({ chain, hook, baseX: x + 260 });
      }
    }
  }

  addCollectible(type, x, y) {
    const cfg = XP_VALUES[type] || XP_VALUES.star;
    const giftTextures = ['collectible_gift_red', 'collectible_gift_green', 'collectible_gift_gold'];
    const tex = type === 'gift' ? giftTextures[(x / 100) % 3 | 0] : cfg.tex;

    const sp = this.collectibleGroup
      .create(x, y, tex)
      .setScale(type === 'blueprint' || type === 'special' ? 1.18 : 1.15)
      .setDepth(4);
    sp.setData('cType', type);
    sp.setData('xp', cfg.xp);
    sp.setData('label', cfg.label);
    sp.setData('baseY', y);

    if (type === 'blueprint' || type === 'special') {
      const halo = this.add.circle(x, y, 20, type === 'special' ? 0xfbbf24 : 0x38bdf8, 0.22).setDepth(3);
      halo.setStrokeStyle(2, type === 'special' ? 0xfde047 : 0x7dd3fc, 0.8);
      sp.setData('halo', halo);
    }
  }

  addSkyArc(startX, count, type = 'star') {
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const ax = startX + i * 52;
      const ay = GROUND_Y - 120 - Math.sin(t * Math.PI) * 115;
      this.addCollectible(type, ax, ay);
    }
  }

  addGroundObstacle(tex, x, label = '') {
    const tempTex = this.textures.get(tex).getSourceImage();
    const w = tempTex?.width || 40;
    const h = tempTex?.height || 36;
    const scale = 1.34;
    const scaledH = h * scale;
    const glow = this.add.ellipse(x, GROUND_Y, w * 1.48, 12, 0xef4444, 0.45).setDepth(3);
    glow.setStrokeStyle(1.5, 0xfde047, 0.75);
    this.trackCullable(glow, x);

    const sp = this.obstacleGroup.create(x, GROUND_Y - scaledH / 2, tex).setScale(scale).setDepth(5);
    const hitW = Math.max(18, w - 16);
    const hitH = Math.max(18, h - 10);
    sp.body.setSize(hitW, hitH, false).setOffset((w - hitW) / 2, h - hitH);
    sp.setData('passed', false);
    sp.setData('groundGlow', glow);

    if (label) {
      const tag = this.add
        .text(x, GROUND_Y - scaledH - 18, `▲ ${label}`, {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: '#b91c1c',
          padding: { x: 7, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(5);
      sp.setData('tag', tag);
      this.trackCullable(tag, x);
    }
    this.obstacles.push(sp);
    return sp;
  }

  addSlideObstacle(tex, x, label = '▼ SLIDE') {
    const isIcicles = tex === 'obstacle_hanging_icicles' || tex === 'hazard_icicle';
    const scale = 1.28;
    const y = isIcicles ? GROUND_Y - 58 : GROUND_Y - 56;
    const tempTex = this.textures.get(tex).getSourceImage();
    const w = tempTex?.width || 72;
    const h = tempTex?.height || 36;
    const topY = y - (h * scale) / 2;

    // Open overhead gantry / suspension frame (NO solid side walls blocking the slide path!)
    const g = this.add.graphics().setDepth(4);
    if (isIcicles) {
      g.fillStyle(0x78350f, 0.95);
      g.fillRect(x - 36, 0, 8, Math.max(8, topY + 6));
      g.fillRect(x + 28, 0, 8, Math.max(8, topY + 6));
      g.fillStyle(0x38bdf8, 0.2);
      g.fillRect(x - 44, GROUND_Y - 4, 88, 4);
    } else {
      g.fillStyle(0x64748b, 0.95);
      g.fillRect(x - 38, 48, 8, Math.max(8, topY - 44));
      g.fillRect(x + 30, 48, 8, Math.max(8, topY - 44));
      g.lineStyle(3, 0xf59e0b, 0.9);
      g.lineBetween(x - 34, 62, x + 34, Math.max(66, topY - 4));
      g.lineBetween(x + 34, 62, x - 34, Math.max(66, topY - 4));
      g.fillStyle(0x22c55e, 0.22);
      g.fillRect(x - 48, GROUND_Y - 4, 96, 4);
    }
    this.trackCullable(g, x);

    const sp = this.obstacleGroup.create(x, y, tex).setScale(scale).setDepth(5);
    const hitW = Math.max(30, w - 14);
    sp.body.setSize(hitW, 22, false).setOffset((w - hitW) / 2, 6);
    sp.setData('passed', false);
    sp.setData('isSlideObstacle', true);
    sp.setData('supportGfx', g);

    const tag = this.add
      .text(x, topY - 16, label, {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#991b1b',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(5);
    sp.setData('tag', tag);
    this.trackCullable(tag, x);

    const underCue = this.add
      .text(x, GROUND_Y - 12, '▼ DUCK / SLIDE ▼', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#86efac',
        backgroundColor: '#052e16',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(3);
    this.trackCullable(underCue, x);

    this.obstacles.push(sp);
    this.slideObstacles.push(sp);
    return sp;
  }

  addRollingOrMovingObstacle(tex, x, label = '', vx = -65, minX = x - 220, maxX = x + 40) {
    const tempTex = this.textures.get(tex).getSourceImage();
    const w = tempTex?.width || 42;
    const h = tempTex?.height || 42;
    const scale = 1.32;
    const scaledH = h * scale;
    const sp = this.obstacleGroup.create(x, GROUND_Y - scaledH / 2, tex).setScale(scale).setDepth(5);
    const hitW = Math.max(18, w - 14);
    const hitH = Math.max(18, h - 10);
    sp.body.setSize(hitW, hitH, false).setOffset((w - hitW) / 2, h - hitH);
    sp.setData('passed', false);
    if (label) {
      const tag = this.add
        .text(x, GROUND_Y - scaledH - 18, `▲ ${label}`, {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: '#b91c1c',
          padding: { x: 7, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(5);
      sp.setData('tag', tag);
    }
    this.obstacles.push(sp);
    this.movingObstacles.push({ sprite: sp, vx: Math.abs(vx), minX, maxX, dir: -1 });
    return sp;
  }

  addPowerup(type, x, y, tagText) {
    const sp = this.powerupGroup.create(x, y, `power_${type}`).setScale(1.18).setDepth(4);
    sp.setData('powerType', type);
    const tag = this.add
      .text(x, y - 24, tagText, {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        backgroundColor: '#081224',
        color: '#7dd3fc',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(4);
    sp.setData('tag', tag);
    this.trackCullable(tag, x);
  }

  addTermMarker(term, x) {
    this.trackCullable(this.add.image(x, GROUND_Y, 'term_signpost').setOrigin(0.5, 1).setScale(1.15).setDepth(3), x);
    this.trackCullable(
      this.add
        .text(x, GROUND_Y - 66, `📘 ${term.name}`, {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#7dd3fc',
          backgroundColor: '#09132b',
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(4),
      x
    );
    this.termMarkers.push({ x, term, triggered: false });
  }

  showControlsPill() {
    const pill = this.add.container(480, 512).setScrollFactor(0).setDepth(16);
    const bg = this.add.rectangle(0, 0, 470, 30, 0x09132b, 0.9).setStrokeStyle(2, 0x38bdf8);
    const txt = this.add
      .text(0, 0, 'SPACE / ▲ Jump (Double-Jump!)   •   ▼ Slide / Fast-Fall', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#e0f2fe',
      })
      .setOrigin(0.5);
    pill.add([bg, txt]);
    this.tweens.add({
      targets: pill,
      alpha: 0,
      delay: 5200,
      duration: 600,
      onComplete: () => pill.destroy(),
    });
  }

  showZoneBanner(title, subtitle, color = '#fde047') {
    if (this.activeBanner) this.activeBanner.destroy();
    const box = this.add.container(480, 56).setScrollFactor(0).setDepth(15);
    const bg = this.add.rectangle(0, 0, 560, 62, 0x09132b, 0.94).setStrokeStyle(3, 0xfbbf24);
    const txt = this.add
      .text(0, 0, `${title}\n${subtitle}`, {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '14.5px',
        fontStyle: 'bold',
        color,
        align: 'center',
        lineSpacing: 4,
      })
      .setOrigin(0.5);
    box.add([bg, txt]);
    this.activeBanner = box;
    this.tweens.add({
      targets: box,
      alpha: 0,
      delay: 3400,
      duration: 500,
      onComplete: () => {
        if (this.activeBanner === box) this.activeBanner = null;
        box.destroy();
      },
    });
  }

  populateZone2SnowyForest() {
    this.showZoneBanner(
      'SCENE 2 – SNOWY FOREST',
      'Jump Obstacles & Pits (SPACE / ▲)  •  Slide Under Icicles (▼)'
    );

    this.addElevatedPlatform(1480, 384, 280, 'ice');
    this.addElevatedPlatform(3400, 384, 260, 'ice');
    this.addElevatedPlatform(5520, 380, 290, 'ice');
    this.addElevatedPlatform(7760, 382, 300, 'ice');
    this.addElevatedPlatform(9720, 380, 290, 'ice');

    // Spring pads + sky star arcs!
    this.addSpringPad(3780);
    this.addSkyArc(3870, 5, 'star');
    this.addSpringPad(9020);
    this.addSkyArc(9110, 5, 'star');

    [600, 680, 760, 2100, 2180, 4200, 4280, 6500, 6580, 8800, 8880].forEach((cx) =>
      this.addCollectible('star', cx, GROUND_Y - 40)
    );
    [1590, 3510, 5650, 7900, 9860].forEach((gx) => this.addCollectible('gift', gx, 328));
    [1100, 2700, 4950, 7100, 9500, 10600].forEach((cx) => this.addCollectible('candy', cx, GROUND_Y - 36));
    [2760, 6520, 10140].forEach((bx) => this.addCollectible('blueprint', bx, GROUND_Y - 104));

    this.addPowerup('shield', 2400, GROUND_Y - 44, 'SHIELD');
    this.addPowerup('magnet', 4420, GROUND_Y - 44, 'MAGNET');
    this.addPowerup('speed', 6200, GROUND_Y - 44, 'TURBO');

    this.addGroundObstacle('obstacle_fallen_tree', 940, 'FALLEN TREE');
    this.addGroundObstacle('obstacle_ice_block', 2280, 'ICE BLOCK');
    this.addSlideObstacle('obstacle_hanging_icicles', 3000, '▼ SLIDE ICICLES');
    this.addRollingOrMovingObstacle('obstacle_snowball', 4920, 'SNOWBALL', -55, 4700, 5020);
    this.addGroundObstacle('obstacle_fallen_tree', 5260, 'FALLEN TREE');
    this.addSlideObstacle('obstacle_hanging_icicles', 6800, '▼ SLIDE ICICLES');
    this.addGroundObstacle('obstacle_ice_block', 7350, 'ICE BLOCK');
    this.addRollingOrMovingObstacle('obstacle_snowball', 8600, 'SNOWBALL', -65, 8350, 8720);
    this.addGroundObstacle('obstacle_fallen_tree', 10350, 'FALLEN TREE');
  }

  populateZone3SteelWorld() {
    this.addElevatedPlatform(13020, 384, 290, 'steel');
    this.addElevatedPlatform(16320, 382, 300, 'steel');
    this.addElevatedPlatform(19520, 380, 300, 'steel');
    this.addElevatedPlatform(22020, 382, 290, 'steel');

    this.addSpringPad(15720);
    this.addSkyArc(15810, 5, 'bolt');

    const termXs = [11800, 13450, 14950, 16850, 18350, 20050, 21350, 22650];
    STEEL_TERMS.forEach((term, idx) => {
      if (termXs[idx]) this.addTermMarker(term, termXs[idx]);
    });

    [12100, 12180, 14100, 14180, 17400, 17480, 20600, 20680].forEach((bx) =>
      this.addCollectible('bolt', bx, GROUND_Y - 38)
    );
    [13150, 16460, 19660, 22150].forEach((gx) => this.addCollectible('gift', gx, 328));
    [12650, 15600, 18900, 21650].forEach((sx) => this.addCollectible('star', sx, GROUND_Y - 102));
    [14600, 17850, 21100].forEach((bx) => this.addCollectible('blueprint', bx, GROUND_Y - 108));
    [13650, 18150, 22450].forEach((cx) => this.addCollectible('candy', cx, GROUND_Y - 36));

    this.addPowerup('jump', 15250, GROUND_Y - 44, '3x JUMP');
    this.addPowerup('magnet', 17650, GROUND_Y - 44, 'MAGNET');
    this.addPowerup('shield', 19150, GROUND_Y - 44, 'SHIELD');

    this.addGroundObstacle('obstacle_fallen_beam', 12450, 'FALLEN BEAM');
    this.addSlideObstacle('obstacle_bracing', 13900, '▼ SLIDE BRACING');
    this.addGroundObstacle('obstacle_gusset', 15450, 'GUSSET PLATE');
    this.addGroundObstacle('obstacle_bolt_assembly', 17200, 'BOLT ASSY');
    this.addSlideObstacle('obstacle_bracing', 18650, '▼ SLIDE BRACING');
    this.addGroundObstacle('obstacle_fallen_beam', 20400, 'FALLEN BEAM');
    this.addGroundObstacle('obstacle_gusset', 21750, 'GUSSET PLATE');
    this.addSlideObstacle('obstacle_bracing', 22950, '▼ SLIDE BRACING');
  }

  populateZone4FabricationYard() {
    this.addElevatedPlatform(25120, 380, 300, 'grating');
    this.addElevatedPlatform(28020, 378, 300, 'grating');
    this.addElevatedPlatform(30820, 380, 300, 'grating');
    this.addElevatedPlatform(33320, 380, 300, 'grating');

    this.addSpringPad(26800);
    this.addSkyArc(26890, 5, 'star');

    [24400, 24480, 27200, 27280, 30000, 30080, 32600].forEach((bx) =>
      this.addCollectible('bolt', bx, GROUND_Y - 38)
    );
    [25260, 28160, 30960, 33460].forEach((gx) => this.addCollectible('gift', gx, 322));
    [26150, 29050, 31950, 34250].forEach((bx) => this.addCollectible('blueprint', bx, GROUND_Y - 108));
    [26650, 29550, 32350].forEach((sx) => this.addCollectible('star', sx, GROUND_Y - 104));
    [27400, 31300].forEach((cx) => this.addCollectible('candy', cx, GROUND_Y - 36));
    this.addCollectible('special', 33900, GROUND_Y - 120);

    this.addPowerup('speed', 25850, GROUND_Y - 44, 'TURBO');
    this.addPowerup('magnet', 28380, GROUND_Y - 44, 'MAGNET');
    this.addPowerup('shield', 29800, GROUND_Y - 44, 'SHIELD');

    this.addRollingOrMovingObstacle('obstacle_spark_cart', 24800, 'SPARK CART', -65, 24520, 24940);
    this.addSlideObstacle('obstacle_bracing', 26450, '▼ SLIDE CRANE');
    this.addGroundObstacle('obstacle_bolt_assembly', 27600, 'BOLT ASSY');
    this.addRollingOrMovingObstacle('obstacle_spark_cart', 28950, 'SPARK CART', -68, 28650, 29080);
    this.addSlideObstacle('obstacle_bracing', 30350, '▼ SLIDE BEAM');
    this.addGroundObstacle('obstacle_fallen_beam', 31650, 'STEEL BEAM');
    this.addRollingOrMovingObstacle('obstacle_spark_cart', 32900, 'SPARK CART', -72, 32580, 33040);
    this.addSlideObstacle('obstacle_bracing', 34050, '▼ SLIDE BEAM');
  }

  spawnAarbeeEntrance() {
    this.trackCullable(this.add.image(FINISH_X + 120, GROUND_Y, 'aarbee_hq').setOrigin(0.5, 1).setDepth(2), FINISH_X + 120);
    this.trackCullable(
      this.add
        .text(FINISH_X + 120, GROUND_Y - 134, 'AARBEE\nSTRUCTURES', {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fde047',
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(3),
      FINISH_X + 120
    );

    this.trackCullable(this.add.image(FINISH_X - 30, GROUND_Y, 'finish_flag_beacon').setOrigin(0.5, 1).setDepth(3), FINISH_X - 30);
    this.trackCullable(
      this.add
        .text(FINISH_X - 30, GROUND_Y - 88, 'AARBEE ENTRANCE ★', {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#86efac',
          backgroundColor: '#14532d',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(4),
      FINISH_X - 30
    );

    this.finishZone = this.add.zone(FINISH_X + 20, GROUND_Y - 60, 90, 140);
    this.physics.world.enable(this.finishZone);
    this.finishZone.body.setAllowGravity(false);
    this.finishZone.body.setImmovable(true);
  }

  setPlayerBodyMode(mode) {
    if (!this.player?.body || this.bodyMode === mode) return;
    this.bodyMode = mode;
    if (mode === 'slide') {
      this.player.body.setSize(24, 20, false);
      this.player.body.setOffset(8, 28);
    } else {
      this.player.body.setSize(20, 40, false);
      this.player.body.setOffset(10, 8);
    }
  }

  createPlayer() {
    this.player = this.physics.add.sprite(140, GROUND_Y - 40, 'santa_run_0').setVisible(false);
    this.player.setCollideWorldBounds(true);
    this.bodyMode = '';
    this.setPlayerBodyMode('stand');

    this.playerVisual = this.add.sprite(140, GROUND_Y, 'santa_run_0').setOrigin(0.5, 1).setDepth(7);
    this.shieldAura = this.add.circle(140, GROUND_Y - 24, 28, 0x38bdf8, 0.16).setDepth(6).setVisible(false);
    this.shieldAura.setStrokeStyle(2, 0x38bdf8, 0.95);
    this.magnetAura = this.add.circle(140, GROUND_Y - 24, 34, 0xf43f5e, 0.12).setDepth(6).setVisible(false);
    this.magnetAura.setStrokeStyle(2, 0xf43f5e, 0.85);

    this.cameras.main.scrollX = 0;
    this.cameras.main.scrollY = 0;
  }

  onPostUpdate() {
    if (!this.player?.body) return;
    const px = this.player.x;
    const pyBottom = this.player.body.bottom;
    if (this.playerVisual) {
      this.playerVisual.setPosition(px, pyBottom);
    }
    if (this.shieldAura?.visible) {
      this.shieldAura.setPosition(px, pyBottom - 22);
    }
    if (this.magnetAura?.visible) {
      this.magnetAura.setPosition(px, pyBottom - 22);
    }
    this.cameras.main.scrollX = Phaser.Math.Clamp(px - 240, 0, WORLD_WIDTH - 960);
    this.cameras.main.scrollY = 0;
  }

  setupColliders() {
    this.physics.add.collider(this.player, this.groundGroup);
    this.physics.add.collider(
      this.player,
      this.platformGroup,
      null,
      (pl, plat) => pl.body.velocity.y >= 0 && pl.body.prev.y + pl.body.height <= plat.body.top + 10
    );

    this.physics.add.overlap(this.player, this.springGroup, (_pl, pad) => {
      if (this.player.body.velocity.y >= -40) {
        this.isSliding = false;
        this.setPlayerBodyMode('stand');
        this.jumpCutApplied = false;
        this.player.setVelocityY(-680);
        this.jumpsUsed = 1;
        this.playSquashStretch(0.82, 1.24, 180);
        audioEngine.playSfx('spring');
        this.spawnFloatingText(pad.x, pad.y - 28, 'BOING!', '#fde047');
        this.tweens.add({ targets: pad, scaleY: 0.65, duration: 90, yoyo: true });
      }
    });

    this.physics.add.overlap(this.player, this.collectibleGroup, (_pl, item) => {
      const cType = item.getData('cType');
      const baseXp = Number(item.getData('xp') || 25);
      const label = item.getData('label') || 'ITEM';
      const halo = item.getData('halo');
      const ix = item.x;
      const iy = item.y;
      if (halo) halo.destroy();
      item.destroy();

      const now = this.getClockMs();
      this.stats.comboCount = now - this.lastPickupAtMs <= 2200 ? this.stats.comboCount + 1 : 1;
      this.lastPickupAtMs = now;
      const comboBonus = this.stats.comboCount >= 2 ? Math.min(40, (this.stats.comboCount - 1) * 10) : 0;
      const totalXp = baseXp + comboBonus;

      this.stats.xp += totalXp;
      if (cType === 'gift') this.stats.giftsCollected += 1;
      else if (cType === 'star') this.stats.starsCollected += 1;
      else if (cType === 'bolt') this.stats.boltsCollected += 1;
      else if (cType === 'blueprint') this.stats.blueprintsCollected += 1;
      else if (cType === 'special') this.stats.specialsCollected += 1;

      audioEngine.playSfx(cType === 'special' || cType === 'blueprint' ? 'powerup' : 'collect');
      this.spawnSparkles(ix, iy);
      const msg =
        this.stats.comboCount >= 2
          ? `${label} x${this.stats.comboCount}! +${totalXp} XP`
          : `${label} +${totalXp} XP`;
      this.spawnFloatingText(ix, iy - 18, msg, this.stats.comboCount >= 3 ? '#86efac' : '#fde047');
      this.callbacks?.onXpDelta?.(totalXp);
      this.notifyHud({ justCollected: true });
    });

    this.physics.add.overlap(this.player, this.powerupGroup, (_pl, item) => {
      const pType = item.getData('powerType');
      const tag = item.getData('tag');
      const ix = item.x;
      const iy = item.y;
      if (tag) tag.destroy();
      item.destroy();

      const now = this.getClockMs();
      audioEngine.playSfx('powerup');
      if (pType === 'shield') {
        this.powerState.hasShield = true;
        this.spawnFloatingText(ix, iy - 18, 'SHIELD ON!', '#5eead4');
      } else if (pType === 'speed') {
        this.powerState.speedUntil = now + 9000;
        this.spawnFloatingText(ix, iy - 18, 'TURBO INVINCIBLE!', '#38bdf8');
      } else if (pType === 'jump') {
        this.powerState.jumpUntil = now + 15000;
        this.spawnFloatingText(ix, iy - 18, '3x SUPER JUMP!', '#7dd3fc');
      } else if (pType === 'magnet') {
        this.powerState.magnetUntil = now + 11000;
        this.spawnFloatingText(ix, iy - 18, 'GIFT MAGNET!', '#fda4af');
      }
      this.notifyHud();
    });

    this.physics.add.overlap(this.player, this.obstacleGroup, (_pl, obs) => {
      obs.setData('passed', true);
      this.handleObstacleHit(obs);
    });

    this.physics.add.overlap(this.player, this.finishZone, () => {
      this.completeRunnerJourney();
    });
  }

  setupInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys(
      {
        w: Phaser.Input.Keyboard.KeyCodes.W,
        s: Phaser.Input.Keyboard.KeyCodes.S,
        space: Phaser.Input.Keyboard.KeyCodes.SPACE,
        p: Phaser.Input.Keyboard.KeyCodes.P,
        esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      },
      false
    );
    this.input.keyboard.enableGlobalCapture?.();
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    const onFsChange = () => {
      if (typeof document !== 'undefined' && !document.fullscreenElement) {
        this.lastFsExitAt = performance.now();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('fullscreenchange', onFsChange);
    }

    const requestPause = (fromEsc = false) => {
      if (fromEsc && performance.now() - this.lastFsExitAt < 320) return;
      if (!this.isPaused && !this.runFinished) {
        this.callbacks?.onPauseRequested?.();
      }
    };
    this.input.keyboard.on('keydown-P', () => requestPause(false));
    this.input.keyboard.on('keydown-ESC', () => requestPause(true));

    this.events.once('shutdown', () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('fullscreenchange', onFsChange);
      }
      this.clearTouchState();
    });
  }

  createAmbientSnow() {
    for (let i = 0; i < 48; i++) {
      const dot = this.add
        .rectangle(Phaser.Math.Between(0, 960), Phaser.Math.Between(0, WORLD_HEIGHT), 3, 3, 0xf8fafc, 0.68)
        .setScrollFactor(0)
        .setDepth(6);
      this.snowDots.push({ dot, speed: Phaser.Math.FloatBetween(28, 64) });
    }
  }

  playSquashStretch(scaleX, scaleY, duration = 120) {
    if (!this.playerVisual) return;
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

  spawnDustPuff(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      const p = this.add
        .image(x + Phaser.Math.Between(-10, 10), y - 2, 'fx_dust')
        .setDepth(5)
        .setAlpha(0.85)
        .setScale(Phaser.Math.FloatBetween(0.8, 1.3));
      this.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-24, -4),
        y: p.y - Phaser.Math.Between(6, 18),
        alpha: 0,
        scale: 0.3,
        duration: 280,
        onComplete: () => p.destroy(),
      });
    }
  }

  handleObstacleHit(obs = null) {
    const now = this.getClockMs();
    if (this.runFinished) return;

    if (obs && this.powerState.speedUntil > now) {
      if (!obs.getData('turboSmashed')) {
        obs.setData('turboSmashed', true);
        this.stats.xp += 50;
        this.stats.obstaclesAvoided += 1;
        audioEngine.playSfx('powerup');
        this.spawnSparkles(obs.x, obs.y);
        this.spawnFloatingText(obs.x, obs.y - 26, 'TURBO SMASH! +50 XP', '#fde047');
        this.callbacks?.onXpDelta?.(50);
        if (!obs.getData('supportGfx')) {
          const tag = obs.getData('tag');
          const glow = obs.getData('groundGlow');
          if (tag) tag.destroy();
          if (glow) glow.destroy();
          obs.disableBody(true, true);
        } else {
          obs.setAlpha(0.35);
        }
        this.notifyHud();
      }
      return;
    }

    if (now < this.invulnUntil) return;

    if (this.powerState.hasShield) {
      this.powerState.hasShield = false;
      this.invulnUntil = now + 2000;
      audioEngine.playSfx('shieldBreak');
      this.cameras.main.flash(140, 56, 189, 248);
      this.spawnFloatingText(this.player.x, this.player.y - 34, 'SHIELD SAVED!', '#7dd3fc');
      this.notifyHud();
      return;
    }

    this.stats.collisions += 1;
    this.stats.timePenaltyMs += 3000;
    this.stats.comboCount = 0;
    this.runTimer?.addPenaltyMs(3000);
    this.invulnUntil = now + 2000;
    this.stumbleUntil = now + 350;
    audioEngine.playSfx('hurt');
    this.cameras.main.flash(110, 239, 68, 68);
    this.spawnFloatingText(this.player.x, this.player.y - 34, '⏱ +3.0s PENALTY!', '#fca5a5');
    this.notifyHud({ penalized: true });
  }

  completeRunnerJourney() {
    if (this.runFinished) return;
    this.runFinished = true;
    this.zonesCleared.add('scene-2-snowy-forest');
    this.zonesCleared.add('scene-3-steel-world');
    this.zonesCleared.add('scene-4-fabrication-yard');

    this.runTimer?.stop();
    const totalRunMs = this.runTimer ? this.runTimer.getElapsedMs() : 0;
    this.clearTouchState();
    this.setPausedState(true, 'finish');
    if (this.player?.body) {
      this.player.setVelocity(0, 0);
      this.player.body.moves = false;
    }

    audioEngine.playSfx('levelComplete');

    const summary = {
      ...this.stats,
      totalRunMs,
      levelsCompleted: Array.from(this.zonesCleared),
    };

    if (this.callbacks?.onRunnerComplete) {
      this.callbacks.onRunnerComplete(summary);
    }

    this.scene.start('ArrivalAssemblyScene', {
      ...this.ctxData,
      summary,
    });
  }

  setTouchState(partial) {
    if (this.isPaused || this.runFinished) return;
    this.touchState = { ...this.touchState, ...partial };
  }

  clearTouchState() {
    this.touchState = { jump: false, slide: false };
    this.prevTouchJump = false;
    this.callbacks?.onTouchCleared?.();
  }

  setPausedState(paused, reason = 'modal') {
    if (this.runFinished && !paused) return;
    if (paused) this.pauseReasons.add(reason);
    else this.pauseReasons.delete(reason);

    const shouldPause = this.runFinished || this.pauseReasons.size > 0;
    this.isPaused = shouldPause;
    if (shouldPause) {
      this.runTimer?.pause(reason);
      this.clearTouchState();
      this.tweens?.pauseAll();
      if (this.time) this.time.paused = true;
    } else {
      if (!this.countdownActive) {
        this.runTimer?.resume(reason);
      }
      this.tweens?.resumeAll();
      if (this.time) this.time.paused = false;
    }
    if (this.physics?.world) {
      this.physics.world.isPaused = shouldPause || this.countdownActive;
    }
  }

  hasSlideCeilingAbove(pxPos) {
    for (let i = 0; i < this.slideObstacles.length; i++) {
      const obs = this.slideObstacles[i];
      if (obs.active && Math.abs(obs.x - pxPos) <= 64) {
        return true;
      }
    }
    return false;
  }

  updateHazardTelegraph(camX, time) {
    if (!this.hazardTelegraph) return;
    const lookMin = camX + 945;
    const lookMax = camX + 1150;
    let label = '';

    for (let i = 0; i < this.movingObstacles.length; i++) {
      const sp = this.movingObstacles[i].sprite;
      if (sp.active && sp.x >= lookMin && sp.x <= lookMax) {
        label = '⚠ FAST!';
        break;
      }
    }
    if (!label) {
      for (let i = 0; i < this.gaps.length; i++) {
        const gStart = this.gaps[i][0];
        if (gStart >= lookMin && gStart <= lookMax) {
          label = '⚠ PIT!';
          break;
        }
      }
    }

    if (label) {
      this.hazardTelegraph.setVisible(true);
      this.hazardTelegraphLabel.setText(label);
      this.hazardTelegraph.setAlpha(0.75 + Math.sin(time * 0.015) * 0.25);
    } else if (this.hazardTelegraph.visible) {
      this.hazardTelegraph.setVisible(false);
    }
  }

  getClockMs() {
    if (!this.runTimer) return 0;
    return typeof this.runTimer.getRawElapsedMs === 'function'
      ? this.runTimer.getRawElapsedMs()
      : this.runTimer.getElapsedMs();
  }

  spawnSparkles(x, y) {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const sp = this.add.image(x, y, 'fx_sparkle_gold').setDepth(9);
      this.tweens.add({
        targets: sp,
        x: x + Math.cos(a) * 24,
        y: y + Math.sin(a) * 24,
        alpha: 0,
        duration: 340,
        onComplete: () => sp.destroy(),
      });
    }
  }

  spawnFloatingText(x, y, text, color = '#fde047') {
    const t = this.add
      .text(x, y, text, {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color,
        stroke: '#060c18',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(12);
    this.tweens.add({
      targets: t,
      y: y - 30,
      alpha: 0,
      duration: 850,
      onComplete: () => t.destroy(),
    });
  }

  notifyHud(extra = {}) {
    if (!this.callbacks?.onHudUpdate || !this.player) return;
    const now = this.getClockMs();
    const activePowers = [];
    if (this.powerState.hasShield) activePowers.push('🛡️ Shield');
    if (this.powerState.magnetUntil > now) activePowers.push(`🧲 Magnet ${Math.ceil((this.powerState.magnetUntil - now) / 1000)}s`);
    if (this.powerState.jumpUntil > now) activePowers.push(`🪽 3x Jump ${Math.ceil((this.powerState.jumpUntil - now) / 1000)}s`);
    if (this.powerState.speedUntil > now) activePowers.push(`⚡ Turbo ${Math.ceil((this.powerState.speedUntil - now) / 1000)}s`);

    const progressRatio = Phaser.Math.Clamp((this.player.x - 140) / (FINISH_X - 140), 0, 1);
    const zoneLabel =
      this.currentZone === 2
        ? 'Scene 2 – Snowy Forest'
        : this.currentZone === 3
          ? 'Scene 3 – The Steel World'
          : 'Scene 4 – The Fabrication Yard';

    this.callbacks.onHudUpdate({
      ...this.stats,
      comboCount: now - this.lastPickupAtMs <= 2200 ? this.stats.comboCount : 0,
      progressRatio,
      zoneNum: this.currentZone,
      zoneName: zoneLabel,
      activePowers,
      ...extra,
    });
  }

  update(time, delta) {
    if (this.isPaused || this.runFinished || !this.player?.body) return;

    if (this.countdownActive) {
      this.countdownMs -= Math.min(delta, 50);
      const nextLabel = this.countdownMs > 1000 ? '3' : this.countdownMs > 500 ? '2' : this.countdownMs > 0 ? '1' : 'GO!';
      if (nextLabel !== this._lastCountdownLabel) {
        this._lastCountdownLabel = nextLabel;
        if (this.countdownText) {
          this.countdownText.setText(nextLabel);
          if (nextLabel === 'GO!') this.countdownText.setColor('#86efac');
        }
        audioEngine.playSfx(nextLabel === 'GO!' ? 'powerup' : 'interact');
      }
      if (this.countdownMs <= 0) {
        this.countdownActive = false;
        // Clear any held keys from Scene 1 so Santa doesn't jump accidentally on frame 1
        Phaser.Input.Keyboard.JustDown(this.keys.space);
        Phaser.Input.Keyboard.JustDown(this.cursors.up);
        Phaser.Input.Keyboard.JustDown(this.keys.w);
        Phaser.Input.Keyboard.JustDown(this.cursors.down);
        Phaser.Input.Keyboard.JustDown(this.keys.s);
        this.clearTouchState();
        this.physics.world.isPaused = false;
        this.runTimer.start();
        if (this.countdownSubText) {
          this.countdownSubText.destroy();
          this.countdownSubText = null;
        }
        if (this.countdownText) {
          const goTxt = this.countdownText;
          this.countdownText = null;
          this.tweens.add({
            targets: goTxt,
            alpha: 0,
            scale: 1.4,
            duration: 420,
            onComplete: () => goTxt.destroy(),
          });
        }
      }
      return;
    }

    const dt = Math.min(delta, 50) / 1000;
    const now = this.getClockMs();
    const pxPos = this.player.x;

    this.hudSyncTimer += delta;
    if (this.hudSyncTimer >= 250) {
      this.hudSyncTimer = 0;
      this.notifyHud();
    }
    const camX = Phaser.Math.Clamp(pxPos - 240, 0, WORLD_WIDTH - 960);
    const viewLeft = camX - 160;
    const viewRight = camX + 1120;
    this.updateHazardTelegraph(camX, time);

    // Update fixed parallax tile layers smoothly
    if (this.starsTile) this.starsTile.tilePositionX = camX * 0.12;
    if (this.mtnTile) this.mtnTile.tilePositionX = camX * 0.25;
    if (this.gridTile?.visible) this.gridTile.tilePositionX = camX;
    if (this.gantryTile?.visible) this.gantryTile.tilePositionX = camX;

    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    if (onGround && this.player.y < GROUND_Y - 10) {
      this.safeX = pxPos;
    }

    if (pxPos >= SCENE_3_END && this.currentZone !== 4) {
      this.currentZone = 4;
      this.zonesCleared.add('scene-3-steel-world');
      if (this.skyZone2) this.skyZone2.setVisible(false);
      if (this.skyZone3) this.skyZone3.setVisible(false);
      if (this.skyZone4) this.skyZone4.setVisible(true);
      if (this.gridTile) this.gridTile.setVisible(true);
      if (this.gantryTile) {
        this.gantryTile.setTexture('bg_gantry_yard');
        this.gantryTile.setVisible(true);
      }
      audioEngine.setMusicMood('steel');
      audioEngine.playSfx('levelComplete');
      this.cameras.main.flash(180, 251, 191, 36);
      this.showZoneBanner(
        'SCENE 4 – THE FABRICATION YARD',
        'Avoid Moving Machinery & Reach Aarbee Structures Ahead!',
        '#fbbf24'
      );
      this.callbacks?.onScenePhase?.('scene-4', 'Scene 4 – The Fabrication Yard');
      this.notifyHud();
    } else if (pxPos >= SCENE_2_END && pxPos < SCENE_3_END && this.currentZone !== 3) {
      this.currentZone = 3;
      this.zonesCleared.add('scene-2-snowy-forest');
      if (this.skyZone2) this.skyZone2.setVisible(false);
      if (this.skyZone3) this.skyZone3.setVisible(true);
      if (this.skyZone4) this.skyZone4.setVisible(false);
      if (this.gridTile) this.gridTile.setVisible(true);
      if (this.gantryTile) {
        this.gantryTile.setTexture('bg_gantry_steel');
        this.gantryTile.setVisible(true);
      }
      audioEngine.setMusicMood('steel');
      audioEngine.playSfx('levelComplete');
      this.cameras.main.flash(180, 56, 189, 248);
      this.showZoneBanner(
        'SCENE 3 – THE STEEL WORLD',
        'Learn Steel Detailing Terms  •  Jump Steel Parts / Slide Bracing!',
        '#38bdf8'
      );
      this.callbacks?.onScenePhase?.('scene-3', 'Scene 3 – The Steel World');
      this.notifyHud();
    }

    if (this.distantAarbee) {
      if (this.currentZone === 4) {
        const t = Phaser.Math.Clamp((pxPos - SCENE_3_END) / (FINISH_X - SCENE_3_END), 0, 1);
        this.distantAarbee.setAlpha(0.8 + t * 0.2);
        this.distantAarbee.setScale(0.75 + t * 0.35);
      } else {
        this.distantAarbee.setAlpha(0);
      }
    }

    // Celebratory fireworks as Santa nears the Aarbee entrance
    if (pxPos > 33600) {
      this.fireworkTimer += delta;
      if (this.fireworkTimer >= 650) {
        this.fireworkTimer = 0;
        this.spawnSparkles(
          pxPos + Phaser.Math.Between(120, 480),
          Phaser.Math.Between(80, 220)
        );
      }
    }

    if (this.player.y > WORLD_HEIGHT + 16) {
      this.handleObstacleHit(null);
      const safeGroundX = this.getSafeGroundX(Math.max(this.player.x, this.safeX + 120));
      this.player.setPosition(safeGroundX, GROUND_Y - 56);
      this.player.setVelocity(0, 0);
      return;
    }

    // Spatial visibility culling for static decorations & labels
    for (let i = 0; i < this.cullables.length; i++) {
      const c = this.cullables[i];
      if (!c.obj?.scene) continue;
      const vis = c.x >= viewLeft - 180 && c.x <= viewRight + 180;
      if (c.obj.visible !== vis) c.obj.setVisible(vis);
    }

    for (const s of this.snowDots) {
      s.dot.setVisible(true);
      s.dot.alpha = this.currentZone === 2 ? 0.72 : 0.18;
      s.dot.y += s.speed * dt;
      if (s.dot.y > WORLD_HEIGHT) {
        s.dot.y = -4;
        s.dot.x = Phaser.Math.Between(0, 960);
      }
    }

    // Gentle crane sway in Fabrication Yard (only when near camera)
    for (let i = 0; i < this.swingingHooks.length; i++) {
      const sh = this.swingingHooks[i];
      const inView = sh.baseX >= viewLeft && sh.baseX <= viewRight;
      if (sh.chain.visible !== inView) {
        sh.chain.setVisible(inView);
        sh.hook.setVisible(inView);
      }
      if (!inView) continue;
      const sway = Math.sin(time * 0.0022 + i) * 6;
      sh.chain.x = sh.baseX + sway * 0.5;
      sh.hook.x = sh.baseX + sway;
    }

    // Collectibles: cull offscreen, gently bob in-view, and pull with Gift Magnet
    const magnetActive = this.powerState.magnetUntil > now;
    const collectibles = this.collectibleGroup.getChildren();
    for (let i = 0; i < collectibles.length; i++) {
      const c = collectibles[i];
      if (!c.active) continue;
      const inBand = c.x >= viewLeft && c.x <= viewRight;
      if (c.visible !== inBand) c.setVisible(inBand);
      if (c.body) c.body.enable = inBand;
      const halo = c.getData('halo');
      if (halo && halo.visible !== inBand) halo.setVisible(inBand);
      if (!inBand) continue;

      if (magnetActive) {
        const dist = Phaser.Math.Distance.Between(pxPos, this.player.y, c.x, c.y);
        if (dist <= 280) {
          c.x = Phaser.Math.Linear(c.x, pxPos, Math.min(1, dt * 9));
          c.y = Phaser.Math.Linear(c.y, this.player.y, Math.min(1, dt * 9));
          c.setData('baseY', c.y);
          if (halo) halo.setPosition(c.x, c.y);
          continue;
        }
      }
      const baseY = c.getData('baseY');
      if (typeof baseY === 'number') {
        const bobY = baseY + Math.sin(time * 0.0045 + c.x * 0.015) * 5;
        c.y = bobY;
        if (halo) halo.setPosition(c.x, bobY);
      }
    }

    for (const m of this.movingObstacles) {
      const sp = m.sprite;
      if (!sp.active) continue;
      const inBand = sp.x >= viewLeft - 140 && sp.x <= viewRight + 140;
      if (!inBand) {
        if (sp.body?.velocity.x !== 0) sp.setVelocityX(0);
        if (sp.visible) sp.setVisible(false);
        const tag = sp.getData('tag');
        if (tag?.visible) tag.setVisible(false);
        continue;
      }
      if (!sp.visible) sp.setVisible(true);
      const tag = sp.getData('tag');
      if (tag && !tag.visible) tag.setVisible(true);

      if (sp.x <= m.minX) m.dir = 1;
      else if (sp.x >= m.maxX) m.dir = -1;
      sp.setVelocityX(m.vx * m.dir);
      if (tag) tag.setX(sp.x);
    }

    for (const obs of this.obstacles) {
      if (!obs.active) continue;
      const inBand = obs.x >= viewLeft - 120 && obs.x <= viewRight + 120;
      if (obs.visible !== inBand) obs.setVisible(inBand);
      if (obs.body) obs.body.enable = inBand;
      if (!obs.getData('passed') && obs.x + 28 < pxPos) {
        obs.setData('passed', true);
        this.stats.obstaclesAvoided += 1;
      }
    }

    for (const tm of this.termMarkers) {
      if (!tm.triggered && pxPos >= tm.x - 20) {
        tm.triggered = true;
        if (!this.stats.termsLearned.includes(tm.term.id)) {
          this.stats.termsLearned.push(tm.term.id);
          this.stats.xp += 25;
          audioEngine.playSfx('term');
          this.spawnSparkles(tm.x, GROUND_Y - 40);
          this.spawnFloatingText(tm.x, GROUND_Y - 96, `${tm.term.name} +25 XP`, '#38bdf8');
          this.callbacks?.onTermDiscovered?.(tm.term, this.stats.termsLearned.length, STEEL_TERMS.length);
          this.callbacks?.onXpDelta?.(25);
          this.notifyHud();
        }
      }
    }

    const touchJumpJustPressed = Boolean(this.touchState.jump && !this.prevTouchJump);
    this.prevTouchJump = Boolean(this.touchState.jump);
    const jumpJustPressed =
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w) ||
      touchJumpJustPressed;
    const jumpHeld =
      this.keys.space.isDown || this.cursors.up.isDown || this.keys.w.isDown || this.touchState.jump;
    const slideHeld =
      this.cursors.down.isDown || this.keys.s.isDown || this.touchState.slide;
    const slideJustPressed =
      Phaser.Input.Keyboard.JustDown(this.cursors.down) || Phaser.Input.Keyboard.JustDown(this.keys.s);

    if (jumpJustPressed) {
      this.jumpBufferUntil = now + 180;
    }

    if (!this.wasOnGround && onGround) {
      this.jumpsUsed = 0;
      this.jumpCutApplied = false;
      this.spawnDustPuff(pxPos, this.player.body.bottom, 5);
      this.playSquashStretch(1.18, 0.84, 110);
    }
    this.wasOnGround = onGround;

    if (onGround) {
      this.jumpsUsed = 0;
      this.coyoteUntil = now + 160;
    }

    const baseSpeed = this.currentZone === 2 ? 245 : this.currentZone === 3 ? 260 : 275;
    const hasTurbo = this.powerState.speedUntil > now;
    const isStumbling = now < this.stumbleUntil;
    const vx = isStumbling ? baseSpeed * 0.78 : hasTurbo ? baseSpeed * 1.16 : baseSpeed;
    this.player.setVelocityX(vx);

    if (hasTurbo) {
      this.turboFxTimer += delta;
      if (this.turboFxTimer >= 140) {
        this.turboFxTimer = 0;
        this.spawnSparkles(pxPos - 14, this.player.y + 8);
      }
    }

    if (!onGround && (slideJustPressed || this.touchState.slide)) {
      this.player.setVelocityY(Math.max(this.player.body.velocity.y, 520));
    }

    if (onGround && (slideJustPressed || (slideHeld && !this.isSliding))) {
      this.isSliding = true;
      this.slideUntil = now + 700;
      audioEngine.playSfx('slide');
      this.spawnDustPuff(pxPos - 10, GROUND_Y, 4);
    }

    const ceilingAbove = onGround && this.hasSlideCeilingAbove(pxPos);

    if (this.isSliding) {
      this.slideFxTimer += delta;
      if (this.slideFxTimer >= 130) {
        this.slideFxTimer = 0;
        this.spawnDustPuff(pxPos - 12, GROUND_Y, 2);
      }
      if (!onGround || (!ceilingAbove && ((!slideHeld && now >= this.slideUntil) || jumpJustPressed))) {
        this.isSliding = false;
        this.setPlayerBodyMode('stand');
      } else {
        this.setPlayerBodyMode('slide');
      }
    } else {
      this.setPlayerBodyMode('stand');
    }

    const maxJumps = this.powerState.jumpUntil > now ? 3 : 2;
    const wantsJump = now <= this.jumpBufferUntil;
    const canFirstJump = !ceilingAbove && this.jumpsUsed === 0 && (onGround || now <= this.coyoteUntil);
    const canAirJump = !onGround && (this.jumpsUsed > 0 || now > this.coyoteUntil) && this.jumpsUsed < maxJumps && jumpJustPressed;

    if ((wantsJump && canFirstJump) || canAirJump) {
      this.jumpBufferUntil = 0;
      this.isSliding = false;
      this.jumpCutApplied = false;
      this.setPlayerBodyMode('stand');
      const jumpVel = this.powerState.jumpUntil > now ? -590 : -565;
      this.player.setVelocityY(jumpVel);
      this.jumpsUsed = canAirJump ? Math.max(this.jumpsUsed, 1) + 1 : this.jumpsUsed + 1;
      this.playSquashStretch(0.84, 1.18, 130);
      this.spawnDustPuff(pxPos, GROUND_Y, 4);
      audioEngine.playSfx(this.jumpsUsed >= 2 ? 'powerup' : 'jump');
    } else if (!jumpHeld && this.player.body.velocity.y < -350 && !this.jumpCutApplied) {
      this.player.setVelocityY(-350);
      this.jumpCutApplied = true;
    }

    this.player.body.setGravityY(this.player.body.velocity.y > 0 ? 380 : 80);

    if (this.playerVisual) {
      if (this.isSliding) {
        this.playerVisual.setTexture('santa_slide');
      } else if (!onGround) {
        this.playerVisual.setTexture('santa_jump');
      } else {
        this.runAnimTimer += delta;
        if (this.runAnimTimer >= 95) {
          this.runAnimTimer = 0;
          this.runFrame = (this.runFrame + 1) % 4;
          this.playerVisual.setTexture(`santa_run_${this.runFrame}`);
        }
      }
      this.playerVisual.setAlpha(now < this.invulnUntil && Math.floor(now / 80) % 2 === 0 ? 0.45 : 1);
      this.playerVisual.setTint(hasTurbo ? 0xfef08a : 0xffffff);
    }

    if (this.shieldAura) {
      this.shieldAura.setVisible(this.powerState.hasShield);
    }
    if (this.magnetAura) {
      this.magnetAura.setVisible(magnetActive);
    }
  }
}
