import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../data/biomes.js';

/**
 * Un-shadered HUDScene rendered strictly on top of GameScene.
 * - NO CRTShader applied (per `ensuring-arcade-visuals` skill).
 * - Generous 20px viewport margins (per `improving-game-quality` skill).
 * - Uses `Pixelate` font at 24px default size.
 * - Includes responsive Mobile Touch Controls overlay on touch-capable devices.
 */
export class HUDScene extends Phaser.Scene {
    constructor() {
        super('HUDScene');
    }

    init(data) {
        this.modeId = (data && data.modeId) || 'CLASSIC';
    }

    create() {
        this.input.addPointer(3); // Multi-touch support for mobile (joystick + action buttons)

        // Top HUD bar (20px inset margins)
        this.scoreText = this.add.text(20, 18, 'SCORE 000000', {
            fontFamily: 'Pixelate',
            fontSize: '24px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4,
        });

        this.hiText = this.add
            .text(GAME_WIDTH / 2, 18, 'HI 000000', {
                fontFamily: 'Pixelate',
                fontSize: '24px',
                color: '#ffd700',
                stroke: '#000000',
                strokeThickness: 4,
            })
            .setOrigin(0.5, 0);

        this.biomeText = this.add
            .text(GAME_WIDTH - 20, 18, 'B1', {
                fontFamily: 'Pixelate',
                fontSize: '24px',
                color: '#00e5ff',
                stroke: '#000000',
                strokeThickness: 4,
            })
            .setOrigin(1, 0);

        // Hearts & Shield icons (top-right, inset left of biome label)
        this.heartIcons = [];
        for (let i = 0; i < 5; i++) {
            const h = this.add.image(GAME_WIDTH - 110 - i * 24, 30, 'heart').setVisible(false);
            this.heartIcons.push(h);
        }
        this.shieldIcon = this.add.image(GAME_WIDTH - 84, 30, 'shield_icon').setVisible(false);

        // Second row: Combo, Wind / Sprint Timer
        this.comboText = this.add.text(20, 48, 'COMBO x1', {
            fontFamily: 'Pixelate',
            fontSize: '20px',
            color: '#94a3b8',
            stroke: '#000000',
            strokeThickness: 3,
        });

        this.windText = this.add
            .text(GAME_WIDTH / 2, 48, '', {
                fontFamily: 'Pixelate',
                fontSize: '18px',
                color: '#a8dadc',
                stroke: '#000000',
                strokeThickness: 3,
            })
            .setOrigin(0.5, 0);

        // Easter Egg toast
        this.easterText = this.add
            .text(GAME_WIDTH / 2, 76, '', {
                fontFamily: 'Pixelate',
                fontSize: '20px',
                color: '#00e5ff',
                stroke: '#000000',
                strokeThickness: 4,
            })
            .setOrigin(0.5, 0)
            .setVisible(false);

        // Bottom HUD bars (20px inset from bottom)
        this.add.text(20, GAME_HEIGHT - 40, 'DASH', {
            fontFamily: 'Pixelate',
            fontSize: '18px',
            color: '#00e5ff',
            stroke: '#000000',
            strokeThickness: 3,
        });
        this.add.rectangle(130, GAME_HEIGHT - 30, 100, 12, 0x1e293b).setStrokeStyle(1, 0x00e5ff);
        this.dashFill = this.add.rectangle(81, GAME_HEIGHT - 30, 98, 10, 0x00e5ff).setOrigin(0, 0.5);

        this.add.text(206, GAME_HEIGHT - 40, 'FEVER', {
            fontFamily: 'Pixelate',
            fontSize: '18px',
            color: '#ffd700',
            stroke: '#000000',
            strokeThickness: 3,
        });
        this.add.rectangle(340, GAME_HEIGHT - 30, 120, 12, 0x1e293b).setStrokeStyle(1, 0xffd700);
        this.feverFill = this.add.rectangle(281, GAME_HEIGHT - 30, 0, 10, 0xffd700).setOrigin(0, 0.5);

        // Quick clickable pills (bottom-right)
        const mkPill = (x, label, evt) => {
            const txt = this.add
                .text(x, GAME_HEIGHT - 30, label, {
                    fontFamily: 'Pixelate',
                    fontSize: '16px',
                    color: '#e2e8f0',
                    backgroundColor: '#0f172a',
                    padding: { x: 8, y: 4 },
                })
                .setOrigin(1, 0.5)
                .setInteractive({ useHandCursor: true });
            txt.on('pointerdown', () => this.game.events.emit(evt));
            return txt;
        };

        this.pausePill = mkPill(GAME_WIDTH - 20, 'PAUSE', 'hud:pause');
        this.crtPill = mkPill(GAME_WIDTH - 96, 'CRT', 'hud:crt');
        this.mutePill = mkPill(GAME_WIDTH - 154, 'SFX', 'hud:mute');

        // Boss HP Bar (hidden until boss appears)
        this.bossBarBg = this.add
            .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 64, 420, 16, 0x1e293b)
            .setStrokeStyle(2, 0xff2a55)
            .setVisible(false);
        this.bossBarFill = this.add
            .rectangle(GAME_WIDTH / 2 - 208, GAME_HEIGHT - 64, 416, 12, 0xff2a55)
            .setOrigin(0, 0.5)
            .setVisible(false);
        this.bossLabel = this.add
            .text(GAME_WIDTH / 2, GAME_HEIGHT - 84, '', {
                fontFamily: 'Pixelate',
                fontSize: '18px',
                color: '#ff2a55',
                stroke: '#000000',
                strokeThickness: 4,
            })
            .setOrigin(0.5)
            .setVisible(false);

