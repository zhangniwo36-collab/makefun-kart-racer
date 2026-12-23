import { Kart, KART_COLORS, KART_NAMES } from './kart.js';
import { TRACK_CENTERLINE, TRACK_WIDTH_ROAD, TRACK_WIDTH_GRASS, START_GRID, FINISH_LINE, TRACK_BOUNDS, getTrackSegmentProgress, getPositionOnTrack, getTrackAngle } from './track.js';
import { ItemBox, Banana, Shell, ItemPickupEffect, createItemBoxes } from './items.js';
import { AIController, createAIControllers } from './ai.js';
import { Renderer, createRenderer } from './render.js';
import { InputManager, inputManager } from './input.js';

function createInputManager() {
    return inputManager;
}

const canvas = document.getElementById('gameCanvas');
const uiOverlay = document.getElementById('uiOverlay');
const renderer = createRenderer(canvas);
const input = createInputManager();

let karts = [];
let itemBoxes = [];
let bananas = [];
let shells = [];
let pickupEffects = [];
let aiControllers = [];
let playerKart = null;

let gameState = 'countdown';
let countdownTimer = 3;
let raceStartTime = 0;
let raceTime = 0;
let totalLaps = 3;
let finishedCount = 0;

const sceneParam = new URLSearchParams(window.location.search).get('scene');

function init() {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    createKarts();
    itemBoxes = createItemBoxes();
    aiControllers = createAIControllers(karts);
    playerKart = karts.find(k => k.isPlayer);

    setupUI();

    if (sceneParam === 'grid') {
        setupGridScene();
    } else if (sceneParam === 'race') {
        setupRaceScene();
    } else if (sceneParam === 'finish') {
        setupFinishScene();
    } else {
        startCountdown();
    }

    requestAnimationFrame(gameLoop);
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    renderer.resize(canvas.width, canvas.height);
}

function createKarts() {
    karts = [];
    for (let i = 0; i < 8; i++) {
        const gridPos = START_GRID[i];
        const kart = new Kart(i, i === 0);
        kart.reset(gridPos.x, gridPos.y, gridPos.angle);
        karts.push(kart);
    }
}

function setupUI() {
    uiOverlay.innerHTML = `
        <div class="hud hud-top-left">
            <div class="lap-counter" id="lapCounter">LAP 1 / ${totalLaps}</div>
        </div>
        <div class="hud hud-top-center">
            <div class="countdown hidden" id="countdown"></div>
        </div>
        <div class="hud hud-top-right">
            <div class="position-display" id="positionDisplay">1ST</div>
        </div>
        <div class="hud hud-bottom-left">
            <div class="item-slot" id="itemSlot"></div>
        </div>
        <div class="hud hud-bottom-right">
            <div class="speed-meter" id="speedMeter">0 km/h</div>
        </div>
        <div class="hud hud-bottom-left drift-indicator" style="left: 50%; bottom: 60px;">
            <div class="drift-fill" id="driftFill" style="width: 0%"></div>
        </div>
        <canvas class="hud hud-top-right minimap" id="minimap" width="180" height="120" style="right: 20px; top: 80px;"></canvas>
        <div class="results-screen hidden" id="resultsScreen">
            <div class="results-title">NEON KART GP</div>
            <div class="results-position" id="finalPosition">1ST</div>
            <div class="results-stats">
                <div class="stat">
                    <div class="stat-value" id="finalTime">00:00.000</div>
                    <div class="stat-label">TOTAL TIME</div>
                </div>
                <div class="stat">
                    <div class="stat-value" id="bestLap">00:00.000</div>
                    <div class="stat-label">BEST LAP</div>
                </div>
            </div>
            <div class="results-list" id="resultsList"></div>
            <button class="restart-btn" id="restartBtn">RACE AGAIN</button>
        </div>
    `;

    document.getElementById('restartBtn').addEventListener('click', restartRace);
    document.addEventListener('itemPickup', onItemPickup);
    document.addEventListener('itemUsed', onItemUsed);
    document.addEventListener('bananaDropped', onBananaDropped);
    document.addEventListener('shellFired', onShellFired);
}

function startCountdown() {
    gameState = 'countdown';
    countdownTimer = 3;
    const countdownEl = document.getElementById('countdown');
    countdownEl.classList.remove('hidden');
    playCountdown();
}

function playCountdown() {
    const countdownEl = document.getElementById('countdown');
    const texts = ['3', '2', '1', 'GO!'];
    const classes = ['set', 'set', 'ready', 'go'];

    function showNext(index) {
        if (index >= texts.length) {
            countdownEl.classList.add('hidden');
            startRace();
            return;
        }
        countdownEl.textContent = texts[index];
        countdownEl.className = `countdown ${classes[index]}`;
        setTimeout(() => showNext(index + 1), 600);
    }
    showNext(0);
}

function startRace() {
    gameState = 'racing';
    raceStartTime = performance.now();
    finishedCount = 0;
}

function setupGridScene() {
    gameState = 'showcase';
    countdownTimer = 0;
    document.getElementById('countdown').classList.add('hidden');
    document.getElementById('lapCounter').textContent = 'GRID SHOWCASE';
    document.getElementById('positionDisplay').textContent = '—';
    document.getElementById('speedMeter').textContent = '—';
}

