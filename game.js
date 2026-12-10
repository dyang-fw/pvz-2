const GRID_ROWS = 5;
const GRID_COLS = 9;

const BOARD = {
  width: 960,
  height: 520,
  lawnX: 96,
  lawnY: 30,
  cellW: 84,
  cellH: 92,
};

const PLANTS = {
  sunflower: {
    id: 'sunflower',
    name: 'Sunflower',
    cost: 50,
    cooldown: 6,
    hp: 300,
    color: '#f5c731',
    icon: '🌻',
    sunInterval: 12,
  },
  peashooter: {
    id: 'peashooter',
    name: 'Peashooter',
    cost: 100,
    cooldown: 6,
    hp: 300,
    color: '#5ec736',
    icon: '🌱',
    fireInterval: 1.5,
    damage: 25,
  },
  wallnut: {
    id: 'wallnut',
    name: 'Wall-nut',
    cost: 50,
    cooldown: 16,
    hp: 2400,
    color: '#b88044',
    icon: '🥜',
  },
  snowpea: {
    id: 'snowpea',
    name: 'Snow Pea',
    cost: 175,
    cooldown: 7,
    hp: 300,
    color: '#5cc8ff',
    icon: '❄️',
    fireInterval: 1.5,
    damage: 25,
  },
  cherrybomb: {
    id: 'cherrybomb',
    name: 'Cherry Bomb',
    cost: 150,
    cooldown: 22,
    hp: 300,
    color: '#d93829',
    icon: '🍒',
    fuse: 0.75,
    damage: 1800,
  },
};

const PLANT_ORDER = ['sunflower', 'peashooter', 'wallnut', 'snowpea', 'cherrybomb'];

const ZOMBIES = {
  basic: {
    id: 'basic',
    name: 'Zombie',
    hp: 180,
    speed: 0.34,
    dps: 85,
  },
  conehead: {
    id: 'conehead',
    name: 'Conehead',
    hp: 420,
    speed: 0.34,
    dps: 85,
  },
  buckethead: {
    id: 'buckethead',
    name: 'Buckethead',
    hp: 820,
    speed: 0.32,
    dps: 95,
  },
};

function buildSpawnQueue() {
  const queue = [];

  // Wave 1
  const wave1 = [
    { delay: 5, type: 'basic' },
    { delay: 11, type: 'basic' },
    { delay: 16, type: 'basic' },
    { delay: 22, type: 'conehead' },
    { delay: 27, type: 'basic' },
  ];

  // Wave 2
  const wave2 = [
    { delay: 36, type: 'basic', banner: 'WAVE 2 APPROACHING!' },
    { delay: 38, type: 'conehead' },
    { delay: 42, type: 'basic' },
    { delay: 46, type: 'conehead' },
    { delay: 50, type: 'basic' },
    { delay: 54, type: 'buckethead' },
    { delay: 58, type: 'basic' },
    { delay: 61, type: 'conehead' },
  ];

  // Final Wave
  const wave3 = [
    { delay: 72, type: 'conehead', banner: 'A HUGE WAVE OF ZOMBIES IS APPROACHING!' },
    { delay: 73, type: 'basic' },
    { delay: 74, type: 'buckethead' },
    { delay: 75.5, type: 'basic' },
    { delay: 77, type: 'conehead' },
    { delay: 78.5, type: 'basic' },
    { delay: 80, type: 'buckethead' },
    { delay: 81.5, type: 'conehead' },
    { delay: 83, type: 'basic' },
    { delay: 84.5, type: 'conehead' },
    { delay: 86, type: 'buckethead' },
    { delay: 88, type: 'basic' },
  ];

  wave1.forEach((z) => queue.push({ ...z, wave: 1 }));
  wave2.forEach((z) => queue.push({ ...z, wave: 2 }));
  wave3.forEach((z) => queue.push({ ...z, wave: 3 }));
  return queue;
}

function createInitialState() {
  const queue = buildSpawnQueue();
  const cooldowns = {};
  PLANT_ORDER.forEach((id) => {
    cooldowns[id] = 0;
  });

  const mowers = [];
  for (let row = 0; row < GRID_ROWS; row += 1) {
    mowers.push({
      row,
      x: -0.35,
      active: false,
      used: false,
    });
  }

  return {
    status: 'title', // title | playing | paused | won | lost
    time: 0,
    sun: 100,
    nextId: 1,
    selectedPlant: null,
    shovelMode: false,
    cooldowns,
    plants: [],
    zombies: [],
    projectiles: [],
    suns: [],
    particles: [],
    mowers,
    spawnQueue: queue,
    totalZombies: queue.length,
    spawnedZombies: 0,
    wave: 1,
    totalWaves: 3,
    skySunTimer: 5,
    bannerText: '',
    bannerTimer: 0,
  };
}

