import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, MODES } from '../data/biomes.js';
import { InputManager } from '../systems/InputManager.js';
import { HighScoreManager } from '../systems/HighScoreManager.js';
import { audioEngine } from '../systems/AudioEngine.js';

const MODE_KEYS = ['CLASSIC', 'TOUR', 'SPRINT'];

export class TitleScene extends Phaser.Scene {
    constructor() {
        super('TitleScene');
    }

    create() {
        this.cameras.main.setBackgroundColor('#000000');
        HighScoreManager.ensureInitialized(this.registry);
        this.inputMgr = new InputManager(this);
        this.selectedIdx = this.registry.get('lastModeIdx') || 0;

        // Ambient twinkling stars
        this.stars = [];
        for (let i = 0; i < 65; i++) {
            const star = this.add.rectangle(
                Phaser.Math.Between(12, GAME_WIDTH - 12),
                Phaser.Math.Between(12, GAME_HEIGHT - 120),
                Phaser.Math.Between(2, 3),
                Phaser.Math.Between(2, 3),
                0xffffff,
                Phaser.Math.FloatBetween(0.25, 0.9)
            );
            star.phase = Phaser.Math.FloatBetween(0, Math.PI * 2);
            this.stars.push(star);
        }

        // Falling snow particles
        this.add.particles(0, 0, 'particle_snow', {
            x: { min: 0, max: GAME_WIDTH },
            y: -10,
            lifespan: 5200,
            speedY: { min: 35, max: 85 },
            speedX: { min: -25, max: -5 },
            scale: { start: 1, end: 0.5 },
            alpha: { start: 0.85, end: 0.2 },
            frequency: 110,
            maxParticles: 36,
        });

        // Distant snowy skyline silhouette
        const g = this.add.graphics();
        g.fillStyle(0x101828, 1);
        for (let x = 0; x < GAME_WIDTH; x += 64) {
            const h = 42 + ((x * 37) % 58);
            g.fillRect(x, GAME_HEIGHT - h, 60, h);
            g.fillStyle(0xffd700, 0.55);
            g.fillRect(x + 12, GAME_HEIGHT - h + 14, 8, 10);
            g.fillRect(x + 34, GAME_HEIGHT - h + 14, 8, 10);
            g.fillStyle(0x101828, 1);
        }

        // Decorative flying Santa sleigh
        this.demoSleigh = this.add.image(160, 118, 'sleigh').setScale(1.35);

        // Top HI Score bar (with 20px margin)
        this.hiText = this.add
            .text(GAME_WIDTH / 2, 24, '', {
                fontFamily: 'Pixelate',
                fontSize: '24px',
                color: '#ffd700',
            })
            .setOrigin(0.5, 0);

        // Main Title
        this.add
            .text(GAME_WIDTH / 2, 66, "SANTA'S ADVENTURE", {
                fontFamily: 'Pixelate',
                fontSize: '46px',
                color: '#ff3b30',
                stroke: '#ffd700',
                strokeThickness: 5,
            })
            .setOrigin(0.5, 0);

        this.add
            .text(GAME_WIDTH / 2, 122, 'RETRO ARCADE GIFT DELIVERY', {
                fontFamily: 'Pixelate',
                fontSize: '18px',
                color: '#00e5ff',
            })
            .setOrigin(0.5, 0);

        // Mode Selector Row
        this.modeButtons = [];
        MODE_KEYS.forEach((key, idx) => {
            const mode = MODES[key];
            const bx = GAME_WIDTH / 2 + (idx - 1) * 265;
            const by = 188;
            const bg = this.add
                .rectangle(bx, by, 245, 58, 0x111827, 0.9)
                .setStrokeStyle(2, 0x334155)
                .setInteractive({ useHandCursor: true });

            const title = this.add
                .text(bx, by - 11, mode.label, {
                    fontFamily: 'Pixelate',
                    fontSize: '20px',
                    color: '#ffffff',
                })
                .setOrigin(0.5);

            const sub = this.add
                .text(bx, by + 13, idx === 0 ? 'ENDLESS LOOP' : idx === 1 ? '5 BIOMES + BOSSES' : '90s SPEEDRUN', {
                    fontFamily: 'Pixelate',
                    fontSize: '14px',
                    color: '#94a3b8',
                })
                .setOrigin(0.5);

            bg.on('pointerdown', () => {
                audioEngine.unlock();
                if (this.selectedIdx === idx) {
                    this.startGame();
                } else {
                    this.selectedIdx = idx;
                    audioEngine.playMenuMove();
                    this.refreshModeSelection();
                }
            });

            this.modeButtons.push({ bg, title, sub, key });
        });

        // Controls Diagram Panel (Gamepad prioritized + Keyboard mapping per handling-user-input)
        this.drawControlsDiagram();

        // Start Prompt (strict wait-for-input!)
        this.startPrompt = this.add
            .text(GAME_WIDTH / 2, GAME_HEIGHT - 36, 'PRESS [A] OR [X] / TAP TO START', {
                fontFamily: 'Pixelate',
                fontSize: '24px',
                color: '#7cfc00',
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        this.startPrompt.on('pointerdown', () => {
            audioEngine.unlock();
            this.startGame();
        });

        this.refreshModeSelection();
    }

    drawControlsDiagram() {
        const panelY = 352;
        this.add
            .rectangle(GAME_WIDTH / 2, panelY, 820, 178, 0x0b1120, 0.88)
            .setStrokeStyle(2, 0x38bdf8);

        this.add
            .text(GAME_WIDTH / 2, panelY - 72, 'CONTROLS  (GAMEPAD & KEYBOARD)', {
                fontFamily: 'Pixelate',
                fontSize: '20px',
                color: '#ffd700',
            })
            .setOrigin(0.5);

        // Left side: Arrow Keys / Stick visual diagram
        const dpadX = 210;
        const dpadY = panelY + 6;
        const box = (x, y, label) => {
            this.add.rectangle(x, y, 36, 32, 0x1e293b).setStrokeStyle(2, 0x94a3b8);
            this.add
                .text(x, y, label, { fontFamily: 'Pixelate', fontSize: '18px', color: '#ffffff' })
                .setOrigin(0.5);
        };
        box(dpadX, dpadY - 34, '^');
        box(dpadX, dpadY + 34, 'v');
        box(dpadX - 40, dpadY, '<');
        box(dpadX + 40, dpadY, '>');
        this.add
            .text(dpadX, dpadY + 66, 'MOVE: STICK / D-PAD / ARROWS', {
                fontFamily: 'Pixelate',
                fontSize: '15px',
                color: '#cbd5e1',
            })
            .setOrigin(0.5);

        // Right side: Gamepad Face-Button Diamond (prioritized layout) + Keyboard equivalents
        const padX = 560;
        const padY = panelY + 6;
        const faceBtn = (x, y, btnName, color, desc) => {
            this.add.circle(x, y, 18, color).setStrokeStyle(2, 0xffffff);
            this.add
                .text(x, y, btnName, { fontFamily: 'Pixelate', fontSize: '18px', color: '#000000' })
                .setOrigin(0.5);
            this.add
                .text(x + 26, y, desc, { fontFamily: 'Pixelate', fontSize: '16px', color: '#f8fafc' })
                .setOrigin(0, 0.5);
        };

        faceBtn(padX - 115, padY - 30, 'A', 0xff595e, 'DROP GIFT  [X]');
        faceBtn(padX - 115, padY + 26, 'B', 0x00e5ff, 'DASH       [Z]');
        faceBtn(padX + 125, padY - 30, 'X', 0x7cfc00, 'SNOWBALL [A/V]');
        faceBtn(padX + 125, padY + 26, 'Y', 0xffd700, 'FEVER    [S/C]');

        this.add
            .text(padX + 75, padY + 66, 'PAUSE: [H/ESC]   RESTART: [R]', {
                fontFamily: 'Pixelate',
                fontSize: '15px',
                color: '#94a3b8',
            })
            .setOrigin(0.5);
    }

    refreshModeSelection() {
        const modeKey = MODE_KEYS[this.selectedIdx];
        const hi = HighScoreManager.getTopScore(this.registry, modeKey);
        this.hiText.setText(`HI ${String(hi).padStart(6, '0')}   [${MODES[modeKey].label}]`);

        this.modeButtons.forEach((btn, idx) => {
            const active = idx === this.selectedIdx;
            btn.bg.setFillStyle(active ? 0x1e3a5f : 0x111827, 0.95);
            btn.bg.setStrokeStyle(active ? 3 : 2, active ? 0xffd700 : 0x334155);
            btn.title.setColor(active ? '#ffd700' : '#ffffff');
        });
    }

    startGame() {
        audioEngine.unlock();
        audioEngine.playMenuConfirm();
        const modeKey = MODE_KEYS[this.selectedIdx];
        this.registry.set('lastModeIdx', this.selectedIdx);
        this.scene.start('GameScene', { modeId: modeKey });
    }

    update(time, delta) {
        const dt = delta / 1000;

        // Animate stars & flying sleigh
        for (const s of this.stars) {
            s.alpha = 0.35 + 0.5 * Math.abs(Math.sin(time * 0.002 + s.phase));
        }
        this.demoSleigh.x += 90 * dt;
        this.demoSleigh.y = 114 + Math.sin(time * 0.004) * 8;
        if (this.demoSleigh.x > GAME_WIDTH + 60) this.demoSleigh.x = -60;

        this.startPrompt.alpha = 0.5 + 0.5 * Math.abs(Math.sin(time * 0.005));

        const inp = this.inputMgr.poll();
        if (inp.just.left) {
            this.selectedIdx = (this.selectedIdx + MODE_KEYS.length - 1) % MODE_KEYS.length;
            audioEngine.playMenuMove();
            this.refreshModeSelection();
        } else if (inp.just.right) {
            this.selectedIdx = (this.selectedIdx + 1) % MODE_KEYS.length;
            audioEngine.playMenuMove();
            this.refreshModeSelection();
        }

        if (inp.just.A) {
            this.startGame();
        }
    }
}
