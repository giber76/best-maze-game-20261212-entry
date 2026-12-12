// Canvas rendering: the lantern-lit maze, its filling map, and the counted
// run. The exit stays findable through its beacon, compass and golden gate.
import { CELL, VIEW } from "./config.js";
import { cellIndex } from "./maze.js";
import { exploredPercent } from "./world.js";
import { drawEndPanel, drawHelpPanel, drawTitlePanel } from "./panels.js";

export function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function cameraFor(state) {
  const mazeW = state.world.maze.cols * CELL;
  const mazeH = state.world.maze.rows * CELL;
  const focusX = state.player.x * CELL;
  const focusY = state.player.y * CELL;
  return {
    x: clamp(focusX - VIEW.mazeWidth / 2, Math.min(0, mazeW - VIEW.mazeWidth), Math.max(0, mazeW - VIEW.mazeWidth)),
    y: clamp(focusY - VIEW.height / 2, Math.min(0, mazeH - VIEW.height), Math.max(0, mazeH - VIEW.height)),
    mazeW,
    mazeH,
  };
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function drawGame(ctx, state) {
  const theme = state.world.recipe.theme;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = theme.fog;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawMazeViewport(ctx, state);
  drawSidebar(ctx, state);
  if (state.message && state.now < state.message.until) drawToast(ctx, state);
  if (state.mode === "title") drawTitlePanel(ctx, state);
  if (state.mode === "won" || state.mode === "lost") drawEndPanel(ctx, state);
  if (state.mode === "paused") drawHelpPanel(ctx, state, "PAUSED");
  if (state.mode === "help") drawHelpPanel(ctx, state, "HOW TO ESCAPE");
}

function drawMazeViewport(ctx, state) {
  const { world } = state;
  const theme = world.recipe.theme;
  const cam = cameraFor(state);
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.mazeWidth, VIEW.height);
  ctx.clip();
  const grad = ctx.createRadialGradient(430, 360, 80, 430, 360, 760);
  grad.addColorStop(0, theme.floorB);
  grad.addColorStop(1, theme.fog);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.mazeWidth, VIEW.height);
  ctx.translate(-cam.x + shakeX, -cam.y + shakeY);
  drawFloors(ctx, state, cam);
  drawTrail(ctx, state);
  drawPickups(ctx, state);
  drawExitGate(ctx, state);
  drawWalls(ctx, state, cam);
  drawPickupLabels(ctx, state);
  drawGuardians(ctx, state);
  drawPlayer(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
  drawLanternFog(ctx, state, cam);
  drawExitCompass(ctx, state);
  ctx.strokeStyle = "rgba(244,231,195,.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, VIEW.mazeWidth - 2, VIEW.height - 2);
}

function visibleCells(state, cam) {
  const maze = state.world.maze;
  return {
    x0: Math.max(0, Math.floor(cam.x / CELL) - 1),
    y0: Math.max(0, Math.floor(cam.y / CELL) - 1),
    x1: Math.min(maze.cols - 1, Math.ceil((cam.x + VIEW.mazeWidth) / CELL) + 1),
    y1: Math.min(maze.rows - 1, Math.ceil((cam.y + VIEW.height) / CELL) + 1),
  };
}

function drawFloors(ctx, state, cam) {
  const { world } = state;
  const theme = world.recipe.theme;
  const view = visibleCells(state, cam);
  for (let y = view.y0; y <= view.y1; y++) {
    for (let x = view.x0; x <= view.x1; x++) {
      const seen = world.seen.has(cellIndex(world.maze, x, y));
      ctx.fillStyle = (x + y) % 2 ? theme.floorA : theme.floorB;
      ctx.globalAlpha = seen ? 1 : 0.52;
      ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(255,255,255,.045)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x * CELL + 0.5, y * CELL + 0.5, CELL - 1, CELL - 1);
      if ((x * 7 + y * 13) % 11 === 0) {
        ctx.fillStyle = "rgba(255,225,160,.10)";
        ctx.beginPath();
        ctx.arc(x * CELL + 14, y * CELL + 40, 3, 0, 6.29);
        ctx.fill();
      }
    }
  }
}

