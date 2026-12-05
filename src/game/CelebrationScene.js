import Phaser from 'phaser';
import { audioEngine } from '../core/audioEngine.js';
import { generatePixelTextures } from './pixelSprites.js';
import { RunTimer } from '../core/runTimer.js';

export class CelebrationScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CelebrationScene' });
  }

  init(data) {
    this.ctxData = data || {};
  }

  create() {
    const w = 960;
    const h = 540;
    const playerName = this.ctxData?.player?.nickname || 'Christmas Champion';
    const totalRunMs = Number(this.ctxData?.totalRunMs || 0);
    const xp = Number(this.ctxData?.xp || 0);

    generatePixelTextures(this, []);

    const g = this.add.graphics();
    g.fillGradientStyle(0x09142b, 0x09142b, 0x1e2b58, 0x2a1f45, 1);
    g.fillRect(0, 0, w, h);

    // Snow ground
    g.fillStyle(0xf8fafc, 0.95);
    g.fillRect(0, 466, w, 74);
    g.fillStyle(0xdbeafe, 0.8);
    g.fillRect(0, 480, w, 60);

    // Twinkling stars
    for (let i = 0; i < 65; i++) {
      g.fillStyle(0xffffff, i % 3 === 0 ? 0.9 : 0.45);
      g.fillRect((i * 157) % w, 18 + ((i * 53) % 190), 2, 2);
    }

    // Aarbee Structures Headquarters lighting up piece by piece
    const hq = this.add.image(w / 2 + 120, 372, 'aarbee_hq').setAlpha(0.25);
    this.add.image(w / 2 - 220, 444, 'obj_christmas_tree').setScale(1.8);
    this.add.image(w / 2 + 270, 444, 'obj_christmas_tree').setScale(1.8);

    // Pixel Santa walking up & delivering gifts
    const santa = this.add.sprite(180, 444, 'player_santa').setScale(1.35);
    const giftDrop = this.add.image(w / 2 + 25, 452, 'collectible_gift_gold').setScale(1.2).setAlpha(0);

    this.tweens.add({
      targets: santa,
      x: w / 2 - 25,
      duration: 1200,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        giftDrop.setAlpha(1);
        this.tweens.add({ targets: hq, alpha: 1, duration: 600 });
      },
    });

    this.add
      .text(w / 2, 62, 'HO HO HO! WE MADE IT!', {
        fontFamily: 'monospace',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#fde047',
        stroke: '#060c18',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.add
      .text(w / 2, 108, `Thank you, ${playerName}, for helping me reach Aarbee Structures!`, {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff',
        wordWrap: { width: 840 },
        align: 'center',
      })
      .setOrigin(0.5);

    this.add
      .text(w / 2, 148, `Run Time: ${RunTimer.formatMs(totalRunMs)}   •   Total XP: ${xp}`, {
        fontFamily: 'monospace',
        fontSize: '15px',
        color: '#86efac',
        backgroundColor: '#0b1633',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5);

    // Festive fireworks & snow confetti
    this.confetti = [];
    const colors = [0xf5c542, 0xe02b39, 0x2ed573, 0x70a1ff, 0xffffff];
    for (let i = 0; i < 85; i++) {
      const piece = this.add.rectangle(
        Phaser.Math.Between(30, w - 30),
        Phaser.Math.Between(-200, h),
        6,
        6,
        colors[i % colors.length]
      );
      this.confetti.push({
        sprite: piece,
        vy: Phaser.Math.FloatBetween(60, 140),
        vx: Phaser.Math.FloatBetween(-25, 25),
      });
    }

    audioEngine.playSfx('celebration');

    this.add
      .text(w / 2, 504, 'Generating your personal SANTA unlock code & blessing...', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#1e3a8a',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.time.delayedCall(3400, () => {
      if (this.ctxData.onDone) {
        this.ctxData.onDone();
      }
    });
  }

  update(_time, delta) {
    const dt = delta / 1000;
    for (const c of this.confetti) {
      c.sprite.y += c.vy * dt;
      c.sprite.x += c.vx * dt;
      c.sprite.rotation += 2 * dt;
      if (c.sprite.y > 550) {
        c.sprite.y = -10;
        c.sprite.x = Phaser.Math.Between(30, 930);
      }
    }
  }
}
