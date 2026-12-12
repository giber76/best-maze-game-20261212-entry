// Deterministic screenshot staging. Each shot is a real game state reached
// by walking real BFS routes through the generated maze, then rendered by
// the ordinary draw code: title over a live maze, a hunted mid-run, a deeper
// ember depth, and the escape ledger.
import { bfsPath } from "./maze.js";
import { markExplored, revealAround } from "./world.js";

function walkRoute(state, targets, fraction = 1) {
  let cursor = { ...state.world.start };
  const route = [{ ...cursor }];
  for (const target of targets) {
    route.push(...bfsPath(state.world.maze, cursor, target).slice(1));
    cursor = { x: target.x, y: target.y };
  }
  const steps = Math.max(1, Math.floor((route.length - 1) * fraction));
  state.trail = [];
  for (let i = 0; i <= steps; i++) {
    const cell = route[i];
    markExplored(state.world, cell);
    revealAround(state.world, cell, 2);
    state.trail.push({ x: cell.x + 0.5, y: cell.y + 0.5 });
  }
  const here = route[steps];
  const next = route[Math.min(route.length - 1, steps + 1)];
  state.player.x = here.x + 0.5 + (next.x - here.x) * 0.28;
  state.player.y = here.y + 0.5 + (next.y - here.y) * 0.28;
  state.player.facing = {
    x: Math.sign(next.x - here.x) || 1,
    y: Math.sign(next.y - here.y),
  };
  state.lastCell = { ...here };
  state.steps = steps + 17;
  return route;
}

function collect(state, count, score) {
  state.world.shards.forEach((shard, index) => {
    shard.taken = index < count;
  });
  state.shardsGot = count;
  state.gateOpen = count >= state.world.shards.length;
  state.score = score;
}

export function stageShot(state, shot, api) {
  if (shot === "cover") {
    api.startLevel(1);
    walkRoute(state, [state.world.shards[0], state.world.shards[1]], 0.62);
    collect(state, 1, 1240);
    state.time = 42;
    state.mode = "title";
    state.message = null;
    api.burst(state.player.x, state.player.y, "#ffd166", 18, 0.9);
    return;
  }
  if (shot === "play") {
    api.startLevel(1);
    walkRoute(state, [state.world.shards[0], state.world.shards[1]], 0.78);
    collect(state, 1, 1480);
    state.time = 67;
    state.mode = "playing";
    state.pingRing = 0.72;
    state.pingCooldown = 2.4;
    state.player.dashCooldown = 0.55;
    const guardian = state.world.guardians[0];
    if (guardian) {
      guardian.x = state.player.x - state.player.facing.x * 2.4;
      guardian.y = state.player.y - state.player.facing.y * 2.4 + 0.4;
      guardian.state = "hunt";
    }
    api.say("Sun Shard 1/3 — a guardian has your scent!", 99);
    api.burst(state.player.x, state.player.y, "#7df0ff", 16, 0.8);
    return;
  }
  if (shot === "depth") {
    api.startLevel(3);
    state.score = 4860;
    walkRoute(state, [state.world.shards[0], state.world.shards[1], state.world.shards[2]], 0.86);
    collect(state, 3, 4860);
    state.time = 118;
    state.mode = "playing";
    state.player.hearts = 2;
    state.oilTimer = 11;
    state.pingRing = 0.45;
    state.world.guardians.forEach((guardian, index) => {
      guardian.x = state.player.x + (index - 1) * 2.7;
      guardian.y = state.player.y + (index % 2 ? 2.2 : -2.4);
      guardian.state = index === 0 ? "hunt" : "patrol";
    });
    api.say("Depth 3 · The Ember Deep — 3/5 shards, gate still sleeping", 99);
    return;
  }
  if (shot === "win") {
    api.startLevel(2);
    walkRoute(state, [...state.world.shards, state.world.exit], 1);
    collect(state, state.world.shards.length, 5940);
    state.time = 84;
    state.steps = 141;
    state.stars = 3;
    state.mode = "won";
    state.message = null;
    api.burst(state.player.x, state.player.y, "#ffd166", 46, 1.5);
  }
}
