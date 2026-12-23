export const TRACK_WIDTH = 2400;
export const TRACK_HEIGHT = 1600;

export const TRACK_CENTERLINE = [
    { x: 300, y: 300 }, { x: 600, y: 300 }, { x: 900, y: 300 }, { x: 1100, y: 350 },
    { x: 1250, y: 450 }, { x: 1350, y: 600 }, { x: 1400, y: 800 }, { x: 1400, y: 1000 },
    { x: 1350, y: 1150 }, { x: 1200, y: 1250 }, { x: 1000, y: 1300 }, { x: 800, y: 1300 },
    { x: 600, y: 1250 }, { x: 450, y: 1150 }, { x: 350, y: 1000 }, { x: 350, y: 800 },
    { x: 400, y: 600 }, { x: 500, y: 450 }, { x: 650, y: 350 }
];

export const TRACK_WIDTH_ROAD = 180;
export const TRACK_WIDTH_GRASS = 240;

export const ITEM_BOX_POSITIONS = [
    { x: 750, y: 300 }, { x: 1250, y: 450 }, { x: 1400, y: 900 },
    { x: 1200, y: 1250 }, { x: 700, y: 1300 }, { x: 450, y: 900 },
    { x: 500, y: 500 }, { x: 900, y: 800 }
];

export const START_GRID = [
    { x: 400, y: 420, angle: -Math.PI / 2 },
    { x: 460, y: 420, angle: -Math.PI / 2 },
    { x: 400, y: 480, angle: -Math.PI / 2 },
    { x: 460, y: 480, angle: -Math.PI / 2 },
    { x: 400, y: 540, angle: -Math.PI / 2 },
    { x: 460, y: 540, angle: -Math.PI / 2 },
    { x: 400, y: 600, angle: -Math.PI / 2 },
    { x: 460, y: 600, angle: -Math.PI / 2 }
];

export const FINISH_LINE = { x: 350, y: 360, width: 120, angle: -Math.PI / 2 };

function getTrackBounds() {
    const minX = Math.min(...TRACK_CENTERLINE.map(p => p.x)) - TRACK_WIDTH_GRASS;
    const maxX = Math.max(...TRACK_CENTERLINE.map(p => p.x)) + TRACK_WIDTH_GRASS;
    const minY = Math.min(...TRACK_CENTERLINE.map(p => p.y)) - TRACK_WIDTH_GRASS;
    const maxY = Math.max(...TRACK_CENTERLINE.map(p => p.y)) + TRACK_WIDTH_GRASS;
    return { minX, maxX, minY, maxY };
}

export const TRACK_BOUNDS = getTrackBounds();

export function getTrackSegmentProgress(x, y) {
    let bestDist = Infinity;
    let bestSeg = 0;
    let bestT = 0;

    for (let i = 0; i < TRACK_CENTERLINE.length - 1; i++) {
        const p1 = TRACK_CENTERLINE[i];
        const p2 = TRACK_CENTERLINE[i + 1];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const lenSq = dx * dx + dy * dy;
        let t = ((x - p1.x) * dx + (y - p1.y) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const projX = p1.x + t * dx;
        const projY = p1.y + t * dy;
        const dist = Math.hypot(x - projX, y - projY);
        if (dist < bestDist) {
            bestDist = dist;
            bestSeg = i;
            bestT = t;
        }
    }

    const totalSegments = TRACK_CENTERLINE.length - 1;
    return (bestSeg + bestT) / totalSegments;
}

export function getPositionOnTrack(progress) {
    const totalSegments = TRACK_CENTERLINE.length - 1;
    const exactSeg = progress * totalSegments;
    const segIndex = Math.floor(exactSeg);
    const t = exactSeg - segIndex;
    const clampedSeg = Math.min(segIndex, totalSegments - 1);
    const p1 = TRACK_CENTERLINE[clampedSeg];
    const p2 = TRACK_CENTERLINE[Math.min(clampedSeg + 1, totalSegments)];
    return {
        x: p1.x + (p2.x - p1.x) * t,
        y: p1.y + (p2.y - p1.y) * t
    };
}

export function getTrackAngle(progress) {
    const totalSegments = TRACK_CENTERLINE.length - 1;
    const exactSeg = progress * totalSegments;
    const segIndex = Math.min(Math.floor(exactSeg), totalSegments - 1);
    const p1 = TRACK_CENTERLINE[segIndex];
    const p2 = TRACK_CENTERLINE[segIndex + 1];
    return Math.atan2(p2.y - p1.y, p2.x - p1.x);
}

export function isOnTrack(x, y) {
    return getDistanceToCenterline(x, y) < TRACK_WIDTH_ROAD;
}

export function getDistanceToCenterline(x, y) {
    let bestDist = Infinity;
    for (let i = 0; i < TRACK_CENTERLINE.length - 1; i++) {
        const p1 = TRACK_CENTERLINE[i];
        const p2 = TRACK_CENTERLINE[i + 1];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const lenSq = dx * dx + dy * dy;
        let t = ((x - p1.x) * dx + (y - p1.y) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const projX = p1.x + t * dx;
        const projY = p1.y + t * dy;
        const dist = Math.hypot(x - projX, y - projY);
        bestDist = Math.min(bestDist, dist);
    }
    return bestDist;
}

export function getTrackNormal(x, y) {
    let bestDist = Infinity;
    let bestAngle = 0;
    for (let i = 0; i < TRACK_CENTERLINE.length - 1; i++) {
        const p1 = TRACK_CENTERLINE[i];
        const p2 = TRACK_CENTERLINE[i + 1];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const lenSq = dx * dx + dy * dy;
        let t = ((x - p1.x) * dx + (y - p1.y) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const projX = p1.x + t * dx;
        const projY = p1.y + t * dy;
        const dist = Math.hypot(x - projX, y - projY);
        if (dist < bestDist) {
            bestDist = dist;
            bestAngle = Math.atan2(dy, dx);
        }
    }
    return bestAngle + Math.PI / 2;
}

export function createTrackPattern(ctx) {
    const patternCanvas = document.createElement('canvas');
    patternCanvas.width = 64;
    patternCanvas.height = 64;
    const pctx = patternCanvas.getContext('2d');
    pctx.fillStyle = '#1a1a2e';
    pctx.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 64; i += 8) {
        pctx.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.03})`;
        pctx.fillRect(i, 0, 4, 64);
        pctx.fillRect(0, i, 64, 4);
    }
    return ctx.createPattern(patternCanvas, 'repeat');
}

export function createGrassPattern(ctx) {
    const patternCanvas = document.createElement('canvas');
    patternCanvas.width = 64;
    patternCanvas.height = 64;
    const pctx = patternCanvas.getContext('2d');
    pctx.fillStyle = '#0d2a0d';
    pctx.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 200; i++) {
        pctx.fillStyle = `rgba(34,${100 + Math.random() * 80},34,${0.1 + Math.random() * 0.15})`;
        pctx.fillRect(Math.random() * 64, Math.random() * 64, 2, 2);
    }
    return ctx.createPattern(patternCanvas, 'repeat');
}