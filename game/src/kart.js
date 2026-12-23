import { TRACK_WIDTH_ROAD, getDistanceToCenterline, getTrackAngle, getTrackNormal, getTrackSegmentProgress } from './track.js';

export const KART_COLORS = [
    '#ff3366', '#33ff66', '#3366ff', '#ffff33',
    '#ff33ff', '#33ffff', '#ff9933', '#9933ff'
];

export const KART_NAMES = [
    'Neon Phantom', 'Volt Racer', 'Cyber Dart', 'Plasma Bolt',
    'Arc Surge', 'Quantum Zip', 'Laser Drift', 'Void Runner'
];

export class Kart {
    constructor(index, isPlayer = false) {
        this.index = index;
        this.isPlayer = isPlayer;
        this.color = KART_COLORS[index % KART_COLORS.length];
        this.name = KART_NAMES[index % KART_NAMES.length];
        this.x = 0;
        this.y = 0;
        this.angle = 0;
        this.vx = 0;
        this.vy = 0;
        this.speed = 0;
        this.maxSpeed = 320;
        this.acceleration = 480;
        this.turnSpeed = 3.2;
        this.driftTurnSpeed = 5.5;
        this.grip = 0.98;
        this.driftGrip = 0.85;
        this.boostPower = 0;
        this.boostTimer = 0;
        this.driftCharge = 0;
        this.driftDirection = 0;
        this.isDrifting = false;
        this.driftTimeout = 0;
        this.item = null;
        this.lap = 0;
        this.progress = 0;
        this.lastProgress = 0;
        this.checkpointCrossed = false;
        this.finished = false;
        this.finishTime = 0;
        this.position = 1;
        this.hitStun = 0;
        this.spinOut = 0;
        this.invulnerable = 0;
        this.wobble = 0;
        this.smokeParticles = [];
        this.boostParticles = [];
    }