function getPlantAt(state, row, col) {
  return state.plants.find((p) => p.row === row && p.col === col) || null;
}

function placePlant(state, plantId, row, col) {
  if (state.status !== 'playing') return false;
  if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return false;
  if (getPlantAt(state, row, col)) return false;

  const def = PLANTS[plantId];
  if (!def) return false;
  if (state.sun < def.cost || state.cooldowns[plantId] > 0) return false;

  state.sun -= def.cost;
  state.cooldowns[plantId] = def.cooldown;

  state.plants.push({
    id: state.nextId++,
    type: plantId,
    row,
    col,
    hp: def.hp,
    maxHp: def.hp,
    timer: plantId === 'sunflower' ? 5 : plantId === 'cherrybomb' ? def.fuse : 0.4,
    pulse: 0,
  });

  state.selectedPlant = null;
  return true;
}

function removePlant(state, row, col) {
  const idx = state.plants.findIndex((p) => p.row === row && p.col === col);
  if (idx === -1) return false;
  state.plants.splice(idx, 1);
  state.shovelMode = false;
  return true;
}

function spawnSun(state, x, y, targetY, value = 25) {
  state.suns.push({
    id: state.nextId++,
    x,
    y,
    targetY,
    value,
    life: 9,
  });
}

function collectSunAt(state, px, py) {
  for (let i = state.suns.length - 1; i >= 0; i -= 1) {
    const s = state.suns[i];
    const dx = px - s.x;
    const dy = py - s.y;
    if (dx * dx + dy * dy <= 34 * 34) {
      state.sun += s.value;
      state.suns.splice(i, 1);
      addBurst(state, s.x, s.y, '#ffe66d', 8);
      return true;
    }
  }
  return false;
}

function addBurst(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 40 + Math.random() * 90;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      radius: 3 + Math.random() * 3,
      life: 0.4 + Math.random() * 0.25,
      maxLife: 0.65,
    });
  }
}

function cellToCanvas(row, col) {
  return {
    x: BOARD.lawnX + (col + 0.5) * BOARD.cellW,
    y: BOARD.lawnY + (row + 0.5) * BOARD.cellH,
  };
}

function canvasToCell(px, py) {
  const col = Math.floor((px - BOARD.lawnX) / BOARD.cellW);
  const row = Math.floor((py - BOARD.lawnY) / BOARD.cellH);
  if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return null;
  return { row, col };
}

