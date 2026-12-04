import Phaser from 'phaser';
import { LevelScene } from './LevelScene.js';
import { CelebrationScene } from './CelebrationScene.js';

export function createPhaserGame(parentElement, initialSceneKey, sceneData) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: parentElement,
    width: 960,
    height: 540,
    backgroundColor: '#060c18',
    pixelArt: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 850 },
        debug: false,
      },
    },
    scene: [LevelScene, CelebrationScene],
  });

  game.events.once('ready', () => {
    game.scene.start(initialSceneKey, sceneData);
  });

  return game;
}