    reset(x, y, angle) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.vx = 0;
        this.vy = 0;
        this.speed = 0;
        this.boostPower = 0;
        this.boostTimer = 0;
        this.driftCharge = 0;
        this.driftDirection = 0;
        this.isDrifting = false;
        this.driftTimeout = 0;
        this.item = null;
        this.lap = 0;
        this.progress = 0;
        this.lastProgress = 0;
        this.checkpointCrossed = false;
        this.finished = false;
        this.finishTime = 0;
        this.position = 1;
        this.hitStun = 0;
        this.spinOut = 0;
        this.invulnerable = 0;
        this.wobble = 0;
        this.smokeParticles = [];
        this.boostParticles = [];
    }

    update(dt, input, karts, trackBounds) {
        if (this.finished) return;

        this.hitStun = Math.max(0, this.hitStun - dt);
        this.spinOut = Math.max(0, this.spinOut - dt);
        this.invulnerable = Math.max(0, this.invulnerable - dt);

        const accel = input.accelerate ? 1 : 0;
        const brake = input.brake ? 1 : 0;
        const left = input.left ? 1 : 0;
        const right = input.right ? 1 : 0;
        const drift = input.drift;

        const currentMaxSpeed = this.maxSpeed + this.boostPower;
        const currentAccel = this.acceleration * (this.boostTimer > 0 ? 1.5 : 1);
        const currentTurnSpeed = this.isDrifting ? this.driftTurnSpeed : this.turnSpeed;
        const currentGrip = this.isDrifting ? this.driftGrip : this.grip;

        if (this.spinOut > 0) {
            this.angle += (Math.random() - 0.5) * 10 * dt;
            this.speed *= 0.95;
        } else {
            if (accel > 0) {
                this.speed = Math.min(this.speed + currentAccel * dt, currentMaxSpeed);
            } else if (brake > 0) {
                this.speed = Math.max(this.speed - this.acceleration * 1.5 * dt, -currentMaxSpeed * 0.3);
            } else {
                this.speed *= Math.pow(currentGrip, dt * 60);
            }

            if (Math.abs(this.speed) > 10) {
                let turnInput = right - left;
                if (this.speed < 0) turnInput *= -1;

                if (drift && Math.abs(this.speed) > 60 && (left || right)) {
                    if (!this.isDrifting) {
                        this.isDrifting = true;
                        this.driftDirection = turnInput;
                        this.driftCharge = 0;
                        this.driftTimeout = 0;
                    } else if (Math.sign(turnInput) === this.driftDirection || turnInput === 0) {
                        this.driftCharge = Math.min(this.driftCharge + dt * 2.5, 1);
                        this.driftTimeout = 0.25;
                        this.createSkidMarks();
                    } else {
                        this.isDrifting = false;
                        this.driftTimeout = 0;
                    }
                } else {
                    this.driftTimeout = Math.max(0, this.driftTimeout - dt);
                    if (this.driftTimeout <= 0 && this.isDrifting) {
                        this.releaseDrift();
                    }
                }

                if (this.isDrifting) {
                    this.angle += turnInput * currentTurnSpeed * dt * 1.3;
                    this.wobble = Math.sin(Date.now() * 0.01) * 0.15;
                } else {
                    this.angle += turnInput * currentTurnSpeed * dt;
                    this.wobble *= 0.9;
                }
            }
        }

        this.vx = Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        this.handleTrackCollision();
        this.updateProgress();
        this.updateParticles(dt);

        if (this.boostTimer > 0) {
            this.boostTimer -= dt;
            if (this.boostTimer <= 0) {
                this.boostPower = 0;
            }
        }

        if (input.useItem && this.item) {
            this.useItem(karts);
        }
    }

    releaseDrift() {
        if (this.driftCharge > 0.4) {
            const boostLevel = this.driftCharge;
            this.boostPower = 200 * boostLevel;
            this.boostTimer = 1.8 + boostLevel * 1.8;
            this.createBoostParticles();
            this.isDrifting = false;
            this.driftCharge = 0;
            this.driftDirection = 0;
            return true;
        }
        this.isDrifting = false;
        this.driftCharge = 0;
        this.driftDirection = 0;
        return false;
    }

    handleTrackCollision() {
        const dist = getDistanceToCenterline(this.x, this.y);
        if (dist > TRACK_WIDTH_ROAD) {
            const pushAngle = getTrackNormal(this.x, this.y);
            const pushForce = (dist - TRACK_WIDTH_ROAD) * 0.8;
            this.vx += Math.cos(pushAngle) * pushForce;
            this.vy += Math.sin(pushAngle) * pushForce;
            this.speed *= 0.92;
            this.createSmokeParticles(2);
        }
    }

    updateProgress() {
        this.lastProgress = this.progress;
        this.progress = getTrackSegmentProgress(this.x, this.y);

        if (this.lastProgress > 0.95 && this.progress < 0.05) {
            if (this.checkpointCrossed) {
                this.lap++;
                this.checkpointCrossed = false;
            }
        } else if (this.progress > 0.5) {
            this.checkpointCrossed = true;
        }
    }

    updateParticles(dt) {
        this.smokeParticles = this.smokeParticles.filter(p => {
            p.life -= dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.alpha = p.life / p.maxLife;
            p.size += dt * 8;
            return p.life > 0;
        });

        this.boostParticles = this.boostParticles.filter(p => {
            p.life -= dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.alpha = p.life / p.maxLife;
            p.angle += p.spin * dt;
            return p.life > 0;
        });
    }

    createSmokeParticles(count) {
        for (let i = 0; i < count; i++) {
            const angle = this.angle + Math.PI + (Math.random() - 0.5) * 0.8;
            const speed = 50 + Math.random() * 50;
            this.smokeParticles.push({
                x: this.x + Math.cos(angle) * 20,
                y: this.y + Math.sin(angle) * 20,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.5 + Math.random() * 0.3,
                maxLife: 0.5 + Math.random() * 0.3,
                size: 4 + Math.random() * 4,
                alpha: 0.6,
                color: this.isPlayer ? '#8888aa' : '#666688'
            });
        }
    }

    createBoostParticles() {
        for (let i = 0; i < 15; i++) {
            const angle = this.angle + Math.PI + (Math.random() - 0.5) * 0.6;
            const speed = 100 + Math.random() * 150;
            this.boostParticles.push({
                x: this.x + Math.cos(angle) * 25,
                y: this.y + Math.sin(angle) * 25,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.4 + Math.random() * 0.3,
                maxLife: 0.4 + Math.random() * 0.3,
                size: 3 + Math.random() * 3,
                alpha: 1,
                color: `hsl(${180 + Math.random() * 60}, 100%, 60%)`,
                spin: (Math.random() - 0.5) * 20,
                angle: Math.random() * Math.PI * 2
            });
        }
    }

    useItem(karts) {
        if (!this.item) return;
        const itemType = this.item;
        this.item = null;
        document.dispatchEvent(new CustomEvent('itemUsed', { detail: { kart: this, type: itemType } }));

        switch (itemType) {
            case 'boost':
                this.boostPower = 220;
                this.boostTimer = 3;
                this.createBoostParticles();
                break;
            case 'banana':
                this.dropBanana(karts);
                break;
            case 'shell':
                this.fireShell(karts);
                break;
        }
    }

    dropBanana(karts) {
        const banana = {
            x: this.x + Math.cos(this.angle + Math.PI) * 30,
            y: this.y + Math.sin(this.angle + Math.PI) * 30,
            angle: this.angle,
            owner: this.index,
            life: 30,
            type: 'banana'
        };
        document.dispatchEvent(new CustomEvent('bananaDropped', { detail: banana }));
    }

    fireShell(karts) {
        let target = null;
        let bestProgress = -1;
        for (const kart of karts) {
            if (kart.index !== this.index && !kart.finished) {
                if (kart.progress > this.progress && kart.progress > bestProgress) {
                    bestProgress = kart.progress;
                    target = kart;
                }
            }
        }
        if (!target) {
            for (const kart of karts) {
                if (kart.index !== this.index && !kart.finished && kart.progress > bestProgress) {
                    bestProgress = kart.progress;
                    target = kart;
                }
            }
        }

        const shell = {
            x: this.x,
            y: this.y,
            angle: this.angle,
            target: target ? target.index : -1,
            owner: this.index,
            speed: 500,
            life: 8,
            type: 'shell'
        };
        document.dispatchEvent(new CustomEvent('shellFired', { detail: shell }));
    }

    hitByItem(type, fromKart) {
        if (this.invulnerable > 0) return false;
        this.invulnerable = 1.5;
        switch (type) {
            case 'banana':
                this.spinOut = 1.2;
                this.speed *= 0.3;
                this.createSmokeParticles(8);
                break;
            case 'shell':
                this.spinOut = 2;
                this.speed = -100;
                this.createSmokeParticles(15);
                break;
        }
        this.hitStun = 0.5;
        return true;
    }

    getDrawAngle() {
        return this.angle + this.wobble;
    }
}