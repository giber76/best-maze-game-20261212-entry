// Lanternfall game loop: smooth lantern movement, hunting guardians, a map
// that fills gold behind you, and every run timed and counted.
import { SCORE, VIEW } from "./config.js";
import { createAudio } from "./audio.js";
import { createInput } from "./input.js";
import { bfsPath, cellIndex } from "./maze.js";
import { drawGame } from "./render.js";
import { stageShot } from "./shots.js";
import { createLevel, exploredPercent, markExplored, revealAround } from "./world.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261212);
const audio = createAudio();

const state = {
  mode: "title",
  level: 1,
  seed,
  world: null,
  player: null,
  time: 0,
  steps: 0,
  score: 0,
  levelStartScore: 0,
  shardsGot: 0,
  gateOpen: false,
  stars: 0,
  message: null,
  particles: [],
  floaters: [],
  trail: [],
  pingCooldown: 0,
  pingRing: 0,
  oilTimer: 0,
  shake: 0,
  now: 0,
  muted: false,
  lastCell: null,
  stepSoundAt: 0,
};

function startLevel(level, keepScore = false) {
  state.mode = "playing";
  state.level = level;
  state.world = createLevel(level, seed);
  state.player = {
    x: state.world.start.x + 0.5,
    y: state.world.start.y + 0.5,
    vx: 0,
    vy: 0,
    facing: { x: 1, y: 0 },
    hearts: 3,
    invuln: 0,
    dashTime: 0,
    dashCooldown: 0,
    dashDir: { x: 1, y: 0 },
  };
  state.time = 0;
  state.steps = 0;
  if (!keepScore) state.score = 0;
  state.levelStartScore = state.score;
  state.shardsGot = 0;
  state.gateOpen = false;
  state.stars = 0;
  state.particles = [];
  state.floaters = [];
  state.trail = [{ x: state.player.x, y: state.player.y }];
  state.pingCooldown = 0;
  state.pingRing = 0;
  state.oilTimer = 0;
  state.shake = 0;
  state.lastCell = { ...state.world.start };
  markExplored(state.world, state.world.start);
  revealAround(state.world, state.world.start, 2);
  say(`Depth ${level}: find ${state.world.shards.length} Sun Shards`, 3.2);
}

function say(text, seconds = 2.4) {
  state.message = { text, until: state.now + seconds };
}

function playerCell() {
  return {
    x: Math.max(0, Math.min(state.world.maze.cols - 1, Math.floor(state.player.x))),
    y: Math.max(0, Math.min(state.world.maze.rows - 1, Math.floor(state.player.y))),
  };
}

function wallSegmentsNear(x, y) {
  const maze = state.world.maze;
  const segments = [];
  for (let cy = Math.floor(y) - 1; cy <= Math.floor(y) + 1; cy++) {
    for (let cx = Math.floor(x) - 1; cx <= Math.floor(x) + 1; cx++) {
      if (cx < 0 || cy < 0 || cx >= maze.cols || cy >= maze.rows) continue;
      const cell = maze.cells[cellIndex(maze, cx, cy)];
      if (cell.walls.n) segments.push([cx, cy, cx + 1, cy]);
      if (cell.walls.w) segments.push([cx, cy, cx, cy + 1]);
      if (cell.walls.s) segments.push([cx, cy + 1, cx + 1, cy + 1]);
      if (cell.walls.e) segments.push([cx + 1, cy, cx + 1, cy + 1]);
    }
  }
  return segments;
}

function circleHitsWall(x, y, radius) {
  for (const [x1, y1, x2, y2] of wallSegmentsNear(x, y)) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
    const nearestX = x1 + t * dx;
    const nearestY = y1 + t * dy;
    if (Math.hypot(x - nearestX, y - nearestY) < radius + 0.09) return true;
  }
  return false;
}

