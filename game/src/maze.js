// Maze generation and route-finding. Walls live on cell edges, so movement,
// guardian hunting and the filling map all read the same truth.
import { shuffle } from "./random.js";

export const DIRS = [
  { name: "north", dx: 0, dy: -1, wall: "n", opposite: "s" },
  { name: "east", dx: 1, dy: 0, wall: "e", opposite: "w" },
  { name: "south", dx: 0, dy: 1, wall: "s", opposite: "n" },
  { name: "west", dx: -1, dy: 0, wall: "w", opposite: "e" },
];

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function insideMaze(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

export function generateMaze(cols, rows, random) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, visited: false });
    }
  }
  const maze = { cols, rows, cells };
  const stack = [cells[0]];
  cells[0].visited = true;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = DIRS
      .map((dir) => ({ dir, next: cells[cellIndex(maze, current.x + dir.dx, current.y + dir.dy)] }))
      .filter(({ dir, next }) => insideMaze(maze, current.x + dir.dx, current.y + dir.dy) && next && !next.visited);
    if (!options.length) {
      stack.pop();
      continue;
    }
    const { dir, next } = shuffle(options, random)[0];
    current.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.visited = true;
    stack.push(next);
  }
  braidLoops(maze, random, Math.floor(cols * rows * 0.07));
  for (const cell of cells) delete cell.visited;
  return maze;
}

// Knock out a few extra walls so the labyrinth has loops: a guardian can be
// dodged and a clever shortcut can beat the obvious route.
export function braidLoops(maze, random, count) {
  let opened = 0;
  let guard = 0;
  while (opened < count && guard++ < count * 40) {
    const x = 1 + Math.floor(random() * (maze.cols - 2));
    const y = 1 + Math.floor(random() * (maze.rows - 2));
    const dir = DIRS[Math.floor(random() * DIRS.length)];
    const cell = maze.cells[cellIndex(maze, x, y)];
    const next = maze.cells[cellIndex(maze, x + dir.dx, y + dir.dy)];
    if (!next || !cell.walls[dir.wall]) continue;
    cell.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    opened++;
  }
  return opened;
}

export function openNeighbours(maze, x, y) {
  const cell = maze.cells[cellIndex(maze, x, y)];
  const out = [];
  for (const dir of DIRS) {
    if (cell.walls[dir.wall]) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (insideMaze(maze, nx, ny)) out.push({ x: nx, y: ny, dir: dir.name });
  }
  return out;
}

export function bfsDistances(maze, start) {
  const dist = new Map();
  const queue = [start];
  dist.set(cellIndex(maze, start.x, start.y), 0);
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    const d = dist.get(cellIndex(maze, current.x, current.y));
    for (const next of openNeighbours(maze, current.x, current.y)) {
      const key = cellIndex(maze, next.x, next.y);
      if (!dist.has(key)) {
        dist.set(key, d + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}

export function bfsPath(maze, start, goal) {
  if (start.x === goal.x && start.y === goal.y) return [{ ...start }];
  const cameFrom = new Map();
  const queue = [start];
  cameFrom.set(cellIndex(maze, start.x, start.y), null);
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    for (const next of openNeighbours(maze, current.x, current.y)) {
      const key = cellIndex(maze, next.x, next.y);
      if (cameFrom.has(key)) continue;
      cameFrom.set(key, current);
      if (next.x === goal.x && next.y === goal.y) {
        const path = [{ x: next.x, y: next.y }];
        let cursor = current;
        while (cursor) {
          path.unshift({ x: cursor.x, y: cursor.y });
          cursor = cameFrom.get(cellIndex(maze, cursor.x, cursor.y));
        }
        return path;
      }
      queue.push(next);
    }
  }
  return [];
}

export function farthestCell(maze, start) {
  const dist = bfsDistances(maze, start);
  let best = start;
  let bestDistance = -1;
  for (const cell of maze.cells) {
    const d = dist.get(cellIndex(maze, cell.x, cell.y)) ?? -1;
    if (d > bestDistance) {
      bestDistance = d;
      best = { x: cell.x, y: cell.y };
    }
  }
  return { cell: best, distance: bestDistance };
}
