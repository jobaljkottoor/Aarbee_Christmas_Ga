import Phaser from 'phaser';
import { applyNearestFiltering, generatePixelTextures, preloadCC0Packs } from './pixelSprites.js';
import { audioEngine } from '../core/audioEngine.js';

export class ArrivalAssemblyScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ArrivalAssemblyScene' });
    this.finished = false;
  }

  init(data) {
    this.ctxData = data || {};
    this.finished = false;
  }

  preload() {
    preloadCC0Packs(this);
  }

  create() {
    applyNearestFiltering(this);
    generatePixelTextures(this, this.ctxData?.content?.assets || []);
    audioEngine.setMusicMood('aarbee');

    const w = 960;
    const h = 540;
    const g = this.add.graphics();

    // Festive night sky + blueprint grid
    g.fillGradientStyle(0x09142b, 0x09142b, 0x1e2b58, 0x2a1f45, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0xf8fafc, 1);
    g.fillRect(0, 444, w, 96);
    g.fillStyle(0xdbeafe, 1);
    g.fillRect(0, 462, w, 78);

    // Christmas lights & trees (bottom-aligned to snow top y = 446)
    if (this.textures.exists('oga_main_tree')) {
      this.add.image(66, 448, 'oga_main_tree').setOrigin(0.5, 1).setScale(2);
      this.add.image(894, 448, 'oga_main_tree').setOrigin(0.5, 1).setScale(2);
    }
    if (this.textures.exists('oga_lights')) {
      for (let lx = 32; lx < w; lx += 48) {
        const l = this.add.image(lx, 18, 'oga_lights', 0).setScale(2);
        this.tweens.add({ targets: l, alpha: 0.4, duration: 550, yoyo: true, repeat: -1 });
      }
    }

    this.add
      .text(w / 2, 40, 'SCENE 5 – ARRIVAL AT AARBEE STRUCTURES', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#09132b',
        padding: { x: 14, y: 5 },
      })
      .setOrigin(0.5);

    // Aarbee HQ on the right, Santa approaching from left, Aarbee engineers welcoming (all bottom-aligned at y = 446)
    const hq = this.add.image(768, 448, 'aarbee_hq').setOrigin(0.5, 1).setScale(1.05);
    this.add
      .text(768, 310, 'AARBEE\nSTRUCTURES', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde047',
        align: 'center',
      })
      .setOrigin(0.5);

    const eng1 = this.add.image(612, 446, 'aarbee_engineer_1').setOrigin(0.5, 1).setScale(1.45);
    const eng2 = this.add.image(664, 446, 'aarbee_engineer_2').setOrigin(0.5, 1).setScale(1.45);
    const welcomeTxt = this.add
      .text(638, 358, 'Welcome Santa! 🎉', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#86efac',
        backgroundColor: '#09132b',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setAlpha(0);

    const santa = this.add.image(90, 446, 'santa_run_0').setOrigin(0.5, 1).setScale(1.5);

    // Assembly Montage Stage Card
    const stageCard = this.add.graphics();
    stageCard.fillStyle(0x09132b, 0.92);
    stageCard.fillRoundedRect(140, 82, 680, 174, 14);
    stageCard.lineStyle(3, 0x38bdf8, 1);
    stageCard.strokeRoundedRect(140, 82, 680, 174, 14);

    const montageTitle = this.add
      .text(w / 2, 106, 'ARRIVING AT AARBEE STRUCTURES...', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5);

    const montageSub = this.add
      .text(w / 2, 134, 'The Aarbee engineering & fabrication team springs into action!', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '14.5px',
        fontStyle: 'bold',
        color: '#e0f2fe',
      })
      .setOrigin(0.5);

    // Visual assembly actors inside montage box
    const sleighPart = this.add.image(w / 2, 204, 'sleigh_steel').setScale(1.45).setAlpha(0);
    const factoryPart = this.add.image(w / 2, 198, 'toy_factory_expanded').setScale(0.85).setAlpha(0);

    // Crane hook descending from top of montage card
    const craneHook = this.add.image(w / 2, 146, 'obj_crane_hook').setScale(1.25).setAlpha(0);

    // Steel beams/columns flying in during assembly
    const frameGroup = this.add.container(w / 2, 198).setAlpha(0);
    const colL = this.add.rectangle(-90, 0, 14, 72, 0x94a3b8).setStrokeStyle(2, 0xfbbf24);
    const colR = this.add.rectangle(90, 0, 14, 72, 0x94a3b8).setStrokeStyle(2, 0xfbbf24);
    const baseL = this.add.rectangle(-90, 36, 28, 8, 0xfbbf24);
    const baseR = this.add.rectangle(90, 36, 28, 8, 0xfbbf24);
    const beamTop = this.add.rectangle(0, -34, 194, 14, 0xf59e0b).setStrokeStyle(2, 0xfef08a);
    const gussetL = this.add.triangle(-76, -20, 0, 0, 26, 0, 0, 24, 0xfde047);
    const gussetR = this.add.triangle(76, -20, 0, 0, -26, 0, 0, 24, 0xfde047);
    const brace1 = this.add.line(0, 0, -82, -28, 82, 30, 0x38bdf8).setLineWidth(4);
    const brace2 = this.add.line(0, 0, 82, -28, -82, 30, 0x38bdf8).setLineWidth(4);
    frameGroup.add([baseL, baseR, colL, colR, beamTop, gussetL, gussetR, brace1, brace2]);

    const sparkBurst = (x, y) => {
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        const sp = this.add.image(x, y, 'fx_sparkle_gold').setScale(1.3);
        this.tweens.add({
          targets: sp,
          x: x + Math.cos(a) * 42,
          y: y + Math.sin(a) * 32,
          alpha: 0,
          duration: 450,
          onComplete: () => sp.destroy(),
        });
      }
    };

    const goNext = () => {
      if (this.finished) return;
      this.finished = true;
      this.scene.start('GiftFinaleScene', this.ctxData);
    };

    // Skip / Continue button
    const skipBtn = this.add
      .text(858, 504, 'Continue ▶', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#1e3a8a',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    skipBtn.on('pointerdown', goNext);

    // Santa walks up & engineers wave
    this.tweens.add({
      targets: santa,
      x: 496,
      duration: 1600,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        santa.setTexture('santa_cheer');
        welcomeTxt.setAlpha(1);
        this.tweens.add({ targets: [eng1, eng2], y: 438, duration: 280, yoyo: true, repeat: 3 });
      },
    });

    // Step 1: New Steel Sleigh Frame
    this.time.delayedCall(1900, () => {
      if (this.finished) return;
      montageTitle.setText('1/4 • FABRICATING NEW STEEL SLEIGH FRAME');
      montageSub.setText('High-strength beams, runners, and bolted connections snap together!');
      craneHook.setAlpha(1).setY(144);
      sleighPart.setAlpha(1).setY(154).setScale(1.1);
      this.tweens.add({ targets: craneHook, y: 174, duration: 550, yoyo: true, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: sleighPart, y: 204, scaleX: 1.45, scaleY: 1.45, duration: 600, ease: 'Back.easeOut' });
      sparkBurst(w / 2, 204);
      audioEngine.playSfx('powerup');
    });

    // Step 2: Structural Frames & Platforms
    this.time.delayedCall(4100, () => {
      if (this.finished) return;
      sleighPart.setAlpha(0);
      craneHook.setAlpha(0);
      montageTitle.setText('2/4 • ERECTING STRUCTURAL FRAMES & PLATFORMS');
      montageSub.setText('Columns, base plates, gusset plates & diagonal bracing locked in!');
      frameGroup.setAlpha(1).setScale(0.6);
      colL.setX(-150);
      colR.setX(150);
      beamTop.setY(-74);
      this.tweens.add({ targets: frameGroup, scaleX: 1.15, scaleY: 1.15, duration: 400 });
      this.tweens.add({ targets: colL, x: -90, duration: 500, ease: 'Back.easeOut' });
      this.tweens.add({ targets: colR, x: 90, duration: 500, ease: 'Back.easeOut' });
      this.tweens.add({ targets: beamTop, y: -34, duration: 650, ease: 'Bounce.easeOut' });
      sparkBurst(w / 2 - 70, 198);
      sparkBurst(w / 2 + 70, 198);
      audioEngine.playSfx('term');
    });

    // Step 3: Bigger Toy Factory
    this.time.delayedCall(6300, () => {
      if (this.finished) return;
      frameGroup.setAlpha(0);
      montageTitle.setText('3/4 • ASSEMBLING BIGGER TOY FACTORY');
      montageSub.setText('Expanded steel-framed workshop built for worldwide Christmas delivery!');
      factoryPart.setAlpha(1).setY(156).setScale(0.5);
      this.tweens.add({ targets: factoryPart, y: 198, scaleX: 0.94, scaleY: 0.94, duration: 700, ease: 'Back.easeOut' });
      sparkBurst(w / 2, 190);
      audioEngine.playSfx('powerup');
    });

    // Step 4: Completed Production Facility
    this.time.delayedCall(8400, () => {
      if (this.finished) return;
      montageTitle.setText('4/4 • CHRISTMAS PRODUCTION FACILITY COMPLETE!');
      montageSub.setText('Gifts are rolling off the line — Santa has a special gift for you!');
      hq.setTint(0xfef08a);
      this.time.delayedCall(350, () => hq.clearTint());
      sparkBurst(w / 2 - 110, 180);
      sparkBurst(w / 2 + 110, 180);
      this.tweens.add({ targets: [santa, eng1, eng2], y: 432, duration: 220, yoyo: true, repeat: 3 });
      audioEngine.playSfx('levelComplete');
    });

    this.time.delayedCall(10600, goNext);
    this.ctxData?.callbacks?.onScenePhase?.('scene-5', 'Scene 5 – Arrival at Aarbee');
  }
}
