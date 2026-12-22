import Phaser from 'phaser';

/**
 * Unified InputManager implementing Antigravity Arcade's `handling-user-input` skill:
 * - Web Gamepad API with physical cabinet wiring remapper (B=0, A=1, Y=2, X=3, Home=8, Restart=9)
 * - Keyboard with cabinet encoder mapping + WASD/E/F (Arrows/WASD + X/F/Space=A, Z=B, V/E=X, C=Y, H/Esc/P=Pause, R=Restart)
 * - Mobile touch state bridge (virtual joystick / drag + action buttons)
 * - Konami-style Easter Egg detector (Up Up Down Down Left Right Left Right B A)
 */
export class InputManager {
    constructor(scene) {
        this.scene = scene;
        this.activeGamepad = null;
        this.prev = {
            up: false,
            down: false,
            left: false,
            right: false,
            A: false,
            B: false,
            X: false,
            Y: false,
            home: false,
            restart: false,
        };

        this.touchState = {
            moveX: 0,
            moveY: 0,
            A: false,
            B: false,
            X: false,
            Y: false,
        };

        // Cheat code sequence: Up Up Down Down Left Right Left Right, Button 2 (B/X), Button 1 (A/Z)
        this.cheatBuffer = [];
        this.cheatLastTime = 0;
        this.onCheatTriggered = null;

        this.initKeyboard();
        this.initGamePad();
    }

