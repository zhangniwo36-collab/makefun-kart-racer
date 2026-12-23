import { TRACK_CENTERLINE, TRACK_WIDTH_ROAD, TRACK_WIDTH_GRASS, FINISH_LINE, TRACK_BOUNDS, createTrackPattern, createGrassPattern } from './track.js';

export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.trackPattern = null;
        this.grassPattern = null;
        this.minimapCanvas = document.createElement('canvas');
        this.minimapCanvas.width = 180;
        this.minimapCanvas.height = 120;
        this.minimapCtx = this.minimapCanvas.getContext('2d');
        this.camera = { x: 0, y: 0, zoom: 1 };
        this.shake = { x: 0, y: 0, intensity: 0, time: 0 };
        this.boostFlash = false;
        this.boostFlashTime = 0;
    }

    resize(width, height) {
        this.canvas.width = width;
        this.canvas.height = height;
    }

    setCamera(kart) {
        const targetX = kart.x - this.canvas.width / 2;
        const targetY = kart.y - this.canvas.height / 2;
        this.camera.x += (targetX - this.camera.x) * 0.1;
        this.camera.y += (targetY - this.camera.y) * 0.1;
    }

    addShake(intensity, duration = 0.3) {
        this.shake.intensity = intensity;
        this.shake.time = duration;
    }

    triggerBoostFlash() {
        this.boostFlash = true;
        this.boostFlashTime = 0.3;
    }

    updateShake(dt) {
        if (this.shake.time > 0) {
            this.shake.time -= dt;
            this.shake.x = (Math.random() - 0.5) * this.shake.intensity;
            this.shake.y = (Math.random() - 0.5) * this.shake.intensity;
        } else {
            this.shake.x = 0;
            this.shake.y = 0;
        }

        if (this.boostFlashTime > 0) {
            this.boostFlashTime -= dt;
            if (this.boostFlashTime <= 0) this.boostFlash = false;
        }
    }

    initPatterns() {
        if (!this.trackPattern) {
            this.trackPattern = createTrackPattern(this.ctx);
            this.grassPattern = createGrassPattern(this.ctx);
        }
    }

    render(karts, itemBoxes, bananas, shells, playerKart, gameState, countdown, lapCount) {
        this.initPatterns();

        const ctx = this.ctx;
        ctx.save();
        ctx.translate(-this.camera.x + this.shake.x, -this.camera.y + this.shake.y);

        this.drawBackground(ctx);
        this.drawTrack(ctx);
        this.drawFinishLine(ctx);
        this.drawItemBoxes(ctx, itemBoxes);
        this.drawBananas(ctx, bananas);
        this.drawShells(ctx, shells);
        this.drawKarts(ctx, karts, playerKart);
        this.drawParticles(ctx, karts);

        ctx.restore();

        this.drawMinimap(karts, playerKart);

        if (this.boostFlash) {
            this.drawBoostFlash();
        }
    }

    drawBackground(ctx) {
        ctx.fillStyle = '#050515';
        ctx.fillRect(TRACK_BOUNDS.minX, TRACK_BOUNDS.minY,
            TRACK_BOUNDS.maxX - TRACK_BOUNDS.minX, TRACK_BOUNDS.maxY - TRACK_BOUNDS.minY);
    }

    drawTrack(ctx) {
        ctx.fillStyle = this.grassPattern;
        ctx.beginPath();
        this.drawTrackPath(ctx, TRACK_WIDTH_GRASS);
        ctx.fill();

        ctx.fillStyle = this.trackPattern;
        ctx.beginPath();
        this.drawTrackPath(ctx, TRACK_WIDTH_ROAD);
        ctx.fill();

        ctx.strokeStyle = '#00ffff';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        this.drawTrackPath(ctx, TRACK_WIDTH_ROAD);
        ctx.stroke();
        ctx.beginPath();
        this.drawTrackPath(ctx, -TRACK_WIDTH_ROAD);
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.strokeStyle = '#ff00ff';
        ctx.lineWidth = 2;
        ctx.setLineDash([20, 20]);
        ctx.beginPath();
        this.drawTrackPath(ctx, 0);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    drawTrackPath(ctx, offset) {
        const points = TRACK_CENTERLINE;
        if (points.length < 2) return;

        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            const p1 = points[i - 1];
            const p2 = points[i];
            const cx = (p1.x + p2.x) / 2;
            const cy = (p1.y + p2.y) / 2;
            ctx.quadraticCurveTo(p1.x, p1.y, cx, cy);
        }
        const last = points[points.length - 1];
        const first = points[0];
        const cx = (last.x + first.x) / 2;
        const cy = (last.y + first.y) / 2;
        ctx.quadraticCurveTo(last.x, last.y, cx, cy);
        ctx.quadraticCurveTo(first.x, first.y, first.x, first.y);
    }

    drawFinishLine(ctx) {
        ctx.save();
        ctx.translate(FINISH_LINE.x, FINISH_LINE.y);
        ctx.rotate(FINISH_LINE.angle);

        const width = FINISH_LINE.width;
        const stripeWidth = 12;
        for (let i = -width / 2; i < width / 2; i += stripeWidth * 2) {
            const alpha = 0.5 + Math.sin(Date.now() * 0.005 + i) * 0.3;
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.fillRect(i, -4, stripeWidth, 8);
        }

        ctx.fillStyle = '#00ffff';
        ctx.font = 'bold 14px "Orbitron", "Segoe UI", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('FINISH', 0, -width / 2 - 10);

        ctx.restore();
    }

    drawItemBoxes(ctx, itemBoxes) {
        for (const box of itemBoxes) {
            box.draw(ctx);
        }
    }

    drawBananas(ctx, bananas) {
        for (const banana of bananas) {
            banana.draw(ctx);
        }
    }

    drawShells(ctx, shells) {
        for (const shell of shells) {
            shell.draw(ctx);
        }
    }

    drawKarts(ctx, karts, playerKart) {
        const sortedKarts = [...karts].sort((a, b) => a.y - b.y);

        for (const kart of sortedKarts) {
            ctx.save();
            ctx.translate(kart.x, kart.y);
            ctx.rotate(kart.getDrawAngle());

            const isPlayer = kart.isPlayer;
            const invuln = kart.invulnerable > 0 && Math.floor(kart.invulnerable * 10) % 2 === 0;

            if (kart.boostTimer > 0) {
                ctx.shadowColor = '#00ffff';
                ctx.shadowBlur = 20;
            }

            if (invuln) ctx.globalAlpha = 0.5;

            this.drawKartBody(ctx, kart, isPlayer);

            if (kart.isDrifting) {
                this.drawDriftEffect(ctx, kart);
            }

            if (isPlayer) {
                this.drawPlayerIndicator(ctx);
            }

            ctx.restore();
        }
    }

    drawKartBody(ctx, kart, isPlayer) {
        const bodyGradient = ctx.createLinearGradient(-20, -12, 20, 12);
        bodyGradient.addColorStop(0, this.lightenColor(kart.color, 40));
        bodyGradient.addColorStop(0.5, kart.color);
        bodyGradient.addColorStop(1, this.darkenColor(kart.color, 30));

        ctx.fillStyle = bodyGradient;
        ctx.beginPath();
        ctx.roundRect(-20, -12, 40, 24, 8);
        ctx.fill();

        ctx.strokeStyle = this.lightenColor(kart.color, 60);
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = 'rgba(0, 50, 80, 0.8)';
        ctx.beginPath();
        ctx.roundRect(-12, -8, 24, 16, 4);
        ctx.fill();

        ctx.fillStyle = 'rgba(0, 200, 255, 0.6)';
        ctx.beginPath();
        ctx.roundRect(-10, -6, 20, 12, 3);
        ctx.fill();

        if (isPlayer) {
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        ctx.fillStyle = '#222';
        const wheels = [[-18, -14], [18, -14], [-18, 14], [18, 14]];
        for (const [wx, wy] of wheels) {
            ctx.beginPath();
            ctx.ellipse(wx, wy, 8, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#444';
            ctx.beginPath();
            ctx.ellipse(wx, wy, 4, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#222';
        }

        if (kart.item) {
            const icons = { boost: '⚡', banana: '🍌', shell: '💎' };
            const colors = { boost: '#00ffff', banana: '#ffcc00', shell: '#ff00ff' };
            ctx.font = '20px Arial';
            ctx.textAlign = 'center';
            ctx.fillStyle = colors[kart.item];
            ctx.filter = 'dropShadow(0 0 5px ' + colors[kart.item] + ')';
            ctx.fillText(icons[kart.item], 0, -28);
            ctx.filter = 'none';
        }
    }

    drawDriftEffect(ctx, kart) {
        const charge = kart.driftCharge;
        const side = kart.driftDirection > 0 ? 1 : -1;

        ctx.globalAlpha = 0.6 + charge * 0.4;
        const grad = ctx.createLinearGradient(side * 20, -10, side * 35, 10);
        grad.addColorStop(0, '#ff4444');
        grad.addColorStop(0.5, '#ffaa00');
        grad.addColorStop(1, '#00ff88');
        ctx.fillStyle = grad;

        for (let i = 0; i < 3; i++) {
            const offset = (Math.random() - 0.5) * 4;
            ctx.beginPath();
            ctx.ellipse(side * (22 + i * 6), offset, 6 - i * 1.5, 3 - i * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    drawPlayerIndicator(ctx) {
        ctx.strokeStyle = '#00ffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -30, 18 + Math.sin(Date.now() * 0.01) * 3, 0, Math.PI * 2);
        ctx.stroke();
    }

    drawParticles(ctx, karts) {
        for (const kart of karts) {
            for (const p of kart.smokeParticles) {
                ctx.globalAlpha = p.alpha;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
            for (const p of kart.boostParticles) {
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle);
                ctx.globalAlpha = p.alpha;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.moveTo(-p.size, 0);
                ctx.lineTo(p.size, -p.size / 2);
                ctx.lineTo(p.size, p.size / 2);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }
        }
        ctx.globalAlpha = 1;
    }

    drawBoostFlash() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const alpha = this.boostFlashTime / 0.3;
        const grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h));
        grad.addColorStop(0, `rgba(0, 255, 255, ${0.25 * alpha})`);
        grad.addColorStop(0.5, `rgba(255, 0, 255, ${0.15 * alpha})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
    }

    drawMinimap(karts, playerKart) {
        const ctx = this.minimapCtx;
        const width = this.minimapCanvas.width;
        const height = this.minimapCanvas.height;

        const trackMinX = TRACK_BOUNDS.minX;
        const trackMaxX = TRACK_BOUNDS.maxX;
        const trackMinY = TRACK_BOUNDS.minY;
        const trackMaxY = TRACK_BOUNDS.maxY;
        const trackW = trackMaxX - trackMinX;
        const trackH = trackMaxY - trackMinY;
        const scale = Math.min(width / trackW, height / trackH) * 0.9;
        const offsetX = (width - trackW * scale) / 2;
        const offsetY = (height - trackH * scale) / 2;

        ctx.fillStyle = 'rgba(0, 0, 20, 0.9)';
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = '#004488';
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        this.drawTrackPathMinimap(ctx, scale, offsetX, offsetY, trackMinX, trackMinY);
        ctx.stroke();

        ctx.strokeStyle = '#0088ff';
        ctx.lineWidth = 1 * scale;
        ctx.setLineDash([5 * scale, 5 * scale]);
        ctx.beginPath();
        this.drawTrackPathMinimapCenter(ctx, scale, offsetX, offsetY, trackMinX, trackMinY);
        ctx.stroke();
        ctx.setLineDash([]);

        for (const kart of karts) {
            if (kart.finished) continue;
            const mx = (kart.x - trackMinX) * scale + offsetX;
            const my = (kart.y - trackMinY) * scale + offsetY;

            ctx.fillStyle = kart.isPlayer ? '#00ffff' : kart.color;
            ctx.beginPath();
            ctx.arc(mx, my, kart.isPlayer ? 4 : 3, 0, Math.PI * 2);
            ctx.fill();

            if (kart.isPlayer) {
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }

        const finishMx = (FINISH_LINE.x - trackMinX) * scale + offsetX;
        const finishMy = (FINISH_LINE.y - trackMinY) * scale + offsetY;
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(finishMx - 2, finishMy - 2, 4, 4);
    }

    drawTrackPathMinimap(ctx, scale, offsetX, offsetY, minX, minY) {
        const points = TRACK_CENTERLINE;
        if (points.length < 2) return;
        ctx.moveTo((points[0].x - minX) * scale + offsetX, (points[0].y - minY) * scale + offsetY);
        for (let i = 1; i < points.length; i++) {
            const p1 = points[i - 1];
            const p2 = points[i];
            const cx = (p1.x + p2.x) / 2;
            const cy = (p1.y + p2.y) / 2;
            ctx.quadraticCurveTo(
                (p1.x - minX) * scale + offsetX,
                (p1.y - minY) * scale + offsetY,
                (cx - minX) * scale + offsetX,
                (cy - minY) * scale + offsetY
            );
        }
        const last = points[points.length - 1];
        const first = points[0];
        const cx = (last.x + first.x) / 2;
        const cy = (last.y + first.y) / 2;
        ctx.quadraticCurveTo(
            (last.x - minX) * scale + offsetX,
            (last.y - minY) * scale + offsetY,
            (cx - minX) * scale + offsetX,
            (cy - minY) * scale + offsetY
        );
        ctx.quadraticCurveTo(
            (first.x - minX) * scale + offsetX,
            (first.y - minY) * scale + offsetY,
            (first.x - minX) * scale + offsetX,
            (first.y - minY) * scale + offsetY
        );
    }

    drawTrackPathMinimapCenter(ctx, scale, offsetX, offsetY, minX, minY) {
        this.drawTrackPathMinimap(ctx, scale, offsetX, offsetY, minX, minY);
    }

    lightenColor(color, amount) {
        const num = parseInt(color.replace('#', ''), 16);
        const r = Math.min(255, (num >> 16) + amount);
        const g = Math.min(255, ((num >> 8) & 0xFF) + amount);
        const b = Math.min(255, (num & 0xFF) + amount);
        return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`;
    }

    darkenColor(color, amount) {
        const num = parseInt(color.replace('#', ''), 16);
        const r = Math.max(0, (num >> 16) - amount);
        const g = Math.max(0, ((num >> 8) & 0xFF) - amount);
        const b = Math.max(0, (num & 0xFF) - amount);
        return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`;
    }
}

export function createRenderer(canvas) {
    return new Renderer(canvas);
}