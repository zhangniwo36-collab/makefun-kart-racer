import { ITEM_BOX_POSITIONS } from './track.js';

export const ITEM_TYPES = ['boost', 'banana', 'shell'];
export const ITEM_WEIGHTS = {
    boost: 0.4,
    banana: 0.35,
    shell: 0.25
};

export class ItemBox {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.active = true;
        this.respawnTimer = 0;
        this.bobOffset = Math.random() * Math.PI * 2;
        this.rotation = 0;
        this.glowPhase = Math.random() * Math.PI * 2;
    }

    update(dt) {
        this.rotation += dt * 2;
        this.bobOffset += dt * 3;
        this.glowPhase += dt * 4;

        if (!this.active) {
            this.respawnTimer -= dt;
            if (this.respawnTimer <= 0) {
                this.active = true;
            }
        }
    }

    checkCollision(kart) {
        if (!this.active) return false;
        const dx = kart.x - this.x;
        const dy = kart.y - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 35 && !kart.item) {
            this.active = false;
            this.respawnTimer = 8 + Math.random() * 4;
            kart.item = this.getRandomItem(kart);
            document.dispatchEvent(new CustomEvent('itemPickup', { detail: { kart, item: kart.item } }));
            return true;
        }
        return false;
    }

    getRandomItem(kart) {
        const position = kart.position;
        let weights = { ...ITEM_WEIGHTS };

        if (position >= 6) {
            weights.boost = 0.5;
            weights.shell = 0.35;
            weights.banana = 0.15;
        } else if (position <= 2) {
            weights.boost = 0.25;
            weights.banana = 0.5;
            weights.shell = 0.25;
        }

        const rand = Math.random();
        let cumulative = 0;
        for (const [type, weight] of Object.entries(weights)) {
            cumulative += weight;
            if (rand < cumulative) return type;
        }
        return 'boost';
    }

    draw(ctx) {
        if (!this.active) return;

        const bob = Math.sin(this.bobOffset) * 6;
        const glow = Math.sin(this.glowPhase) * 0.3 + 0.7;

        ctx.save();
        ctx.translate(this.x, this.y + bob);
        ctx.rotate(this.rotation);

        const size = 28;
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
        gradient.addColorStop(0, `rgba(0, 255, 255, ${0.4 * glow})`);
        gradient.addColorStop(0.5, `rgba(255, 0, 255, ${0.3 * glow})`);
        gradient.addColorStop(1, `rgba(255, 255, 0, 0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(-size, -size, size * 2, size * 2);

        ctx.strokeStyle = `rgba(0, 255, 255, ${0.8 * glow})`;
        ctx.lineWidth = 3;
        ctx.strokeRect(-size + 2, -size + 2, (size - 2) * 2, (size - 2) * 2);

        ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * glow})`;
        ctx.font = 'bold 16px Orbitron, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, 2);

        ctx.restore();
    }
}

export class Banana {
    constructor(data) {
        this.x = data.x;
        this.y = data.y;
        this.angle = data.angle;
        this.owner = data.owner;
        this.life = data.life;
        this.bobPhase = Math.random() * Math.PI * 2;
        this.scale = 0;
    }

    update(dt) {
        this.life -= dt;
        this.bobPhase += dt * 4;
        this.scale = Math.min(1, this.scale + dt * 8);
        return this.life > 0;
    }

    checkCollision(kart) {
        if (kart.index === this.owner && this.life > 28) return false;
        const dx = kart.x - this.x;
        const dy = kart.y - this.y;
        return Math.hypot(dx, dy) < 28;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.scale(this.scale, this.scale);

        const bob = Math.sin(this.bobPhase) * 3;

        ctx.fillStyle = '#ffcc00';
        ctx.beginPath();
        ctx.ellipse(0, bob, 14, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#e6b800';
        ctx.beginPath();
        ctx.ellipse(0, bob, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ccaa00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, bob);
        ctx.quadraticCurveTo(0, bob - 12, 10, bob);
        ctx.stroke();

        ctx.restore();
    }
}

export class Shell {
    constructor(data) {
        this.x = data.x;
        this.y = data.y;
        this.angle = data.angle;
        this.target = data.target;
        this.owner = data.owner;
        this.speed = data.speed;
        this.life = data.life;
        this.rotation = 0;
        this.trail = [];
        this.lockedOn = false;
    }

