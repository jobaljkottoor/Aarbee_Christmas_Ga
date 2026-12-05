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
      comboCount: 0,
      termsLearned: [],
    };

    this.hearts = 3;
    this.maxHearts = 3;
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
    this.isSliding = false;
    this.wasOnGround = false;
    this.jumpsUsed = 0;
    this.prevTouchJump = false;
    this.runAnimTimer = 0;
    this.runFrame = 0;
    this.powerState = { jumpUntil: 0, speedUntil: 0, magnetUntil: 0, hasShield: false };
    this.safeX = 140;

    this.obstacles = [];
    this.movingObstacles = [];
    this.termMarkers = [];
    this.snowDots = [];
    this.swingingHooks = [];

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT + 120);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    this.buildSkyAndParallax();
    this.buildCourse();
    this.createPlayer();
    this.setupColliders();
    this.setupInput();
    this.createAmbientSnow();
    this.showControlsPill();

    audioEngine.setMusicMood('village');
    this.runTimer.start();
    this.callbacks?.onScenePhase?.('scene-2', 'Scene 2 – Snowy Forest');
    this.notifyHud();
  }

  buildSkyAndParallax() {
    const g = this.add.graphics().setDepth(0);

    // Zone 2 sky (Snowy Forest)
    g.fillGradientStyle(0x091634, 0x091634, 0x1e3a8a, 0x1d4ed8, 1);
    g.fillRect(0, 0, SCENE_2_END, WORLD_HEIGHT);

    // Zone 3 sky (The Steel World)
    g.fillGradientStyle(0x0b132b, 0x0b132b, 0x1e293b, 0x263449, 1);
    g.fillRect(SCENE_2_END, 0, SCENE_3_END - SCENE_2_END, WORLD_HEIGHT);

    // Zone 4 sky (The Fabrication Yard)
    g.fillGradientStyle(0x111827, 0x111827, 0x292524, 0x3b3532, 1);
    g.fillRect(SCENE_3_END, 0, WORLD_WIDTH - SCENE_3_END, WORLD_HEIGHT);

    // Subtle Northern Lights Aurora ribbons in Snowy Forest sky
    g.fillStyle(0x22c55e, 0.06);
    for (let x = 200; x < SCENE_2_END; x += 900) {
      g.fillEllipse(x + 250, 140, 620, 96);
      g.fillStyle(0x38bdf8, 0.06);
      g.fillEllipse(x + 560, 118, 520, 74);
      g.fillStyle(0x22c55e, 0.06);
    }

    // Parallax Distant Snow Mountains (scrollFactor 0.25)
    const mtnG = this.add.graphics().setScrollFactor(0.25).setDepth(0.5);
    for (let mx = 160; mx < 3800; mx += 360) {
      mtnG.fillStyle(0x162e62, 0.65);
      mtnG.fillTriangle(mx - 190, GROUND_Y, mx, 220 + (mx % 60), mx + 190, GROUND_Y);
      mtnG.fillStyle(0xe2e8f0, 0.28);
      mtnG.fillTriangle(mx, 220 + (mx % 60), mx - 54, 290 + (mx % 40), mx + 54, 290 + (mx % 40));
    }

    // Twinkling night stars
    for (let x = 40; x < WORLD_WIDTH; x += 210) {
      g.fillStyle(0xffffff, x % 420 === 40 ? 0.82 : 0.42);
      g.fillRect(x, 22 + ((x * 37) % 150), 2, 2);
      g.fillRect(x + 95, 36 + ((x * 53) % 130), 2, 2);
    }

    // Blueprint grid in Steel World & Fabrication Yard
    g.lineStyle(1, 0x38bdf8, 0.075);
    for (let x = SCENE_2_END; x < WORLD_WIDTH; x += 48) {
      g.lineBetween(x, 0, x, WORLD_HEIGHT);
    }
    for (let y = 0; y < WORLD_HEIGHT; y += 48) {
      g.lineBetween(SCENE_2_END, y, WORLD_WIDTH, y);
    }

    // Continuous overhead steel gantry truss across Zone 3 & 4 (y = 36..54)
    g.fillStyle(0x334155, 0.85);
    g.fillRect(SCENE_2_END, 36, WORLD_WIDTH - SCENE_2_END, 18);
    g.fillStyle(0xd97706, 0.82);
    g.fillRect(SCENE_3_END, 36, WORLD_WIDTH - SCENE_3_END, 18);

    // Distant Aarbee Structures Signpost in Scene 4 (cleanly below HUD/term popup)
    this.distantAarbee = this.add.container(820, 192).setScrollFactor(0).setDepth(2).setAlpha(0);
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
      [1550, 1700],
      [3450, 3610],
      [5600, 5770],
      [7850, 8030],
      [9800, 9970],
      [13100, 13270],
      [16400, 16580],
      [19600, 19780],
      [22100, 22270],
      [25200, 25390],
      [28100, 28290],
      [30900, 31100],
      [33400, 33590],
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

  isOverGap(x, margin = 75) {
    return (this.gaps || []).some(([a, b]) => x >= a - margin && x <= b + margin);
  }

  getSafeGroundX(x) {
    for (const [a, b] of this.gaps || []) {
      if (x >= a - 20 && x <= b + 20) {
        return b + 48;
      }
    }
    return Phaser.Math.Clamp(x, 140, WORLD_WIDTH - 240);
  }

  createPitWarning(gStart, gEnd) {
    this.add.image(gStart - 12, GROUND_Y, 'pit_marker').setOrigin(0.5, 1).setDepth(3);
    this.add.image(gEnd + 12, GROUND_Y, 'pit_marker').setOrigin(0.5, 1).setDepth(3);
    this.add
      .text((gStart + gEnd) / 2, GROUND_Y + 26, '⚠ JUMP PIT', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#991b1b',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(3);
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
    this.add.tileSprite(x + width / 2, y, width, 24, tex).setDepth(2);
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
    this.add
      .text(x, GROUND_Y - 30, 'BOING!', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setDepth(4);
  }

  decorateEnvironments() {
    // Scene 2: Snowy Forest trees, cottages, snowmen, warm glowing lamps
    for (let x = 260; x < SCENE_2_END - 200; x += 520) {
      if (!this.isOverGap(x, 70) && this.textures.exists('oga_main_tree')) {
        this.add.image(x, GROUND_Y, 'oga_main_tree').setOrigin(0.5, 1).setScale(2).setAlpha(0.75).setDepth(1);
      }
      if (!this.isOverGap(x + 210, 50) && this.textures.exists('oga_small_tree')) {
        this.add.image(x + 210, GROUND_Y, 'oga_small_tree').setOrigin(0.5, 1).setScale(2).setAlpha(0.75).setDepth(1);
      }
      if (x % 1560 === 260 && !this.isOverGap(x + 140, 80) && this.textures.exists('oga_house2')) {
        this.add.image(x + 140, GROUND_Y, 'oga_house2').setOrigin(0.5, 1).setScale(1.65).setAlpha(0.75).setDepth(1);
      }
      if (x % 1040 === 260 && !this.isOverGap(x + 310, 50) && this.textures.exists('oga_snowman')) {
        this.add.image(x + 310, GROUND_Y, 'oga_snowman').setOrigin(0.5, 1).setScale(2.1).setAlpha(0.82).setDepth(1);
      }
      if (!this.isOverGap(x + 370, 50) && this.textures.exists('oga_lamp')) {
        this.add.image(x + 370, GROUND_Y, 'oga_lamp').setOrigin(0.5, 1).setScale(2).setAlpha(0.8).setDepth(1);
        this.add.circle(x + 370, GROUND_Y - 56, 22, 0xfef08a, 0.14).setDepth(1);
      }
    }

    // Scene 3: Connected structural steel bays + festive Christmas wreaths on girders
    if (this.textures.exists('kenney_industrial')) {
      for (let x = SCENE_2_END + 240; x < SCENE_3_END - 300; x += 560) {
        const bayW = 216;
        if (this.isOverGap(x, 40) || this.isOverGap(x + bayW, 40)) continue;
        for (const cx of [x, x + bayW]) {
          this.add.image(cx, GROUND_Y, 'kenney_industrial', 69).setOrigin(0.5, 1).setScale(2).setAlpha(0.58).setDepth(1);
          for (let cy = GROUND_Y - 36; cy >= 72; cy -= 36) {
            this.add.image(cx, cy, 'kenney_industrial', 37).setOrigin(0.5, 1).setScale(2).setAlpha(0.55).setDepth(1);
          }
        }
        for (let bx = x + 36; bx < x + bayW; bx += 36) {
          this.add.image(bx, 92, 'kenney_industrial', 5).setScale(2).setAlpha(0.58).setDepth(1);
        }
        this.add.image(x + bayW / 2, 94, 'christmas_wreath').setScale(1.15).setDepth(2);
      }
    }

    // Scene 4: Overhead crane rails & gently swinging crane hooks anchored to gantry y=54
    if (this.textures.exists('kenney_industrial')) {
      for (let x = SCENE_3_END + 280; x < FINISH_X - 420; x += 620) {
        if (!this.isOverGap(x, 40)) {
          this.add.image(x, GROUND_Y, 'kenney_industrial', 69).setOrigin(0.5, 1).setScale(2).setAlpha(0.55).setDepth(1);
          for (let cy = GROUND_Y - 36; cy >= 72; cy -= 36) {
            this.add.image(x, cy, 'kenney_industrial', 37).setOrigin(0.5, 1).setScale(2).setAlpha(0.5).setDepth(1);
          }
        }
        const chain = this.add.image(x + 260, 72, 'kenney_industrial', 25).setScale(2).setAlpha(0.8).setDepth(1);
        const hook = this.add.image(x + 260, 108, 'kenney_industrial', 41).setScale(2).setAlpha(0.85).setDepth(1);
        this.swingingHooks.push({ chain, hook, baseX: x + 260 });
      }
    }
  }

  addCollectible(type, x, y) {
    const cfg = XP_VALUES[type] || XP_VALUES.star;
    const giftTextures = ['collectible_gift_red', 'collectible_gift_green', 'collectible_gift_gold'];
    const tex = type === 'gift' ? giftTextures[(x / 100) % 3 | 0] : cfg.tex;

    if (type === 'blueprint' || type === 'special') {
      const halo = this.add.circle(x, y, 20, type === 'special' ? 0xfbbf24 : 0x38bdf8, 0.22).setDepth(3);
      halo.setStrokeStyle(2, type === 'special' ? 0xfde047 : 0x7dd3fc, 0.8);
      this.tweens.add({ targets: halo, scale: 1.18, alpha: 0.4, duration: 600, yoyo: true, repeat: -1 });
      const sp = this.collectibleGroup.create(x, y, tex).setScale(1.18).setDepth(4);
      sp.setData('halo', halo);
      sp.setData('cType', type);
      sp.setData('xp', cfg.xp);
      sp.setData('label', cfg.label);
      this.tweens.add({ targets: [sp, halo], y: y - 7, duration: 680 + (x % 300), yoyo: true, repeat: -1 });
      return;
    }

    const sp = this.collectibleGroup.create(x, y, tex).setScale(1.15).setDepth(4);
    sp.setData('cType', type);
    sp.setData('xp', cfg.xp);
    sp.setData('label', cfg.label);
    this.tweens.add({
      targets: sp,
      y: y - 7,
      duration: 680 + (x % 300),
      yoyo: true,
      repeat: -1,
    });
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
    const sp = this.obstacleGroup.create(x, GROUND_Y - h / 2, tex).setDepth(5);
    sp.body.setSize(Math.max(22, w - 10), Math.max(20, h - 6)).setOffset(5, 4);
    sp.setData('passed', false);

    if (label) {
      this.add
        .text(x, GROUND_Y - h - 18, `▲ ${label}`, {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: '#b91c1c',
          padding: { x: 7, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(5);
    }
    this.obstacles.push(sp);
    return sp;
  }

  addSlideObstacle(tex, x, label = '▼ SLIDE') {
    const y = tex === 'hazard_icicle' ? GROUND_Y - 50 : GROUND_Y - 48;
    const g = this.add.graphics().setDepth(4);
    if (tex === 'hazard_icicle') {
      g.fillStyle(0x78350f, 0.9);
      g.fillRect(x - 42, y - 22, 10, GROUND_Y - (y - 22));
      g.fillRect(x + 32, y - 22, 10, GROUND_Y - (y - 22));
      g.fillStyle(0x92400e, 1);
      g.fillRect(x - 46, y - 24, 92, 14);
      g.fillStyle(0xf8fafc, 1);
      g.fillRect(x - 46, y - 28, 92, 5);
    } else {
      g.fillStyle(0x64748b, 0.95);
      g.fillRect(x - 30, 54, 8, y - 68);
      g.fillRect(x + 22, 54, 8, y - 68);
      g.lineStyle(3, 0xf59e0b, 0.85);
      g.lineBetween(x - 26, 72, x + 26, y - 24);
      g.lineBetween(x + 26, 72, x - 26, y - 24);
    }

    const sp = this.obstacleGroup.create(x, y, tex).setDepth(5);
    sp.body.setSize(Math.max(36, sp.width - 10), 22).setOffset(5, 8);
    sp.setData('passed', false);
    this.add
      .text(x, y - 36, label, {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#991b1b',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(5);
    this.obstacles.push(sp);
    return sp;
  }

  addRollingOrMovingObstacle(tex, x, label = '', vx = -95, minX = x - 260, maxX = x + 40) {
    const tempTex = this.textures.get(tex).getSourceImage();
    const h = tempTex?.height || 36;
    const sp = this.obstacleGroup.create(x, GROUND_Y - h / 2, tex).setDepth(5);
    sp.body.setSize(Math.max(24, sp.width - 8), Math.max(22, h - 6)).setOffset(4, 4);
    sp.setData('passed', false);
    if (label) {
      const tag = this.add
        .text(x, GROUND_Y - h - 18, `▲ ${label}`, {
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
    this.movingObstacles.push({ sprite: sp, vx, minX, maxX, dir: -1 });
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
  }

  addTermMarker(term, x) {
    this.add.image(x, GROUND_Y, 'term_signpost').setOrigin(0.5, 1).setScale(1.15).setDepth(3);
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
      .setDepth(4);
    this.termMarkers.push({ x, term, triggered: false });
  }

  showControlsPill() {
    const pill = this.add.container(480, 512).setScrollFactor(0).setDepth(16);
    const bg = this.add.rectangle(0, 0, 410, 30, 0x09132b, 0.9).setStrokeStyle(2, 0x38bdf8);
    const txt = this.add
      .text(0, 0, 'SPACE / ▲ Jump (Hold for higher)   •   ▼ Slide / Fast-Fall', {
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
    const box = this.add.container(300, 62).setScrollFactor(0).setDepth(15);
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

    this.addElevatedPlatform(1480, 382, 260, 'ice');
    this.addElevatedPlatform(3400, 380, 240, 'ice');
    this.addElevatedPlatform(5520, 372, 280, 'ice');
    this.addElevatedPlatform(7760, 376, 300, 'ice');
    this.addElevatedPlatform(9720, 372, 280, 'ice');

    // Spring pads + sky star arcs!
    this.addSpringPad(3780);
    this.addSkyArc(3870, 5, 'star');
    this.addSpringPad(9020);
    this.addSkyArc(9110, 5, 'star');

    [600, 680, 760, 2100, 2180, 4200, 4280, 6500, 6580, 8800, 8880].forEach((cx) =>
      this.addCollectible('star', cx, GROUND_Y - 40)
    );
    [1590, 3510, 5650, 7900, 9860].forEach((gx) => this.addCollectible('gift', gx, 326));
    [1100, 2700, 4950, 7100, 10600].forEach((cx) => this.addCollectible('candy', cx, GROUND_Y - 36));
    [2760, 6520, 10140].forEach((bx) => this.addCollectible('blueprint', bx, GROUND_Y - 104));

    this.addPowerup('shield', 2400, GROUND_Y - 44, 'SHIELD');
    this.addPowerup('magnet', 4420, GROUND_Y - 44, 'MAGNET');
    this.addPowerup('speed', 6200, GROUND_Y - 44, 'TURBO');

    this.addGroundObstacle('obstacle_fallen_tree', 940, 'FALLEN TREE');
    this.addGroundObstacle('obstacle_ice_block', 2280, 'ICE BLOCK');
    this.addSlideObstacle('hazard_icicle', 3000, '▼ SLIDE ICICLES');
    this.addRollingOrMovingObstacle('obstacle_snowball', 4650, 'SNOWBALL', -90, 4350, 4720);
    this.addGroundObstacle('obstacle_fallen_tree', 5150, 'FALLEN TREE');
    this.addSlideObstacle('hazard_icicle', 6800, '▼ SLIDE ICICLES');
    this.addGroundObstacle('obstacle_ice_block', 7350, 'ICE BLOCK');
    this.addRollingOrMovingObstacle('obstacle_snowball', 8600, 'SNOWBALL', -105, 8250, 8680);
    this.addGroundObstacle('obstacle_fallen_tree', 10350, 'FALLEN TREE');
  }

  populateZone3SteelWorld() {
    this.addElevatedPlatform(13020, 380, 280, 'steel');
    this.addElevatedPlatform(16320, 376, 300, 'steel');
    this.addElevatedPlatform(19520, 374, 300, 'steel');
    this.addElevatedPlatform(22020, 378, 280, 'steel');

    this.addSpringPad(15720);
    this.addSkyArc(15810, 5, 'bolt');

    const termXs = [11800, 13450, 14950, 16850, 18350, 20050, 21350, 22650];
    STEEL_TERMS.forEach((term, idx) => {
      if (termXs[idx]) this.addTermMarker(term, termXs[idx]);
    });

    [12100, 12180, 14100, 14180, 17400, 17480, 20600, 20680].forEach((bx) =>
      this.addCollectible('bolt', bx, GROUND_Y - 38)
    );
    [13150, 16460, 19660, 22150].forEach((gx) => this.addCollectible('gift', gx, 326));
    [12650, 15600, 18900, 21650].forEach((sx) => this.addCollectible('star', sx, GROUND_Y - 102));
    [14600, 17850, 21100].forEach((bx) => this.addCollectible('blueprint', bx, GROUND_Y - 108));

    this.addPowerup('jump', 15250, GROUND_Y - 44, '2x JUMP');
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
    this.addElevatedPlatform(25120, 374, 300, 'grating');
    this.addElevatedPlatform(28020, 368, 300, 'grating');
    this.addElevatedPlatform(30820, 372, 300, 'grating');
    this.addElevatedPlatform(33320, 374, 300, 'grating');

    this.addSpringPad(26800);
    this.addSkyArc(26890, 5, 'star');

    [24400, 24480, 27200, 27280, 30000, 30080, 32600].forEach((bx) =>
      this.addCollectible('bolt', bx, GROUND_Y - 38)
    );
    [25260, 28160, 30960, 33460].forEach((gx) => this.addCollectible('gift', gx, 318));
    [26150, 29050, 31950, 34250].forEach((bx) => this.addCollectible('blueprint', bx, GROUND_Y - 108));
    [26650, 29550, 32350].forEach((sx) => this.addCollectible('star', sx, GROUND_Y - 104));
    this.addCollectible('special', 33900, GROUND_Y - 120);

    this.addPowerup('speed', 25850, GROUND_Y - 44, 'TURBO');
    this.addPowerup('magnet', 28450, GROUND_Y - 44, 'MAGNET');
    this.addPowerup('shield', 29800, GROUND_Y - 44, 'SHIELD');

    this.addRollingOrMovingObstacle('obstacle_spark_cart', 24800, 'SPARK CART', -110, 24450, 24920);
    this.addSlideObstacle('obstacle_bracing', 26450, '▼ SLIDE CRANE');
    this.addGroundObstacle('obstacle_bolt_assembly', 27600, 'BOLT ASSY');
    this.addRollingOrMovingObstacle('obstacle_spark_cart', 28900, 'SPARK CART', -115, 28500, 29020);
    this.addSlideObstacle('obstacle_bracing', 30350, '▼ SLIDE BEAM');
    this.addGroundObstacle('obstacle_fallen_beam', 31650, 'STEEL BEAM');
    this.addRollingOrMovingObstacle('obstacle_spark_cart', 32900, 'SPARK CART', -120, 32500, 33040);
    this.addSlideObstacle('obstacle_bracing', 34050, '▼ SLIDE BEAM');
  }

  spawnAarbeeEntrance() {
    this.add.image(FINISH_X + 120, GROUND_Y, 'aarbee_hq').setOrigin(0.5, 1).setDepth(2);
    this.add
      .text(FINISH_X + 120, GROUND_Y - 134, 'AARBEE\nSTRUCTURES', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fde047',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(3);

    this.add.image(FINISH_X - 30, GROUND_Y, 'finish_flag_beacon').setOrigin(0.5, 1).setDepth(3);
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
      .setDepth(4);

    this.finishZone = this.add.zone(FINISH_X + 20, GROUND_Y - 60, 90, 140);
    this.physics.world.enable(this.finishZone);
    this.finishZone.body.setAllowGravity(false);
    this.finishZone.body.setImmovable(true);
  }

  createPlayer() {
    this.player = this.physics.add.sprite(140, GROUND_Y - 40, 'santa_run_0').setVisible(false);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(22, 42).setOffset(9, 6);

    this.playerVisual = this.add.sprite(140, GROUND_Y, 'santa_run_0').setOrigin(0.5, 1).setDepth(7);
    this.shieldAura = this.add.circle(140, GROUND_Y - 24, 28, 0x38bdf8, 0.16).setDepth(6).setVisible(false);
    this.shieldAura.setStrokeStyle(2, 0x38bdf8, 0.95);
    this.magnetAura = this.add.circle(140, GROUND_Y - 24, 34, 0xf43f5e, 0.12).setDepth(6).setVisible(false);
    this.magnetAura.setStrokeStyle(2, 0xf43f5e, 0.85);

    this.cameras.main.startFollow(this.player, true, 0.14, 0.12, -230, 32);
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
        this.player.body.setSize(22, 42).setOffset(9, 6);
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
        this.spawnFloatingText(ix, iy - 18, 'TURBO!', '#38bdf8');
      } else if (pType === 'jump') {
        this.powerState.jumpUntil = now + 15000;
        this.spawnFloatingText(ix, iy - 18, '2x JUMP!', '#7dd3fc');
      } else if (pType === 'magnet') {
        this.powerState.magnetUntil = now + 10000;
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

    const requestPause = () => {
      if (!this.isPaused && !this.runFinished) {
        this.callbacks?.onPauseRequested?.();
      }
    };
    this.input.keyboard.on('keydown-P', requestPause);
    this.input.keyboard.on('keydown-ESC', requestPause);

    this.events.once('shutdown', () => {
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

  handleObstacleHit() {
    const now = this.getClockMs();
    if (now < this.invulnUntil || this.runFinished) return;

    if (this.powerState.hasShield) {
      this.powerState.hasShield = false;
      this.invulnUntil = now + 1800;
      audioEngine.playSfx('shieldBreak');
      this.cameras.main.flash(140, 56, 189, 248);
      this.spawnFloatingText(this.player.x, this.player.y - 34, 'SHIELD SAVED!', '#7dd3fc');
      this.notifyHud();
      return;
    }

    this.hearts = Math.max(0, this.hearts - 1);
    this.stats.collisions += 1;
    this.stats.comboCount = 0;
    this.invulnUntil = now + 1600;
    this.stumbleUntil = now + 650;
    audioEngine.playSfx('hurt');
    this.cameras.main.shake(140, 0.007);
    this.cameras.main.flash(120, 239, 68, 68);

    if (this.hearts <= 0) {
      this.hearts = this.maxHearts;
      this.spawnFloatingText(this.player.x, this.player.y - 36, 'RECOVERED ♥♥♥', '#86efac');
      this.callbacks?.onToast?.('Santa caught his balance and kept running!');
    } else {
      this.spawnFloatingText(this.player.x, this.player.y - 34, `OUCH! ♥ ${this.hearts}/${this.maxHearts}`, '#fca5a5');
    }
    this.notifyHud();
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
      if (this.player?.body) this.player.setVelocity(0, 0);
    } else {
      this.runTimer?.resume(reason);
    }
    this.physics.world.isPaused = shouldPause;
  }

  getClockMs() {
    return this.runTimer ? this.runTimer.getElapsedMs() : 0;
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
    if (this.powerState.jumpUntil > now) activePowers.push(`🪽 2x Jump ${Math.ceil((this.powerState.jumpUntil - now) / 1000)}s`);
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
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      progressRatio,
      zoneNum: this.currentZone,
      zoneName: zoneLabel,
      activePowers,
      ...extra,
    });
  }

  update(time, delta) {
    if (this.isPaused || this.runFinished || !this.player?.body) return;

    const dt = Math.min(delta, 50) / 1000;
    const now = this.getClockMs();
    const pxPos = this.player.x;

    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    if (onGround && this.player.y < GROUND_Y - 10) {
      this.safeX = pxPos;
    }

    if (pxPos >= SCENE_3_END && this.currentZone !== 4) {
      this.currentZone = 4;
      this.zonesCleared.add('scene-3-steel-world');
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
      this.handleObstacleHit();
      const safeGroundX = this.getSafeGroundX(Math.max(this.player.x, this.safeX + 200));
      this.player.setPosition(safeGroundX, GROUND_Y - 56);
      this.player.setVelocity(0, 0);
      return;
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

    // Gentle crane sway in Fabrication Yard
    for (let i = 0; i < this.swingingHooks.length; i++) {
      const sh = this.swingingHooks[i];
      const sway = Math.sin(time * 0.0022 + i) * 6;
      sh.chain.x = sh.baseX + sway * 0.5;
      sh.hook.x = sh.baseX + sway;
    }

    // Gift Magnet pulls nearby collectibles into Santa!
    if (this.powerState.magnetUntil > now) {
      this.collectibleGroup.getChildren().forEach((c) => {
        const dist = Phaser.Math.Distance.Between(pxPos, this.player.y, c.x, c.y);
        if (dist <= 230) {
          c.x = Phaser.Math.Linear(c.x, pxPos, Math.min(1, dt * 8));
          c.y = Phaser.Math.Linear(c.y, this.player.y, Math.min(1, dt * 8));
          const halo = c.getData('halo');
          if (halo) halo.setPosition(c.x, c.y);
        }
      });
    }

    for (const m of this.movingObstacles) {
      m.sprite.x += Math.abs(m.vx) * m.dir * dt;
      if (m.sprite.x <= m.minX) m.dir = 1;
      else if (m.sprite.x >= m.maxX) m.dir = -1;
      const tag = m.sprite.getData('tag');
      if (tag) tag.setX(m.sprite.x);
    }

    for (const obs of this.obstacles) {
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
      this.jumpBufferUntil = now + 135;
    }

    if (!this.wasOnGround && onGround) {
      this.jumpsUsed = 0;
      this.spawnDustPuff(pxPos, this.player.body.bottom, 5);
      this.playSquashStretch(1.18, 0.84, 110);
    }
    this.wasOnGround = onGround;

    if (onGround) {
      this.jumpsUsed = 0;
      this.coyoteUntil = now + 120;
    }

    const baseSpeed = this.currentZone === 2 ? 280 : this.currentZone === 3 ? 300 : 320;
    const hasTurbo = this.powerState.speedUntil > now;
    const isStumbling = now < this.stumbleUntil;
    const vx = isStumbling ? baseSpeed * 0.55 : hasTurbo ? baseSpeed * 1.24 : baseSpeed;
    this.player.setVelocityX(vx);

    if (hasTurbo) {
      this.turboFxTimer += delta;
      if (this.turboFxTimer >= 110) {
        this.turboFxTimer = 0;
        this.spawnSparkles(pxPos - 14, this.player.y + 8);
      }
    }

    if (!onGround && (slideJustPressed || this.touchState.slide)) {
      this.player.setVelocityY(Math.max(this.player.body.velocity.y, 520));
    }

    if (onGround && (slideJustPressed || (slideHeld && !this.isSliding))) {
      this.isSliding = true;
      this.slideUntil = now + 520;
      audioEngine.playSfx('slide');
      this.spawnDustPuff(pxPos - 10, GROUND_Y, 4);
    }

    if (this.isSliding) {
      this.slideFxTimer += delta;
      if (this.slideFxTimer >= 120) {
        this.slideFxTimer = 0;
        this.spawnDustPuff(pxPos - 12, GROUND_Y, 2);
      }
      if (!onGround || (!slideHeld && now >= this.slideUntil) || jumpJustPressed) {
        this.isSliding = false;
        this.player.body.setSize(22, 42).setOffset(9, 6);
      } else {
        this.player.body.setSize(28, 22).setOffset(8, 26);
      }
    } else {
      this.player.body.setSize(22, 42).setOffset(9, 6);
    }

    const hasDoubleJump = this.powerState.jumpUntil > now;
    const wantsJump = now <= this.jumpBufferUntil;
    const canFirstJump = this.jumpsUsed === 0 && (onGround || now <= this.coyoteUntil);
    const canDoubleJump = hasDoubleJump && this.jumpsUsed === 1 && jumpJustPressed;

    if ((wantsJump && canFirstJump) || canDoubleJump) {
      this.jumpBufferUntil = 0;
      this.isSliding = false;
      this.player.body.setSize(22, 42).setOffset(9, 6);
      this.player.setVelocityY(-530);
      this.jumpsUsed += 1;
      this.playSquashStretch(0.84, 1.18, 130);
      this.spawnDustPuff(pxPos, GROUND_Y, 4);
      audioEngine.playSfx(this.jumpsUsed === 2 ? 'powerup' : 'jump');
    } else if (!jumpHeld && this.player.body.velocity.y < -180) {
      this.player.setVelocityY(this.player.body.velocity.y * 0.58);
    }

    this.player.body.setGravityY(this.player.body.velocity.y > 0 ? 480 : 120);

    if (this.playerVisual) {
      this.playerVisual.setPosition(this.player.x, this.player.body.bottom);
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
      if (this.powerState.hasShield) {
        this.shieldAura.setPosition(this.player.x, this.player.y + 4);
      }
    }
    if (this.magnetAura) {
      const magActive = this.powerState.magnetUntil > now;
      this.magnetAura.setVisible(magActive);
      if (magActive) {
        this.magnetAura.setPosition(this.player.x, this.player.y + 4);
      }
    }
  }
}