function drawTrail(ctx, state) {
  ctx.fillStyle = "rgba(255,209,102,.34)";
  for (const point of state.trail) {
    ctx.beginPath();
    ctx.arc(point.x * CELL, point.y * CELL, 3.2, 0, 6.29);
    ctx.fill();
  }
}

function drawWalls(ctx, state, cam) {
  const { world } = state;
  const theme = world.recipe.theme;
  const view = visibleCells(state, cam);
  ctx.lineCap = "round";
  for (let pass = 0; pass < 3; pass++) {
    for (let y = view.y0; y <= view.y1; y++) {
      for (let x = view.x0; x <= view.x1; x++) {
        const cell = world.maze.cells[cellIndex(world.maze, x, y)];
        const left = x * CELL;
        const top = y * CELL;
        const segments = [];
        if (cell.walls.n) segments.push([left, top, left + CELL, top]);
        if (cell.walls.w) segments.push([left, top, left, top + CELL]);
        if (y === world.maze.rows - 1 && cell.walls.s) segments.push([left, top + CELL, left + CELL, top + CELL]);
        if (x === world.maze.cols - 1 && cell.walls.e) segments.push([left + CELL, top, left + CELL, top + CELL]);
        for (const [x1, y1, x2, y2] of segments) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          if (pass === 0) {
            ctx.strokeStyle = "rgba(0,0,0,.48)";
            ctx.lineWidth = 17;
            ctx.stroke();
          } else if (pass === 1) {
            ctx.strokeStyle = theme.wall;
            ctx.lineWidth = 13;
            ctx.stroke();
          } else {
            ctx.strokeStyle = theme.wallTop;
            ctx.lineWidth = 5;
            ctx.stroke();
            ctx.strokeStyle = theme.wallEdge;
            ctx.globalAlpha = 0.28;
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      }
    }
  }
}

function drawPickups(ctx, state) {
  const { world } = state;
  for (const trap of world.traps) {
    const cx = (trap.x + 0.5) * CELL;
    const cy = (trap.y + 0.5) * CELL;
    ctx.fillStyle = trap.armed ? "rgba(255,92,72,.20)" : "rgba(255,255,255,.06)";
    roundRect(ctx, cx - 19, cy - 19, 38, 38, 8);
    ctx.fill();
    ctx.fillStyle = trap.armed ? "#ff7a5c" : "#8b8b8b";
    for (const dx of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 5, cy + 11);
      ctx.lineTo(cx + dx, cy - 12);
      ctx.lineTo(cx + dx + 5, cy + 11);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (const gem of world.gems) {
    if (gem.taken) continue;
    const bob = Math.sin(state.now * 3 + gem.phase) * 3;
    diamond(ctx, (gem.x + 0.5) * CELL, (gem.y + 0.5) * CELL + bob, 9, "#63f2d6", "#d9fff5");
  }
  for (const oil of world.oils) {
    if (oil.taken) continue;
    const cx = (oil.x + 0.5) * CELL;
    const cy = (oil.y + 0.5) * CELL;
    glow(ctx, cx, cy, 30, "rgba(255,166,66,.42)");
    ctx.fillStyle = "#ff9f43";
    roundRect(ctx, cx - 8, cy - 13, 16, 27, 6);
    ctx.fill();
    ctx.fillStyle = "#fff0bd";
    ctx.fillRect(cx - 3, cy - 19, 6, 7);
  }
  for (const heart of world.hearts) {
    if (heart.taken) continue;
    drawHeart(ctx, (heart.x + 0.5) * CELL, (heart.y + 0.5) * CELL, 13, "#ff5d7a");
  }
  for (const shard of world.shards) {
    if (shard.taken) continue;
    const cx = (shard.x + 0.5) * CELL;
    const cy = (shard.y + 0.5) * CELL + Math.sin(state.now * 2.4 + shard.phase) * 4;
    glow(ctx, cx, cy, 46, "rgba(255,209,102,.55)");
    diamond(ctx, cx, cy, 17, "#ffd166", "#fff6cf");
  }
}

function drawExitGate(ctx, state) {
  const { world } = state;
  const cx = (world.exit.x + 0.5) * CELL;
  const cy = (world.exit.y + 0.5) * CELL;
  const open = state.gateOpen;
  glow(ctx, cx, cy, open ? 92 : 58, open ? "rgba(255,209,102,.72)" : "rgba(255,209,102,.34)");
  ctx.fillStyle = open ? "#ffe9a8" : "#8a6a2f";
  roundRect(ctx, cx - 24, cy - 27, 48, 54, 22);
  ctx.fill();
  ctx.fillStyle = open ? "#fff8dc" : "#3b2c14";
  roundRect(ctx, cx - 16, cy - 19, 32, 46, 16);
  ctx.fill();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 3;
  roundRect(ctx, cx - 24, cy - 27, 48, 54, 22);
  ctx.stroke();
  if (!open) {
    ctx.strokeStyle = "#d8d8d8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy - 10);
    ctx.lineTo(cx + 20, cy + 12);
    ctx.moveTo(cx + 20, cy - 10);
    ctx.lineTo(cx - 20, cy + 12);
    ctx.stroke();
  }
  const beam = ctx.createLinearGradient(cx, cy - 170, cx, cy);
  beam.addColorStop(0, "rgba(255,209,102,0)");
  beam.addColorStop(1, open ? "rgba(255,209,102,.42)" : "rgba(255,209,102,.18)");
  ctx.fillStyle = beam;
  ctx.fillRect(cx - 7, cy - 170, 14, 170);
}

function drawPickupLabels(ctx, state) {
  for (const oil of state.world.oils) {
    if (!oil.taken) label(ctx, "OIL", (oil.x + 0.5) * CELL, (oil.y + 0.5) * CELL + 27, 10, "#ffd9a0");
  }
  for (const shard of state.world.shards) {
    if (!shard.taken) label(ctx, "SUN SHARD", (shard.x + 0.5) * CELL, (shard.y + 0.5) * CELL + 34, 10, "#ffe9a8");
  }
  const exit = state.world.exit;
  label(ctx, state.gateOpen ? "EXIT — GO!" : "EXIT GATE", (exit.x + 0.5) * CELL, (exit.y + 0.5) * CELL - 39, 13, "#ffe9a8");
}

function drawGuardians(ctx, state) {
  for (const guardian of state.world.guardians) {
    const cx = guardian.x * CELL;
    const cy = guardian.y * CELL + Math.sin(state.now * 4 + guardian.phase) * 3;
    glow(ctx, cx, cy, 42, "rgba(150,90,255,.34)");
    ctx.fillStyle = "#17102b";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 25);
    ctx.quadraticCurveTo(cx + 22, cy - 8, cx + 17, cy + 22);
    ctx.quadraticCurveTo(cx + 7, cy + 14, cx, cy + 24);
    ctx.quadraticCurveTo(cx - 8, cy + 14, cx - 17, cy + 22);
    ctx.quadraticCurveTo(cx - 22, cy - 8, cx, cy - 25);
    ctx.fill();
    ctx.strokeStyle = state.world.recipe.theme.guardian;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#ffdf6b";
    ctx.beginPath();
    ctx.arc(cx - 7, cy - 5, 3.4, 0, 6.29);
    ctx.arc(cx + 7, cy - 5, 3.4, 0, 6.29);
    ctx.fill();
    if (guardian.state === "hunt") label(ctx, "!", cx, cy - 34, 20, "#ffdf6b");
  }
}

function drawPlayer(ctx, state) {
  const player = state.player;
  const cx = player.x * CELL;
  const cy = player.y * CELL;
  const blink = player.invuln > 0 && Math.floor(state.now * 12) % 2 === 0;
  ctx.globalAlpha = blink ? 0.45 : 1;
  glow(ctx, cx, cy, 62, "rgba(255,190,80,.50)");
  ctx.fillStyle = "rgba(0,0,0,.38)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 21, 18, 6, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = "#f2b544";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 27);
  ctx.quadraticCurveTo(cx + 20, cy - 4, cx + 15, cy + 21);
  ctx.lineTo(cx - 15, cy + 21);
  ctx.quadraticCurveTo(cx - 20, cy - 4, cx, cy - 27);
  ctx.fill();
  ctx.fillStyle = "#7a3d16";
  ctx.beginPath();
  ctx.arc(cx, cy - 12, 11, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = "#ffe0b5";
  ctx.beginPath();
  ctx.arc(cx, cy - 10, 7.5, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = "#2b1a0c";
  ctx.beginPath();
  ctx.arc(cx - 3, cy - 11, 1.5, 0, 6.29);
  ctx.arc(cx + 3, cy - 11, 1.5, 0, 6.29);
  ctx.fill();
  const lx = cx + player.facing.x * 23;
  const ly = cy + 8 + player.facing.y * 13;
  glow(ctx, lx, ly, 34, "rgba(255,220,120,.85)");
  ctx.strokeStyle = "#5b3512";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + player.facing.x * 10, cy + 4);
  ctx.lineTo(lx, ly - 8);
  ctx.stroke();
  ctx.fillStyle = "#fff3bf";
  roundRect(ctx, lx - 8, ly - 10, 16, 20, 5);
  ctx.fill();
  ctx.strokeStyle = "#8a5a18";
  ctx.lineWidth = 2;
  roundRect(ctx, lx - 8, ly - 10, 16, 20, 5);
  ctx.stroke();
  ctx.globalAlpha = 1;
  label(ctx, "YOU", cx, cy - 39, 11, "#fff0bd");
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x * CELL, particle.y * CELL, particle.size, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  ctx.font = "700 17px Georgia, serif";
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x * CELL, floater.y * CELL);
  }
  ctx.globalAlpha = 1;
  if (state.pingRing > 0) {
    const radius = (1 - state.pingRing) * 260 + 30;
    ctx.strokeStyle = `rgba(125,240,255,${state.pingRing * 0.8})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(state.player.x * CELL, state.player.y * CELL, radius, 0, 6.29);
    ctx.stroke();
  }
}

function drawLanternFog(ctx, state, cam) {
  const px = state.player.x * CELL - cam.x;
  const py = state.player.y * CELL - cam.y;
  const radius = state.world.recipe.lightRadius + (state.oilTimer > 0 ? 95 : 0);
  const fog = ctx.createRadialGradient(px, py, radius * 0.42, px, py, radius * 1.55);
  fog.addColorStop(0, "rgba(2,8,14,0)");
  fog.addColorStop(0.72, "rgba(2,8,14,.20)");
  fog.addColorStop(1, "rgba(2,8,14,.58)");
  ctx.fillStyle = fog;
  ctx.fillRect(0, 0, VIEW.mazeWidth, VIEW.height);
}

function drawExitCompass(ctx, state) {
  const dx = state.world.exit.x + 0.5 - state.player.x;
  const dy = state.world.exit.y + 0.5 - state.player.y;
  const distance = Math.round(Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);
  const x = VIEW.mazeWidth - 118;
  const y = 42;
  ctx.fillStyle = "rgba(5,18,26,.78)";
  roundRect(ctx, x - 86, y - 27, 172, 54, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,.65)";
  ctx.lineWidth = 1.5;
  roundRect(ctx, x - 86, y - 27, 172, 54, 14);
  ctx.stroke();
  ctx.save();
  ctx.translate(x - 58, y);
  ctx.rotate(angle);
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 17px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(state.gateOpen ? "EXIT OPEN" : "EXIT GATE", x - 32, y - 2);
  ctx.font = "14px Georgia, serif";
  ctx.fillStyle = "#cfe8dc";
  ctx.fillText(`${distance} cells away`, x - 32, y + 18);
}

export function drawSidebar(ctx, state) {
  const x = VIEW.sidebarX;
  const theme = state.world.recipe.theme;
  ctx.fillStyle = "#071824";
  ctx.fillRect(x, 0, VIEW.width - x, VIEW.height);
  ctx.fillStyle = theme.wall;
  ctx.fillRect(x, 0, 5, VIEW.height);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 25px Georgia, serif";
  ctx.fillText("LANTERNFALL", x + 24, 42);
  ctx.fillStyle = "#cfe8dc";
  ctx.font = "15px Georgia, serif";
  ctx.fillText(`Depth ${state.level} · ${theme.name}`, x + 24, 66);

  statBox(ctx, x + 24, 84, 126, "TIME", formatTime(state.time));
  statBox(ctx, x + 162, 84, 126, "STEPS", String(state.steps));
  statBox(ctx, x + 24, 156, 126, "SCORE", String(state.score));
  statBox(ctx, x + 162, 156, 126, "PAR", formatTime(state.world.recipe.parSeconds));

  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 16px Georgia, serif";
  ctx.fillText(`Sun Shards  ${state.shardsGot}/${state.world.shards.length}`, x + 24, 252);
  for (let i = 0; i < state.world.shards.length; i++) {
    diamond(ctx, x + 42 + i * 34, 276, 12, i < state.shardsGot ? "#ffd166" : "#44545c", "#fff6cf");
  }
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, x + 218 + i * 30, 276, 11, i < state.player.hearts ? "#ff5d7a" : "#44545c");
  }
  ctx.fillStyle = state.gateOpen ? "#ffe9a8" : "#9fc4b5";
  ctx.font = "700 15px Georgia, serif";
  ctx.fillText(state.gateOpen ? "Gate open — run for the EXIT!" : "Collect every shard to open the gate", x + 24, 306);

  drawMinimap(ctx, state, x + 24, 344, 264, 178);
  meter(ctx, x + 24, 566, 264, "DASH  [Space]", 1 - state.player.dashCooldown / 1.6, "#ffd166");
  meter(ctx, x + 24, 604, 264, "ECHO PING  [E / click]", state.pingCooldown <= 0 ? 1 : 1 - state.pingCooldown / 6, "#7df0ff");
  ctx.fillStyle = "#cfe8dc";
  ctx.font = "14px Georgia, serif";
  const lines = [
    "WASD / arrows — move",
    "Space — dash through danger",
    "E or click — echo ping reveals map",
    "P pause · R restart · M mute",
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 24, 664 + i * 24));
  if (state.muted) label(ctx, "MUTED", x + 258, 42, 12, "#9fc4b5");
}

function statBox(ctx, x, y, width, name, value) {
  ctx.fillStyle = "rgba(255,255,255,.055)";
  roundRect(ctx, x, y, width, 58, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,.28)";
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, width, 58, 10);
  ctx.stroke();
  ctx.fillStyle = "#9fc4b5";
  ctx.font = "700 12px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(name, x + 12, y + 20);
  ctx.fillStyle = "#fff3cf";
  ctx.font = "700 27px Georgia, serif";
  ctx.fillText(value, x + 12, y + 49);
}

function meter(ctx, x, y, width, name, fraction, color) {
  ctx.fillStyle = "#cfe8dc";
  ctx.font = "700 12px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(name, x, y);
  ctx.fillStyle = "rgba(255,255,255,.10)";
  roundRect(ctx, x, y + 7, width, 10, 5);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y + 7, Math.max(10, width * clamp(fraction, 0, 1)), 10, 5);
  ctx.fill();
}

export function drawMinimap(ctx, state, x, y, width, height) {
  const { world } = state;
  const theme = world.recipe.theme;
  ctx.fillStyle = "rgba(0,0,0,.34)";
  roundRect(ctx, x - 6, y - 28, width + 12, height + 42, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,.38)";
  ctx.lineWidth = 1.5;
  roundRect(ctx, x - 6, y - 28, width + 12, height + 42, 12);
  ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 14px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("MAP FILLS AS YOU EXPLORE", x, y - 9);
  ctx.textAlign = "right";
  ctx.fillText(`${exploredPercent(world)}%`, x + width, y - 9);
  const cellW = width / world.maze.cols;
  const cellH = height / world.maze.rows;
  for (const cell of world.maze.cells) {
    const key = cellIndex(world.maze, cell.x, cell.y);
    const explored = world.explored.has(key);
    const seen = world.seen.has(key);
    ctx.fillStyle = explored ? "#d9a84e" : seen ? theme.wallTop : "#10222e";
    ctx.globalAlpha = explored ? 0.92 : seen ? 0.58 : 1;
    ctx.fillRect(x + cell.x * cellW, y + cell.y * cellH, Math.ceil(cellW), Math.ceil(cellH));
    ctx.globalAlpha = 1;
    if (seen) {
      ctx.strokeStyle = "rgba(4,16,20,.72)";
      ctx.lineWidth = 1.4;
      const left = x + cell.x * cellW;
      const top = y + cell.y * cellH;
      ctx.beginPath();
      if (cell.walls.n) { ctx.moveTo(left, top); ctx.lineTo(left + cellW, top); }
      if (cell.walls.w) { ctx.moveTo(left, top); ctx.lineTo(left, top + cellH); }
      if (cell.walls.s) { ctx.moveTo(left, top + cellH); ctx.lineTo(left + cellW, top + cellH); }
      if (cell.walls.e) { ctx.moveTo(left + cellW, top); ctx.lineTo(left + cellW, top + cellH); }
      ctx.stroke();
    }
  }
  for (const shard of world.shards) {
    if (shard.taken || !world.seen.has(cellIndex(world.maze, shard.x, shard.y))) continue;
    diamond(ctx, x + (shard.x + 0.5) * cellW, y + (shard.y + 0.5) * cellH, 5, "#ffd166", "#ffffff");
  }
  const exitSeen = world.seen.has(cellIndex(world.maze, world.exit.x, world.exit.y)) || state.gateOpen;
  if (exitSeen) {
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(x + world.exit.x * cellW - 1, y + world.exit.y * cellH - 1, cellW + 2, cellH + 2);
    label(ctx, "EXIT", Math.max(x + 18, Math.min(x + width - 18, x + (world.exit.x + 0.5) * cellW)), world.exit.y < 2 ? y + (world.exit.y + 1) * cellH + 12 : y + world.exit.y * cellH - 4, 10, "#ffe9a8");
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x + state.player.x * cellW, y + state.player.y * cellH, 5, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = "#ff9f43";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawToast(ctx, state) {
  ctx.textAlign = "center";
  ctx.font = "700 21px Georgia, serif";
  const width = Math.min(620, ctx.measureText(state.message.text).width + 48);
  ctx.fillStyle = "rgba(5,18,26,.86)";
  roundRect(ctx, VIEW.mazeWidth / 2 - 92 - width / 2, 24, width, 52, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,.72)";
  ctx.lineWidth = 1.5;
  roundRect(ctx, VIEW.mazeWidth / 2 - 92 - width / 2, 24, width, 52, 16);
  ctx.stroke();
  ctx.fillStyle = "#fff3cf";
  ctx.fillText(state.message.text, VIEW.mazeWidth / 2 - 92, 58);
}

export function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

export function diamond(ctx, cx, cy, size, fill, core) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx + size * 0.72, cy);
  ctx.lineTo(cx, cy + size);
  ctx.lineTo(cx - size * 0.72, cy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size * 0.48);
  ctx.lineTo(cx + size * 0.34, cy);
  ctx.lineTo(cx, cy + size * 0.48);
  ctx.lineTo(cx - size * 0.34, cy);
  ctx.closePath();
  ctx.fill();
}

export function drawHeart(ctx, cx, cy, size, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.85);
  ctx.bezierCurveTo(cx - size * 1.25, cy, cx - size * 0.72, cy - size, cx, cy - size * 0.32);
  ctx.bezierCurveTo(cx + size * 0.72, cy - size, cx + size * 1.25, cy, cx, cy + size * 0.85);
  ctx.fill();
}

function glow(ctx, cx, cy, radius, color) {
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, 6.29);
  ctx.fill();
}

function label(ctx, text, x, y, size, color) {
  ctx.font = `700 ${size}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(0,0,0,.55)";
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
