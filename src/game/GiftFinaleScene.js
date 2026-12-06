import Phaser from 'phaser';
import { applyNearestFiltering, generatePixelTextures, preloadCC0Packs } from './pixelSprites.js';
import { audioEngine } from '../core/audioEngine.js';

const SANTA_FINALE_LINES = [
  'Ho Ho Ho!',
  'Aarbee Structures, you have saved Christmas!',
  'My sleigh is ready, my toy factory is complete, and children around the world will receive their gifts.',
  'But I have one more gift for you!',
  'You are invited to celebrate Christmas with us!',
];

export class GiftFinaleScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GiftFinaleScene' });
    this.giftOpened = false;
  }

  init(data) {
    this.ctxData = data || {};
    this.giftOpened = false;
  }

  preload() {
    preloadCC0Packs(this);
  }

  create() {
    applyNearestFiltering(this);
    generatePixelTextures(this, this.ctxData?.content?.assets || []);
    audioEngine.setMusicMood('aarbee');
    audioEngine.playSfx('celebration');

    const w = 960;
    const h = 540;
    const g = this.add.graphics();

    // Festive celebration sky
    g.fillGradientStyle(0x0b1633, 0x0b1633, 0x1e2b58, 0x2e1f4a, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0xf8fafc, 1);
    g.fillRect(0, 444, w, 96);
    g.fillStyle(0xdbeafe, 1);
    g.fillRect(0, 462, w, 78);

    // Twinkling lights & Christmas trees (bottom-aligned at y = 446)
    if (this.textures.exists('oga_main_tree')) {
      this.add.image(56, 448, 'oga_main_tree').setOrigin(0.5, 1).setScale(2);
      this.add.image(904, 448, 'oga_main_tree').setOrigin(0.5, 1).setScale(2);
    }
    if (this.textures.exists('oga_lights')) {
      for (let lx = 32; lx < w; lx += 48) {
        const l = this.add.image(lx, 18, 'oga_lights', 0).setScale(2);
        this.tweens.add({ targets: l, alpha: 0.45, duration: 550, yoyo: true, repeat: -1 });
      }
    }

    this.add
      .text(w / 2, 34, 'SCENE 6 – THE CHRISTMAS GIFT', {
        fontFamily: 'monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#09132b',
        padding: { x: 12, y: 5 },
      })
      .setOrigin(0.5);

    // Completed Steel Sleigh on left + Expanded Toy Factory producing gifts on right (bottom-aligned at y = 446)
    this.add.image(196, 448, 'sleigh_steel').setOrigin(0.5, 1).setScale(1.65);
    this.add
      .text(196, 336, 'NEW STEEL SLEIGH', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#86efac',
        backgroundColor: '#09132b',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5);

    this.add.image(760, 448, 'toy_factory_expanded').setOrigin(0.5, 1).setScale(1.25);
    this.add
      .text(760, 272, 'EXPANDED TOY FACTORY', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#09132b',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5);

    // Gifts rolling out of the completed toy factory continuously
    this.time.addEvent({
      delay: 750,
      loop: true,
      callback: () => {
        const textures = ['collectible_gift_red', 'collectible_gift_green', 'collectible_gift_gold'];
        const gift = this.add.image(756, 434, textures[Phaser.Math.Between(0, 2)]).setScale(1.1);
        this.tweens.add({
          targets: gift,
          x: Phaser.Math.Between(610, 680),
          y: 438,
          duration: 600,
          onComplete: () => {
            this.tweens.add({
              targets: gift,
              alpha: 0,
              duration: 500,
              onComplete: () => gift.destroy(),
            });
          },
        });
      },
    });

    // Happy cheering Santa (bottom-aligned at y = 446)
    const santa = this.add.image(350, 446, 'santa_cheer').setOrigin(0.5, 1).setScale(1.65);
    this.tweens.add({ targets: santa, y: 438, duration: 500, yoyo: true, repeat: -1 });

    // Santa's Dialogue Box
    const dlgBg = this.add.graphics();
    dlgBg.fillStyle(0x09132b, 0.94);
    dlgBg.fillRoundedRect(58, 66, w - 116, 178, 14);
    dlgBg.lineStyle(3, 0xfbbf24, 1);
    dlgBg.strokeRoundedRect(58, 66, w - 116, 178, 14);

    this.add
      .text(w / 2, 82, 'SANTA SAYS:', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5, 0);

    this.add
      .text(w / 2, 110, SANTA_FINALE_LINES.join('\n'), {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '15.5px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: 810 },
        lineSpacing: 6,
      })
      .setOrigin(0.5, 0);

    // Animated Gift Box in center
    const giftBox = this.add.image(494, 386, 'gift_box_closed').setScale(1.6).setInteractive({ useHandCursor: true });
    const glowRing = this.add.circle(494, 386, 54, 0xfbbf24, 0.16).setStrokeStyle(3, 0xfde047, 0.9);
    this.tweens.add({ targets: [giftBox, glowRing], scaleX: 1.72, scaleY: 1.72, duration: 600, yoyo: true, repeat: -1 });

    const openBtn = this.add.rectangle(494, 488, 260, 46, 0xe11d48).setInteractive({ useHandCursor: true });
    openBtn.setStrokeStyle(3, 0xfef08a);
    const openLbl = this.add
      .text(494, 488, '★ OPEN YOUR GIFT ▶', {
        fontFamily: 'monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    // Confetti
    this.confetti = [];
    const cols = [0xf5c542, 0xe02b39, 0x2ed573, 0x70a1ff, 0xffffff];
    for (let i = 0; i < 60; i++) {
      const c = this.add.rectangle(Phaser.Math.Between(20, w - 20), Phaser.Math.Between(-200, h), 5, 5, cols[i % 5]);
      this.confetti.push({ sp: c, vy: Phaser.Math.FloatBetween(50, 120), vx: Phaser.Math.FloatBetween(-20, 20) });
    }

    // Sky fireworks in celebration finale
    const spawnFirework = (fx, fy, colorHex) => {
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12;
        const p = this.add.rectangle(fx, fy, 4, 4, colorHex);
        this.tweens.add({
          targets: p,
          x: fx + Math.cos(a) * Phaser.Math.Between(36, 72),
          y: fy + Math.sin(a) * Phaser.Math.Between(36, 72),
          alpha: 0,
          duration: 700,
          ease: 'Cubic.easeOut',
          onComplete: () => p.destroy(),
        });
      }
    };
    this.time.addEvent({
      delay: 1150,
      loop: true,
      callback: () => {
        const palette = [0xfde047, 0x4ade80, 0x38bdf8, 0xfb7185];
        spawnFirework(Phaser.Math.Between(90, w - 90), Phaser.Math.Between(56, 220), palette[Phaser.Math.Between(0, 3)]);
      },
    });

    const triggerGiftOpen = () => {
      if (this.giftOpened) return;
      this.giftOpened = true;
      audioEngine.playSfx('giftOpen');
      giftBox.setTexture('gift_box_open');
      openBtn.setVisible(false);
      openLbl.setVisible(false);
      spawnFirework(494, 340, 0xfde047);
      spawnFirework(370, 290, 0x4ade80);
      spawnFirework(618, 290, 0x38bdf8);

      // Fountain of golden stars bursting from the opened gift box
      for (let i = 0; i < 14; i++) {
        const st = this.add.image(494, 376, 'collectible_star').setScale(0.95);
        this.tweens.add({
          targets: st,
          x: 494 + Phaser.Math.Between(-150, 150),
          y: 250 + Phaser.Math.Between(-60, 40),
          alpha: 0,
          duration: 1100,
          ease: 'Cubic.easeOut',
          onComplete: () => st.destroy(),
        });
      }

      const revealBanner = this.add
        .text(494, 316, '✨ AARBEE CHRISTMAS INVITATION UNLOCKED! ✨', {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#86efac',
          backgroundColor: '#14532d',
          padding: { x: 12, y: 6 },
        })
        .setOrigin(0.5);
      this.tweens.add({ targets: revealBanner, y: 292, duration: 600 });

      this.time.delayedCall(1550, () => {
        if (this.ctxData?.onDone) {
          this.ctxData.onDone();
        }
      });
    };

    giftBox.on('pointerdown', triggerGiftOpen);
    openBtn.on('pointerdown', triggerGiftOpen);
    this.input.keyboard?.on('keydown-ENTER', triggerGiftOpen);
    this.input.keyboard?.on('keydown-SPACE', triggerGiftOpen);

    this.ctxData?.callbacks?.onScenePhase?.('scene-6', 'Scene 6 – The Christmas Gift');
  }

  update(_time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    for (const c of this.confetti) {
      c.sp.y += c.vy * dt;
      c.sp.x += c.vx * dt;
      if (c.sp.y > 550) {
        c.sp.y = -10;
        c.sp.x = Phaser.Math.Between(20, 940);
      }
    }
  }
}
