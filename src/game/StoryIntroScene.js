import Phaser from 'phaser';
import { applyNearestFiltering, generatePixelTextures, preloadCC0Packs } from './pixelSprites.js';
import { audioEngine } from '../core/audioEngine.js';

const SCENE_1_STORY_LINES = [
  'Christmas is almost here!',
  'But Santa has a problem.',
  'His old sleigh is damaged, and his toy factory cannot keep up with the Christmas rush.',
  'He needs a stronger sleigh and a bigger factory.',
  'Then he hears about Aarbee Structures!',
  'A team that can turn steel into something extraordinary.',
  'Santa packs his bags.',
  'His journey to Aarbee begins!',
];

export class StoryIntroScene extends Phaser.Scene {
  constructor() {
    super({ key: 'StoryIntroScene' });
    this.started = false;
  }

  init(data) {
    this.ctxData = data || {};
    this.started = false;
  }

  preload() {
    preloadCC0Packs(this);
  }

  create() {
    applyNearestFiltering(this);
    generatePixelTextures(this, this.ctxData?.content?.assets || []);
    audioEngine.setMusicMood('village');

    const w = 960;
    const h = 540;
    const snowY = 426;
    const g = this.add.graphics();

    // Starry North Pole night sky
    g.fillGradientStyle(0x071330, 0x071330, 0x162d5c, 0x1e3a8a, 1);
    g.fillRect(0, 0, w, h);

    // Moon, aurora glow & stars
    g.fillStyle(0x22c55e, 0.08);
    g.fillEllipse(340, 120, 560, 90);
    g.fillStyle(0x38bdf8, 0.08);
    g.fillEllipse(540, 105, 480, 70);
    g.fillStyle(0xfef08a, 0.95);
    g.fillCircle(860, 62, 24);
    g.fillStyle(0x071330, 1);
    g.fillCircle(872, 56, 20);
    for (let i = 0; i < 65; i++) {
      g.fillStyle(0xffffff, i % 3 === 0 ? 0.9 : 0.45);
      g.fillRect((i * 173) % w, 14 + ((i * 59) % 210), 2, 2);
    }

    // Soft distant snowy mountain silhouettes matching night sky (no abrupt box seam)
    for (const mx of [130, 390, 650, 880]) {
      g.fillStyle(0x162d5c, 0.72);
      g.fillTriangle(mx - 170, snowY, mx, snowY - 140, mx + 170, snowY);
      g.fillStyle(0xe2e8f0, 0.35);
      g.fillTriangle(mx, snowY - 140, mx - 44, snowY - 102, mx + 44, snowY - 102);
    }

    // Snow ground (flush at snowY = 426)
    g.fillStyle(0xf8fafc, 1);
    g.fillRect(0, snowY, w, h - snowY);
    g.fillStyle(0xdbeafe, 1);
    g.fillRect(0, snowY + 18, w, h - snowY - 18);

    // OGA CC0 Trees, Snowman & Lamp (all bottom-aligned at snowY)
    if (this.textures.exists('oga_main_tree')) {
      this.add.image(56, snowY + 4, 'oga_main_tree').setOrigin(0.5, 1).setScale(1.85);
      this.add.image(908, snowY + 4, 'oga_main_tree').setOrigin(0.5, 1).setScale(1.85);
    }
    if (this.textures.exists('oga_small_tree')) {
      this.add.image(310, snowY + 2, 'oga_small_tree').setOrigin(0.5, 1).setScale(1.9);
      this.add.image(674, snowY + 2, 'oga_small_tree').setOrigin(0.5, 1).setScale(1.9);
    }
    if (this.textures.exists('oga_snowman')) {
      this.add.image(272, snowY + 2, 'oga_snowman').setOrigin(0.5, 1).setScale(2);
    }
    if (this.textures.exists('oga_lamp')) {
      this.add.image(442, snowY + 2, 'oga_lamp').setOrigin(0.5, 1).setScale(2);
    }

    // Santa's Workshop (OGA CC0 house1) bottom-aligned at snowY
    if (this.textures.exists('oga_house1')) {
      this.add.image(162, snowY + 4, 'oga_house1', 0).setOrigin(0.5, 1).setScale(1.9);
    }
    this.add
      .text(162, snowY - 134, "SANTA'S WORKSHOP", {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#09132b',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);

    // Small Toy Factory (bottom-aligned at snowY) + animated chimney smoke puffs
    this.add.image(796, snowY + 4, 'toy_factory_small').setOrigin(0.5, 1).setScale(1.55);
    this.time.addEvent({
      delay: 650,
      loop: true,
      callback: () => {
        const puff = this.add.circle(830, snowY - 122, 6, 0xe2e8f0, 0.65);
        this.tweens.add({
          targets: puff,
          x: 848 + Phaser.Math.Between(-8, 12),
          y: snowY - 180,
          scale: 2.1,
          alpha: 0,
          duration: 1500,
          onComplete: () => puff.destroy(),
        });
      },
    });
    this.add
      .text(796, snowY - 136, 'SMALL TOY FACTORY', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#93c5fd',
        backgroundColor: '#09132b',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);

    // Damaged Sleigh + Spilled Christmas Gifts (bottom-aligned at snowY)
    const sleigh = this.add.image(556, snowY + 2, 'sleigh_damaged').setOrigin(0.5, 1).setScale(1.45);
    sleigh.setAngle(-5);
    this.add
      .text(556, snowY - 86, 'DAMAGED SLEIGH!', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fca5a5',
        backgroundColor: '#7f1d1d',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);

    this.add.image(626, snowY + 2, 'collectible_gift_red').setOrigin(0.5, 1).setScale(1.2);
    this.add.image(654, snowY + 4, 'collectible_gift_green').setOrigin(0.5, 1).setScale(1.15);
    this.add.image(640, snowY - 22, 'collectible_gift_gold').setOrigin(0.5, 1).setScale(1.1);
    this.add.image(872, snowY + 4, 'collectible_gift_red').setOrigin(0.5, 1).setScale(1.2);

    // Blinking OGA Christmas lights along top
    if (this.textures.exists('oga_lights')) {
      for (let lx = 24; lx < w; lx += 48) {
        const light = this.add.image(lx, 16, 'oga_lights', 0).setScale(2);
        this.tweens.add({
          targets: light,
          alpha: 0.45,
          duration: 600 + (lx % 5) * 120,
          yoyo: true,
          repeat: -1,
        });
      }
    }

    // Santa looking concerned (bottom-aligned at snowY)
    const santa = this.add.image(382, snowY + 2, 'santa_concerned').setOrigin(0.5, 1).setScale(1.65);
    const bubble = this.add
      .text(382, snowY - 94, '😟 Oh no...!', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef08a',
        backgroundColor: '#0b1633',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: bubble, y: snowY - 100, duration: 900, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: santa, y: snowY, duration: 1100, yoyo: true, repeat: -1 });

    // Ambient snowfall
    this.snowDots = [];
    for (let i = 0; i < 40; i++) {
      const dot = this.add.rectangle(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h), 3, 3, 0xffffff, 0.7);
      this.snowDots.push({ dot, speed: Phaser.Math.FloatBetween(24, 55) });
    }

    // Header tag
    this.add
      .text(w / 2, 26, 'SCENE 1 – NORTH POLE', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#09132b',
        padding: { x: 14, y: 5 },
      })
      .setOrigin(0.5);