        // Mobile Touch Controls (shown automatically on touch-capable devices)
        const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        if (isTouch) {
            this.buildMobileTouchControls();
        }

        // Listen for live state updates from GameScene
        this.onHudUpdate = (state) => this.applyState(state);
        this.game.events.on('hud:update', this.onHudUpdate);
        this.events.once('shutdown', () => {
            this.game.events.off('hud:update', this.onHudUpdate);
        });
    }

    buildMobileTouchControls() {
        // Left-side Virtual Joystick zone
        const joyBase = this.add.circle(110, GAME_HEIGHT - 125, 52, 0x00e5ff, 0.15).setStrokeStyle(2, 0x00e5ff, 0.55);
        const joyKnob = this.add.circle(110, GAME_HEIGHT - 125, 22, 0x00e5ff, 0.45);
        let joyPointerId = null;

        this.input.on('pointerdown', (pointer) => {
            if (pointer.x < GAME_WIDTH * 0.45 && pointer.y > 90 && joyPointerId === null) {
                joyPointerId = pointer.id;
                joyBase.setPosition(pointer.x, pointer.y);
                joyKnob.setPosition(pointer.x, pointer.y);
            }
        });

        this.input.on('pointermove', (pointer) => {
            if (pointer.id !== joyPointerId) return;
            const dx = pointer.x - joyBase.x;
            const dy = pointer.y - joyBase.y;
            const dist = Math.hypot(dx, dy);
            const maxR = 48;
            const nx = dist > 8 ? (dx / Math.max(dist, maxR)) : 0;
            const ny = dist > 8 ? (dy / Math.max(dist, maxR)) : 0;
            joyKnob.setPosition(
                joyBase.x + Phaser.Math.Clamp(dx, -maxR, maxR),
                joyBase.y + Phaser.Math.Clamp(dy, -maxR, maxR)
            );
            this.game.events.emit('touch:move', { x: nx, y: ny });
        });

        const releaseJoy = (pointer) => {
            if (pointer.id !== joyPointerId) return;
            joyPointerId = null;
            joyKnob.setPosition(joyBase.x, joyBase.y);
            this.game.events.emit('touch:move', { x: 0, y: 0 });
        };
        this.input.on('pointerup', releaseJoy);
        this.input.on('pointerupoutside', releaseJoy);

        // Right-thumb ergonomic Action Arc
        const mkTouchBtn = (x, y, radius, color, label, btnKey) => {
            const c = this.add
                .circle(x, y, radius, color, 0.35)
                .setStrokeStyle(2, 0xffffff, 0.8)
                .setInteractive();
            this.add
                .text(x, y, label, { fontFamily: 'Pixelate', fontSize: '15px', color: '#ffffff' })
                .setOrigin(0.5);

            c.on('pointerdown', () => {
                c.setFillStyle(color, 0.7);
                this.game.events.emit('touch:btn', { btn: btnKey, down: true });
            });
            const up = () => {
                c.setFillStyle(color, 0.35);
                this.game.events.emit('touch:btn', { btn: btnKey, down: false });
            };
            c.on('pointerup', up);
            c.on('pointerout', up);
        };

        mkTouchBtn(GAME_WIDTH - 68, GAME_HEIGHT - 115, 36, 0xff595e, 'DROP', 'A');
        mkTouchBtn(GAME_WIDTH - 150, GAME_HEIGHT - 96, 28, 0x00e5ff, 'DASH', 'B');
        mkTouchBtn(GAME_WIDTH - 134, GAME_HEIGHT - 168, 28, 0x7cfc00, 'SNOW', 'X');
        mkTouchBtn(GAME_WIDTH - 60, GAME_HEIGHT - 196, 26, 0xffd700, 'FVR', 'Y');
    }

    applyState(st) {
        this.scoreText.setText(`SCORE ${String(st.score).padStart(6, '0')}`);
        this.hiText.setText(`HI ${String(st.highScore).padStart(6, '0')}`);
        this.hiText.setColor(st.beatHighScore ? '#7cfc00' : '#ffd700');

        this.biomeText.setText(`B${st.biomeIndex}`);

        this.heartIcons.forEach((h, i) => {
            h.setVisible(i < st.lives);
        });
        this.shieldIcon.setVisible(st.hasShield);

        const comboColors = ['#94a3b8', '#7cfc00', '#00e5ff', '#ffd700', '#ff3b7f', '#ff3b7f', '#ffd700'];
        this.comboText.setText(st.feverActive ? `FEVER x${st.comboTier}!` : `COMBO x${st.comboTier}`);
        this.comboText.setColor(comboColors[Math.min(st.comboTier - 1, comboColors.length - 1)]);

        if (st.sprintTimeLeft > 0) {
            this.windText.setText(`TIME ${st.sprintTimeLeft.toFixed(1)}s`);
            this.windText.setColor(st.sprintTimeLeft < 15 ? '#ff3b30' : '#ffd700');
        } else if (Math.abs(st.windX) > 15) {
            this.windText.setText(st.windX < 0 ? 'WIND <<<' : 'WIND >>>');
            this.windText.setColor('#a8dadc');
        } else {
            this.windText.setText('');
        }

        this.dashFill.width = Math.max(2, Math.round(98 * st.dashPct));
        this.feverFill.width = Math.round(118 * (st.fever / 100));
        this.feverFill.setFillStyle(st.fever >= 100 ? 0xff3b7f : 0xffd700);

        this.mutePill.setColor(st.muted ? '#ff595e' : '#7cfc00');
        this.crtPill.setColor(st.crt ? '#00e5ff' : '#94a3b8');

        // Boss bar
        const hasBoss = Boolean(st.boss);
        this.bossBarBg.setVisible(hasBoss);
        this.bossBarFill.setVisible(hasBoss);
        this.bossLabel.setVisible(hasBoss);
        if (hasBoss) {
            const pct = Phaser.Math.Clamp(st.boss.hp / st.boss.maxHp, 0, 1);
            this.bossBarFill.width = Math.max(0, Math.round(416 * pct));
            this.bossLabel.setText(st.boss.name);
        }

        // Easter egg countdown
        if (st.easter) {
            this.easterText.setVisible(true);
            this.easterText.setText(`SECRET: ${st.easter.name} (${st.easter.time.toFixed(1)}s)`);
        } else {
            this.easterText.setVisible(false);
        }
    }
}
