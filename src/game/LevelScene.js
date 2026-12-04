import Phaser from 'phaser';
import { generatePixelTextures } from './pixelSprites.js';
import { audioEngine } from '../core/audioEngine.js';

const WORLD_WIDTH = 1280;
const WORLD_HEIGHT = 540;
const GROUND_Y = 508;

const ZONE_COORDS = {
  'Left Floor': { x: 170, y: 472 },
  'Left Corner': { x: 90, y: 472 },
  'Left Vault Floor': { x: 210, y: 472 },
  'Center Floor': { x: 640, y: 472 },
  'Right Floor': { x: 1030, y: 472 },
  'Left Upper Ledge': { x: 200, y: 342 },
  'Upper Left Ledge': { x: 200, y: 342 },
  'Upper Mezzanine': { x: 470, y: 312 },
  'Center Platform': { x: 640, y: 272 },
  'Upper Center': { x: 640, y: 272 },
  'Upper Crane Platform': { x: 520, y: 232 },
  'Right Platform': { x: 960, y: 332 },
  'Right Lab Platform': { x: 960, y: 332 },
  'Secret Alcove': { x: 1185, y: 222 },
  'Right Alcove': { x: 1165, y: 472 },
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

    generatePixelTextures(this, content.assets || []);

    // World & Camera
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    this.drawEnvironmentBackdrop(level.environment || 'workshop');

    // Platforms
    this.platforms = this.physics.add.staticGroup();
    this.ladders = [];
    this.buildLevelLayout(level.environment || 'workshop');

    // Player Sprite
    const charKey = `player_${player?.characterId || 'holly'}`;
    const texKey = this.textures.exists(charKey) ? charKey : 'player_holly';
    this.playerSprite = this.physics.add.sprite(95, 430, texKey);
    this.playerSprite.setCollideWorldBounds(true);
    this.playerSprite.setBounce(0.05);
    this.playerSprite.body.setSize(22, 34).setOffset(5, 5);
    this.physics.add.collider(this.playerSprite, this.platforms);

    this.cameras.main.startFollow(this.playerSprite, true, 0.12, 0.12);

    // Interactive Items (Puzzles, Easter Eggs, Fragment)
    this.interactives = [];
    this.zoneUsage = {};
    this.spawnLevelInteractives();
    this.spawnCollectibles(Number(level.collectiblesTarget || 4));

    if (level.hasHazards) {
      this.spawnHazards(level.environment);
    }

    // Snowfall particles inside snowy yard or workshop skylight
    if (!content.settings?.reducedAnimation) {
      this.createAmbientParticles(level.environment);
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
    const g = this.add.graphics();
    const bgColors = {
      workshop: [0x141d35, 0x221c38],
      yard: [0x09162e, 0x162b4d],
      dungeon: [0x0f1522, 0x1a2234],
      lab: [0x071828, 0x0e2a45],
      vault: [0x1b122b, 0x2d1a3e],
    };
    const [topC, botC] = bgColors[env] || bgColors.workshop;
    g.fillGradientStyle(topC, topC, botC, botC, 1);
    g.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Subtle blueprint / structural background grid
    g.lineStyle(1, 0x3b82f6, env === 'lab' ? 0.16 : 0.08);
    for (let x = 0; x < WORLD_WIDTH; x += 40) {
      g.lineBetween(x, 0, x, WORLD_HEIGHT);
    }
    for (let y = 0; y < WORLD_HEIGHT; y += 40) {
      g.lineBetween(0, y, WORLD_WIDTH, y);
    }

    // Environment-specific architectural pixel backdrops
    if (env === 'workshop') {
      // Steel roof trusses & festive Christmas bunting
      g.lineStyle(3, 0x64748b, 0.45);
      for (let x = 40; x < WORLD_WIDTH; x += 160) {
        g.strokeRect(x, 22, 140, 42);
        g.lineBetween(x, 22, x + 70, 64);
        g.lineBetween(x + 70, 64, x + 140, 22);
      }
      // Warm glowing windows
      for (let x = 140; x < WORLD_WIDTH; x += 280) {
        g.fillStyle(0xfef08a, 0.14);
        g.fillRect(x, 110, 76, 96);
        g.lineStyle(3, 0x78350f, 0.7);
        g.strokeRect(x, 110, 76, 96);
      }
    } else if (env === 'yard') {
      // Snowy mountains & overhead crane silhouette
      g.fillStyle(0x1e3a5f, 0.65);
      g.fillTriangle(80, 488, 280, 220, 480, 488);
      g.fillTriangle(420, 488, 690, 170, 960, 488);
      g.fillTriangle(820, 488, 1080, 240, 1280, 488);
      // Gantry crane girder across top
      g.fillStyle(0xb45309, 0.65);
      g.fillRect(100, 62, 1060, 22);
      g.fillStyle(0x475569, 0.8);
      g.fillRect(160, 62, 18, 440);
      g.fillRect(1060, 62, 18, 440);
    } else if (env === 'dungeon') {
      // Underground riveted steel columns & stone arches
      g.fillStyle(0x1e293b, 0.75);
      for (let x = 60; x < WORLD_WIDTH; x += 240) {
        g.fillRect(x, 40, 32, 460);
        g.fillStyle(0x334155, 0.85);
        g.fillRect(x - 10, 40, 52, 18);
        g.fillStyle(0x1e293b, 0.75);
      }
    } else if (env === 'lab') {
      // Server cabinets & glowing cyan monitors
      for (let x = 110; x < WORLD_WIDTH; x += 260) {
        g.fillStyle(0x0f172a, 0.9);
        g.fillRect(x, 120, 64, 160);
        g.fillStyle(0x38bdf8, 0.5);
        g.fillRect(x + 10, 136, 44, 12);
        g.fillStyle(0x22c55e, 0.65);
        g.fillRect(x + 10, 160, 14, 6);
      }
    } else if (env === 'vault') {
      // Golden Christmas Vault arches & giant blueprint seal
      g.lineStyle(4, 0xf5c542, 0.35);
      g.strokeCircle(640, 220, 130);
      g.strokeCircle(640, 220, 96);
      g.fillStyle(0xf5c542, 0.08);
      g.fillCircle(640, 220, 130);
    }
  }

  addPlatformStrip(xStart, width, y, theme) {
    const tex = `plat_${theme}`;
    const count = Math.ceil(width / 64);
    for (let i = 0; i < count; i++) {
      const tile = this.platforms.create(xStart + i * 64 + 32, y, tex);
      tile.refreshBody();
    }
  }

  addLadder(x, topY, bottomY) {
    for (let y = topY; y < bottomY; y += 32) {
      this.add.image(x, y + 16, 'ladder_tile').setDepth(1);
    }
    this.ladders.push(new Phaser.Geom.Rectangle(x - 18, topY - 10, 36, bottomY - topY + 20));
  }

  buildLevelLayout(env) {
    // Full ground floor
    this.addPlatformStrip(0, WORLD_WIDTH, GROUND_Y, env);

    // Multi-tier platforms reachable comfortably by jumping or ladders
    // Left Upper Ledge
    this.addPlatformStrip(90, 256, 380, env);
    // Center Mezzanine
    this.addPlatformStrip(390, 256, 345, env);
    // Upper Center / Crane Platform
    this.addPlatformStrip(510, 256, 295, env);
    // Right Platform
    this.addPlatformStrip(860, 256, 365, env);
    // Secret Alcove (high right ledge)
    this.addPlatformStrip(1090, 190, 255, env);

    // Ladders for effortless vertical accessibility
    this.addLadder(330, 375, GROUND_Y - 12);
    this.addLadder(875, 360, GROUND_Y - 12);
    this.addLadder(1095, 250, 365);

    // Decorative secret room banner on high right ledge
    this.add
      .text(1185, 192, 'SECRET\nALCOVE', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f5c542',
        align: 'center',
      })
      .setOrigin(0.5)
      .setAlpha(0.75);
  }

  allocatePosition(zoneName) {
    const base = ZONE_COORDS[zoneName] || ZONE_COORDS['Center Floor'];
    const count = this.zoneUsage[zoneName] || 0;
    this.zoneUsage[zoneName] = count + 1;
    const offset = count === 0 ? 0 : (count % 2 === 1 ? 1 : -1) * Math.ceil(count / 2) * 58;
    return {
      x: Phaser.Math.Clamp(base.x + offset, 60, WORLD_WIDTH - 60),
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
          padding: { x: 4, y: 2 },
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
            padding: { x: 4, y: 2 },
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
    const fragX = 1140;
    const fragY = 472;
    this.fragmentSprite = this.add.sprite(fragX, fragY, 'blueprint_fragment').setDepth(4);
    this.fragmentBadge = this.add
      .text(fragX, fragY - 32, 'BLUEPRINT FRAGMENT', {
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
      y: fragY - 7,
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
      x: fragX,
      y: fragY,
    });
  }

  spawnCollectibles(count) {
    this.collectibleGroup = this.physics.add.group({ allowGravity: false });
    const spots = [
      { x: 250, y: 344 },
      { x: 470, y: 308 },
      { x: 640, y: 258 },
      { x: 960, y: 328 },
      { x: 760, y: 470 },
      { x: 350, y: 470 },
    ];
    for (let i = 0; i < Math.min(count, spots.length); i++) {
      const s = spots[i];
      const item = this.collectibleGroup.create(s.x, s.y, 'collectible_steel');
      this.tweens.add({
        targets: item,
        y: s.y - 6,
        duration: 750 + i * 80,
        yoyo: true,
        repeat: -1,
      });
    }

    this.physics.add.overlap(this.playerSprite, this.collectibleGroup, (_player, item) => {
      item.destroy();
      this.collectedCount += 1;
      audioEngine.playSfx('collect');
      this.playerProfile.progress.score += 25;
      this.notifyHud();
      if (this.callbacks.onScoreDelta) {
        this.callbacks.onScoreDelta(25, 'Steel component collected! +25 XP');
      }
    });
  }

  spawnHazards(env) {
    this.hazardsGroup = this.physics.add.staticGroup();
    const spots = env === 'yard' ? [420, 740] : [530, 810];
    spots.forEach((x) => {
      const hz = this.hazardsGroup.create(x, GROUND_Y - 18, 'hazard_spark');
      hz.refreshBody();
    });

    this.physics.add.overlap(this.playerSprite, this.hazardsGroup, () => {
      audioEngine.playSfx('error');
      this.playerSprite.setPosition(95, 430);
      this.playerSprite.setVelocity(0, 0);
      this.cameras.main.shake(140, 0.006);
      if (this.callbacks.onToast) {
        this.callbacks.onToast('Zapped by an icy spark! Safe respawn — unlimited retries.');
      }
    });
  }

  createAmbientParticles(env) {
    const color = env === 'vault' ? 0xf5c542 : env === 'lab' ? 0x38bdf8 : 0xf4f7fb;
    this.snowParticles = [];
    for (let i = 0; i < 36; i++) {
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
      this.snowParticles.push({ dot, speed: Phaser.Math.FloatBetween(18, 48) });
    }
  }

  isLevelGateSatisfied() {
    const lvlId = this.levelData.id;
    const gatePuzzles = (this.contentData.puzzles || []).filter(
      (p) => p.active && p.levelId === lvlId && p.isGatekeeper
    );
    const allGateSolved = gatePuzzles.every((p) =>
      this.playerProfile.progress.solvedPuzzles.includes(p.id)
    );
    return allGateSolved;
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
      this.callbacks.onHudUpdate({
        collectedCount: this.collectedCount,
        collectiblesTarget: Number(this.levelData.collectiblesTarget || 4),
        elapsedSeconds: Math.floor((Date.now() - this.levelStartTime) / 1000),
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

    // Ambient snowfall update
    if (this.snowParticles) {
      const dt = delta / 1000;
      for (const p of this.snowParticles) {
        p.dot.y += p.speed * dt;
        if (p.dot.y > WORLD_HEIGHT) {
          p.dot.y = -4;
          p.dot.x = Phaser.Math.Between(0, WORLD_WIDTH);
        }
      }
    }

    const moveLeft = this.cursors.left.isDown || this.keys.a.isDown || this.touchState.left;
    const moveRight = this.cursors.right.isDown || this.keys.d.isDown || this.touchState.right;
    const moveUp = this.cursors.up.isDown || this.keys.w.isDown || this.touchState.up;
    const moveDown = this.cursors.down.isDown || this.keys.s.isDown || this.touchState.down;
    const jumpPressed =
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w) ||
      this.touchState.jump;

    const speed = 240;
    if (moveLeft) {
      this.playerSprite.setVelocityX(-speed);
      this.playerSprite.setFlipX(true);
    } else if (moveRight) {
      this.playerSprite.setVelocityX(speed);
      this.playerSprite.setFlipX(false);
    } else {
      this.playerSprite.setVelocityX(0);
    }

    // Ladder climbing check
    const pRect = this.playerSprite.getBounds();
    const onLadder = this.ladders.some((r) => Phaser.Geom.Rectangle.Overlaps(r, pRect));

    if (onLadder && (moveUp || moveDown)) {
      this.playerSprite.body.allowGravity = false;
      this.playerSprite.setVelocityY(moveUp ? -180 : 180);
    } else {
      this.playerSprite.body.allowGravity = true;
      const onGround = this.playerSprite.body.blocked.down || this.playerSprite.body.touching.down;
      if (jumpPressed && onGround) {
        this.playerSprite.setVelocityY(-465);
        audioEngine.playSfx('jump');
        this.touchState.jump = false;
      }
    }

    // Nearest Interactive Detection
    let closest = null;
    let bestDist = 66;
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