    // Story Card Overlay (crisp bold sans-serif text so every word is effortless to read)
    const cardBg = this.add.graphics();
    cardBg.fillStyle(0x09132b, 0.94);
    cardBg.fillRoundedRect(28, 48, 666, 214, 14);
    cardBg.lineStyle(3, 0xfbbf24, 1);
    cardBg.strokeRoundedRect(28, 48, 666, 214, 14);

    this.add
      .text(46, 58, SCENE_1_STORY_LINES.join('\n'), {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '14.5px',
        fontStyle: 'bold',
        color: '#f8fafc',
        wordWrap: { width: 632 },
        lineSpacing: 4,
      })
      .setOrigin(0, 0);

    // START JOURNEY Button cleanly centered on the right
    const btnBg = this.add.rectangle(822, 154, 226, 66, 0x16a34a).setInteractive({ useHandCursor: true });
    btnBg.setStrokeStyle(3, 0xbbf7d0);
    const btnLabel = this.add
      .text(822, 154, 'START JOURNEY ▶', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    this.add
      .text(822, 206, 'Press ENTER or Click', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: [btnBg, btnLabel],
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 650,
      yoyo: true,
      repeat: -1,
    });

    const beginJourney = () => {
      if (this.started) return;
      this.started = true;
      audioEngine.ensureContext();
      audioEngine.playSfx('interact');
      santa.setTexture('santa_cheer');
      bubble.setText('Let\'s go to Aarbee! 🎄');
      this.tweens.add({
        targets: santa,
        y: snowY - 18,
        duration: 180,
        yoyo: true,
        onComplete: () => {
          if (this.ctxData?.onStartJourney) {
            this.ctxData.onStartJourney();
          }
          this.scene.start('RunnerScene', this.ctxData);
        },
      });
    };

    btnBg.on('pointerdown', beginJourney);
    this.input.keyboard?.enableGlobalCapture?.();
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.input.keyboard?.on('keydown-ENTER', beginJourney);
    this.input.keyboard?.on('keydown-SPACE', beginJourney);

    this.ctxData?.callbacks?.onScenePhase?.('scene-1', 'Scene 1 – North Pole');
  }

  update(_time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    for (const s of this.snowDots) {
      s.dot.y += s.speed * dt;
      if (s.dot.y > 540) {
        s.dot.y = -4;
        s.dot.x = Phaser.Math.Between(0, 960);
      }
    }
  }
}
