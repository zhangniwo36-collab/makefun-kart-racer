export class InputManager {
    constructor() {
        this.keys = new Set();
        this.mouse = { x: 0, y: 0, down: false };
        this.gamepadIndex = -1;
        this.bindEvents();
        this.checkGamepad();
    }

    bindEvents() {
        window.addEventListener('keydown', (e) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Shift', 'Control', 'KeyZ', 'KeyX'].includes(e.code)) {
                e.preventDefault();
            }
            this.keys.add(e.code);
        });

        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.code);
        });

        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });

        window.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.mouse.down = true;
        });

        window.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouse.down = false;
        });

        window.addEventListener('gamepadconnected', () => this.checkGamepad());
        window.addEventListener('gamepaddisconnected', () => this.checkGamepad());
    }

    checkGamepad() {
        const gamepads = navigator.getGamepads();
        for (let i = 0; i < gamepads.length; i++) {
            if (gamepads[i]) {
                this.gamepadIndex = i;
                return;
            }
        }
        this.gamepadIndex = -1;
    }

    getGamepad() {
        if (this.gamepadIndex >= 0) {
            const gamepads = navigator.getGamepads();
            return gamepads[this.gamepadIndex];
        }
        return null;
    }

    getInput() {
        const gamepad = this.getGamepad();
        const input = {
            accelerate: false,
            brake: false,
            left: false,
            right: false,
            drift: false,
            useItem: false
        };

        if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) input.accelerate = true;
        if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) input.brake = true;
        if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) input.left = true;
        if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) input.right = true;
        if (this.keys.has('Space') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyZ')) input.drift = true;
        if (this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyX') || this.keys.has('KeyE')) input.useItem = true;

        if (gamepad) {
            const stickX = gamepad.axes[0] || 0;
            const stickY = gamepad.axes[1] || 0;
            const deadzone = 0.15;

            if (stickY < -deadzone) input.accelerate = true;
            if (stickY > deadzone) input.brake = true;
            if (stickX < -deadzone) input.left = true;
            if (stickX > deadzone) input.right = true;

            if (gamepad.buttons[7]?.pressed) input.drift = true;
            if (gamepad.buttons[5]?.pressed) input.drift = true;
            if (gamepad.buttons[0]?.pressed) input.useItem = true;
            if (gamepad.buttons[2]?.pressed) input.useItem = true;

            const triggerLeft = gamepad.buttons[6]?.value || 0;
            const triggerRight = gamepad.buttons[7]?.value || 0;
            if (triggerLeft > 0.5) input.brake = true;
            if (triggerRight > 0.5) input.accelerate = true;
        }

        if (this.mouse.down) {
            const canvas = document.getElementById('gameCanvas');
            if (canvas) {
                const rect = canvas.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                const dx = this.mouse.x - centerX;
                const dy = this.mouse.y - centerY;

                if (dy < -30) input.accelerate = true;
                if (dy > 30) input.brake = true;
                if (dx < -30) input.left = true;
                if (dx > 30) input.right = true;
            }
        }

        return input;
    }

    isKeyPressed(code) {
        return this.keys.has(code);
    }

    consumeKey(code) {
        if (this.keys.has(code)) {
            this.keys.delete(code);
            return true;
        }
        return false;
    }

    consumeRestart() {
        return this.consumeKey('KeyR');
    }
}

export const inputManager = new InputManager();