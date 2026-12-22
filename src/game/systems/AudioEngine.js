/**
 * Procedural Web Audio API retro chiptune SFX & BGM synthesizer.
 * Zero external MP3 dependencies, mobile autoplay-safe.
 */
export class AudioEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.bgmTimer = null;
        this.bgmStep = 0;
        this.bgmMode = 'normal'; // 'normal' | 'boss' | 'fever'
    }

    unlock() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    setMuted(muted) {
        this.muted = muted;
        if (muted) {
            this.stopBgm();
        }
    }

    tone(freq, duration, type = 'square', volume = 0.09, slideTo = null, delay = 0) {
        if (this.muted) return;
        this.unlock();
        if (!this.ctx) return;

        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + duration);
        }
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.01);
    }

    noise(duration = 0.14, volume = 0.08, delay = 0) {
        if (this.muted) return;
        this.unlock();
        if (!this.ctx) return;

        const now = this.ctx.currentTime + delay;
        const bufferSize = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1100, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(now);
        src.stop(now + duration + 0.01);
    }

    playDrop() {
        this.tone(480, 0.08, 'triangle', 0.08, 220);
    }

    playDelivery(comboTier = 1, golden = false) {
        const semitones = [0, 2, 4, 7, 12, 14, 16][Math.min(comboTier - 1, 6)] || 0;
        const root = 523.25 * Math.pow(2, semitones / 12);
        this.tone(root, 0.11, 'square', 0.08);
        this.tone(root * 1.25, 0.12, 'triangle', 0.08, null, 0.05);
        if (golden) {
            this.tone(root * 1.5, 0.18, 'square', 0.09, null, 0.10);
            this.tone(root * 2.0, 0.22, 'triangle', 0.08, null, 0.15);
        }
    }

    playMiss() {
        this.tone(180, 0.12, 'sawtooth', 0.06, 95);
        this.noise(0.07, 0.04);
    }

    playDash() {
        this.noise(0.18, 0.09);
        this.tone(320, 0.14, 'triangle', 0.07, 880);
    }

    playSnowball() {
        this.tone(640, 0.07, 'square', 0.06, 360);
    }

    playEnemyPop() {
        this.noise(0.1, 0.09);
        this.tone(520, 0.09, 'square', 0.07, 880);
    }

    playHit() {
        this.noise(0.24, 0.14);
        this.tone(150, 0.25, 'sawtooth', 0.11, 55);
    }

    playPowerup() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => this.tone(n, 0.1, 'square', 0.07, null, i * 0.055));
    }

    playFever() {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((n, i) => this.tone(n, 0.14, 'triangle', 0.1, null, i * 0.05));
    }

    playEasterEgg() {
        const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66];
        notes.forEach((n, i) => this.tone(n, 0.12, 'square', 0.08, null, i * 0.065));
    }

    playMenuMove() {
        this.tone(440, 0.04, 'square', 0.05);
    }

    playMenuConfirm() {
        this.tone(587.33, 0.07, 'square', 0.07);
        this.tone(880, 0.12, 'square', 0.07, null, 0.06);
    }

    playGameOver() {
        const notes = [440, 392, 349.23, 293.66];
        notes.forEach((n, i) => this.tone(n, 0.22, 'sawtooth', 0.07, null, i * 0.16));
    }

    startBgm(mode = 'normal') {
        this.bgmMode = mode;
        if (this.muted) return;
        if (this.bgmTimer) return;

        // Festive upbeat retro chiptune melody loop
        const melodyNormal = [
            659, 659, 659, 0, 659, 659, 659, 0,
            659, 784, 523, 587, 659, 0, 0, 0,
            698, 698, 698, 698, 698, 659, 659, 659,
            659, 587, 587, 659, 587, 0, 784, 0,
        ];
        const melodyBoss = [
            330, 0, 392, 330, 440, 0, 466, 440,
            392, 330, 294, 330, 262, 0, 294, 0,
        ];
        const bassNormal = [262, 196, 262, 196, 220, 165, 220, 165];

        this.bgmTimer = window.setInterval(() => {
            if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
            const mel = this.bgmMode === 'boss' ? melodyBoss : melodyNormal;
            const note = mel[this.bgmStep % mel.length];
            const bass = bassNormal[Math.floor(this.bgmStep / 4) % bassNormal.length];

            if (note > 0) {
                const freq = this.bgmMode === 'fever' ? note * 1.122 : note;
                this.tone(freq, 0.11, 'square', 0.028);
            }
            if (this.bgmStep % 2 === 0) {
                this.tone(bass, 0.13, 'triangle', 0.032);
            }
            this.bgmStep++;
        }, 165);
    }

    setBgmMode(mode) {
        this.bgmMode = mode;
    }

    stopBgm() {
        if (this.bgmTimer) {
            clearInterval(this.bgmTimer);
            this.bgmTimer = null;
        }
    }
}

export const audioEngine = new AudioEngine();
