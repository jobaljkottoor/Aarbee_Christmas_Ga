import Phaser from 'phaser';
import { StoryIntroScene } from './StoryIntroScene.js';
import { RunnerScene } from './RunnerScene.js';
import { ArrivalAssemblyScene } from './ArrivalAssemblyScene.js';
import { GiftFinaleScene } from './GiftFinaleScene.js';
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
    pixelArt: false,
    antialias: false,
    antialiasGL: false,
    roundPixels: false,
    fps: {
      min: 25,
      smoothStep: true,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 820 },
        fixedStep: false,
        debug: false,
      },
    },
    scene: [
      BootScene,
      StoryIntroScene,
      RunnerScene,
      ArrivalAssemblyScene,
      GiftFinaleScene,
      LevelScene,
      CelebrationScene,
    ],
  });
}
