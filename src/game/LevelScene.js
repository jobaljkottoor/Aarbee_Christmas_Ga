import Phaser from 'phaser';
import { generatePixelTextures } from './pixelSprites.js';
import { audioEngine } from '../core/audioEngine.js';

const WORLD_WIDTH = 5600;
const WORLD_HEIGHT = 540;
const GROUND_Y = 508;

export class LevelScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LevelScene' });
    this.touchState = { left: false, right: false, up: false, down: false, jump: false };
    this.keyState = { left: false, right: false, up: false, down: false, jumpDown: false, jumpJustPressed: false };
    this.isModalPaused = false;
    this.levelStartTime = 0;
    this.runFinished = false;
  }

  init(data) {
    this.ctxData = data || {};
    this.isModalPaused = false;
    this.runFinished = false;
    this.keyState = { left: false, right: false, up: false, down: false, jumpDown: false, jumpJustPressed: false };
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
    this.contentData = content || {};
    this.callbacks = callbacks || {};
    this.levelStartTime = Date.now();
    this.giftsCollected = 0;
    this.bonusCollected = 0;
    this.jumpsUsed = 0;
    this.coyoteUntil = 0;
    this.jumpBufferUntil = 0;
    this.invulnUntil = 0;
    this.walkAnimTimer = 0;
    this.walkFrame = 0;
    this.respawnPos = { x: 80, y: 440 };
    this.powerState = { jumpUntil: 0, speedUntil: 0, hasShield: false };
    this.movingPlats = [];
    this.drones = [];
    this.currentZoneName = 'Snowy Christmas Village';

    // Ensure focus isn't trapped on an HTML button so Space/Arrows immediately control Santa
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }

    generatePixelTextures(this, this.contentData.assets || []);

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // 1. Lightweight Baked Backdrop (Village -> Industrial Steel -> Aarbee Structures)
    this.drawContinuousBackdrop();

    // 2. Ground & Elevated Platforms + Ladders
    this.platforms = this.physics.add.staticGroup();
    this.ladders = [];
    this.buildContinuousPlatforms();

    // 3. Create Original Pixel-Art Santa FIRST so all colliders/overlaps bind to a real sprite!
    this.playerSprite = this.physics.add.sprite(80, 440, 'player_santa').setDepth(6);
    this.playerSprite.setCollideWorldBounds(true);
    this.playerSprite.setBounce(0.02);
    this.playerSprite.body.setSize(22, 38).setOffset(7, 5);
    this.physics.add.collider(this.playerSprite, this.platforms);

    this.shieldAura = this.add.circle(80, 440, 26, 0x38bdf8, 0.16).setDepth(5).setVisible(false);
    this.shieldAura.setStrokeStyle(2, 0x38bdf8, 0.95);

    this.cameras.main.startFollow(this.playerSprite, true, 0.14, 0.14);

    // 4. Moving Cranes, Springs, Checkpoints, Gifts, Optional Steel Bonuses, Powerups, Obstacles, Finish Gate
    this.spawnMovingPlatforms();
    this.spawnSprings();
    this.spawnCheckpoints();
    this.spawnGiftsAndBonuses();
    this.spawnPowerups();
    this.spawnObstaclesAndDrones();
    this.spawnAarbeeFinishGate();

    // Lightweight Camera-Local Snowfall (only 28 sprites inside viewport)
    if (!this.contentData.settings?.reducedAnimation) {
      this.createAmbientSnow();
    }

    // 5. Bulletproof Keyboard Listeners (Phaser + Direct Window Fallback)
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys(
      {
        a: Phaser.Input.Keyboard.KeyCodes.A,
        d: Phaser.Input.Keyboard.KeyCodes.D,
        w: Phaser.Input.Keyboard.KeyCodes.W,
        s: Phaser.Input.Keyboard.KeyCodes.S,
        space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      },
      false
    );

    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Escape') {
        if (!this.isModalPaused && this.callbacks.onPauseRequested) {
          this.callbacks.onPauseRequested();
        }
        return;
      }

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keyState.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keyState.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (!this.keyState.up) this.keyState.jumpJustPressed = true;
        this.keyState.up = true;
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.keyState.down = true;
      if (e.code === 'Space') {
        if (!this.keyState.jumpDown) this.keyState.jumpJustPressed = true;
        this.keyState.jumpDown = true;
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keyState.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keyState.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') this.keyState.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.keyState.down = false;
      if (e.code === 'Space') this.keyState.jumpDown = false;
    };

    const onBlur = () => {
      this.keyState = { left: false, right: false, up: false, down: false, jumpDown: false, jumpJustPressed: false };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    const cleanupListeners = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
    this.events.once('shutdown', cleanupListeners);
    this.events.once('destroy', cleanupListeners);

    this.notifyHud();
  }

  setTouchState(partial) {
    if (partial.jump) {
      this.keyState.jumpJustPressed = true;
    }
    this.touchState = { ...this.touchState, ...partial };
  }

  setPausedState(paused) {
    this.isModalPaused = paused;
    if (paused) {
      this.keyState = { left: false, right: false, up: false, down: false, jumpDown: false, jumpJustPressed: false };
      if (this.playerSprite?.body) {
        this.playerSprite.setVelocity(0, 0);
      }
    }
    if (this.input?.keyboard) {
      this.input.keyboard.enabled = !paused;
      if (paused) this.input.keyboard.resetKeys?.();
    }
    this.physics.world.isPaused = paused;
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
      y: y - 28,
      alpha: 0,
      duration: 750,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  drawContinuousBackdrop() {
    // Draw backdrop into a single baked texture per zone? Even simpler & fast:
    // Use Graphics.generateTexture or minimal flat rectangles + crisp pixel landmarks!
    const g = this.add.graphics().setDepth(0);

    // Sky zones
    g.fillStyle(0x0b193c, 1);
    g.fillRect(0, 0, 1920, WORLD_HEIGHT);
    g.fillStyle(0x111c33, 1);
    g.fillRect(1920, 0, 2640, WORLD_HEIGHT);
    g.fillStyle(0x191838, 1);
    g.fillRect(4560, 0, 1040, WORLD_HEIGHT);

    // Pixel Stars (lightweight)
    g.fillStyle(0xffffff, 0.75);
    for (let i = 0; i < 85; i++) {
      g.fillRect((i * 257) % WORLD_WIDTH, 18 + ((i * 71) % 180), 2, 2);
    }

    // Crescent Moon
    g.fillStyle(0xfef08a, 0.95);
    g.fillCircle(340, 82, 26);
    g.fillStyle(0x0b193c, 1);
    g.fillCircle(352, 76, 22);

    // Snowy Mountains & Cottages (Zone 1)
    [180, 620, 1080, 1520].forEach((mx) => {
      g.fillStyle(0x1e3a5f, 0.75);
      g.fillTriangle(mx - 180, 496, mx, 215, mx + 180, 496);
      g.fillStyle(0xe2e8f0, 0.7);
      g.fillTriangle(mx, 215, mx - 50, 288, mx + 50, 288);
    });

    [260, 760, 1340].forEach((hx) => {
      g.fillStyle(0x451a03, 0.95);
      g.fillRect(hx, 412, 92, 84);
      g.fillStyle(0x991b1b, 1);
      g.fillTriangle(hx - 10, 412, hx + 46, 366, hx + 102, 412);
      g.fillStyle(0xf8fafc, 0.95);
      g.fillTriangle(hx - 6, 408, hx + 46, 366, hx + 98, 408);
      g.fillStyle(0xfef08a, 0.9);
      g.fillRect(hx + 16, 434, 20, 20);
      g.fillRect(hx + 56, 434, 20, 20);
      this.add.image(hx + 128, 478, 'obj_christmas_tree').setScale(1.4).setDepth(1);
    });

    this.add
      .text(140, 148, 'ZONE 1: SNOWY VILLAGE', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#bae6fd',
        backgroundColor: '#081224',
        padding: { x: 6, y: 3 },
      })
      .setDepth(1);

    // Industrial Steel Yard Gantry & Columns (Zone 2)
    g.fillStyle(0xd97706, 0.75);
    g.fillRect(2020, 48, 2400, 20);
    for (let cx = 2060; cx <= 4360; cx += 460) {
      g.fillStyle(0x334155, 0.9);
      g.fillRect(cx, 48, 22, 448);
      g.lineStyle(2, 0x64748b, 0.55);
      g.strokeRect(cx + 22, 70, 200, 38);
      g.lineBetween(cx + 22, 70, cx + 222, 108);
      g.lineBetween(cx + 222, 70, cx + 22, 108);
    }

    this.add
      .text(2040, 148, 'ZONE 2: INDUSTRIAL STEEL YARD', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#fde047',
        backgroundColor: '#081224',
        padding: { x: 6, y: 3 },
      })
      .setDepth(1);

    // Aarbee Structures Gateway Arch (Zone 3)
    g.fillStyle(0x1e3a8a, 0.85);
    g.fillRect(4650, 120, 24, 376);
    g.fillRect(4960, 120, 24, 376);
    g.fillStyle(0xfbbf24, 0.95);
    g.fillRect(4640, 110, 354, 24);
    this.add
      .text(4817, 122, '★ AARBEE STRUCTURES AHEAD ★', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#0b1426',
      })
      .setOrigin(0.5)
      .setDepth(2);

    this.add.image(5100, 476, 'obj_christmas_tree').setScale(1.6).setDepth(1);
    this.add.image(5510, 476, 'obj_christmas_tree').setScale(1.6).setDepth(1);
  }

  addPlatformStrip(xStart, width, y, theme, isOneWay = true) {
    // 1 single TileSprite + 1 single static physics collider per strip (massive FPS boost!)
    this.add.tileSprite(xStart + width / 2, y, width, 24, `plat_${theme}`).setDepth(2);
    const col = this.add.rectangle(xStart + width / 2, y, width, 24, 0x000000, 0);
    this.platforms.add(col);
    col.body.setSize(width, 24);
    if (isOneWay) {
      col.body.checkCollision.down = false;
      col.body.checkCollision.left = false;
      col.body.checkCollision.right = false;
    }
  }

  addLadder(x, topY, botY) {
    const h = botY - topY;
    this.add.tileSprite(x, topY + h / 2, 28, h, 'ladder_tile').setDepth(2);
    this.ladders.push(new Phaser.Geom.Rectangle(x - 18, topY - 26, 36, h + 34));
  }

  buildContinuousPlatforms() {
    // Ground (3 merged physics bodies instead of 88!)
    this.addPlatformStrip(0, 1920, GROUND_Y, 'village', false);
    this.addPlatformStrip(1920, 2640, GROUND_Y, 'steel', false);
    this.addPlatformStrip(4560, 1040, GROUND_Y, 'hq', false);

    // Zone 1: Snowy Village Platforms
    [
      { x: 240, w: 256, y: 388 },
      { x: 640, w: 256, y: 312 },
      { x: 1060, w: 256, y: 382 },
      { x: 1440, w: 256, y: 288 },
    ].forEach((p) => this.addPlatformStrip(p.x, p.w, p.y, 'village', true));
    this.addLadder(516, 376, 496);
    this.addLadder(1040, 370, 496);

    // Zone 2: Industrial Steel Yard Platforms
    [
      { x: 2040, w: 256, y: 380 },
      { x: 2480, w: 320, y: 288 },
      { x: 3060, w: 256, y: 372 },
      { x: 3560, w: 256, y: 276 },
      { x: 3980, w: 320, y: 372 },
    ].forEach((p) => this.addPlatformStrip(p.x, p.w, p.y, 'steel', true));
    this.addLadder(2316, 368, 496);
    this.addLadder(3040, 360, 496);
    this.addLadder(3540, 264, 496);

    // Zone 3: Aarbee Structures Approach
    [
      { x: 4680, w: 256, y: 376 },
      { x: 4980, w: 192, y: 288 },
    ].forEach((p) => this.addPlatformStrip(p.x, p.w, p.y, 'hq', true));
    this.addLadder(4660, 364, 496);
  }

  spawnMovingPlatforms() {
    const configs = [
      { x: 2880, y: 325, minX: 2820, maxX: 2990, speed: 75, axis: 'x' },
      { x: 3880, y: 330, minY: 265, maxY: 425, speed: 70, axis: 'y' },
    ];
    configs.forEach((cfg) => {
      const sp = this.physics.add.image(cfg.x, cfg.y, 'plat_moving').setDepth(2);
      sp.body.setAllowGravity(false);
      sp.body.setImmovable(true);
      sp.body.checkCollision.down = false;
      sp.body.checkCollision.left = false;
      sp.body.checkCollision.right = false;
      this.physics.add.collider(this.playerSprite, sp);
      this.movingPlats.push({
        sprite: sp,
        axis: cfg.axis,
        min: cfg.axis === 'y' ? cfg.minY : cfg.minX,
        max: cfg.axis === 'y' ? cfg.maxY : cfg.maxX,
        speed: cfg.speed,
        dir: 1,
        prevX: cfg.x,
        prevY: cfg.y,
      });
    });
  }

  spawnSprings() {
    this.springGroup = this.physics.add.staticGroup();
    [600, 1390, 2420, 3920, 4930].forEach((sx) => {
      const pad = this.springGroup.create(sx, GROUND_Y - 20, 'spring_pad').setDepth(3);
      pad.refreshBody();
    });

    this.physics.add.overlap(this.playerSprite, this.springGroup, (_pl, pad) => {
      if (this.playerSprite.body.velocity.y >= -40) {
        this.playerSprite.setVelocityY(-640);
        this.jumpsUsed = 1;
        audioEngine.playSfx('spring');
        this.spawnFloatingText(pad.x, pad.y - 24, 'BOING!', '#fde047');
        this.tweens.add({ targets: pad, scaleY: 0.65, duration: 90, yoyo: true });
      }
    });
  }

  spawnCheckpoints() {
    const points = [
      { x: 1860, y: GROUND_Y - 38, label: 'VILLAGE GATE' },
      { x: 3480, y: GROUND_Y - 38, label: 'STEEL YARD' },
      { x: 4600, y: GROUND_Y - 38, label: 'AARBEE GATE' },
    ];

    points.forEach((cp) => {
      const flag = this.physics.add.staticSprite(cp.x, cp.y, 'checkpoint_flag').setDepth(3);
      flag.refreshBody();
      let activated = false;
      const tag = this.add
        .text(cp.x, cp.y - 34, cp.label, {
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
        this.respawnPos = { x: cp.x, y: cp.y - 12 };
        flag.setTint(0x4ade80);
        tag.setText('✓ CHECKPOINT');
        tag.setColor('#6ef0a5');
        audioEngine.playSfx('success');
        this.spawnFloatingText(cp.x, cp.y - 46, 'CHECKPOINT!', '#6ef0a5');
      });
    });
  }

  spawnGiftsAndBonuses() {
    this.giftGroup = this.physics.add.group({ allowGravity: false });
    this.bonusGroup = this.physics.add.group({ allowGravity: false });
    this.floatingItems = [];

    const giftSpots = [
      { x: 300, y: 348 }, { x: 410, y: 348 },
      { x: 600, y: 360 },
      { x: 700, y: 272 }, { x: 810, y: 272 },
      { x: 1140, y: 342 }, { x: 1240, y: 342 },
      { x: 1560, y: 248 },
      { x: 2100, y: 340 }, { x: 2220, y: 340 },
      { x: 2560, y: 248 }, { x: 2700, y: 248 },
      { x: 2905, y: 275 },
      { x: 3140, y: 332 }, { x: 3250, y: 332 },
      { x: 3680, y: 236 },
      { x: 4120, y: 332 },
      { x: 4780, y: 336 }, { x: 5040, y: 248 }, { x: 5120, y: 248 },
    ];

    this.totalGifts = giftSpots.length;
    const giftKeys = ['collectible_gift_red', 'collectible_gift_green', 'collectible_gift_gold'];

    giftSpots.forEach((s, i) => {
      const item = this.giftGroup.create(s.x, s.y, giftKeys[i % 3]).setDepth(3);
      this.floatingItems.push({ sprite: item, baseY: s.y, phase: i * 0.6 });
    });

    const steelBonusSpots = [
      { x: 1620, y: 248, label: 'CAMBER BEAM +50 XP' },
      { x: 2630, y: 248, label: 'GUSSET BONUS +50 XP' },
      { x: 3740, y: 236, label: 'UDA TAG BONUS +50 XP' },
      { x: 4240, y: 332, label: 'ZERO CLASH +50 XP' },
    ];
    steelBonusSpots.forEach((b, i) => {
      const sp = this.bonusGroup.create(b.x, b.y, 'collectible_steel').setDepth(3);
      sp.setData('bonusLabel', b.label);
      this.floatingItems.push({ sprite: sp, baseY: b.y, phase: i * 0.9 });
    });

    this.physics.add.overlap(this.playerSprite, this.giftGroup, (_pl, gift) => {
      const gx = gift.x;
      const gy = gift.y;
      gift.destroy();
      this.giftsCollected += 1;
      audioEngine.playSfx('collect');
      this.spawnFloatingText(gx, gy - 12, 'GIFT +25 XP', '#fde047');
      this.callbacks.onScoreDelta?.(25, `Gift collected! (${this.giftsCollected}/${this.totalGifts})`);
      this.notifyHud();
    });

    this.physics.add.overlap(this.playerSprite, this.bonusGroup, (_pl, item) => {
      const bx = item.x;
      const by = item.y;
      const lbl = item.getData('bonusLabel') || 'STEEL BONUS +50 XP';
      item.destroy();
      this.bonusCollected += 1;
      audioEngine.playSfx('powerup');
      this.spawnFloatingText(bx, by - 14, lbl, '#7dd3fc');
      this.callbacks.onScoreDelta?.(50, lbl);
      this.notifyHud();
    });
  }

  spawnPowerups() {
    this.powerupGroup = this.physics.add.group({ allowGravity: false });
    const items = [
      { type: 'speed', x: 880, y: 470, tag: '⚡ TURBO' },
      { type: 'jump', x: 2150, y: 342, tag: '2x JUMP' },
      { type: 'shield', x: 3180, y: 470, tag: 'SHIELD' },
      { type: 'speed', x: 4040, y: 334, tag: '⚡ TURBO' },
    ];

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
      this.floatingItems.push({ sprite, tag, baseY: p.y, phase: idx * 1.1 });
    });

    this.physics.add.overlap(this.playerSprite, this.powerupGroup, (_pl, item) => {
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
        this.spawnFloatingText(ix, iy - 16, '2x JUMP!', '#7dd3fc');
        this.callbacks.onToast?.('Rocket Boots active (22s)! Press Space mid-air to Double Jump!');
      } else if (pType === 'speed') {
        this.powerState.speedUntil = now + 18000;
        this.spawnFloatingText(ix, iy - 16, 'TURBO SPEED!', '#fb923c');
        this.callbacks.onToast?.('North Pole Turbo active (18s)!');
      } else if (pType === 'shield') {
        this.powerState.hasShield = true;
        this.spawnFloatingText(ix, iy - 16, 'SHIELD ON!', '#5eead4');
        this.callbacks.onToast?.('Safety Shield equipped — blocks 1 obstacle hit!');
      }
      this.notifyHud();
    });
  }

  spawnObstaclesAndDrones() {
    this.hazardsGroup = this.physics.add.staticGroup();

    [470, 960, 1520].forEach((x) => {
      const hz = this.hazardsGroup.create(x, GROUND_Y - 22, 'hazard_icicle').setDepth(3);
      hz.refreshBody();
    });

    [2260, 2780, 3360, 4180, 4830].forEach((x) => {
      const hz = this.hazardsGroup.create(x, GROUND_Y - 22, 'hazard_spark').setDepth(3);
      hz.refreshBody();
    });

    this.physics.add.overlap(this.playerSprite, this.hazardsGroup, () => {
      this.handleHazardHit('Ouch! Hit an obstacle!');
    });

    this.droneGroup = this.physics.add.group({ allowGravity: false });
    const droneConfigs = [
      { x: 2560, y: 482, minX: 2460, maxX: 2720, speed: 95 },
      { x: 3700, y: 482, minX: 3560, maxX: 3860, speed: 115 },
      { x: 4380, y: 482, minX: 4250, maxX: 4520, speed: 120 },
    ];
    droneConfigs.forEach((cfg) => {
      const sp = this.droneGroup.create(cfg.x, cfg.y, 'hazard_drone').setDepth(4);
      sp.body.setSize(22, 18).setOffset(3, 3);
      this.drones.push({ sprite: sp, minX: cfg.minX, maxX: cfg.maxX, speed: cfg.speed, dir: 1 });
    });

    this.physics.add.overlap(this.playerSprite, this.droneGroup, () => {
      this.handleHazardHit('Bumped into an arc drone!');
    });
  }

  handleHazardHit(reason) {
    const now = Date.now();
    if (now < this.invulnUntil || this.runFinished) return;

    if (this.powerState.hasShield) {
      this.powerState.hasShield = false;
      this.invulnUntil = now + 2200;
      audioEngine.playSfx('shieldBreak');
      this.cameras.main.flash(180, 56, 189, 248);
      this.spawnFloatingText(this.playerSprite.x, this.playerSprite.y - 24, 'SHIELD SAVED YOU!', '#7dd3fc');
      this.callbacks.onToast?.('Safety Shield absorbed the hit!');
      this.notifyHud();
      return;
    }

    this.invulnUntil = now + 1800;
    audioEngine.playSfx('error');
    this.playerSprite.setPosition(this.respawnPos.x, this.respawnPos.y);
    this.playerSprite.setVelocity(0, 0);
    this.cameras.main.shake(140, 0.006);
    this.callbacks.onToast?.(`${reason} Returned to last checkpoint!`);
  }

  spawnAarbeeFinishGate() {
    const hqX = 5340;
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

    const finishZone = this.add.zone(hqX, GROUND_Y - 40, 80, 80);
    this.physics.world.enable(finishZone);
    finishZone.body.setAllowGravity(false);
    finishZone.body.setImmovable(true);

    this.physics.add.overlap(this.playerSprite, finishZone, () => {
      if (this.runFinished) return;
      this.runFinished = true;
      this.setPausedState(true);
      const elapsedSeconds = Math.floor((Date.now() - this.levelStartTime) / 1000);
      audioEngine.playSfx('levelComplete');
      if (this.callbacks.onCollectFragment) {
        this.callbacks.onCollectFragment(this.levelData, elapsedSeconds, {
          giftsCollected: this.giftsCollected,
          totalGifts: this.totalGifts,
          bonusCollected: this.bonusCollected,
        });
      }
    });
  }

  createAmbientSnow() {
    // Only 26 viewport-locked snow particles (scrollFactor 0) for zero lag across 5600px!
    this.snowParticles = [];
    for (let i = 0; i < 26; i++) {
      const dot = this.add
        .rectangle(
          Phaser.Math.Between(0, 960),
          Phaser.Math.Between(0, WORLD_HEIGHT),
          3,
          3,
          0xf8fafc,
          0.6
        )
        .setScrollFactor(0)
        .setDepth(9);
      this.snowParticles.push({ dot, speed: Phaser.Math.FloatBetween(22, 48) });
    }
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
        collectedCount: this.giftsCollected,
        collectiblesTarget: this.totalGifts || 20,
        giftsCollected: this.giftsCollected,
        totalGifts: this.totalGifts || 20,
        bonusCollected: this.bonusCollected,
        zoneName: this.currentZoneName,
        elapsedSeconds: Math.floor((now - this.levelStartTime) / 1000),
        activePowers,
      });
    }
  }

  update(time, delta) {
    if (this.isModalPaused || this.runFinished || !this.playerSprite?.body) return;

    const dt = Math.min(delta, 50) / 1000;
    const now = Date.now();

    const pxPos = this.playerSprite.x;
    const nextZone =
      pxPos < 1920
        ? 'Snowy Christmas Village'
        : pxPos < 4560
          ? 'Industrial Steel Yard'
          : 'Aarbee Structures HQ';
    if (nextZone !== this.currentZoneName) {
      this.currentZoneName = nextZone;
      this.notifyHud();
    }

    if (this.snowParticles) {
      for (const p of this.snowParticles) {
        p.dot.y += p.speed * dt;
        if (p.dot.y > WORLD_HEIGHT) {
          p.dot.y = -4;
          p.dot.x = Phaser.Math.Between(0, 960);
        }
      }
    }

    // Single lightweight bob loop instead of 28 separate Tweens
    if (this.floatingItems) {
      const t = time * 0.004;
      for (const f of this.floatingItems) {
        if (!f.sprite?.active) continue;
        const ny = f.baseY + Math.sin(t + f.phase) * 4;
        f.sprite.y = ny;
        if (f.tag?.active) f.tag.y = ny - 22;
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

    const moveLeft =
      this.keyState.left || this.cursors.left.isDown || this.keys.a.isDown || this.touchState.left;
    const moveRight =
      this.keyState.right || this.cursors.right.isDown || this.keys.d.isDown || this.touchState.right;
    const moveUp =
      this.keyState.up || this.cursors.up.isDown || this.keys.w.isDown || this.touchState.up;
    const moveDown =
      this.keyState.down || this.cursors.down.isDown || this.keys.s.isDown || this.touchState.down;

    const phaserJumpJust =
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w);
    const jumpJustPressed = this.keyState.jumpJustPressed || phaserJumpJust;
    this.keyState.jumpJustPressed = false;
    this.touchState.jump = false;

    if (jumpJustPressed) {
      this.jumpBufferUntil = now + 130;
    }

    const hasTurbo = this.powerState.speedUntil > now;
    const hasDoubleJump = this.powerState.jumpUntil > now;
    const speed = hasTurbo ? 375 : 265;

    if (moveLeft) {
      this.playerSprite.setVelocityX(-speed);
      this.playerSprite.setFlipX(true);
    } else if (moveRight) {
      this.playerSprite.setVelocityX(speed);
      this.playerSprite.setFlipX(false);
    } else {
      this.playerSprite.setVelocityX(0);
    }

    // 2-frame pixel Santa run animation
    if (moveLeft || moveRight) {
      this.walkAnimTimer += delta;
      if (this.walkAnimTimer >= 130) {
        this.walkAnimTimer = 0;
        this.walkFrame = 1 - this.walkFrame;
        this.playerSprite.setTexture(this.walkFrame ? 'player_santa_walk' : 'player_santa');
      }
    } else {
      this.playerSprite.setTexture('player_santa');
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
      this.coyoteUntil = now + 115;
    }

    const jumpPower = hasDoubleJump ? -500 : -475;
    const wantsJump = now <= this.jumpBufferUntil;

    if (onLadder) {
      if (this.keyState.jumpDown || Phaser.Input.Keyboard.JustDown(this.keys.space)) {
        this.jumpBufferUntil = 0;
        this.playerSprite.body.allowGravity = true;
        this.playerSprite.setVelocityY(jumpPower);
        this.jumpsUsed = 1;
        audioEngine.playSfx('jump');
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
      const canDoubleJump = hasDoubleJump && this.jumpsUsed === 1 && jumpJustPressed;
      if ((wantsJump && canFirstJump) || canDoubleJump) {
        this.jumpBufferUntil = 0;
        this.playerSprite.setVelocityY(jumpPower);
        this.jumpsUsed += 1;
        audioEngine.playSfx(this.jumpsUsed === 2 ? 'powerup' : 'jump');
      }
    }
  }
}
