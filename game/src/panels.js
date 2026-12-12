// Title, help and end-of-run panels. They sit over the live maze so the
// first screen already shows the labyrinth, gate, map and counted run.
import { VIEW } from "./config.js";
import { exploredPercent } from "./world.js";
import { diamond, drawHeart, formatTime, roundRect } from "./render.js";

function panel(ctx, x, y, width, height) {
  ctx.fillStyle = "rgba(4,17,25,.88)";
  roundRect(ctx, x, y, width, height, 24);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,.78)";
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, width, height, 24);
  ctx.stroke();
  ctx.strokeStyle = "rgba(125,240,255,.28)";
  ctx.lineWidth = 1;
  roundRect(ctx, x + 8, y + 8, width - 16, height - 16, 18);
  ctx.stroke();
}

export function drawTitlePanel(ctx, state) {
  panel(ctx, 58, 96, 610, 608);
  ctx.textAlign = "left";
  ctx.fillStyle = "#7df0ff";
  ctx.font = "700 16px Georgia, serif";
  ctx.fillText("A MAZE OF SHARDS, GUARDIANS AND ONE GOLDEN GATE", 96, 148);
  ctx.fillStyle = "#fff3cf";
  ctx.font = "700 64px Georgia, serif";
  ctx.fillText("LANTERNFALL", 92, 226);
  ctx.fillStyle = "#ffd166";
  ctx.font = "italic 700 27px Georgia, serif";
  ctx.fillText("The Sunken Labyrinth", 96, 266);
  ctx.fillStyle = "#e8f3e9";
  ctx.font = "21px Georgia, serif";
  wrapText(ctx, "Your lantern is the only honest map. Gather every Sun Shard, open the EXIT gate, and outrun the guardians who hunt through the same corridors.", 96, 312, 532, 30);

  objectiveRow(ctx, 96, 414, "1", "Find the Sun Shards", `${state.world.shards.length} hidden in far corners`);
  objectiveRow(ctx, 96, 474, "2", "Open the golden EXIT gate", "The compass always points home");
  objectiveRow(ctx, 96, 534, "3", "Beat the clock, keep your hearts", "Dash, ping and choose the brave route");

  ctx.fillStyle = "#ffd166";
  roundRect(ctx, 96, 606, 300, 58, 16);
  ctx.fill();
  ctx.fillStyle = "#2b1a05";
  ctx.font = "700 23px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("▶  ENTER THE MAZE", 246, 643);
  ctx.fillStyle = "#cfe8dc";
  ctx.font = "16px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("Enter or click to begin", 418, 642);
}

function objectiveRow(ctx, x, y, number, title, detail) {
  ctx.fillStyle = "rgba(255,209,102,.16)";
  ctx.beginPath();
  ctx.arc(x + 22, y - 8, 22, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 21px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(number, x + 22, y);
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff3cf";
  ctx.font = "700 21px Georgia, serif";
  ctx.fillText(title, x + 62, y - 4);
  ctx.fillStyle = "#a9cbbd";
  ctx.font = "16px Georgia, serif";
  ctx.fillText(detail, x + 62, y + 20);
}

export function drawEndPanel(ctx, state) {
  const won = state.mode === "won";
  panel(ctx, 118, 112, 728, 576);
  ctx.textAlign = "center";
  ctx.fillStyle = won ? "#ffd166" : "#ff8f7a";
  ctx.font = "700 17px Georgia, serif";
  ctx.fillText(won ? `DEPTH ${state.level} ESCAPED` : "THE LANTERN GOES OUT", VIEW.mazeWidth / 2, 176);
  ctx.fillStyle = "#fff3cf";
  ctx.font = "700 50px Georgia, serif";
  ctx.fillText(won ? "YOU FOUND THE WAY OUT" : "THE MAZE KEEPS YOU", VIEW.mazeWidth / 2, 246);
  if (won) {
    for (let i = 0; i < 3; i++) {
      const filled = i < state.stars;
      ctx.fillStyle = filled ? "#ffd166" : "#44545c";
      ctx.font = "54px Georgia, serif";
      ctx.fillText("★", VIEW.mazeWidth / 2 - 74 + i * 74, 322);
    }
  } else {
    drawHeart(ctx, VIEW.mazeWidth / 2, 302, 24, "#44545c");
  }
  const rows = [
    ["Time", formatTime(state.time), "Par", formatTime(state.world.recipe.parSeconds)],
    ["Steps counted", String(state.steps), "Map explored", `${exploredPercent(state.world)}%`],
    ["Sun Shards", `${state.shardsGot}/${state.world.shards.length}`, "Score", String(state.score)],
  ];
  rows.forEach((row, index) => {
    const y = 386 + index * 62;
    endStat(ctx, 238, y, row[0], row[1]);
    endStat(ctx, 520, y, row[2], row[3]);
  });
  ctx.fillStyle = "#ffd166";
  roundRect(ctx, 292, 586, 380, 58, 16);
  ctx.fill();
  ctx.fillStyle = "#2b1a05";
  ctx.textAlign = "center";
  ctx.font = "700 22px Georgia, serif";
  ctx.fillText(won ? `▶  DEPTH ${state.level + 1} AWAITS` : "↻  TRY THE MAZE AGAIN", VIEW.mazeWidth / 2, 623);
  ctx.fillStyle = "#cfe8dc";
  ctx.font = "15px Georgia, serif";
  ctx.fillText("Press Enter or click to continue", VIEW.mazeWidth / 2, 666);
}

function endStat(ctx, x, y, name, value) {
  ctx.fillStyle = "rgba(255,255,255,.055)";
  roundRect(ctx, x, y - 38, 206, 54, 10);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#9fc4b5";
  ctx.font = "700 12px Georgia, serif";
  ctx.fillText(name.toUpperCase(), x + 14, y - 16);
  ctx.fillStyle = "#fff3cf";
  ctx.font = "700 26px Georgia, serif";
  ctx.fillText(value, x + 14, y + 10);
}

export function drawHelpPanel(ctx, state, heading) {
  panel(ctx, 178, 118, 608, 564);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 46px Georgia, serif";
  ctx.fillText(heading, VIEW.mazeWidth / 2, 196);
  ctx.fillStyle = "#e8f3e9";
  ctx.font = "20px Georgia, serif";
  const lines = [
    "Collect every Sun Shard to unlock the EXIT gate.",
    "The map fills gold where you have walked.",
    "Guardians hunt by the shortest corridor — break line of route.",
    "Spikes and guardian touches cost a heart.",
    "Lantern oil widens your light for 18 seconds.",
    "",
    "WASD / arrows — move      Space — dash",
    "E or click maze — echo ping reveals the map",
    "P / Esc — pause      R — restart depth      M — mute",
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.mazeWidth / 2, 258 + i * 38));
  diamond(ctx, VIEW.mazeWidth / 2 - 120, 624, 13, "#ffd166", "#fff6cf");
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 17px Georgia, serif";
  ctx.fillText("Press P, H or Enter to return", VIEW.mazeWidth / 2 + 24, 630);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let cursorY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cursorY);
}