function movePlayer(dt, axis) {
  const player = state.player;
  const dashing = player.dashTime > 0;
  const speed = dashing ? 9.2 : 4.35;
  const dir = dashing ? player.dashDir : axis;
  if (axis.moving && !dashing) player.facing = { x: axis.x, y: axis.y };
  if (!dir.moving && !dashing) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const nextX = player.x + dir.x * speed * dt;
  const nextY = player.y + dir.y * speed * dt;
  if (!circleHitsWall(nextX, player.y, 0.30)) player.x = nextX;
  if (!circleHitsWall(player.x, nextY, 0.30)) player.y = nextY;
  player.x = Math.max(0.32, Math.min(state.world.maze.cols - 0.32, player.x));
  player.y = Math.max(0.32, Math.min(state.world.maze.rows - 0.32, player.y));
  if (dashing) burst(player.x, player.y, "#ffd166", 2, 0.7);
  const cell = playerCell();
  if (cell.x !== state.lastCell.x || cell.y !== state.lastCell.y) {
    state.lastCell = cell;
    state.steps++;
    state.trail.push({ x: player.x, y: player.y });
    if (state.trail.length > 220) state.trail.shift();
    markExplored(state.world, cell);
    revealAround(state.world, cell, state.oilTimer > 0 ? 3 : 2);
    if (state.now > state.stepSoundAt) {
      audio.step();
      state.stepSoundAt = state.now + 0.24;
    }
  }
}

function burst(x, y, color, count = 14, power = 1) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.7 + Math.random() * 1.8) * power;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.5,
      life: 0.65,
      maxLife: 0.65,
      size: 2 + Math.random() * 3.5,
      color,
    });
  }
}

function floater(x, y, text, color = "#ffe9a8") {
  state.floaters.push({ x, y, text, color, life: 1 });
}

function hurtPlayer(reason) {
  const player = state.player;
  if (player.invuln > 0 || state.mode !== "playing") return;
  player.hearts--;
  player.invuln = 1.35;
  state.shake = 9;
  burst(player.x, player.y, "#ff7a5c", 22, 1.2);
  audio.hurt();
  if (player.hearts <= 0) {
    state.mode = "lost";
    audio.lose();
    say("The lantern goes out", 3);
  } else {
    say(`${reason} — ${player.hearts} ${player.hearts === 1 ? "heart" : "hearts"} left`, 2.2);
  }
}

function collectPickups() {
  const player = state.player;
  const near = (item) => Math.hypot(player.x - (item.x + 0.5), player.y - (item.y + 0.5)) < 0.58;
  for (const shard of state.world.shards) {
    if (shard.taken || !near(shard)) continue;
    shard.taken = true;
    state.shardsGot++;
    state.score += SCORE.shard;
    burst(shard.x + 0.5, shard.y + 0.5, "#ffd166", 30, 1.3);
    floater(shard.x + 0.5, shard.y, `+${SCORE.shard} SUN SHARD`);
    audio.shard();
    if (state.shardsGot >= state.world.shards.length) {
      state.gateOpen = true;
      revealAround(state.world, state.world.exit, 2);
      say("The EXIT gate is open — run!", 3.4);
      audio.gate();
    } else {
      say(`Sun Shard ${state.shardsGot}/${state.world.shards.length} — the gate still sleeps`, 2.4);
    }
  }
  for (const gem of state.world.gems) {
    if (gem.taken || !near(gem)) continue;
    gem.taken = true;
    state.score += SCORE.gem;
    burst(gem.x + 0.5, gem.y + 0.5, "#63f2d6", 10, 0.8);
    floater(gem.x + 0.5, gem.y, `+${SCORE.gem}`, "#9ffce8");
    audio.gem();
  }
  for (const oil of state.world.oils) {
    if (oil.taken || !near(oil)) continue;
    oil.taken = true;
    state.oilTimer = 18;
    state.score += SCORE.oil;
    revealAround(state.world, playerCell(), 4);
    floater(oil.x + 0.5, oil.y, "LANTERN BRIGHTER", "#ffd9a0");
    say("Lantern oil: wider light for 18 seconds", 2.4);
    audio.gem();
  }
  for (const heart of state.world.hearts) {
    if (heart.taken || !near(heart)) continue;
    heart.taken = true;
    if (player.hearts < 3) player.hearts++;
    state.score += SCORE.heart;
    floater(heart.x + 0.5, heart.y, "+1 HEART", "#ffb3c2");
    audio.shard();
  }
  for (const trap of state.world.traps) {
    trap.cooldown = Math.max(0, trap.cooldown - 1 / 60);
    trap.armed = trap.cooldown <= 0;
    const cell = playerCell();
    if (trap.armed && cell.x === trap.x && cell.y === trap.y && Math.hypot(player.x - (trap.x + 0.5), player.y - (trap.y + 0.5)) < 0.34) {
      trap.cooldown = 2.5;
      trap.armed = false;
      hurtPlayer("Spikes bite");
    }
  }
  const cell = playerCell();
  if (state.gateOpen && cell.x === state.world.exit.x && cell.y === state.world.exit.y) {
    winLevel();
  } else if (!state.gateOpen && cell.x === state.world.exit.x && cell.y === state.world.exit.y) {
    say(`Locked: ${state.world.shards.length - state.shardsGot} Sun Shard(s) still missing`, 1.6);
  }
}

