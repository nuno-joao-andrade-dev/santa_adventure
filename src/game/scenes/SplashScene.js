import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../data/biomes.js';
import { InputManager } from '../systems/InputManager.js';

export class SplashScene extends Phaser.Scene {
    constructor() {
        super('SplashScene');
    }

    create() {
        this.cameras.main.setBackgroundColor('#000000');
        this.inputMgr = new InputManager(this);
        this.exiting = false;
        this.elapsed = 0;

        // Ambient twinkling stars
        this.stars = [];
        for (let i = 0; i < 55; i++) {
            const star = this.add.rectangle(
                Phaser.Math.Between(16, GAME_WIDTH - 16),
                Phaser.Math.Between(16, GAME_HEIGHT - 16),
                Phaser.Math.Between(2, 3),
                Phaser.Math.Between(2, 3),
                0xffffff,
                Phaser.Math.FloatBetween(0.2, 0.85)
            );
            star.phase = Phaser.Math.FloatBetween(0, Math.PI * 2);
            this.stars.push(star);
        }

        // Gentle festive snow
        this.add.particles(0, 0, 'particle_snow', {
            x: { min: 0, max: GAME_WIDTH },
            y: -10,
            lifespan: 5200,
            speedY: { min: 30, max: 75 },
            speedX: { min: -20, max: 10 },
            scale: { start: 1, end: 0.45 },
            alpha: { start: 0.85, end: 0.15 },
            frequency: 120,
            maxParticles: 34,
        });

        const cx = GAME_WIDTH / 2;
        const logoY = 166;
        const logoSize = 156;
        const logoRadius = logoSize / 2;

        // Soft festive glow behind logo
        this.glowRing = this.add.circle(cx, logoY, logoRadius + 14, 0xffd700, 0.14);
        this.outerRing = this.add.circle(cx, logoY, logoRadius + 6, 0x0f172a, 1)
            .setStrokeStyle(4, 0xffd700);
        this.innerRing = this.add.circle(cx, logoY, logoRadius + 1, 0x000000, 0)
            .setStrokeStyle(2, 0xff3b30);

        // Circular-masked nja.dev logo avatar
        if (this.textures.exists('nja_logo')) {
            const logo = this.add.image(cx, logoY, 'nja_logo');
            logo.setDisplaySize(logoSize, logoSize);
            const maskShape = this.make.graphics({ add: false });
            maskShape.fillStyle(0xffffff);
            maskShape.fillCircle(cx, logoY, logoRadius);
            logo.setMask(maskShape.createGeometryMask());
            this.logoImg = logo;
        }

        // nja.dev brand badge
        const badgeY = 274;
        this.add.rectangle(cx, badgeY, 176, 36, 0x0f172a, 0.92)
            .setStrokeStyle(2, 0x00e5ff);
        this.add
            .text(cx, badgeY, 'nja.dev', {
                fontFamily: 'Pixelate',
                fontSize: '24px',
                color: '#00e5ff',
                stroke: '#000000',
                strokeThickness: 3,
            })
            .setOrigin(0.5);

        // Holiday greeting
        this.add
            .text(cx, 336, 'MERRY CHRISTMAS', {
                fontFamily: 'Pixelate',
                fontSize: '34px',
                color: '#ffd700',
                stroke: '#7f1d1d',
                strokeThickness: 5,
            })
            .setOrigin(0.5);

        this.add
            .text(cx, 382, 'AND A GREAT NEW YEAR', {
                fontFamily: 'Pixelate',
                fontSize: '24px',
                color: '#f8fafc',
                stroke: '#000000',
                strokeThickness: 4,
            })
            .setOrigin(0.5);

        this.add
            .text(cx, 422, 'FROM NJA', {
                fontFamily: 'Pixelate',
                fontSize: '24px',
                color: '#ff595e',
                stroke: '#000000',
                strokeThickness: 4,
            })
            .setOrigin(0.5);

        // Subtle skip prompt
        this.skipPrompt = this.add
            .text(cx, GAME_HEIGHT - 32, 'PRESS ANY KEY OR TAP TO CONTINUE', {
                fontFamily: 'Pixelate',
                fontSize: '15px',
                color: '#94a3b8',
            })
            .setOrigin(0.5);

        // Allow skipping via pointer tap or any keyboard key (after short grace period)
        this.input.on('pointerdown', () => {
            if (this.elapsed > 0.3) this.proceedToTitle();
        });
        this.input.keyboard.on('keydown', () => {
            if (this.elapsed > 0.3) this.proceedToTitle();
        });

        // Smooth fade-in and automatic transition to TitleScene
        this.cameras.main.fadeIn(500, 0, 0, 0);
        this.autoTimer = this.time.delayedCall(4200, () => {
            this.proceedToTitle();
        });
    }

    proceedToTitle() {
        if (this.exiting) return;
        this.exiting = true;
        if (this.autoTimer) this.autoTimer.remove(false);
        this.cameras.main.fadeOut(450, 0, 0, 0);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
            this.scene.start('TitleScene');
        });
    }

    update(time, delta) {
        this.elapsed += delta / 1000;

        // Twinkle stars
        for (const s of this.stars) {
            s.alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(time * 0.003 + s.phase));
        }

        // Gentle pulse on logo glow & prompt
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.004);
        this.glowRing.setScale(1 + pulse * 0.04);
        this.glowRing.setAlpha(0.1 + pulse * 0.12);
        this.skipPrompt.setAlpha(0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.006)));

        // Gamepad skip support
        const inp = this.inputMgr.poll();
        if (
            this.elapsed > 0.3 &&
            (inp.just.A || inp.just.B || inp.just.X || inp.just.Y || inp.just.home || inp.just.restart)
        ) {
            this.proceedToTitle();
        }
    }
}