    initKeyboard() {
        const kb = this.scene.input.keyboard;
        this.cursors = kb.createCursorKeys();
        this.keys = {
            x: kb.addKey(Phaser.Input.Keyboard.KeyCodes.X), // Button A (cabinet encoder - Drop Gift)
            f: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F), // Button A (alt - Drop Gift)
            z: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z), // Button B (cabinet encoder - Dash)
            v: kb.addKey(Phaser.Input.Keyboard.KeyCodes.V), // Button X (cabinet label - Snowball / Fire)
            e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E), // Button X (alt - Snowball / Fire)
            c: kb.addKey(Phaser.Input.Keyboard.KeyCodes.C), // Button Y (cabinet label - Fever)
            w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W), // Move Up (WASD)
            a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A), // Move Left (WASD)
            s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S), // Move Down (WASD)
            d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D), // Move Right (WASD)
            h: kb.addKey(Phaser.Input.Keyboard.KeyCodes.H), // Home / Pause
            r: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R), // Restart
            esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
            p: kb.addKey(Phaser.Input.Keyboard.KeyCodes.P),
            enter: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
            space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        };
    }

    initGamePad() {
        if (!this.scene.input.gamepad) return;
        this.scene.input.gamepad.start();
        this.activeGamepad = null;

        // 1. Check for gamepads ALREADY connected before the game booted
        if (this.scene.input.gamepad.total > 0) {
            this.activeGamepad = this.scene.input.gamepad.gamepads.find((pad) => pad !== null) || null;
        }

        // 2. Fallback listener for gamepads plugged in AFTER the game started
        this.scene.input.gamepad.on('connected', (pad) => {
            if (!this.activeGamepad) {
                this.activeGamepad = pad;
            }
        });

        this.scene.input.gamepad.on('disconnected', (pad) => {
            if (this.activeGamepad === pad) {
                this.activeGamepad = null;
            }
        });
    }

    getRemappedPad() {
        if (!this.activeGamepad && this.scene.input.gamepad && this.scene.input.gamepad.total > 0) {
            this.activeGamepad = this.scene.input.gamepad.gamepads.find((p) => p !== null) || null;
        }
        const rawPad = this.activeGamepad;
        if (!rawPad) return null;

        // Remap physical cabinet hardware wiring inversion:
        // Physical wiring: B=0, A=1, Y=2, X=3, Home=8, Restart=9
        // Standard Web Gamepad API: A=0, B=1, X=2, Y=3
        return {
            ...rawPad,
            A: rawPad.B,
            B: rawPad.A,
            X: rawPad.Y,
            Y: rawPad.X,
            isButtonDown: (index) => {
                if (index === 0) return rawPad.isButtonDown(1);
                if (index === 1) return rawPad.isButtonDown(0);
                if (index === 2) return rawPad.isButtonDown(3);
                if (index === 3) return rawPad.isButtonDown(2);
                return rawPad.isButtonDown(index);
            },
            left: rawPad.left,
            right: rawPad.right,
            up: rawPad.up,
            down: rawPad.down,
            axes: rawPad.axes,
            buttons: rawPad.buttons,
        };
    }

    setTouchMove(x, y) {
        this.touchState.moveX = Phaser.Math.Clamp(x, -1, 1);
        this.touchState.moveY = Phaser.Math.Clamp(y, -1, 1);
    }

    setTouchButton(btn, down) {
        if (btn in this.touchState) {
            this.touchState[btn] = down;
        }
    }

    poll() {
        const pad = this.getRemappedPad();
        let moveX = this.touchState.moveX;
        let moveY = this.touchState.moveY;

        if (this.cursors.left.isDown || this.keys.a.isDown) moveX = -1;
        else if (this.cursors.right.isDown || this.keys.d.isDown) moveX = 1;

        if (this.cursors.up.isDown || this.keys.w.isDown) moveY = -1;
        else if (this.cursors.down.isDown || this.keys.s.isDown) moveY = 1;

        if (pad) {
            const axX = pad.axes && pad.axes.length > 0 ? pad.axes[0].getValue() : 0;
            const axY = pad.axes && pad.axes.length > 1 ? pad.axes[1].getValue() : 0;
            if (Math.abs(axX) > 0.2) moveX = axX;
            if (Math.abs(axY) > 0.2) moveY = axY;
            if (pad.left) moveX = -1;
            if (pad.right) moveX = 1;
            if (pad.up) moveY = -1;
            if (pad.down) moveY = 1;
        }

        // Normalize diagonal movement
        const len = Math.hypot(moveX, moveY);
        if (len > 1) {
            moveX /= len;
            moveY /= len;
        }

        const up = moveY < -0.45;
        const down = moveY > 0.45;
        const left = moveX < -0.45;
        const right = moveX > 0.45;

        const A = Boolean(
            this.keys.x.isDown ||
            this.keys.f.isDown ||
            this.keys.space.isDown ||
            this.keys.enter.isDown ||
            this.touchState.A ||
            (pad && (pad.A || pad.isButtonDown(0)))
        );
        const B = Boolean(
            this.keys.z.isDown ||
            this.touchState.B ||
            (pad && (pad.B || pad.isButtonDown(1)))
        );
        const X = Boolean(
            this.keys.v.isDown ||
            this.keys.e.isDown ||
            this.touchState.X ||
            (pad && (pad.X || pad.isButtonDown(2)))
        );
        const Y = Boolean(
            this.keys.c.isDown ||
            this.touchState.Y ||
            (pad && (pad.Y || pad.isButtonDown(3)))
        );
        const home = Boolean(
            this.keys.h.isDown ||
            this.keys.esc.isDown ||
            this.keys.p.isDown ||
            (pad && pad.isButtonDown(8))
        );
        const restart = Boolean(
            this.keys.r.isDown ||
            (pad && pad.isButtonDown(9))
        );

        const just = {
            up: up && !this.prev.up,
            down: down && !this.prev.down,
            left: left && !this.prev.left,
            right: right && !this.prev.right,
            A: A && !this.prev.A,
            B: B && !this.prev.B,
            X: X && !this.prev.X,
            Y: Y && !this.prev.Y,
            home: home && !this.prev.home,
            restart: restart && !this.prev.restart,
        };

        this.prev = { up, down, left, right, A, B, X, Y, home, restart };

        this.updateCheatDetector(just);

        return {
            moveX,
            moveY,
            up,
            down,
            left,
            right,
            A,
            B,
            X,
            Y,
            home,
            restart,
            just,
            hasGamepad: Boolean(pad),
        };
    }

    updateCheatDetector(just) {
        if (!this.onCheatTriggered) return;
        const now = this.scene.time.now;
        if (now - this.cheatLastTime > 6000) {
            this.cheatBuffer.length = 0;
        }

        let token = null;
        if (just.up) token = 'U';
        else if (just.down) token = 'D';
        else if (just.left) token = 'L';
        else if (just.right) token = 'R';
        else if (just.B) token = 'B';
        else if (just.A) token = 'A';

        if (!token) return;
        this.cheatLastTime = now;
        this.cheatBuffer.push(token);
        if (this.cheatBuffer.length > 10) {
            this.cheatBuffer.shift();
        }

        const seq = this.cheatBuffer.join('');
        // Accept both UUDDLRLRBA (B then A) and UUDDLRLRAB (X then Z on cabinet encoder)
        if (seq === 'UUDDLRLRBA' || seq === 'UUDDLRLRAB') {
            this.cheatBuffer.length = 0;
            this.onCheatTriggered();
        }
    }
}