function winLevel() {
  const par = state.world.recipe.parSeconds;
  state.stars = 1 + (state.time <= par ? 1 : 0) + (state.player.hearts >= 3 ? 1 : 0);
  state.score += SCORE.escape + state.player.hearts * SCORE.heartBonus;
  state.score += Math.max(0, Math.round((par - state.time) * 5));
  state.score += exploredPercent(state.world) * 2;
  state.mode = "won";
  burst(state.player.x, state.player.y, "#ffd166", 70, 1.8);
  audio.win();
  say("You found the way out!", 3);
}

function updateGuardians(dt) {
  const cell = playerCell();
  for (const guardian of state.world.guardians) {
    guardian.repath -= dt;
    const guardianCell = { x: Math.floor(guardian.x), y: Math.floor(guardian.y) };
    if (guardian.repath <= 0) {
      guardian.repath = 0.45;
      const huntPath = bfsPath(state.world.maze, guardianCell, cell);
      if (huntPath.length > 1 && huntPath.length <= 11) {
        guardian.path = huntPath.slice(1);
        guardian.state = "hunt";
      } else {
        guardian.state = "patrol";
        const wander = {
          x: Math.max(0, Math.min(state.world.maze.cols - 1, guardian.home.x + Math.round((Math.random() - 0.5) * 8))),
          y: Math.max(0, Math.min(state.world.maze.rows - 1, guardian.home.y + Math.round((Math.random() - 0.5) * 8))),
        };
        guardian.path = bfsPath(state.world.maze, guardianCell, wander).slice(1, 7);
      }
    }
    const target = guardian.path[0];
    if (target) {
      const tx = target.x + 0.5;
      const ty = target.y + 0.5;
      const dx = tx - guardian.x;
      const dy = ty - guardian.y;
      const distance = Math.hypot(dx, dy);
      const speed = guardian.speed * (guardian.state === "hunt" ? 1 : 0.62);
      if (distance < 0.08) guardian.path.shift();
      else {
        guardian.x += (dx / distance) * speed * dt;
        guardian.y += (dy / distance) * speed * dt;
      }
    }
    if (Math.hypot(guardian.x - state.player.x, guardian.y - state.player.y) < 0.55) {
      hurtPlayer("A guardian catches you");
      const dx = state.player.x - guardian.x;
      const dy = state.player.y - guardian.y;
      const length = Math.hypot(dx, dy) || 1;
      const knockX = state.player.x + (dx / length) * 0.8;
      const knockY = state.player.y + (dy / length) * 0.8;
      if (!circleHitsWall(knockX, knockY, 0.30)) {
        state.player.x = knockX;
        state.player.y = knockY;
      }
    }
  }
}

function updateEffects(dt) {
  state.particles = state.particles.filter((particle) => {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 1.6 * dt;
    return particle.life > 0;
  });
  state.floaters = state.floaters.filter((item) => {
    item.life -= dt * 0.75;
    item.y -= dt * 0.55;
    return item.life > 0;
  });
  state.shake = Math.max(0, state.shake - dt * 26);
  state.pingRing = Math.max(0, state.pingRing - dt * 1.4);
}

function update(dt, axisOverride = null) {
  state.now += dt;
  updateEffects(dt);
  if (state.mode !== "playing") return;
  state.time += dt;
  state.pingCooldown = Math.max(0, state.pingCooldown - dt);
  state.oilTimer = Math.max(0, state.oilTimer - dt);
  state.player.invuln = Math.max(0, state.player.invuln - dt);
  state.player.dashTime = Math.max(0, state.player.dashTime - dt);
  state.player.dashCooldown = Math.max(0, state.player.dashCooldown - dt);
  movePlayer(dt, axisOverride || input.axis());
  collectPickups();
  if (state.mode === "playing") updateGuardians(dt);
}

function confirm() {
  audio.unlock();
  if (state.mode === "title") {
    state.mode = "playing";
    say(`Find ${state.world.shards.length} Sun Shards, then run for the EXIT`, 3);
  } else if (state.mode === "won") {
    const score = state.score;
    startLevel(state.level + 1, true);
    state.score = score;
    state.levelStartScore = score;
    state.mode = "playing";
  } else if (state.mode === "lost") {
    const score = state.levelStartScore;
    startLevel(state.level, true);
    state.score = score;
    state.levelStartScore = score;
    state.mode = "playing";
  } else if (state.mode === "paused" || state.mode === "help") {
    state.mode = "playing";
  }
}

