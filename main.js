const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const sunCountEl = document.getElementById('sun-count');
const seedBankEl = document.getElementById('seed-bank');
const shovelBtn = document.getElementById('shovel-btn');
const pauseBtn = document.getElementById('pause-btn');
const restartBtn = document.getElementById('restart-btn');
const waveLabelEl = document.getElementById('wave-label');
const waveFillEl = document.getElementById('wave-fill');
const waveBannerEl = document.getElementById('wave-banner');
const overlayEl = document.getElementById('overlay');
const overlayTitleEl = document.getElementById('overlay-title');
const overlayTextEl = document.getElementById('overlay-text');
const overlayBtn = document.getElementById('overlay-btn');

let state = createInitialState();
let hoverCell = null;
let lastTime = performance.now();

const cardEls = {};

function buildSeedBank() {
  seedBankEl.innerHTML = '';
  PLANT_ORDER.forEach((plantId, index) => {
    const def = PLANTS[plantId];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seed-card';
    btn.innerHTML = `
      <span class="seed-key">${index + 1}</span>
      <span class="seed-swatch" style="background:${def.color}">${def.icon}</span>
      <span class="seed-name">${def.name}</span>
      <span class="seed-cost">☀ ${def.cost}</span>
      <span class="seed-cooldown" style="transform:scaleY(0)"></span>
    `;
    btn.addEventListener('click', () => {
      if (state.status !== 'playing') return;
      if (state.sun < def.cost || state.cooldowns[plantId] > 0) return;
      state.shovelMode = false;
      state.selectedPlant = state.selectedPlant === plantId ? null : plantId;
      syncHud();
    });
    seedBankEl.appendChild(btn);
    cardEls[plantId] = btn;
  });
}

function getCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * BOARD.width,
    y: ((event.clientY - rect.top) / rect.height) * BOARD.height,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const pos = getCanvasCoords(event);
  hoverCell = canvasToCell(pos.x, pos.y);
});

canvas.addEventListener('mouseleave', () => {
  hoverCell = null;
});

canvas.addEventListener('click', (event) => {
  if (state.status !== 'playing') return;
  const pos = getCanvasCoords(event);

  // Collect sun first
  if (collectSunAt(state, pos.x, pos.y)) {
    syncHud();
    return;
  }

  const cell = canvasToCell(pos.x, pos.y);
  if (!cell) return;

  if (state.shovelMode) {
    removePlant(state, cell.row, cell.col);
    syncHud();
    return;
  }

  if (state.selectedPlant) {
    placePlant(state, state.selectedPlant, cell.row, cell.col);
    syncHud();
  }
});

shovelBtn.addEventListener('click', () => {
  if (state.status !== 'playing') return;
  state.selectedPlant = null;
  state.shovelMode = !state.shovelMode;
  syncHud();
});

pauseBtn.addEventListener('click', () => {
  if (state.status === 'playing') {
    state.status = 'paused';
  } else if (state.status === 'paused') {
    state.status = 'playing';
    lastTime = performance.now();
  }
  syncHud();
});

function startNewGame() {
  state = createInitialState();
  state.status = 'playing';
  lastTime = performance.now();
  syncHud();
}

restartBtn.addEventListener('click', startNewGame);
overlayBtn.addEventListener('click', startNewGame);

window.addEventListener('keydown', (event) => {
  if (state.status !== 'playing' && state.status !== 'paused') return;

  if (event.key === 'p' || event.key === 'P') {
    pauseBtn.click();
    return;
  }
  if (state.status !== 'playing') return;

  if (event.key === 'x' || event.key === 'X') {
    shovelBtn.click();
    return;
  }
  if (event.key === 'Escape') {
    state.selectedPlant = null;
    state.shovelMode = false;
    syncHud();
    return;
  }

  const idx = Number(event.key) - 1;
  if (idx >= 0 && idx < PLANT_ORDER.length) {
    const plantId = PLANT_ORDER[idx];
    const def = PLANTS[plantId];
    if (state.sun >= def.cost && state.cooldowns[plantId] <= 0) {
      state.shovelMode = false;
      state.selectedPlant = state.selectedPlant === plantId ? null : plantId;
      syncHud();
    }
  }
});

function syncHud() {
  sunCountEl.textContent = String(state.sun);

  PLANT_ORDER.forEach((plantId) => {
    const def = PLANTS[plantId];
    const card = cardEls[plantId];
    const cd = state.cooldowns[plantId];
    const disabled = state.status !== 'playing' || state.sun < def.cost || cd > 0;

    card.classList.toggle('disabled', disabled);
    card.classList.toggle('selected', state.selectedPlant === plantId);

    const cdBar = card.querySelector('.seed-cooldown');
    const ratio = def.cooldown > 0 ? cd / def.cooldown : 0;
    cdBar.style.transform = `scaleY(${Math.max(0, Math.min(1, ratio))})`;
  });

  shovelBtn.classList.toggle('active', state.shovelMode);
  pauseBtn.textContent = state.status === 'paused' ? 'Resume' : 'Pause';

  waveLabelEl.textContent = `Wave ${state.wave} / ${state.totalWaves}`;
  const progress = state.totalZombies > 0 ? (state.spawnedZombies / state.totalZombies) * 100 : 0;
  waveFillEl.style.width = `${progress}%`;

  if (state.bannerText && state.status === 'playing') {
    waveBannerEl.textContent = state.bannerText;
    waveBannerEl.classList.remove('hidden');
  } else {
    waveBannerEl.classList.add('hidden');
  }

  if (state.status === 'title') {
    overlayEl.classList.remove('hidden');
    overlayTitleEl.textContent = 'Plants vs. Zombies';
    overlayTextEl.textContent =
      'Collect falling Sun, plant your backyard defenses, and stop the zombies from reaching your house.';
    overlayBtn.textContent = 'Start Game';
  } else if (state.status === 'won') {
    overlayEl.classList.remove('hidden');
    overlayTitleEl.textContent = 'You Win!';
    overlayTextEl.textContent = 'All zombie waves were defeated. Your lawn is safe!';
    overlayBtn.textContent = 'Play Again';
  } else if (state.status === 'lost') {
    overlayEl.classList.remove('hidden');
    overlayTitleEl.textContent = 'The Zombies Ate Your Brains!';
    overlayTextEl.textContent = 'A zombie made it past your lawn mowers and into the house.';
    overlayBtn.textContent = 'Try Again';
  } else {
    overlayEl.classList.add('hidden');
  }
}

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  stepGame(state, dt);
  drawGame(ctx, state, hoverCell);
  syncHud();

  requestAnimationFrame(loop);
}

buildSeedBank();
syncHud();
requestAnimationFrame(loop);
