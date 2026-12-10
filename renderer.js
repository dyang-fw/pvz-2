function drawGame(ctx, state, hoverCell) {
  ctx.clearRect(0, 0, BOARD.width, BOARD.height);

  drawBackground(ctx);
  drawHoverCell(ctx, state, hoverCell);
  drawMowers(ctx, state.mowers);
  drawPlants(ctx, state.plants);
  drawProjectiles(ctx, state.projectiles);
  drawZombies(ctx, state.zombies);
  drawParticles(ctx, state.particles);
  drawSuns(ctx, state.suns, state.time);
}

function drawBackground(ctx) {
  // Outer grass border
  ctx.fillStyle = '#3f7a29';
  ctx.fillRect(0, 0, BOARD.width, BOARD.height);

  // Wooden house porch on the left
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(0, 0, BOARD.lawnX, BOARD.height);
  ctx.strokeStyle = '#5c3818';
  ctx.lineWidth = 2;
  for (let y = 0; y < BOARD.height; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(BOARD.lawnX, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#6c431f';
  ctx.fillRect(BOARD.lawnX - 8, 0, 8, BOARD.height);

  // Sidewalk / street on the right
  const streetX = BOARD.lawnX + GRID_COLS * BOARD.cellW;
  ctx.fillStyle = '#a8a495';
  ctx.fillRect(streetX, 0, 26, BOARD.height);
  ctx.fillStyle = '#525559';
  ctx.fillRect(streetX + 26, 0, BOARD.width - streetX - 26, BOARD.height);

  // Checkerboard grass lawn
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      const isLight = (row + col) % 2 === 0;
      ctx.fillStyle = isLight ? '#64b03b' : '#539c2f';
      ctx.fillRect(
        BOARD.lawnX + col * BOARD.cellW,
        BOARD.lawnY + row * BOARD.cellH,
        BOARD.cellW,
        BOARD.cellH
      );
    }
  }
}

function drawHoverCell(ctx, state, hoverCell) {
  if (!hoverCell || state.status !== 'playing') return;
  if (!state.selectedPlant && !state.shovelMode) return;

  const x = BOARD.lawnX + hoverCell.col * BOARD.cellW;
  const y = BOARD.lawnY + hoverCell.row * BOARD.cellH;
  const occupied = Boolean(getPlantAt(state, hoverCell.row, hoverCell.col));

  if (state.shovelMode) {
    ctx.fillStyle = occupied ? 'rgba(230, 57, 70, 0.35)' : 'rgba(255, 255, 255, 0.14)';
  } else {
    ctx.fillStyle = occupied ? 'rgba(230, 57, 70, 0.32)' : 'rgba(255, 240, 120, 0.35)';
  }
  ctx.fillRect(x + 2, y + 2, BOARD.cellW - 4, BOARD.cellH - 4);
}

function drawMowers(ctx, mowers) {
  mowers.forEach((m) => {
    if (m.used) return;
    const x = BOARD.lawnX + m.x * BOARD.cellW;
    const y = BOARD.lawnY + (m.row + 0.5) * BOARD.cellH;

    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Handle
    ctx.strokeStyle = '#d4d8dc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-26, -18);
    ctx.stroke();

    // Red mower body
    ctx.fillStyle = '#d62828';
    ctx.strokeStyle = '#6b1010';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-18, -10, 36, 22, 6);
    ctx.fill();
    ctx.stroke();

    // Engine cap
    ctx.fillStyle = '#2b2d42';
    ctx.fillRect(-6, -15, 14, 7);

    // Wheels
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath();
    ctx.arc(-11, 13, 6, 0, Math.PI * 2);
    ctx.arc(11, 13, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });
}