function dash() {
  audio.unlock();
  if (state.mode !== "playing" || state.player.dashCooldown > 0) return;
  const axis = input.axis();
  state.player.dashDir = axis.moving ? { x: axis.x, y: axis.y, moving: true } : { ...state.player.facing, moving: true };
  state.player.facing = { x: state.player.dashDir.x, y: state.player.dashDir.y };
  state.player.dashTime = 0.22;
  state.player.dashCooldown = 1.6;
  state.player.invuln = Math.max(state.player.invuln, 0.38);
  audio.dash();
}

function ping() {
  audio.unlock();
  if (state.mode !== "playing" || state.pingCooldown > 0) return;
  state.pingCooldown = 6;
  state.pingRing = 1;
  const newly = revealAround(state.world, playerCell(), 5);
  state.score += Math.min(60, newly * SCORE.pingReveal);
  const dx = state.world.exit.x + 0.5 - state.player.x;
  const dy = state.world.exit.y + 0.5 - state.player.y;
  const compass = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "east" : "west") : dy > 0 ? "south" : "north";
  say(`Echo ping: map revealed · EXIT lies ${compass}`, 2.6);
  audio.ping();
}

const input = createInput(canvas, {
  dash,
  ping,
  confirm,
  pause() {
    if (state.mode === "playing") state.mode = "paused";
    else if (state.mode === "paused") state.mode = "playing";
  },
  restart() {
    if (state.mode === "title") return;
    const score = state.levelStartScore;
    startLevel(state.level, true);
    state.score = score;
    state.levelStartScore = score;
    state.mode = "playing";
    say("Depth restarted — timer and steps reset", 2.2);
  },
  mute() {
    state.muted = audio.toggleMute();
    say(state.muted ? "Sound muted" : "Sound on", 1.4);
  },
  help() {
    if (state.mode === "playing") state.mode = "help";
    else if (state.mode === "help") state.mode = "playing";
  },
  pointer(point) {
    audio.unlock();
    if (state.mode !== "playing") {
      confirm();
      return;
    }
    if (point.x < VIEW.mazeWidth) ping();
  },
});

startLevel(1);
state.mode = "title";
document.getElementById("fallback")?.remove();
const shot = params.get("shot");
if (shot) stageShot(state, shot, { startLevel, say, burst, playerCell });
window.__lantern = state;
window.__lanternApi = { startLevel, confirm, dash, ping, update, playerCell };

let previous = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - previous) / 1000);
  previous = nowMs;
  if (!shot) update(dt);
  else {
    state.now += dt;
    updateEffects(dt);
  }
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (params.get("test") === "1") runBrowserSelfTest();

function runBrowserSelfTest() {
  const results = [];
  try {
    startLevel(1);
    state.mode = "playing";
    const route = [];
    let cursor = { ...state.world.start };
    for (const shard of state.world.shards) {
      route.push(...bfsPath(state.world.maze, cursor, shard).slice(1));
      cursor = { x: shard.x, y: shard.y };
    }
    route.push(...bfsPath(state.world.maze, cursor, state.world.exit).slice(1));
    for (const waypoint of route) {
      for (let guard = 0; guard < 240; guard++) {
        const dx = waypoint.x + 0.5 - state.player.x;
        const dy = waypoint.y + 0.5 - state.player.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 0.09) break;
        state.player.hearts = 3;
        state.player.invuln = 2;
        update(1 / 60, { x: dx / distance, y: dy / distance, moving: true });
        if (state.mode === "won") break;
      }
      if (state.mode === "won") break;
    }
    results.push(`mode=${state.mode}`);
    results.push(`shards=${state.shardsGot}/${state.world.shards.length}`);
    results.push(`gate=${state.gateOpen}`);
    results.push(`steps=${state.steps}`);
    results.push(`time=${state.time.toFixed(1)}`);
    results.push(`explored=${exploredPercent(state.world)}%`);
    results.push(`score=${state.score}`);
    const beforeRestart = state.level;
    startLevel(beforeRestart);
    results.push(`restartMode=${state.mode}`);
    results.push(`restartSteps=${state.steps}`);
  } catch (error) {
    results.push(`error=${error.message}`);
  }
  const node = document.createElement("pre");
  node.id = "selftest";
  node.textContent = `LANTERNFALL-TEST ${results.join(" ")}`;
  document.body.appendChild(node);
  document.title = node.textContent;
}
