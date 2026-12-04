import Phaser from 'phaser';
import { LevelScene } from './LevelScene.js';
import { CelebrationScene } from './CelebrationScene.js';

export function createPhaserGame(parentElement, initialSceneKey, sceneData) {
  class BootScene extends Phaser.Scene {
    constructor() {
      super({ key: 'BootScene' });
    }
    create() {
      this.scene.start(initialSceneKey, sceneData);
    }
  }

  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: parentElement,
    width: 960,
    height: 540,
    backgroundColor: '#071126',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 880 },
        debug: false,
      },
    },
    scene: [BootScene, LevelScene, CelebrationScene],
  });
}