    update(dt, karts) {
        this.life -= dt;
        this.rotation += dt * 15;

        this.trail.unshift({ x: this.x, y: this.y, life: 0.3 });
        this.trail = this.trail.filter(p => {
            p.life -= dt;
            return p.life > 0;
        });

        let targetKart = null;
        if (this.target >= 0) {
            targetKart = karts.find(k => k.index === this.target);
        }

        if (targetKart && !targetKart.finished) {
            const dx = targetKart.x - this.x;
            const dy = targetKart.y - this.y;
            const targetAngle = Math.atan2(dy, dx);
            const angleDiff = this.normalizeAngle(targetAngle - this.angle);
            const turnRate = 5;
            if (Math.abs(angleDiff) < turnRate * dt) {
                this.angle = targetAngle;
            } else {
                this.angle += Math.sign(angleDiff) * turnRate * dt;
            }
            this.lockedOn = true;
        } else {
            this.lockedOn = false;
        }

        this.x += Math.cos(this.angle) * this.speed * dt;
        this.y += Math.sin(this.angle) * this.speed * dt;

        return this.life > 0;
    }

    checkCollision(kart) {
        if (kart.index === this.owner) return false;
        const dx = kart.x - this.x;
        const dy = kart.y - this.y;
        return Math.hypot(dx, dy) < 30;
    }

    draw(ctx) {
        ctx.save();

        for (const p of this.trail) {
            const alpha = p.life / 0.3;
            ctx.fillStyle = `rgba(255, 100, 255, ${alpha * 0.6})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 8 * alpha, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        const glow = this.lockedOn ? (Math.sin(Date.now() * 0.02) * 0.3 + 0.7) : 0.5;

        ctx.shadowColor = '#ff00ff';
        ctx.shadowBlur = 15 * glow;

        ctx.fillStyle = '#ff00cc';
        ctx.beginPath();
        ctx.moveTo(-12, -10);
        ctx.lineTo(12, 0);
        ctx.lineTo(-12, 10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-2, 0, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#00ffff';
        ctx.beginPath();
        ctx.arc(-2, 0, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    normalizeAngle(angle) {
        while (angle > Math.PI) angle -= Math.PI * 2;
        while (angle < -Math.PI) angle += Math.PI * 2;
        return angle;
    }
}

export class ItemPickupEffect {
    constructor(kart, itemType) {
        this.kart = kart;
        this.itemType = itemType;
        this.timer = 1;
        this.yOffset = 0;
        this.scale = 0;
    }

    update(dt) {
        this.timer -= dt;
        this.yOffset -= dt * 40;
        this.scale = Math.min(1, this.scale + dt * 6);
        return this.timer > 0;
    }

    draw(ctx) {
        if (!this.kart) return;
        ctx.save();
        ctx.translate(this.kart.x, this.kart.y - 50 + this.yOffset);
        ctx.scale(this.scale, this.scale);

        const icons = { boost: '⚡', banana: '🍌', shell: '💎' };
        const colors = { boost: '#00ffff', banana: '#ffcc00', shell: '#ff00ff' };

        ctx.font = '48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.filter = 'dropShadow(0 0 10px ' + colors[this.itemType] + ')';
        ctx.fillText(icons[this.itemType], 0, 0);

        ctx.restore();
    }
}

export function createItemBoxes() {
    return ITEM_BOX_POSITIONS.map(pos => new ItemBox(pos.x, pos.y));
}