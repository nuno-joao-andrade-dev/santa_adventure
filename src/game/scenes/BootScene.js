import Phaser from 'phaser';
import { TextureFactory } from '../systems/TextureFactory.js';
import { HighScoreManager } from '../systems/HighScoreManager.js';

export class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }

    create() {
        this.cameras.main.setBackgroundColor('#000000');
        HighScoreManager.ensureInitialized(this.registry);
        TextureFactory.createAll(this);

        // Wait briefly for Pixelate font so all retro text renders crisply
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                this.scene.start('TitleScene');
            });
        } else {
            this.scene.start('TitleScene');
        }
    }
}