function setupRaceScene() {
    gameState = 'showcase';
    document.getElementById('countdown').classList.add('hidden');

    for (let i = 0; i < karts.length; i++) {
        const progress = 0.15 + (i / karts.length) * 0.6;
        const pos = getPositionOnTrack(progress);
        const angle = getTrackAngle(progress);
        karts[i].x = pos.x + (Math.random() - 0.5) * 40;
        karts[i].y = pos.y + (Math.random() - 0.5) * 40;
        karts[i].angle = angle + (Math.random() - 0.5) * 0.3;
        karts[i].speed = 200 + Math.random() * 100;
        karts[i].progress = progress;
        karts[i].lap = 1;
        karts[i].finished = false;
    }

    karts[0].item = 'boost';
    karts[1].item = 'shell';
    karts[2].item = 'banana';
    karts[3].item = 'boost';
    karts[4].item = 'shell';

    bananas.push(new Banana({ x: 800, y: 350, angle: 0, owner: 2, life: 30 }));
    shells.push(new Shell({ x: 1100, y: 500, angle: 0.5, target: 0, owner: 1, speed: 500, life: 8 }));

    document.getElementById('lapCounter').textContent = `LAP ${Math.min(karts[0].lap + 1, totalLaps)} / ${totalLaps}`;
    updatePositionDisplay();
}

function setupFinishScene() {
    gameState = 'finished';
    countdownTimer = 0;
    document.getElementById('countdown').classList.add('hidden');

    for (let i = 0; i < karts.length; i++) {
        karts[i].finished = true;
        karts[i].lap = 3;
        karts[i].finishTime = 45000 + i * 2000 + Math.random() * 1000;
        karts[i].position = i + 1;
    }
    playerKart.finishTime = 45000;
    playerKart.position = 1;
    finishedCount = 8;

    showResults();
}

function gameLoop(timestamp) {
    const dt = Math.min(1/30, (timestamp - (window.lastTimestamp || timestamp)) / 1000);
    window.lastTimestamp = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
}

function update(dt) {
    if (input.consumeRestart() && gameState === 'finished') {
        restartRace();
        return;
    }

    renderer.updateShake(dt);

    if (gameState === 'racing') {
        raceTime = (performance.now() - raceStartTime) / 1000;
        updateRace(dt);
    } else if (gameState === 'countdown') {
        // Countdown handled by timeout
    }

    updateUI();
}

function updateRace(dt) {
    const playerInput = input.getInput();

    for (let i = 0; i < karts.length; i++) {
        const kart = karts[i];
        if (kart.finished) continue;

        let kartInput;
        if (kart.isPlayer) {
            kartInput = playerInput;
        } else {
            const ai = aiControllers.find(c => c.kart === kart);
            if (ai) {
                ai.update(dt, karts, playerKart);
                kartInput = ai.getInput();
            } else {
                kartInput = { accelerate: true, brake: false, left: false, right: false, drift: false, useItem: false };
            }
        }

        kart.update(dt, kartInput, karts, TRACK_BOUNDS);

        if (kart.isPlayer && kart.boostTimer > 0 && kart.boostTimer - dt <= 0) {
            renderer.triggerBoostFlash();
        }

        checkFinishLine(kart);
    }

    updateItemBoxes(dt);
    updateBananas(dt);
    updateShells(dt);
    updatePickupEffects(dt);
    updatePositions();
}

function checkFinishLine(kart) {
    const wasBefore = kart.lastProgress > 0.95;
    const isAfter = kart.progress < 0.05;

    if (wasBefore && isAfter && kart.checkpointCrossed) {
        kart.lap++;
        kart.checkpointCrossed = false;

        if (kart.lap > totalLaps && !kart.finished) {
            kart.finished = true;
            kart.finishTime = raceTime;
            finishedCount++;
            kart.position = finishedCount;

            if (kart.isPlayer) {
                showResults();
            }
        }
    }
}

function updateItemBoxes(dt) {
    for (const box of itemBoxes) {
        box.update(dt);
        for (const kart of karts) {
            if (!kart.finished && !kart.item) {
                box.checkCollision(kart);
            }
        }
    }
}

function updateBananas(dt) {
    bananas = bananas.filter(banana => {
        banana.update(dt);
        for (const kart of karts) {
            if (!kart.finished && banana.checkCollision(kart)) {
                kart.hitByItem('banana');
                renderer.addShake(5);
                return false;
            }
        }
        return banana.life > 0;
    });
}

function updateShells(dt) {
    shells = shells.filter(shell => {
        const alive = shell.update(dt, karts);
        if (!alive) return false;

        for (const kart of karts) {
            if (!kart.finished && shell.checkCollision(kart)) {
                kart.hitByItem('shell');
                renderer.addShake(12);
                return false;
            }
        }
        return true;
    });
}

function updatePickupEffects(dt) {
    pickupEffects = pickupEffects.filter(effect => effect.update(dt));
}

