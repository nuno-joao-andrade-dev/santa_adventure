import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './data/biomes.js';
import { CRTPipeline } from './shaders/CRTShader.js';
import { EasterEggPipeline } from './shaders/EasterEggShader.js';
import { BootScene } from './scenes/BootScene.js';
import { SplashScene } from './scenes/SplashScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { GameScene } from './scenes/GameScene.js';
import { HUDScene } from './scenes/HUDScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';

const config = {
    type: Phaser.AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    parent: 'game-container',
    backgroundColor: '#000000',
    pixelArt: true,
    roundPixels: true,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    input: {
        gamepad: true,
        activePointers: 4,
    },
    pipeline: {
        CRTPipeline,
        EasterEggPipeline,
    },
    scene: [BootScene, SplashScene, TitleScene, GameScene, HUDScene, GameOverScene],
};

export const StartGame = (parent) => {
    return new Phaser.Game({ ...config, parent });
};
