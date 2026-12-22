import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, MODES } from '../data/biomes.js';
import { InputManager } from '../systems/InputManager.js';
import { HighScoreManager } from '../systems/HighScoreManager.js';
import { audioEngine } from '../systems/AudioEngine.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!';

export class GameOverScene extends Phaser.Scene {
    constructor() {
        super('GameOverScene');
    }

    init(data) {
        this.modeId = (data && data.modeId) || 'CLASSIC';
        this.score = (data && data.score) || 0;
        this.accuracy = (data && data.accuracy) || 0;
        this.biome = (data && data.biome) || 1;
        this.deliveries = (data && data.deliveries) || 0;
        this.completedSprint = Boolean(data && data.completedSprint);
    }

    create() {
        this.cameras.main.setBackgroundColor('#000000');
        HighScoreManager.ensureInitialized(this.registry);
        this.inputMgr = new InputManager(this);

        // Ambient snow
        this.add.particles(0, 0, 'particle_snow', {
            x: { min: 0, max: GAME_WIDTH },
            y: -10,
            lifespan: 5000,
            speedY: { min: 30, max: 75 },
            speedX: { min: -20, max: 0 },
            alpha: { start: 0.7, end: 0.1 },
            frequency: 140,
            maxParticles: 28,
        });

        // Ornate arcade border (20px margin)
        this.add
            .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH - 40, GAME_HEIGHT - 40, 0x050814, 0.85)
            .setStrokeStyle(3, 0xffd700);

        const titleLabel = this.completedSprint ? 'SPRINT COMPLETE!' : 'GAME OVER';
        this.add
            .text(GAME_WIDTH / 2, 42, titleLabel, {
                fontFamily: 'Pixelate',
                fontSize: '40px',
                color: this.completedSprint ? '#7cfc00' : '#ff3b30',
                stroke: '#ffd700',
                strokeThickness: 4,
            })
            .setOrigin(0.5, 0);

        // Run summary + Grade badge
        const { grade, color } = HighScoreManager.computeGrade(this.score, this.accuracy);
        const modeLabel = (MODES[this.modeId] || MODES.CLASSIC).label;

        this.add
            .text(
                GAME_WIDTH / 2,
                96,
                `SCORE ${String(this.score).padStart(6, '0')}   •   GRADE ${grade}   •   BIOME ${this.biome}   •   ${modeLabel}`,
                {
                    fontFamily: 'Pixelate',
                    fontSize: '20px',
                    color,
                }
            )
            .setOrigin(0.5, 0);

        this.qualifies = HighScoreManager.qualifiesForTop10(this.registry, this.modeId, this.score);
        this.submitted = !this.qualifies;
        this.initialsIdx = [13, 9, 0]; // N, J, A default!
        this.cursorSlot = 0;

        this.entryGroup = this.add.group();
        this.boardGroup = this.add.group();

        if (this.qualifies) {
            this.buildInitialsEntry();
        }
        this.renderLeaderboard();

