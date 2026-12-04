import Phaser from 'phaser';
import { audioEngine } from '../core/audioEngine.js';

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
    const g = this.add.graphics();
    g.fillGradientStyle(0x09142b, 0x09142b, 0x1b335e, 0x1b335e, 1);
    g.fillRect(0, 0, w, h);

    // Golden Blueprint Seal
    g.lineStyle(4, 0xf5c542, 0.9);
    g.strokeCircle(w / 2, 230, 110);
    g.fillStyle(0x1d4ed8, 0.35);
    g.fillCircle(w / 2, 230, 105);

    this.add
      .text(w / 2, 80, 'MASTER CHRISTMAS BLUEPRINT RESTORED!', {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5);

    this.add
      .text(w / 2, 230, '★ 5/5 FRAGMENTS\n0.0 mm CLASHES\nCHRISTMAS SAVED! ★', {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
      })
      .setOrigin(0.5);

    // Festive fireworks & snow confetti
    this.confetti = [];
    const colors = [0xf5c542, 0xe02b39, 0x2ed573, 0x70a1ff, 0xffffff];
    for (let i = 0; i < 90; i++) {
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
      .text(w / 2, 430, 'Preparing your Official Completion Certificate...', {
        fontFamily: 'monospace',
        fontSize: '15px',
        color: '#bfd7f2',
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