function updatePositions() {
    const activeKarts = karts.filter(k => !k.finished);
    activeKarts.sort((a, b) => {
        if (a.lap !== b.lap) return b.lap - a.lap;
        return b.progress - a.progress;
    });

    activeKarts.forEach((kart, index) => {
        kart.position = finishedCount + index + 1;
    });
}

function onItemPickup(e) {
    const { kart, item } = e.detail;
    const icons = { boost: '⚡', banana: '🍌', shell: '💎' };
    const colors = { boost: '#00ffff', banana: '#ffcc00', shell: '#ff00ff' };

    const slot = document.getElementById('itemSlot');
    slot.textContent = icons[item];
    slot.style.color = colors[item];
    slot.classList.add('has-item');

    pickupEffects.push(new ItemPickupEffect(kart, item));
}

function onItemUsed(e) {
    const { kart, type } = e.detail;
    if (kart.isPlayer) {
        const slot = document.getElementById('itemSlot');
        slot.textContent = '';
        slot.classList.remove('has-item');
    }
}

function onBananaDropped(e) {
    bananas.push(new Banana(e.detail));
}

function onShellFired(e) {
    shells.push(new Shell(e.detail));
}

function updateUI() {
    if (!playerKart || gameState === 'showcase') return;

    document.getElementById('lapCounter').textContent = `LAP ${playerKart.lap} / ${totalLaps}`;

    updatePositionDisplay();

    const speed = Math.round(Math.abs(playerKart.speed) * 0.6);
    document.getElementById('speedMeter').textContent = `${speed} km/h`;

    const driftFill = document.getElementById('driftFill');
    if (playerKart.isDrifting) {
        driftFill.style.width = `${playerKart.driftCharge * 100}%`;
        driftFill.parentElement.style.opacity = '1';
    } else {
        driftFill.parentElement.style.opacity = '0.3';
    }

    renderer.drawMinimap(karts, playerKart);
}

function updatePositionDisplay() {
    if (!playerKart || gameState === 'showcase') return;

    const pos = playerKart.position;
    const suffixes = ['ST', 'ND', 'RD', 'TH', 'TH', 'TH', 'TH', 'TH', 'TH', 'TH', 'TH', 'TH', 'TH', 'TH', 'TH', 'TH', 'TH', 'TH'];
    const suffix = suffixes[pos - 1] || 'TH';
    document.getElementById('positionDisplay').textContent = `${pos}${suffix}`;
}

function showResults() {
    gameState = 'finished';

    const resultsScreen = document.getElementById('resultsScreen');
    resultsScreen.classList.remove('hidden');

    const suffixes = ['ST', 'ND', 'RD', 'TH', 'TH', 'TH', 'TH', 'TH'];
    document.getElementById('finalPosition').textContent = `${playerKart.position}${suffixes[playerKart.position - 1] || 'TH'}`;

    const formatTime = (ms) => {
        const m = Math.floor(ms / 60000);
        const s = Math.floor((ms % 60000) / 1000);
        const ms_ = Math.floor(ms % 1000);
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms_.toString().padStart(3, '0')}`;
    };

    document.getElementById('finalTime').textContent = formatTime(playerKart.finishTime * 1000);
    document.getElementById('bestLap').textContent = formatTime((playerKart.finishTime / totalLaps) * 1000);

    const resultsList = document.getElementById('resultsList');
    resultsList.innerHTML = '';

    const sortedKarts = [...karts].sort((a, b) => a.position - b.position);
    for (const kart of sortedKarts) {
        const row = document.createElement('div');
        row.className = `result-row${kart.isPlayer ? ' player' : ''}`;
        row.innerHTML = `
            <span class="result-pos">${kart.position}${suffixes[kart.position - 1] || 'TH'}</span>
            <span class="result-name">${kart.name}</span>
            <span class="result-time">${formatTime(kart.finishTime * 1000)}</span>
        `;
        resultsList.appendChild(row);
    }
}

function restartRace() {
    gameState = 'countdown';
    countdownTimer = 3;
    raceStartTime = performance.now();
    raceTime = 0;
    finishedCount = 0;
    bananas = [];
    shells = [];
    pickupEffects = [];

    document.getElementById('resultsScreen').classList.add('hidden');
    document.getElementById('itemSlot').textContent = '';
    document.getElementById('itemSlot').classList.remove('has-item');

    for (let i = 0; i < karts.length; i++) {
        const gridPos = START_GRID[i];
        karts[i].reset(gridPos.x, gridPos.y, gridPos.angle);
        karts[i].lap = 0;
        karts[i].finished = false;
        karts[i].position = 1;
        karts[i].item = null;
    }

    for (const box of itemBoxes) {
        box.active = true;
        box.respawnTimer = 0;
    }

    aiControllers = createAIControllers(karts);
    playerKart = karts.find(k => k.isPlayer);

    startCountdown();
}

function render() {
    renderer.render(karts, itemBoxes, bananas, shells, playerKart, gameState, countdownTimer, totalLaps);

    const ctx = renderer.minimapCtx;
    ctx.save();
    for (const effect of pickupEffects) {
        effect.draw(ctx);
    }
    ctx.restore();
}

init();