        // Action prompts at bottom
        this.replayBtn = this.add
            .text(GAME_WIDTH / 2 - 150, GAME_HEIGHT - 46, '[A / X] PLAY AGAIN', {
                fontFamily: 'Pixelate',
                fontSize: '22px',
                color: '#7cfc00',
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        this.titleBtn = this.add
            .text(GAME_WIDTH / 2 + 165, GAME_HEIGHT - 46, '[B / Z] TITLE SCREEN', {
                fontFamily: 'Pixelate',
                fontSize: '22px',
                color: '#00e5ff',
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        this.replayBtn.on('pointerdown', () => this.handleReplay());
        this.titleBtn.on('pointerdown', () => this.handleTitle());
    }

    buildInitialsEntry() {
        this.entryGroup.clear(true, true);
        const y = 154;

        const banner = this.add
            .text(GAME_WIDTH / 2, y - 24, 'NEW TOP-10 HIGH SCORE! ENTER INITIALS:', {
                fontFamily: 'Pixelate',
                fontSize: '20px',
                color: '#ffd700',
            })
            .setOrigin(0.5);
        this.entryGroup.add(banner);

        this.slotTexts = [];
        this.slotBoxes = [];

        for (let i = 0; i < 3; i++) {
            const x = GAME_WIDTH / 2 + (i - 1) * 58 - 40;
            const box = this.add
                .rectangle(x, y + 14, 46, 44, 0x111827)
                .setStrokeStyle(2, i === this.cursorSlot ? 0x7cfc00 : 0x475569)
                .setInteractive({ useHandCursor: true });

            const ch = this.add
                .text(x, y + 14, ALPHABET[this.initialsIdx[i]], {
                    fontFamily: 'Pixelate',
                    fontSize: '28px',
                    color: '#ffffff',
                })
                .setOrigin(0.5);

            box.on('pointerdown', () => {
                this.cursorSlot = i;
                this.initialsIdx[i] = (this.initialsIdx[i] + 1) % ALPHABET.length;
                audioEngine.playMenuMove();
                this.refreshInitialsUI();
            });

            this.slotBoxes.push(box);
            this.slotTexts.push(ch);
            this.entryGroup.addMultiple([box, ch]);
        }

        const okBtn = this.add
            .text(GAME_WIDTH / 2 + 125, y + 14, '[ SAVE ]', {
                fontFamily: 'Pixelate',
                fontSize: '22px',
                color: '#000000',
                backgroundColor: '#7cfc00',
                padding: { x: 12, y: 6 },
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        okBtn.on('pointerdown', () => this.submitInitials());
        this.entryGroup.add(okBtn);
    }

    refreshInitialsUI() {
        if (!this.slotTexts) return;
        for (let i = 0; i < 3; i++) {
            this.slotTexts[i].setText(ALPHABET[this.initialsIdx[i]]);
            this.slotBoxes[i].setStrokeStyle(2, i === this.cursorSlot ? 0x7cfc00 : 0x475569);
        }
    }

    submitInitials() {
        if (this.submitted) return;
        this.submitted = true;
        const initials = this.initialsIdx.map((idx) => ALPHABET[idx]).join('');
        HighScoreManager.submitScore(this.registry, this.modeId, initials, this.score, this.biome);
        audioEngine.playPowerup();
        this.entryGroup.clear(true, true);
        this.renderLeaderboard();
    }

    renderLeaderboard() {
        this.boardGroup.clear(true, true);
        const list = HighScoreManager.getLeaderboard(this.registry, this.modeId);
        const startY = this.submitted ? 168 : 228;

        const header = this.add
            .text(GAME_WIDTH / 2, startY - 26, 'TOP 10 HIGH SCORES', {
                fontFamily: 'Pixelate',
                fontSize: '22px',
                color: '#00e5ff',
            })
            .setOrigin(0.5);
        this.boardGroup.add(header);

        list.forEach((entry, idx) => {
            const col = idx < 5 ? 0 : 1;
            const row = idx % 5;
            const x = col === 0 ? 150 : 530;
            const y = startY + 8 + row * 40;
            const rank = String(idx + 1).padStart(2, ' ');
            const sc = String(entry.score).padStart(6, '0');
            const color = idx === 0 ? '#ffd700' : idx < 3 ? '#7cfc00' : '#e2e8f0';

            const line = this.add.text(x, y, `${rank}. ${entry.initials}   ${sc}   B${entry.biome}`, {
                fontFamily: 'Pixelate',
                fontSize: '22px',
                color,
            });
            this.boardGroup.add(line);
        });
    }

    handleReplay() {
        if (!this.submitted) this.submitInitials();
        audioEngine.playMenuConfirm();
        this.scene.start('GameScene', { modeId: this.modeId });
    }

    handleTitle() {
        if (!this.submitted) this.submitInitials();
        audioEngine.playMenuConfirm();
        this.scene.start('TitleScene');
    }

    update() {
        const inp = this.inputMgr.poll();

        if (!this.submitted) {
            if (inp.just.up) {
                this.initialsIdx[this.cursorSlot] = (this.initialsIdx[this.cursorSlot] + 1) % ALPHABET.length;
                audioEngine.playMenuMove();
                this.refreshInitialsUI();
            } else if (inp.just.down) {
                this.initialsIdx[this.cursorSlot] =
                    (this.initialsIdx[this.cursorSlot] + ALPHABET.length - 1) % ALPHABET.length;
                audioEngine.playMenuMove();
                this.refreshInitialsUI();
            } else if (inp.just.left) {
                this.cursorSlot = (this.cursorSlot + 2) % 3;
                audioEngine.playMenuMove();
                this.refreshInitialsUI();
            } else if (inp.just.right) {
                this.cursorSlot = (this.cursorSlot + 1) % 3;
                audioEngine.playMenuMove();
                this.refreshInitialsUI();
            } else if (inp.just.A) {
                if (this.cursorSlot < 2) {
                    this.cursorSlot++;
                    audioEngine.playMenuMove();
                    this.refreshInitialsUI();
                } else {
                    this.submitInitials();
                }
            }
            return;
        }

        if (inp.just.A || inp.just.restart) {
            this.handleReplay();
        } else if (inp.just.B) {
            this.handleTitle();
        }
    }
}
