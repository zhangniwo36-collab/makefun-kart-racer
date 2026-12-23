import { getTrackAngle, getPositionOnTrack, getDistanceToCenterline, TRACK_WIDTH_ROAD } from './track.js';

export class AIController {
    constructor(kart, difficulty = 1) {
        this.kart = kart;
        this.difficulty = difficulty;
        this.targetProgress = 0;
        this.reactionDelay = 0.1 + (1 - difficulty) * 0.2;
        this.reactionTimer = 0;
        this.stuckTimer = 0;
        this.lastPos = { x: 0, y: 0 };
        this.personality = {
            aggression: 0.5 + Math.random() * 0.5,
            driftTendency: 0.3 + Math.random() * 0.4,
            itemUsage: 0.4 + Math.random() * 0.3,
            mistakeRate: (1 - difficulty) * 0.15
        };
        this.currentInput = {
            accelerate: false,
            brake: false,
            left: false,
            right: false,
            drift: false,
            useItem: false
        };
    }

    update(dt, karts, playerKart) {
        this.reactionTimer += dt;
        if (this.reactionTimer < this.reactionDelay) return;

        this.reactionTimer = 0;

        const aheadProgress = (this.kart.progress + 0.02) % 1;
        const targetPoint = getPositionOnTrack(aheadProgress);
        const trackAngle = getTrackAngle(aheadProgress);

        const dx = targetPoint.x - this.kart.x;
        const dy = targetPoint.y - this.kart.y;
        const targetAngle = Math.atan2(dy, dx);

        let angleDiff = targetAngle - this.kart.angle;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

        const distToCenter = getDistanceToCenterline(this.kart.x, this.kart.y);
        const offTrack = distToCenter > TRACK_WIDTH_ROAD * 0.7;

        this.currentInput.accelerate = true;
        this.currentInput.brake = false;
        this.currentInput.left = false;
        this.currentInput.right = false;
        this.currentInput.drift = false;

        const speedFactor = this.kart.speed / this.kart.maxSpeed;

        if (offTrack) {
            const pushAngle = trackAngle + Math.PI / 2;
            const toCenter = Math.atan2(-dx, -dy);
            let correctDiff = toCenter - this.kart.angle;
            while (correctDiff > Math.PI) correctDiff -= Math.PI * 2;
            while (correctDiff < -Math.PI) correctDiff += Math.PI * 2;

            if (correctDiff > 0) this.currentInput.left = true;
            else this.currentInput.right = true;
            this.currentInput.accelerate = this.kart.speed < this.kart.maxSpeed * 0.5;
        } else {
            const turnThreshold = 0.3 + speedFactor * 0.4;

            if (angleDiff > turnThreshold) {
                this.currentInput.right = true;
                if (Math.abs(angleDiff) > 0.8 && speedFactor > 0.6 && this.personality.driftTendency > 0.5) {
                    this.currentInput.drift = true;
                }
            } else if (angleDiff < -turnThreshold) {
                this.currentInput.left = true;
                if (Math.abs(angleDiff) > 0.8 && speedFactor > 0.6 && this.personality.driftTendency > 0.5) {
                    this.currentInput.drift = true;
                }
            }

            if (speedFactor > 0.95 && Math.abs(angleDiff) > 0.5) {
                this.currentInput.brake = true;
                this.currentInput.accelerate = false;
            }
        }

        this.handleObstacles(karts, dt);
        this.handleItems(karts, playerKart);
        this.checkStuck(dt);
        this.addMistakes();
    }

    handleObstacles(karts, dt) {
        const lookAhead = 80 + this.kart.speed * 0.2;
        const checkX = this.kart.x + Math.cos(this.kart.angle) * lookAhead;
        const checkY = this.kart.y + Math.sin(this.kart.angle) * lookAhead;

        for (const other of karts) {
            if (other === this.kart || other.finished) continue;
            const dx = other.x - checkX;
            const dy = other.y - checkY;
            const dist = Math.hypot(dx, dy);
            if (dist < 60) {
                const avoidAngle = Math.atan2(dy, dx);
                let diff = avoidAngle - this.kart.angle;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;

                if (Math.abs(diff) < Math.PI / 2) {
                    if (diff > 0) this.currentInput.left = true;
                    else this.currentInput.right = true;

                    if (this.personality.aggression > 0.7 && this.kart.speed > other.speed) {
                        this.currentInput.accelerate = true;
                        this.currentInput.brake = false;
                    } else {
                        this.currentInput.brake = true;
                        this.currentInput.accelerate = false;
                    }
                }
            }
        }
    }

    handleItems(karts, playerKart) {
        if (!this.kart.item) return;

        const itemType = this.kart.item;
        const position = this.kart.position;
        const useThreshold = this.personality.itemUsage;

        if (itemType === 'boost') {
            if (this.kart.boostTimer <= 0 && (position > 3 || this.kart.speed < this.kart.maxSpeed * 0.7)) {
                if (Math.random() < useThreshold * 0.02) {
                    this.currentInput.useItem = true;
                }
            }
        } else if (itemType === 'banana') {
            const someoneBehind = karts.some(k => k !== this.kart && !k.finished && k.progress < this.kart.progress && (this.kart.progress - k.progress) < 0.05);
            if (someoneBehind && Math.random() < useThreshold * 0.015) {
                this.currentInput.useItem = true;
            }
        } else if (itemType === 'shell') {
            const someoneAhead = karts.some(k => k !== this.kart && !k.finished && k.progress > this.kart.progress && (k.progress - this.kart.progress) < 0.15);
            if (someoneAhead && Math.random() < useThreshold * 0.01) {
                this.currentInput.useItem = true;
            }
        }
    }

    checkStuck(dt) {
        const moved = Math.hypot(this.kart.x - this.lastPos.x, this.kart.y - this.lastPos.y);
        this.lastPos.x = this.kart.x;
        this.lastPos.y = this.kart.y;

        if (moved < 5 * dt) {
            this.stuckTimer += dt;
            if (this.stuckTimer > 2) {
                this.currentInput.brake = true;
                this.currentInput.accelerate = false;
                this.currentInput.left = Math.random() > 0.5;
                this.currentInput.right = !this.currentInput.left;
                this.currentInput.drift = true;
            }
        } else {
            this.stuckTimer = 0;
        }
    }

    addMistakes() {
        if (Math.random() < this.personality.mistakeRate * 0.01) {
            this.currentInput.left = !this.currentInput.left;
            this.currentInput.right = !this.currentInput.right;
        }
        if (Math.random() < this.personality.mistakeRate * 0.005) {
            this.currentInput.accelerate = false;
            this.currentInput.brake = true;
        }
    }

    getInput() {
        const input = { ...this.currentInput };
        this.currentInput.useItem = false;
        return input;
    }
}

export function createAIControllers(karts) {
    return karts.map((kart, i) => {
        if (kart.isPlayer) return null;
        const difficulty = 0.6 + (i / karts.length) * 0.35 + Math.random() * 0.1;
        return new AIController(kart, Math.min(1, difficulty));
    }).filter(c => c !== null);
}