function drawPlants(ctx, plants) {
  plants.forEach((plant) => {
    const pos = cellToCanvas(plant.row, plant.col);
    const bob = Math.sin(plant.pulse) * 2.5;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 24, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (plant.type === 'sunflower') {
      // Stem & leaves
      ctx.strokeStyle = '#2d7a1f';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.lineTo(0, -2 + bob);
      ctx.stroke();

      // Petals
      ctx.fillStyle = '#ffd12e';
      for (let i = 0; i < 10; i += 1) {
        const a = (Math.PI * 2 * i) / 10 + plant.pulse * 0.08;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(a) * 18,
          -8 + bob + Math.sin(a) * 18,
          8,
          5,
          a,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Face
      ctx.fillStyle = '#6b3e15';
      ctx.beginPath();
      ctx.arc(0, -8 + bob, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e1005';
      ctx.beginPath();
      ctx.arc(-4, -10 + bob, 2, 0, Math.PI * 2);
      ctx.arc(4, -10 + bob, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffd12e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -7 + bob, 5, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else if (plant.type === 'peashooter' || plant.type === 'snowpea') {
      const isSnow = plant.type === 'snowpea';
      const mainColor = isSnow ? '#6ad4ff' : '#58c92e';
      const darkColor = isSnow ? '#2d8db8' : '#2f7a16';

      // Stem
      ctx.strokeStyle = darkColor;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-2, 22);
      ctx.lineTo(0, 0 + bob);
      ctx.stroke();

      // Leaves
      ctx.fillStyle = mainColor;
      ctx.beginPath();
      ctx.ellipse(-10, 18, 11, 5, -0.3, 0, Math.PI * 2);
      ctx.ellipse(10, 18, 11, 5, 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Snout
      ctx.fillStyle = mainColor;
      ctx.strokeStyle = darkColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(6, -15 + bob, 20, 14, 5);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.beginPath();
      ctx.arc(-2, -9 + bob, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eye
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(3, -13 + bob, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(4, -14 + bob, 1, 0, Math.PI * 2);
      ctx.fill();
    } else if (plant.type === 'wallnut') {
      const hpRatio = plant.hp / plant.maxHp;
      ctx.fillStyle = '#c48d4e';
      ctx.strokeStyle = '#6e471b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 2, 21, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eyes
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-6, -4, 4.5, 0, Math.PI * 2);
      ctx.arc(6, -4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-5, -4, 2, 0, Math.PI * 2);
      ctx.arc(7, -4, 2, 0, Math.PI * 2);
      ctx.fill();

      // Cracks as damaged
      if (hpRatio < 0.65) {
        ctx.strokeStyle = '#523210';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, -16);
        ctx.lineTo(-4, -8);
        ctx.lineTo(-10, 0);
        ctx.stroke();
      }
      if (hpRatio < 0.35) {
        ctx.beginPath();
        ctx.moveTo(12, 8);
        ctx.lineTo(3, 14);
        ctx.lineTo(9, 20);
        ctx.stroke();
      }
    } else if (plant.type === 'cherrybomb') {
      const scale = 1 + Math.sin(plant.pulse * 4) * 0.14;
      ctx.scale(scale, scale);

      // Stems
      ctx.strokeStyle = '#2d7a1f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.quadraticCurveTo(0, -24, 10, -2);
      ctx.stroke();

      // Two cherries
      ctx.fillStyle = '#d62828';
      ctx.strokeStyle = '#700e0e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-11, 6, 13, 0, Math.PI * 2);
      ctx.arc(11, 8, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Angry eyes
      ctx.fillStyle = '#fff';
      ctx.fillRect(-15, 3, 4, 3);
      ctx.fillRect(-9, 3, 4, 3);
      ctx.fillRect(7, 5, 4, 3);
      ctx.fillRect(13, 5, 4, 3);
    }

    // Plant HP bar when damaged
    if (plant.hp < plant.maxHp) {
      const ratio = Math.max(0, plant.hp / plant.maxHp);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(-20, 28, 40, 5);
      ctx.fillStyle = ratio > 0.4 ? '#6be043' : '#e63946';
      ctx.fillRect(-20, 28, 40 * ratio, 5);
    }

    ctx.restore();
  });
}

function drawProjectiles(ctx, projectiles) {
  projectiles.forEach((p) => {
    const x = BOARD.lawnX + p.x * BOARD.cellW;
    const y = BOARD.lawnY + (p.row + 0.5) * BOARD.cellH - 8;

    ctx.save();
    ctx.fillStyle = p.kind === 'snow' ? '#7ce2ff' : '#7ae83a';
    ctx.strokeStyle = p.kind === 'snow' ? '#1e7ba6' : '#2a6b11';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(x - 2.5, y - 2.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawZombies(ctx, zombies) {
  zombies.forEach((z) => {
    const x = BOARD.lawnX + z.x * BOARD.cellW;
    const y = BOARD.lawnY + (z.row + 0.5) * BOARD.cellH;
    const sway = Math.sin(z.stepPhase) * 3;
    const slowed = z.slowTimer > 0;

    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 28, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.strokeStyle = slowed ? '#4b6c8c' : '#3d4f63';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-5, 8);
    ctx.lineTo(-7 + sway, 26);
    ctx.moveTo(5, 8);
    ctx.lineTo(7 - sway, 26);
    ctx.stroke();

    // Brown coat torso
    ctx.fillStyle = slowed ? '#5b7896' : '#6e5239';
    ctx.strokeStyle = '#332418';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12, -12, 24, 24, 5);
    ctx.fill();
    ctx.stroke();

    // Red tie
    ctx.fillStyle = '#c1121f';
    ctx.fillRect(-3, -10, 5, 13);

    // Outstretched zombie arm (facing left)
    ctx.strokeStyle = slowed ? '#6fa3c7' : '#85a86a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(-24, -2 + (z.eating ? Math.sin(z.stepPhase * 3) * 4 : 0));
    ctx.stroke();

    // Head
    ctx.fillStyle = slowed ? '#7cb6d9' : '#96ba78';
    ctx.strokeStyle = '#3c522c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-2, -23, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-7, -25, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-8, -25, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Armor headgear (cone or bucket)
    if (z.type === 'conehead' && z.hp > 180) {
      ctx.fillStyle = '#f77f00';
      ctx.strokeStyle = '#994700';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -31);
      ctx.lineTo(10, -31);
      ctx.lineTo(-1, -55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (z.type === 'buckethead' && z.hp > 180) {
      ctx.fillStyle = '#adb5bd';
      ctx.strokeStyle = '#495057';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -47, 24, 20, 3);
      ctx.fill();
      ctx.stroke();
    }

    // HP bar
    if (z.hp < z.maxHp) {
      const ratio = Math.max(0, z.hp / z.maxHp);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(-18, -58, 36, 4);
      ctx.fillStyle = '#ff4d4d';
      ctx.fillRect(-18, -58, 36 * ratio, 4);
    }

    ctx.restore();
  });
}

function drawSuns(ctx, suns, time) {
  suns.forEach((s) => {
    const pulse = 1 + Math.sin(time * 6 + s.id) * 0.08;
    const alpha = s.life < 2 ? Math.max(0.25, s.life / 2) : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(s.x, s.y);
    ctx.scale(pulse, pulse);

    // Outer glow
    ctx.fillStyle = 'rgba(255, 230, 80, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 25, 0, Math.PI * 2);
    ctx.fill();

    // Sun rays
    ctx.fillStyle = '#ffbe0b';
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI * 2 * i) / 8 + time * 1.2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 14, Math.sin(a) * 14, 7, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }

    // Core
    ctx.fillStyle = '#fff07c';
    ctx.strokeStyle = '#e09f00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  });
}

function drawParticles(ctx, particles) {
  particles.forEach((p) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}