function stepGame(state, dt) {
  if (state.status !== 'playing') return;

  state.time += dt;

  if (state.bannerTimer > 0) {
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.bannerTimer === 0) state.bannerText = '';
  }

  // Seed card cooldowns
  PLANT_ORDER.forEach((id) => {
    if (state.cooldowns[id] > 0) {
      state.cooldowns[id] = Math.max(0, state.cooldowns[id] - dt);
    }
  });

  // Periodic sky sun drops
  state.skySunTimer -= dt;
  if (state.skySunTimer <= 0) {
    const col = Math.floor(Math.random() * GRID_COLS);
    const row = Math.floor(Math.random() * GRID_ROWS);
    const pos = cellToCanvas(row, col);
    spawnSun(state, pos.x, BOARD.lawnY - 10, pos.y);
    state.skySunTimer = 7.5;
  }

  // Spawn scheduled zombies
  while (state.spawnQueue.length > 0 && state.spawnQueue[0].delay <= state.time) {
    const next = state.spawnQueue.shift();
    const def = ZOMBIES[next.type];
    const row = Math.floor(Math.random() * GRID_ROWS);
    state.wave = Math.max(state.wave, next.wave);
    state.spawnedZombies += 1;

    if (next.banner) {
      state.bannerText = next.banner;
      state.bannerTimer = 3.2;
    }

    state.zombies.push({
      id: state.nextId++,
      type: next.type,
      row,
      x: GRID_COLS + 0.45,
      hp: def.hp,
      maxHp: def.hp,
      speed: def.speed,
      dps: def.dps,
      slowTimer: 0,
      eating: false,
      stepPhase: Math.random() * Math.PI * 2,
    });
  }

  // Update plants
  for (let i = state.plants.length - 1; i >= 0; i -= 1) {
    const plant = state.plants[i];
    const def = PLANTS[plant.type];
    plant.pulse += dt * 4;
    plant.timer -= dt;

    if (plant.type === 'sunflower') {
      if (plant.timer <= 0) {
        const pos = cellToCanvas(plant.row, plant.col);
        spawnSun(state, pos.x + (Math.random() * 26 - 13), pos.y - 16, pos.y + 12);
        plant.timer = def.sunInterval;
      }
    } else if (plant.type === 'peashooter' || plant.type === 'snowpea') {
      const hasTarget = state.zombies.some(
        (z) => z.row === plant.row && z.x >= plant.col + 0.2
      );
      if (hasTarget && plant.timer <= 0) {
        state.projectiles.push({
          id: state.nextId++,
          row: plant.row,
          x: plant.col + 0.78,
          speed: 6.5,
          damage: def.damage,
          kind: plant.type === 'snowpea' ? 'snow' : 'pea',
        });
        plant.timer = def.fireInterval;
      }
    } else if (plant.type === 'cherrybomb') {
      if (plant.timer <= 0) {
        const center = cellToCanvas(plant.row, plant.col);
        addBurst(state, center.x, center.y, '#ff5226', 24);
        addBurst(state, center.x, center.y, '#ffd147', 16);

        state.zombies.forEach((z) => {
          const rowDist = Math.abs(z.row - plant.row);
          const colDist = Math.abs(z.x - (plant.col + 0.5));
          if (rowDist <= 1 && colDist <= 1.65) {
            z.hp -= def.damage;
          }
        });

        state.plants.splice(i, 1);
      }
    }
  }

  // Update projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
    const proj = state.projectiles[i];
    proj.x += proj.speed * dt;

    if (proj.x > GRID_COLS + 1) {
      state.projectiles.splice(i, 1);
      continue;
    }

    let hit = false;
    for (let j = 0; j < state.zombies.length; j += 1) {
      const z = state.zombies[j];
      if (z.row === proj.row && Math.abs(proj.x - z.x) < 0.32) {
        z.hp -= proj.damage;
        if (proj.kind === 'snow') {
          z.slowTimer = 4;
        }
        const pos = cellToCanvas(proj.row, proj.x - 0.5);
        addBurst(state, pos.x, pos.y - 6, proj.kind === 'snow' ? '#7fe0ff' : '#7ae83a', 5);
        hit = true;
        break;
      }
    }

    if (hit) {
      state.projectiles.splice(i, 1);
    }
  }

  // Update zombies
  for (let i = state.zombies.length - 1; i >= 0; i -= 1) {
    const z = state.zombies[i];
    if (z.hp <= 0) {
      const pos = cellToCanvas(z.row, z.x - 0.5);
      addBurst(state, pos.x, pos.y, '#7b9963', 10);
      state.zombies.splice(i, 1);
      continue;
    }

    if (z.slowTimer > 0) {
      z.slowTimer = Math.max(0, z.slowTimer - dt);
    }

    const slowFactor = z.slowTimer > 0 ? 0.5 : 1;
    z.stepPhase += dt * 5 * slowFactor;

    // Check if there is a plant directly in front of the zombie
    const targetPlant = state.plants.find(
      (p) => p.row === z.row && z.x - (p.col + 0.5) < 0.45 && z.x - (p.col + 0.5) > -0.25
    );

    if (targetPlant) {
      z.eating = true;
      targetPlant.hp -= z.dps * slowFactor * dt;
      if (targetPlant.hp <= 0) {
        const idx = state.plants.indexOf(targetPlant);
        if (idx !== -1) state.plants.splice(idx, 1);
      }
    } else {
      z.eating = false;
      z.x -= z.speed * slowFactor * dt;
    }

    if (z.x < -0.55) {
      state.status = 'lost';
      return;
    }
  }

  // Update lawn mowers
  state.mowers.forEach((mower) => {
    if (mower.used) return;

    if (!mower.active) {
      const threat = state.zombies.some((z) => z.row === mower.row && z.x < 0.15);
      if (threat) {
        mower.active = true;
      }
    } else {
      mower.x += 8.5 * dt;
      for (let i = state.zombies.length - 1; i >= 0; i -= 1) {
        const z = state.zombies[i];
        if (z.row === mower.row && Math.abs(z.x - mower.x) < 0.55) {
          const pos = cellToCanvas(z.row, z.x - 0.5);
          addBurst(state, pos.x, pos.y, '#e63946', 12);
          state.zombies.splice(i, 1);
        }
      }
      if (mower.x > GRID_COLS + 1.2) {
        mower.active = false;
        mower.used = true;
      }
    }
  });

  // Update suns
  for (let i = state.suns.length - 1; i >= 0; i -= 1) {
    const s = state.suns[i];
    if (s.y < s.targetY) {
      s.y = Math.min(s.targetY, s.y + 72 * dt);
    }
    s.life -= dt;
    if (s.life <= 0) {
      state.suns.splice(i, 1);
    }
  }

  // Update particles
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
    }
  }

  // Win check
  if (state.spawnQueue.length === 0 && state.zombies.length === 0) {
    state.status = 'won';
  }
}
