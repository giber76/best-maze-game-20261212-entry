// Builds one playable depth: maze, exit gate, shards worth detouring for,
// traps that punish haste, and guardians that hunt through real corridors.
import { levelRecipe } from "./config.js";
import { bfsDistances, cellIndex, farthestCell, generateMaze } from "./maze.js";
import { makeRandom, shuffle } from "./random.js";

function spreadCells(maze, random, count, blocked, minDistance) {
  const chosen = [];
  const candidates = shuffle(maze.cells, random);
  for (const cell of candidates) {
    if (chosen.length >= count) break;
    const key = cellIndex(maze, cell.x, cell.y);
    if (blocked.has(key)) continue;
    const farEnough = chosen.every(
      (other) => Math.abs(other.x - cell.x) + Math.abs(other.y - cell.y) >= minDistance,
    );
    if (!farEnough) continue;
    chosen.push({ x: cell.x, y: cell.y });
    blocked.add(key);
  }
  for (const cell of candidates) {
    if (chosen.length >= count) break;
    const key = cellIndex(maze, cell.x, cell.y);
    if (blocked.has(key)) continue;
    chosen.push({ x: cell.x, y: cell.y });
    blocked.add(key);
  }
  return chosen;
}

export function createLevel(level, seed) {
  const recipe = levelRecipe(level);
  const random = makeRandom(seed * 100003 + level * 9176 + 17);
  const maze = generateMaze(recipe.cols, recipe.rows, random);
  const start = { x: 0, y: recipe.rows - 1 };
  const exit = farthestCell(maze, start).cell;
  const distances = bfsDistances(maze, start);
  const blocked = new Set([
    cellIndex(maze, start.x, start.y),
    cellIndex(maze, exit.x, exit.y),
  ]);
  // Shards sit in far corners and dead ends, never on the free road out.
  const shardCells = spreadCells(
    maze,
    random,
    recipe.shards,
    blocked,
    Math.max(4, Math.floor(recipe.cols / 4)),
  );
  const guardianCells = spreadCells(maze, random, recipe.guardians, new Set(blocked), 6)
    .filter((cell) => (distances.get(cellIndex(maze, cell.x, cell.y)) ?? 0) > 8);
  const trapCells = spreadCells(maze, random, recipe.traps, blocked, 3)
    .filter((cell) => (distances.get(cellIndex(maze, cell.x, cell.y)) ?? 0) > 4);
  const gemCells = spreadCells(maze, random, recipe.gems, blocked, 2);
  const oilCells = spreadCells(maze, random, recipe.oil, blocked, 5);
  const heartCells = spreadCells(maze, random, recipe.hearts, blocked, 6);

  return {
    recipe,
    maze,
    start,
    exit,
    shards: shardCells.map((cell, i) => ({ ...cell, id: i, taken: false, phase: random() * 6.28 })),
    guardians: guardianCells.map((cell, i) => ({
      x: cell.x + 0.5,
      y: cell.y + 0.5,
      cell: { ...cell },
      home: { ...cell },
      path: [],
      repath: i * 0.22,
      phase: random() * 6.28,
      speed: recipe.guardianSpeed * (0.92 + random() * 0.16),
      state: "patrol",
    })),
    traps: trapCells.map((cell) => ({ ...cell, armed: true, cooldown: 0 })),
    gems: gemCells.map((cell, i) => ({ ...cell, id: i, taken: false, phase: random() * 6.28 })),
    oils: oilCells.map((cell, i) => ({ ...cell, id: i, taken: false })),
    hearts: heartCells.map((cell, i) => ({ ...cell, id: i, taken: false })),
    explored: new Set(),
    seen: new Set(),
  };
}

export function revealAround(world, centre, radius) {
  let newly = 0;
  for (let y = centre.y - radius; y <= centre.y + radius; y++) {
    for (let x = centre.x - radius; x <= centre.x + radius; x++) {
      if (x < 0 || y < 0 || x >= world.maze.cols || y >= world.maze.rows) continue;
      if (Math.abs(x - centre.x) + Math.abs(y - centre.y) > radius + 1) continue;
      const key = cellIndex(world.maze, x, y);
      if (!world.seen.has(key)) {
        world.seen.add(key);
        newly++;
      }
    }
  }
  return newly;
}

export function markExplored(world, cell) {
  const key = cellIndex(world.maze, cell.x, cell.y);
  const fresh = !world.explored.has(key);
  world.explored.add(key);
  world.seen.add(key);
  return fresh;
}

export function exploredPercent(world) {
  return Math.round((world.seen.size / world.maze.cells.length) * 100);
}
