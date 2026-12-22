import Phaser from 'phaser';
import { BIOMES, GAME_HEIGHT, GAME_WIDTH, MODES, PITSTOP_UPGRADES } from '../data/biomes.js';
import { InputManager } from '../systems/InputManager.js';
import { HighScoreManager } from '../systems/HighScoreManager.js';
import { audioEngine } from '../systems/AudioEngine.js';
import { EASTER_MODES } from '../shaders/EasterEggShader.js';

const ROOF_Y = 456;
const PLAY_MIN_X = 64;
const PLAY_MAX_X = 640;
const PLAY_MIN_Y = 76;
const PLAY_MAX_Y = 392;

export class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    init(data) {
        this.modeId = (data && data.modeId) || 'CLASSIC';
        this.modeCfg = MODES[this.modeId] || MODES.CLASSIC;
    }

    create() {
        this.cameras.main.setBackgroundColor('#000000');
        HighScoreManager.ensureInitialized(this.registry);
        this.settings = this.registry.get('settings');

        // Apply CRTShader ONLY to GameScene main camera (never HUDScene)
        this.applyCrtSetting();

        // Core run state
        this.score = 0;
        this.highScore = HighScoreManager.getTopScore(this.registry, this.modeId);
        this.beatHighScore = false;
        this.lives = this.modeCfg.lives;
        this.maxLives = this.modeCfg.maxLives;
        this.hasShield = false;
        this.streak = 0;
        this.comboTier = 1;
        this.fever = 0;
        this.feverTimer = 0;
        this.magicSackTimer = 0;
        this.turboTimer = 0;
        this.sprintTimeLeft = this.modeCfg.sprintSeconds || 0;

        this.biomeIdx = 0;
        this.loopCount = 0;
        this.biomeDeliveries = 0;
        this.totalDeliveries = 0;
        this.totalDrops = 0;
        this.scrollSpeed = BIOMES[0].scrollSpeedStart;
        this.windX = 0;

        // Upgrades (World Tour Pitstop)
        this.upgrades = {
            triple_fan: 0,
            magnet_chimney: 0,
            beacon_laser: 0,
            turbo_harness: 0,
            soot_buster: 0,
            reinforced_runners: 0,
            fever_magnet: 0,
            swoop_thrusters: 0,
        };

        // Cooldowns & state flags
        this.dropCooldown = 0;
        this.dropBuffer = 0;
        this.dashCooldown = 0;
        this.dashActiveTimer = 0;
        this.dashDirX = 1;
        this.dashDirY = 0;
        this.snowCooldown = 0;
        this.invulnTimer = 0;
        this.isPaused = false;
        this.isPitstop = false;
        this.isGameOver = false;

        // Easter egg state
        this.easterActive = false;
        this.easterTimer = 0;
        this.lastEasterMode = -1;
        this.easterName = '';

        // Spawner timers
        this.chimneyTimer = 0.8;
        this.hazardTimer = 2.0;
        this.powerupTimer = 18.0;
        this.boss = null;
        this.bossAttackTimer = 0;
        this.bossChimneyTimer = 0;

        // Build parallax sky, stars, aurora, rooftops, snow
        this.buildEnvironment();

        // Player Sleigh
        this.sleigh = this.add.sprite(160, 210, 'sleigh').setDepth(20);
        this.sleighVx = 0;
        this.sleighVy = 0;
        this.shieldHalo = this.add.circle(160, 210, 34, 0xff2a85, 0.22).setStrokeStyle(2, 0xffd700).setDepth(19).setVisible(false);
        this.reticleDots = [0, 1, 2].map(() =>
            this.add.circle(0, 0, 2.5, 0xffffff, 0.35).setDepth(18)
        );

        // Entity arrays (lightweight & pooled-friendly)
        this.gifts = [];
        this.snowballs = [];
        this.chimneys = [];
        this.enemies = [];
        this.enemyProjectiles = [];
        this.powerups = [];
        this.lightningBolts = [];

        // Particle emitters (respecting improving-game-quality budgets)
        this.initParticles();

        // Input Manager + Cheat Code hook
        this.inputMgr = new InputManager(this);
        this.inputMgr.onCheatTriggered = () => this.triggerEasterEgg();

        // Bridge events from HUDScene (touch controls & buttons)
        this.setupHudBridge();

        // Launch un-shadered HUDScene in parallel
        if (this.scene.isActive('HUDScene')) {
            this.scene.stop('HUDScene');
        }
        this.scene.launch('HUDScene', { modeId: this.modeId });

        // Audio
        audioEngine.setMuted(this.settings.muted);
        audioEngine.startBgm('normal');

        this.showBanner(`BIOME 1: ${BIOMES[0].name}`, '#ffd700');
        this.emitHudState();
    }

    applyCrtSetting() {
        if (!this.renderer || this.renderer.type !== Phaser.WEBGL) return;
        this.cameras.main.resetPostPipeline();
        if (this.settings.crt) {
            this.cameras.main.setPostPipeline('CRTPipeline');
        }
        if (this.easterActive) {
            this.cameras.main.setPostPipeline('EasterEggPipeline');
        }
    }

    buildEnvironment() {
        // Twinkling stars
        this.stars = [];
        for (let i = 0; i < 65; i++) {
            const st = this.add
                .rectangle(
                    Phaser.Math.Between(8, GAME_WIDTH - 8),
                    Phaser.Math.Between(12, ROOF_Y - 70),
                    Phaser.Math.Between(2, 3),
                    Phaser.Math.Between(2, 3),
                    0xffffff,
                    Phaser.Math.FloatBetween(0.25, 0.9)
                )
                .setDepth(1);
            st.phase = Phaser.Math.FloatBetween(0, Math.PI * 2);
            this.stars.push(st);
        }

        // Biome 5 Aurora graphic layer
        this.auroraGfx = this.add.graphics().setDepth(2);

        // Parallax skyline layers
        this.farBuildings = [];
        for (let i = 0; i < 16; i++) {
            const h = Phaser.Math.Between(70, 155);
            const rect = this.add
                .rectangle(i * 68 + 34, ROOF_Y - h / 2, 62, h, BIOMES[0].farColor)
                .setDepth(3);
            this.farBuildings.push(rect);
        }

        // Foreground scrolling snow-capped roofs
        this.roofBlocks = [];
        for (let i = 0; i < 12; i++) {
            const x = i * 96 + 48;
            const body = this.add.rectangle(x, ROOF_Y + 46, 94, 92, BIOMES[0].roofColor).setDepth(6);
            const snowCap = this.add.rectangle(x, ROOF_Y + 4, 94, 10, 0xeef8ff).setDepth(7);
            const win1 = this.add.rectangle(x - 20, ROOF_Y + 38, 14, 18, 0xffd166, 0.85).setDepth(7);
            const win2 = this.add.rectangle(x + 20, ROOF_Y + 38, 14, 18, 0xffd166, 0.7).setDepth(7);
            this.roofBlocks.push({ body, snowCap, win1, win2 });
        }
    }

    initParticles() {
        // Ambient background snow (capped at 36 particles)
        this.snowEmitter = this.add.particles(0, 0, 'particle_snow', {
            x: { min: -40, max: GAME_WIDTH + 60 },
            y: -10,
            lifespan: 5200,
            speedY: { min: 40, max: 95 },
            speedX: { min: -45, max: -10 },
            scale: { start: 1, end: 0.5 },
            alpha: { start: 0.85, end: 0.2 },
            frequency: 110,
            maxParticles: 36,
        }).setDepth(30);

        this.burstMajor = this.add.particles(0, 0, 'particle_star', {
            speed: { min: 70, max: 190 },
            scale: { start: 1.5, end: 0.2 },
            alpha: { start: 1, end: 0 },
            lifespan: 480,
            emitting: false,
        }).setDepth(31);

        this.burstMinor = this.add.particles(0, 0, 'particle_spark', {
            speed: { min: 35, max: 105 },
            scale: { start: 0.9, end: 0.1 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 300,
            emitting: false,
        }).setDepth(31);

        this.burstHit = this.add.particles(0, 0, 'particle_ember', {
            speed: { min: 80, max: 220 },
            scale: { start: 1.6, end: 0.2 },
            alpha: { start: 1, end: 0 },
            lifespan: 520,
            emitting: false,
        }).setDepth(31);
    }

    setupHudBridge() {
        this.onTouchMove = ({ x, y }) => this.inputMgr.setTouchMove(x, y);
        this.onTouchBtn = ({ btn, down }) => this.inputMgr.setTouchButton(btn, down);
        this.onTogglePause = () => this.togglePause();
        this.onToggleMute = () => {
            this.settings.muted = !this.settings.muted;
            audioEngine.setMuted(this.settings.muted);
            if (!this.settings.muted) audioEngine.startBgm(this.boss ? 'boss' : 'normal');
            this.emitHudState();
        };
        this.onToggleCrt = () => {
            this.settings.crt = !this.settings.crt;
            this.applyCrtSetting();
            this.emitHudState();
        };

        this.game.events.on('touch:move', this.onTouchMove);
        this.game.events.on('touch:btn', this.onTouchBtn);
        this.game.events.on('hud:pause', this.onTogglePause);
        this.game.events.on('hud:mute', this.onToggleMute);
        this.game.events.on('hud:crt', this.onToggleCrt);

        this.events.once('shutdown', () => {
            this.game.events.off('touch:move', this.onTouchMove);
            this.game.events.off('touch:btn', this.onTouchBtn);
            this.game.events.off('hud:pause', this.onTogglePause);
            this.game.events.off('hud:mute', this.onToggleMute);
            this.game.events.off('hud:crt', this.onToggleCrt);
            audioEngine.stopBgm();
        });
    }

    getCurrentBiome() {
        return BIOMES[this.biomeIdx % BIOMES.length];
    }

    shake(duration, intensity) {
        if (this.settings.reducedMotion) return;
        this.cameras.main.shake(duration, intensity);
    }

    haptic(ms) {
        if (this.settings.haptics && navigator.vibrate) {
            try {
                navigator.vibrate(ms);
            } catch {
                // ignore
            }
        }
    }

    showBanner(text, color = '#ffd700') {
        const banner = this.add
            .text(GAME_WIDTH / 2, 148, text, {
                fontFamily: 'Pixelate',
                fontSize: '30px',
                color,
                stroke: '#000000',
                strokeThickness: 6,
            })
            .setOrigin(0.5)
            .setDepth(45);

        this.tweens.add({
            targets: banner,
            y: 132,
            alpha: { from: 1, to: 0 },
            duration: 2100,
            ease: 'Power2',
            onComplete: () => banner.destroy(),
        });
    }

    spawnFloatingText(x, y, label, color = '#ffffff') {
        const txt = this.add
            .text(x, y, label, {
                fontFamily: 'Pixelate',
                fontSize: '20px',
                color,
                stroke: '#000000',
                strokeThickness: 4,
            })
            .setOrigin(0.5)
            .setDepth(40);

        this.tweens.add({
            targets: txt,
            y: y - 42,
            alpha: 0,
            duration: 850,
            ease: 'Cubic.easeOut',
            onComplete: () => txt.destroy(),
        });
    }

    addScore(points) {
        this.score += Math.floor(points);
        if (this.score > this.highScore) {
            this.highScore = this.score;
            if (!this.beatHighScore) {
                this.beatHighScore = true;
                this.showBanner('NEW HIGH SCORE!', '#7cfc00');
                audioEngine.playPowerup();
            }
        }
    }

    triggerEasterEgg() {
        if (!this.renderer || this.renderer.type !== Phaser.WEBGL) return;
        let pick = Phaser.Math.Between(0, EASTER_MODES.length - 1);
        if (pick === this.lastEasterMode) pick = (pick + 1) % EASTER_MODES.length;
        this.lastEasterMode = pick;

        this.easterActive = true;
        this.easterTimer = 10.0;
        this.easterName = EASTER_MODES[pick].name;

        this.applyCrtSetting();
        const pipe = this.cameras.main.getPostPipeline('EasterEggPipeline');
        if (pipe) {
            const target = Array.isArray(pipe) ? pipe[0] : pipe;
            if (target && target.setMode) target.setMode(pick);
        }

        audioEngine.playEasterEgg();
        this.showBanner(`SECRET MODE: ${this.easterName}!`, '#00e5ff');
        this.emitHudState();
    }

    togglePause() {
        if (this.isPitstop || this.isGameOver) return;
        this.isPaused = !this.isPaused;
        if (this.isPaused) {
            this.showPauseOverlay();
        } else {
            this.clearPauseOverlay();
        }
        this.emitHudState();
    }

    showPauseOverlay() {
        this.clearPauseOverlay();
        this.pauseGroup = this.add.group();
        const dim = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.72).setDepth(60);
        const box = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 420, 260, 0x0f172a, 0.96).setStrokeStyle(3, 0xffd700).setDepth(61);
        const title = this.add
            .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 90, 'PAUSED', {
                fontFamily: 'Pixelate',
                fontSize: '34px',
                color: '#ffd700',
            })
            .setOrigin(0.5)
            .setDepth(62);

        const mkBtn = (y, label, cb) => {
            const b = this.add
                .text(GAME_WIDTH / 2, y, label, {
                    fontFamily: 'Pixelate',
                    fontSize: '22px',
                    color: '#ffffff',
                    backgroundColor: '#1e293b',
                    padding: { x: 18, y: 6 },
                })
                .setOrigin(0.5)
                .setDepth(62)
                .setInteractive({ useHandCursor: true });
            b.on('pointerdown', cb);
            this.pauseGroup.add(b);
            return b;
        };

        mkBtn(GAME_HEIGHT / 2 - 26, 'RESUME  [H / ESC]', () => this.togglePause());
        mkBtn(GAME_HEIGHT / 2 + 24, `CRT SHADER: ${this.settings.crt ? 'ON' : 'OFF'}`, () => {
            this.onToggleCrt();
            this.showPauseOverlay();
        });
        mkBtn(GAME_HEIGHT / 2 + 74, 'QUIT TO TITLE', () => {
            this.scene.stop('HUDScene');
            this.scene.start('TitleScene');
        });

        this.pauseGroup.addMultiple([dim, box, title]);
    }

    clearPauseOverlay() {
        if (this.pauseGroup) {
            this.pauseGroup.clear(true, true);
            this.pauseGroup = null;
        }
    }

    openPitstopDraft() {
        this.isPitstop = true;
        this.pitstopIdx = 0;

        // Pick 3 valid upgrades
        const eligible = PITSTOP_UPGRADES.filter((u) => (this.upgrades[u.id] || 0) < u.maxStack);
        Phaser.Utils.Array.Shuffle(eligible);
        this.pitstopChoices = eligible.slice(0, 3);
        if (this.pitstopChoices.length === 0) {
            this.isPitstop = false;
            return;
        }

        this.pitstopGroup = this.add.group();
        const dim = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.78).setDepth(65);
        const header = this.add
            .text(GAME_WIDTH / 2, 108, 'NORTH POLE PITSTOP — PICK 1 UPGRADE', {
                fontFamily: 'Pixelate',
                fontSize: '28px',
                color: '#ffd700',
            })
            .setOrigin(0.5)
            .setDepth(66);

        this.pitstopGroup.addMultiple([dim, header]);
        this.pitstopCards = [];

        this.pitstopChoices.forEach((u, idx) => {
            const cx = GAME_WIDTH / 2 + (idx - 1) * 275;
            const cy = 285;
            const card = this.add
                .rectangle(cx, cy, 250, 210, 0x111827, 0.96)
                .setStrokeStyle(3, idx === 0 ? 0xffd700 : 0x475569)
                .setDepth(66)
                .setInteractive({ useHandCursor: true });

            const nameTxt = this.add
                .text(cx, cy - 55, u.name, {
                    fontFamily: 'Pixelate',
                    fontSize: '20px',
                    color: '#ffd700',
                    align: 'center',
                    wordWrap: { width: 220 },
                })
                .setOrigin(0.5)
                .setDepth(67);

            const descTxt = this.add
                .text(cx, cy + 12, u.desc, {
                    fontFamily: 'Pixelate',
                    fontSize: '16px',
                    color: '#e2e8f0',
                    align: 'center',
                    wordWrap: { width: 220 },
                })
                .setOrigin(0.5)
                .setDepth(67);

            const pickTxt = this.add
                .text(cx, cy + 74, '[ SELECT ]', {
                    fontFamily: 'Pixelate',
                    fontSize: '18px',
                    color: '#7cfc00',
                })
                .setOrigin(0.5)
                .setDepth(67);

            card.on('pointerdown', () => {
                this.pitstopIdx = idx;
                this.confirmPitstopChoice();
            });

            this.pitstopGroup.addMultiple([card, nameTxt, descTxt, pickTxt]);
            this.pitstopCards.push(card);
        });
    }

    confirmPitstopChoice() {
        const chosen = this.pitstopChoices[this.pitstopIdx];
        if (chosen) {
            this.upgrades[chosen.id] = (this.upgrades[chosen.id] || 0) + 1;
            if (chosen.id === 'reinforced_runners') {
                this.maxLives = Math.min(5, this.maxLives + 1);
                this.lives = Math.min(this.maxLives, this.lives + 1);
                this.hasShield = true;
            }
            audioEngine.playPowerup();
            this.showBanner(`EQUIPPED: ${chosen.name}!`, '#7cfc00');
        }
        if (this.pitstopGroup) {
            this.pitstopGroup.clear(true, true);
            this.pitstopGroup = null;
        }
        this.isPitstop = false;
        this.emitHudState();
    }

    update(time, delta) {
        const dt = Math.min(delta / 1000, 0.05);
        const inp = this.inputMgr.poll();

        if (inp.just.restart && !this.isGameOver) {
            this.scene.restart({ modeId: this.modeId });
            return;
        }

        if (inp.just.home) {
            this.togglePause();
            return;
        }

        // Pitstop selection controls
        if (this.isPitstop) {
            if (inp.just.left) {
                this.pitstopIdx = (this.pitstopIdx + this.pitstopChoices.length - 1) % this.pitstopChoices.length;
                audioEngine.playMenuMove();
                this.pitstopCards.forEach((c, i) => c.setStrokeStyle(3, i === this.pitstopIdx ? 0xffd700 : 0x475569));
            } else if (inp.just.right) {
                this.pitstopIdx = (this.pitstopIdx + 1) % this.pitstopChoices.length;
                audioEngine.playMenuMove();
                this.pitstopCards.forEach((c, i) => c.setStrokeStyle(3, i === this.pitstopIdx ? 0xffd700 : 0x475569));
            } else if (inp.just.A) {
                this.confirmPitstopChoice();
            }
            return;
        }

        if (this.isPaused || this.isGameOver) return;

        // Easter Egg 10s countdown
        if (this.easterActive) {
            this.easterTimer -= dt;
            if (this.easterTimer <= 0) {
                this.easterActive = false;
                this.easterTimer = 0;
                this.applyCrtSetting();
            }
        }

        // Sprint mode timer
        if (this.modeCfg.sprintSeconds > 0) {
            this.sprintTimeLeft -= dt;
            // Cycle biomes every 18s in Sprint
            const targetBiome = Math.min(BIOMES.length - 1, Math.floor((90 - Math.max(0, this.sprintTimeLeft)) / 18));
            if (targetBiome !== this.biomeIdx) {
                this.biomeIdx = targetBiome;
                this.recolorBiome();
                this.showBanner(`BIOME ${targetBiome + 1}: ${BIOMES[targetBiome].name}`, '#00e5ff');
            }
            if (this.sprintTimeLeft <= 0) {
                this.sprintTimeLeft = 0;
                this.triggerGameOver(true);
                return;
            }
        }

        const biome = this.getCurrentBiome();
        const progress = Phaser.Math.Clamp(this.biomeDeliveries / biome.deliveriesToClear, 0, 1);
        this.scrollSpeed =
            Phaser.Math.Linear(biome.scrollSpeedStart, biome.scrollSpeedEnd, progress) +
            this.loopCount * 22;

        // Dynamic Wind
        if (biome.windCycleSec > 0) {
            const wave = Math.sin((time / 1000) * ((Math.PI * 2) / biome.windCycleSec));
            this.windX = Phaser.Math.Linear(biome.windMin, biome.windMax, (wave + 1) / 2);
        } else {
            this.windX = 0;
        }

        // Timers
        if (this.dropCooldown > 0) this.dropCooldown -= dt;
        if (this.dropBuffer > 0) this.dropBuffer -= dt;
        if (this.dashCooldown > 0) this.dashCooldown -= dt;
        if (this.dashActiveTimer > 0) this.dashActiveTimer -= dt;
        if (this.snowCooldown > 0) this.snowCooldown -= dt;
        if (this.invulnTimer > 0) this.invulnTimer -= dt;
        if (this.magicSackTimer > 0) this.magicSackTimer -= dt;
        if (this.turboTimer > 0) this.turboTimer -= dt;
        if (this.feverTimer > 0) {
            this.feverTimer -= dt;
            if (this.feverTimer <= 0) {
                this.feverTimer = 0;
                audioEngine.setBgmMode(this.boss ? 'boss' : 'normal');
            }
        }

        this.updateEnvironment(time, dt, biome);
        this.updateSleigh(inp, dt);
        this.updateSpawners(dt, biome);
        this.updateGifts(dt);
        this.updateSnowballs(dt);
        this.updateChimneys(dt);
        this.updateEnemies(dt);
        this.updateEnemyProjectiles(dt);
        this.updatePowerups(dt);
        this.updateBoss(dt);
        this.emitHudState();
    }

    recolorBiome() {
        const b = this.getCurrentBiome();
        this.farBuildings.forEach((r) => r.setFillStyle(b.farColor));
        this.roofBlocks.forEach((rb) => rb.body.setFillStyle(b.roofColor));
    }

    updateEnvironment(time, dt, biome) {
        // Twinkling stars
        for (const st of this.stars) {
            st.alpha = 0.3 + 0.55 * Math.abs(Math.sin(time * 0.0025 + st.phase));
        }

        // Aurora Borealis in Biome 5
        this.auroraGfx.clear();
        if (biome.aurora) {
            for (let band = 0; band < 3; band++) {
                this.auroraGfx.fillStyle(band === 1 ? 0x9b5de5 : 0x56f09f, 0.14);
                for (let x = 0; x < GAME_WIDTH; x += 24) {
                    const y = 78 + band * 24 + Math.sin(x * 0.014 + time * 0.0018 + band) * 18;
                    this.auroraGfx.fillRect(x, y, 26, 20);
                }
            }
        }

        // Far skyline parallax
        for (const r of this.farBuildings) {
            r.x -= this.scrollSpeed * 0.18 * dt;
            if (r.x < -40) r.x += 16 * 68;
        }

        // Foreground rooftops
        for (const rb of this.roofBlocks) {
            const dx = this.scrollSpeed * dt;
            rb.body.x -= dx;
            rb.snowCap.x -= dx;
            rb.win1.x -= dx;
            rb.win2.x -= dx;
            if (rb.body.x < -50) {
                const wrap = 12 * 96;
                rb.body.x += wrap;
                rb.snowCap.x += wrap;
                rb.win1.x += wrap;
                rb.win2.x += wrap;
            }
        }
    }

    updateSleigh(inp, dt) {
        const speedMult =
            (1 + this.upgrades.turbo_harness * 0.15) *
            (this.turboTimer > 0 ? 1.3 : 1);
        const maxVx = 320 * speedMult;
        const maxVy = 290 * speedMult;

        // Dash trigger (Button B / Z)
        if (inp.just.B && this.dashCooldown <= 0) {
            this.dashActiveTimer = 0.28;
            const cdBase = Math.max(1.1, 2.4 - this.upgrades.turbo_harness * 0.4);
            this.dashCooldown = this.turboTimer > 0 ? cdBase * 0.5 : cdBase;
            this.dashDirX = inp.moveX !== 0 || inp.moveY !== 0 ? inp.moveX : 1;
            this.dashDirY = inp.moveX !== 0 || inp.moveY !== 0 ? inp.moveY : 0;
            this.invulnTimer = Math.max(this.invulnTimer, 0.34);
            audioEngine.playDash();
            this.shake(50, 0.002);
            this.haptic(20);
            this.burstMinor.explode(4, this.sleigh.x - 20, this.sleigh.y);
        }

        if (this.dashActiveTimer > 0) {
            this.sleighVx = this.dashDirX * maxVx * 1.9;
            this.sleighVy = this.dashDirY * maxVy * 1.9;
            // Afterimage ghost
            const ghost = this.add.image(this.sleigh.x, this.sleigh.y, 'sleigh').setTint(0x00e5ff).setAlpha(0.45).setDepth(18);
            this.tweens.add({ targets: ghost, alpha: 0, duration: 180, onComplete: () => ghost.destroy() });
        } else {
            const accel = 2400;
            const drag = 1800;
            if (Math.abs(inp.moveX) > 0.05) {
                this.sleighVx = Phaser.Math.Clamp(this.sleighVx + inp.moveX * accel * dt, -maxVx, maxVx);
            } else {
                const dec = Math.sign(this.sleighVx) * Math.min(Math.abs(this.sleighVx), drag * dt);
                this.sleighVx -= dec;
            }
            if (Math.abs(inp.moveY) > 0.05) {
                this.sleighVy = Phaser.Math.Clamp(this.sleighVy + inp.moveY * accel * dt, -maxVy, maxVy);
            } else {
                const dec = Math.sign(this.sleighVy) * Math.min(Math.abs(this.sleighVy), drag * dt);
                this.sleighVy -= dec;
            }
        }

        this.sleigh.x = Phaser.Math.Clamp(this.sleigh.x + this.sleighVx * dt, PLAY_MIN_X, PLAY_MAX_X);
        this.sleigh.y = Phaser.Math.Clamp(this.sleigh.y + this.sleighVy * dt, PLAY_MIN_Y, PLAY_MAX_Y);

        // Smooth pitch tilt
        const targetAngle = Phaser.Math.Clamp(this.sleighVy / maxVy, -1, 1) * 14;
        this.sleigh.angle = Phaser.Math.Linear(this.sleigh.angle, targetAngle, 0.2);

        // Invulnerability flicker
        if (this.invulnTimer > 0 && this.dashActiveTimer <= 0) {
            this.sleigh.alpha = Math.floor(this.time.now / 65) % 2 === 0 ? 0.35 : 1;
        } else {
            this.sleigh.alpha = 1;
        }

        // Shield halo
        this.shieldHalo.setVisible(this.hasShield || this.feverTimer > 0);
        this.shieldHalo.setPosition(this.sleigh.x, this.sleigh.y);
        if (this.feverTimer > 0) {
            this.shieldHalo.setStrokeStyle(3, 0xffd700);
        } else {
            this.shieldHalo.setStrokeStyle(2, 0x00e5ff);
        }

        // Subtle ballistic drop reticle (3 dots)
        const baseVx = this.sleighVx * 0.35 - this.scrollSpeed * 0.18;
        this.reticleDots.forEach((dot, i) => {
            const t = (i + 1) * 0.16;
            const dx = baseVx * t + 0.5 * this.windX * t * t;
            const dy = 95 * t + 0.5 * 780 * t * t;
            dot.setPosition(this.sleigh.x - 6 + dx, this.sleigh.y + 14 + dy);
            dot.setVisible(this.sleigh.y + 14 + dy < ROOF_Y);
        });

        // Drop Gift (Button A / X) with 90ms input buffer
        if (inp.just.A) this.dropBuffer = 0.09;
        if (this.dropBuffer > 0 && this.dropCooldown <= 0) {
            this.dropBuffer = 0;
            this.spawnGift();
        }

        // Throw Snowball / Beacon Laser (Button X / A / V)
        if (inp.just.X && this.snowCooldown <= 0 && this.snowballs.length < 4) {
            this.spawnSnowball();
        }

        // Activate Festive Fever (Button Y / S / C)
        if (inp.just.Y && this.fever >= 100 && this.feverTimer <= 0) {
            this.activateFever();
        }
    }

    spawnGift() {
        const isFast = this.magicSackTimer > 0 || this.feverTimer > 0;
        const baseCd = isFast ? 0.095 : this.upgrades.triple_fan > 0 ? 0.32 : 0.24;
        this.dropCooldown = baseCd;
        this.totalDrops++;

        const keys = ['gift_red', 'gift_green', 'gift_gold'];
        const spreads = this.upgrades.triple_fan > 0 ? [-75, 0, 75] : [0];
        const swoop = this.sleigh.y >= 310;
        const highShot = this.sleigh.y <= 135;

        spreads.forEach((spreadVx, i) => {
            const spr = this.add
                .sprite(this.sleigh.x - 6, this.sleigh.y + 14, keys[(this.totalDrops + i) % keys.length])
                .setDepth(16);
            this.gifts.push({
                spr,
                vx: this.sleighVx * 0.35 - this.scrollSpeed * 0.18 + spreadVx,
                vy: 95,
                swoop,
                highShot,
                isExtraFan: spreads.length > 1 && i !== 1,
            });
        });

        audioEngine.playDrop();
    }

    spawnSnowball() {
        const isLaser = this.upgrades.beacon_laser > 0;
        this.snowCooldown = isLaser ? 0.30 : 0.38;
        const spr = this.add
            .sprite(this.sleigh.x + 36, this.sleigh.y, isLaser ? 'laser_bolt' : 'snowball')
            .setDepth(17);
        this.snowballs.push({
            spr,
            vx: isLaser ? 740 : 580,
            vy: 0,
            age: 0,
            pierce: isLaser ? 2 : 1,
            dmg: isLaser ? 1.5 : 1,
        });
        audioEngine.playSnowball();
    }

    activateFever() {
        this.fever = 0;
        this.feverTimer = 7.0 + this.upgrades.fever_magnet * 2.0;
        audioEngine.playFever();
        audioEngine.setBgmMode('fever');
        this.shake(160, 0.01);
        this.showBanner('FESTIVE FEVER!  +2x COMBO!', '#ffd700');

        // Radial shockwave clears all non-boss enemies & enemy projectiles
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            if (e.type !== 'spire' && e.type !== 'storm') {
                this.addScore(50);
                this.burstMajor.explode(7, e.spr.x, e.spr.y);
                e.spr.destroy();
                this.enemies.splice(i, 1);
            }
        }
        for (const p of this.enemyProjectiles) p.spr.destroy();
        this.enemyProjectiles.length = 0;
    }

    updateSpawners(dt, biome) {
        // Chimneys
        this.chimneyTimer -= dt;
        if (this.chimneyTimer <= 0) {
            if (this.boss) {
                this.chimneyTimer = 3.8;
                this.spawnChimney('golden', GAME_WIDTH + 40);
            } else {
                this.chimneyTimer = Phaser.Math.FloatBetween(1.45, 2.35) * (170 / this.scrollSpeed);
                const pick = this.pickWeighted(biome.chimneyWeights);
                if (pick === 'twin') {
                    this.spawnChimney('standard', GAME_WIDTH + 40);
                    this.spawnChimney('standard', GAME_WIDTH + 104);
                } else {
                    this.spawnChimney(pick, GAME_WIDTH + 40);
                }
            }
        }

        // Hazards (suppressed slightly during boss fights)
        this.hazardTimer -= dt;
        if (this.hazardTimer <= 0 && !this.boss) {
            const rateScale = Math.max(0.55, 1 - this.biomeIdx * 0.09 - this.loopCount * 0.08);
            this.hazardTimer = Phaser.Math.FloatBetween(1.9, 3.1) * rateScale;
            const kind = Phaser.Utils.Array.GetRandom(biome.hazards);
            this.spawnHazard(kind);
        }

        // Power-ups
        this.powerupTimer -= dt;
        if (this.powerupTimer <= 0) {
            this.powerupTimer = this.lives === 1 ? 15 : 22;
            this.spawnPowerup();
        }
    }

    pickWeighted(weights) {
        const entries = Object.entries(weights);
        const total = entries.reduce((s, [, w]) => s + w, 0);
        let r = Math.random() * total;
        for (const [k, w] of entries) {
            r -= w;
            if (r <= 0) return k;
        }
        return 'standard';
    }

    spawnChimney(type, x) {
        const texMap = {
            standard: 'chimney_standard',
            golden: 'chimney_golden',
            blocked: 'chimney_blocked',
            express: 'chimney_express',
            moving: 'chimney_moving',
            prism: 'chimney_prism',
        };
        const spr = this.add.sprite(x, ROOF_Y - 18, texMap[type] || 'chimney_standard').setDepth(9);
        this.chimneys.push({
            spr,
            type,
            delivered: false,
            moveDir: type === 'moving' ? (Math.random() < 0.5 ? -42 : 42) : 0,
            expressTimer: type === 'express' ? 3.2 : 0,
        });
    }

    spawnHazard(kind) {
        if (kind === 'spire') {
            const spr = this.add.sprite(GAME_WIDTH + 30, ROOF_Y - 50, 'spire').setDepth(10);
            this.enemies.push({ spr, type: 'spire', hp: 999, t: 0 });
        } else if (kind === 'owl') {
            const y = Phaser.Math.Between(110, 320);
            const spr = this.add.sprite(GAME_WIDTH + 30, y, 'owl').setDepth(15);
            this.enemies.push({ spr, type: 'owl', hp: 1, baseY: y, t: 0, speed: Phaser.Math.Between(165, 215) });
        } else if (kind === 'storm') {
            const y = Phaser.Math.Between(82, 128);
            const spr = this.add.sprite(GAME_WIDTH + 40, y, 'storm_cloud').setDepth(14);
            this.enemies.push({ spr, type: 'storm', hp: 999, zapTimer: 1.5, warning: false, warnGfx: null });
        } else if (kind === 'yeti_cub') {
            const spr = this.add.sprite(GAME_WIDTH + 30, ROOF_Y - 14, 'yeti_cub').setDepth(12);
            this.enemies.push({ spr, type: 'yeti_cub', hp: 1, throwTimer: 1.2 });
        } else if (kind === 'drone') {
            const y = Phaser.Math.Between(110, 340);
            const spr = this.add.sprite(GAME_WIDTH + 30, y, 'drone').setDepth(15);
            this.enemies.push({ spr, type: 'drone', hp: 1, lockTimer: 0.7, locked: false, speed: 265 });
        } else if (kind === 'shard') {
            const spr = this.add.sprite(Phaser.Math.Between(GAME_WIDTH * 0.45, GAME_WIDTH), -20, 'ice_shard').setDepth(15);
            this.enemies.push({ spr, type: 'shard', hp: 1, vx: -200, vy: 210 });
        }
    }

    spawnPowerup() {
        const pool = [
            { id: 'milk', key: 'pu_milk' },
            { id: 'sack', key: 'pu_sack' },
            { id: 'shield', key: 'pu_shield' },
            { id: 'turbo', key: 'pu_turbo' },
        ];
        const pick = this.lives === 1 && Math.random() < 0.55 ? pool[0] : Phaser.Utils.Array.GetRandom(pool);
        const y = Phaser.Math.Between(115, 310);
        const spr = this.add.sprite(GAME_WIDTH + 30, y, pick.key).setDepth(16);
        this.powerups.push({ spr, id: pick.id, baseY: y, t: 0 });
    }

    updateGifts(dt) {
        const hasMagnet = this.feverTimer > 0 || this.magicSackTimer > 0 || this.upgrades.magnet_chimney > 0;
        const magnetRadius = this.feverTimer > 0 ? 115 : 85 + this.upgrades.magnet_chimney * 18;

        for (let i = this.gifts.length - 1; i >= 0; i--) {
            const g = this.gifts[i];
            g.vx += this.windX * dt;
            g.vy = Math.min(620, g.vy + 780 * dt);

            // Magnetic funnel toward nearest open chimney
            if (hasMagnet) {
                let best = null;
                let bestDist = magnetRadius;
                for (const c of this.chimneys) {
                    if (c.delivered || c.type === 'blocked') continue;
                    const d = Phaser.Math.Distance.Between(g.spr.x, g.spr.y, c.spr.x, c.spr.y - 16);
                    if (d < bestDist) {
                        bestDist = d;
                        best = c;
                    }
                }
                if (best) {
                    g.vx += Math.sign(best.spr.x - g.spr.x) * 260 * dt;
                }
            }

            g.spr.x += g.vx * dt;
            g.spr.y += g.vy * dt;
            g.spr.angle += 140 * dt;

            // Check direct hit on Boss (especially Frostline Express smokestacks!)
            if (this.boss && Math.abs(g.spr.x - this.boss.spr.x) < 62 && Math.abs(g.spr.y - this.boss.spr.y) < 46) {
                this.damageBoss(3, g.spr.x, g.spr.y);
                g.spr.destroy();
                this.gifts.splice(i, 1);
                continue;
            }

            // Check Chimney delivery (generous rim funnel forgiveness)
            let delivered = false;
            for (const c of this.chimneys) {
                if (c.delivered) continue;
                const dx = Math.abs(g.spr.x - c.spr.x);
                const dy = Math.abs(g.spr.y - (c.spr.y - 14));
                if (dx <= 28 && dy <= 22) {
                    this.handleChimneyHit(c, g, dx <= 7);
                    g.spr.destroy();
                    this.gifts.splice(i, 1);
                    delivered = true;
                    break;
                }
            }
            if (delivered) continue;

            // Missed on bare rooftop
            if (g.spr.y >= ROOF_Y + 4 || g.spr.x < -30 || g.spr.x > GAME_WIDTH + 40) {
                this.burstMinor.explode(4, g.spr.x, Math.min(g.spr.y, ROOF_Y));
                if (!g.isExtraFan && !this.boss) {
                    this.streak = 0;
                    this.comboTier = 1;
                    audioEngine.playMiss();
                }
                g.spr.destroy();
                this.gifts.splice(i, 1);
            }
        }
    }

    handleChimneyHit(c, gift, isBullseye) {
        if (c.type === 'blocked') {
            if (this.upgrades.soot_buster > 0) {
                c.type = 'standard';
                c.spr.setTexture('chimney_standard');
            } else {
                this.burstMinor.explode(5, c.spr.x, c.spr.y - 18);
                this.spawnFloatingText(c.spr.x, c.spr.y - 30, 'BLOCKED!', '#ff595e');
                this.streak = 0;
                this.comboTier = 1;
                audioEngine.playMiss();
                return;
            }
        }

        c.delivered = true;
        c.spr.setTint(0x64748b);
        this.totalDeliveries++;
        this.biomeDeliveries++;

        // Streak & Combo Tier
        const gain = c.type === 'golden' || c.type === 'prism' ? 2 : 1;
        this.streak += gain;
        if (this.streak >= 15) this.comboTier = 5;
        else if (this.streak >= 10) this.comboTier = 4;
        else if (this.streak >= 6) this.comboTier = 3;
        else if (this.streak >= 3) this.comboTier = 2;
        else this.comboTier = 1;

        const basePts =
            c.type === 'prism'
                ? 400
                : c.type === 'moving'
                ? 350
                : c.type === 'golden'
                ? 300
                : c.type === 'express'
                ? 250
                : 100;

        let mod = 1;
        let tag = '';
        if (gift.swoop) {
            mod += this.upgrades.swoop_thrusters > 0 ? 1.0 : 0.5;
            tag = 'SWOOP ';
        }
        if (isBullseye) {
            mod += 0.25;
            tag += 'PERFECT ';
        } else if (gift.highShot && (c.type === 'golden' || c.type === 'moving')) {
            mod += 0.3;
            tag += 'LONG SHOT ';
        }

        const activeMult = this.comboTier + (this.feverTimer > 0 ? 2 : 0);
        const pts = Math.floor(basePts * mod * activeMult);
        this.addScore(pts);

        // Dash cooldown refund & Fever gain
        this.dashCooldown = Math.max(0, this.dashCooldown - (c.type === 'express' ? 0.55 : 0.3));
        const feverGain = (c.type === 'golden' ? 18 : 10) * (1 + this.upgrades.fever_magnet * 0.35);
        this.fever = Math.min(100, this.fever + feverGain);

        // Boss chimney firework counterplay!
        if (this.boss) {
            this.damageBoss(3, this.boss.spr.x, this.boss.spr.y);
            this.spawnFloatingText(c.spr.x, c.spr.y - 46, 'FIREWORK HIT!', '#ffd700');
        }

        // Juice
        const isBig = c.type === 'golden' || c.type === 'prism' || isBullseye;
        if (isBig) {
            this.burstMajor.explode(8, c.spr.x, c.spr.y - 20);
            this.shake(80, 0.004);
        } else {
            this.burstMinor.explode(4, c.spr.x, c.spr.y - 20);
        }
        audioEngine.playDelivery(activeMult, isBig);
        this.haptic(12);

        this.spawnFloatingText(
            c.spr.x,
            c.spr.y - 32,
            `${tag}+${pts} x${activeMult}`,
            isBig ? '#ffd700' : '#7cfc00'
        );

        // Check Biome / Boss progression (Classic & World Tour)
        if (this.modeCfg.sprintSeconds === 0 && !this.boss) {
            const biome = this.getCurrentBiome();
            if (this.biomeDeliveries >= biome.deliveriesToClear) {
                this.onBiomeCompleted(biome);
            }
        }
    }

    onBiomeCompleted(biome) {
        const bonus = 500 * biome.index;
        this.addScore(bonus);
        this.spawnFloatingText(GAME_WIDTH / 2, 200, `BIOME CLEAR +${bonus}!`, '#ffd700');

        if (biome.boss && (this.modeId === 'TOUR' || this.loopCount >= 0)) {
            this.startBossEncounter(biome.boss);
        } else {
            this.advanceToNextBiome();
        }
    }

    advanceToNextBiome() {
        this.biomeDeliveries = 0;
        const next = this.biomeIdx + 1;
        if (next >= BIOMES.length) {
            this.biomeIdx = 0;
            this.loopCount++;
            this.showBanner(`LOOP ${this.loopCount + 1}: ${BIOMES[0].name}!`, '#ff3b7f');
        } else {
            this.biomeIdx = next;
            this.showBanner(`BIOME ${next + 1}: ${BIOMES[next].name}`, '#00e5ff');
        }
        this.recolorBiome();

        if (this.modeCfg.pitstop) {
            this.openPitstopDraft();
        }
    }

    startBossEncounter(bossId) {
        const cfg = {
            barnaby_yeti: { key: 'boss_yeti', name: 'BARNABY THE STORM YETI', hp: 20, bonus: 2500, y: 220 },
            frostline_express: { key: 'boss_train', name: 'THE FROSTLINE EXPRESS', hp: 28, bonus: 4000, y: ROOF_Y - 34 },
            krampus_bot: { key: 'boss_krampus', name: 'KING KRAMPUS-BOT', hp: 40, bonus: 10000, y: 205 },
        }[bossId];

        // Clear stray enemies
        for (const e of this.enemies) {
            if (e.warnGfx) e.warnGfx.destroy();
            e.spr.destroy();
        }
        this.enemies.length = 0;

        const spr = this.add.sprite(GAME_WIDTH + 100, cfg.y, cfg.key).setDepth(18);
        this.boss = {
            id: bossId,
            name: cfg.name,
            spr,
            hp: cfg.hp,
            maxHp: cfg.hp,
            bonus: cfg.bonus,
            baseY: cfg.y,
            t: 0,
        };
        this.bossAttackTimer = 1.6;
        audioEngine.setBgmMode('boss');
        this.showBanner(`BOSS: ${cfg.name}!`, '#ff2a55');
        this.shake(180, 0.008);
    }

    updateBoss(dt) {
        if (!this.boss) return;
        const b = this.boss;
        b.t += dt;

        // Smooth entrance to right third
        const targetX = b.id === 'frostline_express' ? GAME_WIDTH - 190 : GAME_WIDTH - 135;
        b.spr.x = Phaser.Math.Linear(b.spr.x, targetX, 0.06);
        if (b.id !== 'frostline_express') {
            b.spr.y = b.baseY + Math.sin(b.t * 2.1) * 72;
        }

        // Boss attack pattern
        this.bossAttackTimer -= dt;
        if (this.bossAttackTimer <= 0) {
            const enraged = b.hp <= b.maxHp * 0.5;
            this.bossAttackTimer = enraged ? 1.35 : 1.95;

            const angles = enraged ? [-0.32, 0, 0.32] : [-0.18, 0.18];
            angles.forEach((ang) => {
                const proj = this.add.sprite(b.spr.x - 44, b.spr.y, 'ice_shard').setTint(0xff2a55).setDepth(17);
                const spd = enraged ? 275 : 225;
                this.enemyProjectiles.push({
                    spr: proj,
                    vx: -Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                });
            });
            audioEngine.playSnowball();
        }
    }

    damageBoss(dmg, x, y) {
        if (!this.boss) return;
        this.boss.hp -= dmg;
        this.boss.spr.setTint(0xffffff);
        this.time.delayedCall(90, () => {
            if (this.boss && this.boss.spr) this.boss.spr.clearTint();
        });
        this.burstMajor.explode(6, x, y);
        audioEngine.playEnemyPop();
        this.shake(80, 0.004);

        if (this.boss.hp <= 0) {
            const bx = this.boss.spr.x;
            const by = this.boss.spr.y;
            const bonus = this.boss.bonus;
            const wasFinal = this.boss.id === 'krampus_bot';
            this.boss.spr.destroy();
            this.boss = null;

            this.addScore(bonus);
            this.burstMajor.explode(10, bx, by);
            this.burstHit.explode(10, bx, by);
            this.shake(300, 0.016);
            audioEngine.playFever();
            audioEngine.setBgmMode('normal');
            this.showBanner(
                wasFinal ? `WORLD TOUR VICTORY! +${bonus}` : `BOSS DEFEATED! +${bonus}`,
                '#ffd700'
            );

            // Reward Milk & Cookies drop
            const spr = this.add.sprite(bx, by, 'pu_milk').setDepth(16);
            this.powerups.push({ spr, id: 'milk', baseY: by, t: 0 });

            this.time.delayedCall(1600, () => {
                if (!this.isGameOver) this.advanceToNextBiome();
            });
        }
    }

    updateSnowballs(dt) {
        for (let i = this.snowballs.length - 1; i >= 0; i--) {
            const s = this.snowballs[i];
            s.age += dt;
            if (s.age > 0.25) s.vy += 60 * dt;
            s.spr.x += s.vx * dt;
            s.spr.y += s.vy * dt;

            let removed = false;

            // Boss hit
            if (this.boss && Math.abs(s.spr.x - this.boss.spr.x) < 58 && Math.abs(s.spr.y - this.boss.spr.y) < 48) {
                this.damageBoss(s.dmg, s.spr.x, s.spr.y);
                s.spr.destroy();
                this.snowballs.splice(i, 1);
                continue;
            }

            // Snuff Blocked Chimney embers!
            for (const c of this.chimneys) {
                if (c.type === 'blocked' && Math.abs(s.spr.x - c.spr.x) < 28 && Math.abs(s.spr.y - c.spr.y) < 28) {
                    c.type = 'standard';
                    c.spr.setTexture('chimney_standard');
                    this.addScore(25);
                    this.burstMinor.explode(5, c.spr.x, c.spr.y - 16);
                    this.spawnFloatingText(c.spr.x, c.spr.y - 34, 'SNUFFED +25!', '#00e5ff');
                    audioEngine.playEnemyPop();
                    s.pierce--;
                    if (s.pierce <= 0) {
                        s.spr.destroy();
                        this.snowballs.splice(i, 1);
                        removed = true;
                        break;
                    }
                }
            }
            if (removed) continue;

            // Hit destroyable enemies
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const e = this.enemies[j];
                if (e.type === 'spire' || e.type === 'storm') continue;
                if (Math.abs(s.spr.x - e.spr.x) < 24 && Math.abs(s.spr.y - e.spr.y) < 22) {
                    e.hp -= s.dmg;
                    if (e.hp <= 0) {
                        const pts = e.type === 'drone' ? 100 : e.type === 'yeti_cub' ? 75 : 50;
                        this.addScore(pts);
                        this.fever = Math.min(100, this.fever + 6);
                        this.burstMajor.explode(7, e.spr.x, e.spr.y);
                        this.spawnFloatingText(e.spr.x, e.spr.y - 16, `+${pts}`, '#00e5ff');
                        audioEngine.playEnemyPop();
                        this.shake(60, 0.003);
                        e.spr.destroy();
                        this.enemies.splice(j, 1);
                    }
                    s.pierce--;
                    if (s.pierce <= 0) {
                        s.spr.destroy();
                        this.snowballs.splice(i, 1);
                        removed = true;
                        break;
                    }
                }
            }
            if (removed) continue;

            if (s.spr.x > GAME_WIDTH + 30 || s.spr.y > GAME_HEIGHT) {
                s.spr.destroy();
                this.snowballs.splice(i, 1);
            }
        }
    }

    updateChimneys(dt) {
        for (let i = this.chimneys.length - 1; i >= 0; i--) {
            const c = this.chimneys[i];
            c.spr.x -= (this.scrollSpeed - c.moveDir) * dt;
            if (c.type === 'express' && !c.delivered) {
                c.expressTimer -= dt;
                c.spr.alpha = c.expressTimer < 1.0 && Math.floor(this.time.now / 90) % 2 === 0 ? 0.45 : 1;
                if (c.expressTimer <= 0) {
                    c.delivered = true;
                    c.spr.setTint(0x475569);
                }
            }
            if (c.spr.x < -50) {
                c.spr.destroy();
                this.chimneys.splice(i, 1);
            }
        }
    }

    updateEnemies(dt) {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            if (e.type === 'spire') {
                e.spr.x -= this.scrollSpeed * dt;
            } else if (e.type === 'owl') {
                e.t += dt;
                e.spr.x -= e.speed * dt;
                e.spr.y = e.baseY + Math.sin(e.t * 2.5) * 34;
            } else if (e.type === 'storm') {
                e.spr.x -= 95 * dt;
                e.zapTimer -= dt;
                if (e.zapTimer <= 0.8 && !e.warning) {
                    e.warning = true;
                    e.spr.setTint(0xfff3b0);
                }
                if (e.zapTimer <= 0) {
                    e.zapTimer = 2.6;
                    e.warning = false;
                    e.spr.clearTint();
                    const bolt = this.add.rectangle(e.spr.x, e.spr.y + 165, 22, 310, 0xfff3b0, 0.85).setDepth(13);
                    this.lightningBolts.push({ spr: bolt, timer: 0.24 });
                    audioEngine.playMiss();
                }
            } else if (e.type === 'yeti_cub') {
                e.spr.x -= this.scrollSpeed * dt;
                e.throwTimer -= dt;
                if (e.throwTimer <= 0 && e.spr.x < GAME_WIDTH - 60 && e.spr.x > 160) {
                    e.throwTimer = 2.2;
                    const proj = this.add.sprite(e.spr.x, e.spr.y - 16, 'snowball').setTint(0xff9f1c).setDepth(16);
                    this.enemyProjectiles.push({ spr: proj, vx: -130, vy: -240 });
                }
            } else if (e.type === 'drone') {
                if (!e.locked) {
                    e.spr.x -= 110 * dt;
                    e.spr.y = Phaser.Math.Linear(e.spr.y, this.sleigh.y, 0.08);
                    e.lockTimer -= dt;
                    if (e.lockTimer <= 0) {
                        e.locked = true;
                        e.spr.setTint(0xff2a55);
                    }
                } else {
                    e.spr.x -= e.speed * dt;
                }
            } else if (e.type === 'shard') {
                e.spr.x += e.vx * dt;
                e.spr.y += e.vy * dt;
            }

            // Forgiving sleigh hurtbox collision (42 x 20)
            const hitW = e.type === 'spire' ? 28 : e.type === 'storm' ? 42 : 28;
            const hitH = e.type === 'spire' ? 56 : 20;
            if (Math.abs(this.sleigh.x - e.spr.x) < hitW && Math.abs(this.sleigh.y - e.spr.y) < hitH) {
                this.damageSleigh();
            }

            if (e.spr.x < -70 || e.spr.y > GAME_HEIGHT + 40) {
                e.spr.destroy();
                this.enemies.splice(i, 1);
            }
        }

        // Lightning bolts
        for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
            const lb = this.lightningBolts[i];
            lb.timer -= dt;
            if (Math.abs(this.sleigh.x - lb.spr.x) < 26 && this.sleigh.y > lb.spr.y - 155) {
                this.damageSleigh();
            }
            if (lb.timer <= 0) {
                lb.spr.destroy();
                this.lightningBolts.splice(i, 1);
            }
        }
    }

    updateEnemyProjectiles(dt) {
        for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
            const p = this.enemyProjectiles[i];
            p.spr.x += p.vx * dt;
            p.spr.y += p.vy * dt;

            if (Math.abs(this.sleigh.x - p.spr.x) < 24 && Math.abs(this.sleigh.y - p.spr.y) < 16) {
                this.damageSleigh();
                p.spr.destroy();
                this.enemyProjectiles.splice(i, 1);
                continue;
            }

            if (p.spr.x < -30 || p.spr.x > GAME_WIDTH + 30 || p.spr.y < -30 || p.spr.y > GAME_HEIGHT + 30) {
                p.spr.destroy();
                this.enemyProjectiles.splice(i, 1);
            }
        }
    }

    updatePowerups(dt) {
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            const pu = this.powerups[i];
            pu.t += dt;
            pu.spr.x -= 130 * dt;
            pu.spr.y = pu.baseY + Math.sin(pu.t * 3.5) * 14;

            if (Math.abs(this.sleigh.x - pu.spr.x) < 36 && Math.abs(this.sleigh.y - pu.spr.y) < 28) {
                this.collectPowerup(pu);
                pu.spr.destroy();
                this.powerups.splice(i, 1);
                continue;
            }

            if (pu.spr.x < -40) {
                pu.spr.destroy();
                this.powerups.splice(i, 1);
            }
        }
    }

    collectPowerup(pu) {
        audioEngine.playPowerup();
        this.burstMajor.explode(7, pu.spr.x, pu.spr.y);
        if (pu.id === 'milk') {
            if (this.lives < this.maxLives) {
                this.lives++;
                this.spawnFloatingText(pu.spr.x, pu.spr.y - 18, '+1 LIFE!', '#7cfc00');
            } else {
                this.addScore(300);
                this.fever = Math.min(100, this.fever + 20);
                this.spawnFloatingText(pu.spr.x, pu.spr.y - 18, 'COOKIES +300!', '#ffd700');
            }
        } else if (pu.id === 'sack') {
            this.magicSackTimer = 6.5;
            this.spawnFloatingText(pu.spr.x, pu.spr.y - 18, 'MAGIC SACK!', '#ff595e');
        } else if (pu.id === 'shield') {
            this.hasShield = true;
            this.spawnFloatingText(pu.spr.x, pu.spr.y - 18, 'BEACON SHIELD!', '#00e5ff');
        } else if (pu.id === 'turbo') {
            this.turboTimer = 8.0;
            this.spawnFloatingText(pu.spr.x, pu.spr.y - 18, 'TURBO PEPPERMINT!', '#00e5ff');
        }
    }

    damageSleigh() {
        if (this.invulnTimer > 0 || this.feverTimer > 0 || this.isGameOver) return;

        if (this.hasShield) {
            this.hasShield = false;
            this.invulnTimer = 1.0;
            this.burstMinor.explode(6, this.sleigh.x, this.sleigh.y);
            this.spawnFloatingText(this.sleigh.x, this.sleigh.y - 24, 'SHIELD BLOCK!', '#00e5ff');
            audioEngine.playDash();
            this.shake(100, 0.006);
            return;
        }

        this.lives--;
        this.invulnTimer = 1.5;
        this.streak = Math.floor(this.streak / 2);
        this.comboTier = this.streak >= 10 ? 4 : this.streak >= 6 ? 3 : this.streak >= 3 ? 2 : 1;

        this.burstHit.explode(10, this.sleigh.x, this.sleigh.y);
        this.shake(220, 0.016);
        this.haptic(50);
        audioEngine.playHit();

        if (this.lives <= 0) {
            this.triggerGameOver(false);
        }
    }

    triggerGameOver(completedSprint = false) {
        if (this.isGameOver) return;
        this.isGameOver = true;
        audioEngine.stopBgm();
        audioEngine.playGameOver();

        // Standardized Antigravity Arcade iframe game-over message!
        HighScoreManager.postGameOver(this.score);

        const accuracy = this.totalDrops > 0 ? this.totalDeliveries / this.totalDrops : 0;
        const biomeNum = this.biomeIdx + 1;

        this.time.delayedCall(650, () => {
            this.scene.stop('HUDScene');
            this.scene.start('GameOverScene', {
                modeId: this.modeId,
                score: this.score,
                accuracy,
                biome: biomeNum,
                deliveries: this.totalDeliveries,
                completedSprint,
            });
        });
    }

    emitHudState() {
        this.game.events.emit('hud:update', {
            score: this.score,
            highScore: this.highScore,
            beatHighScore: this.beatHighScore,
            lives: this.lives,
            maxLives: this.maxLives,
            hasShield: this.hasShield,
            comboTier: this.comboTier + (this.feverTimer > 0 ? 2 : 0),
            streak: this.streak,
            fever: this.fever,
            feverActive: this.feverTimer > 0,
            dashReady: this.dashCooldown <= 0,
            dashPct: Phaser.Math.Clamp(1 - this.dashCooldown / 2.4, 0, 1),
            biomeIndex: this.biomeIdx + 1,
            biomeName: this.getCurrentBiome().name,
            windX: this.windX,
            sprintTimeLeft: this.sprintTimeLeft,
            boss: this.boss ? { name: this.boss.name, hp: this.boss.hp, maxHp: this.boss.maxHp } : null,
            easter: this.easterActive ? { name: this.easterName, time: this.easterTimer } : null,
            muted: this.settings.muted,
            crt: this.settings.crt,
        });
    }
}
