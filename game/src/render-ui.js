// render-ui.js — everything that is not the room itself: the water gauge
// and lock lamps up top, the inventory bar along the bottom, close-up
// panels for the chart, keypad, dial, gauges and log, and the title and
// ending screens. Styled like stencilled brass and damp paper, never like
// a default grey box.

import { ITEMS, RUN_SECONDS, SYMBOL_GLYPHS, endingFor, locksOpen, ratingFor } from "./state.js";
import { W, H } from "./render-room.js";

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function panel(ctx, x, y, w, h, fill, stroke) {
  rect(ctx, x, y, w, h, fill);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function text(ctx, str, x, y, size, color, align = "center", font = "Georgia, serif", weight = "") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = `${size}px Georgia, serif`;
  const words = str.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      text(ctx, line, x, yy, size, color);
      line = word;
      yy += lineHeight;
    } else line = test;
  }
  if (line) text(ctx, line, x, yy, size, color);
  return yy + lineHeight;
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function drawHud(ctx, state, t) {
  // Top strip: title, the water gauge that is the real timer, lock lamps.
  const bar = ctx.createLinearGradient(0, 0, 0, 58);
  bar.addColorStop(0, "rgba(6,12,15,0.92)");
  bar.addColorStop(1, "rgba(6,12,15,0.55)");
  rect(ctx, 0, 0, W, 58, bar);
  text(ctx, "THE NINTH TIDE", 26, 29, 24, "#e3d3a4", "left", "Georgia, serif", "bold");
  const remain = RUN_SECONDS - state.elapsed;
  const danger = remain < 120;
  text(ctx, danger ? `⚠ ${formatTime(remain)}` : formatTime(remain), 640, 24, 30,
    danger && Math.sin(t * 6) > 0 ? "#ff7a66" : "#dcebe2", "center", "Courier New, monospace", "bold");
  text(ctx, "until the room is the sea's", 640, 46, 12, "rgba(190,210,200,0.75)");
  // Water gauge.
  panel(ctx, 452, 14, 150, 16, "#0d1c24", "#3d565f");
  rect(ctx, 454, 16, 146 * Math.min(1, state.water), 12,
    state.water > 0.8 ? "#c0453a" : "#2e7d8c");
  text(ctx, "WATER", 452, 42, 11, "rgba(170,205,205,0.8)", "left", "Courier New, monospace");
  // Lock lamps.
  const f = state.flags;
  const locks = [["KEYPAD", f.keypadOpen], ["DIAL", f.dialOpen], ["BRASS", f.keyTurned]];
  locks.forEach(([label, open], i) => {
    const x = 888 + i * 108;
    ctx.fillStyle = open ? "#57d98a" : "#e04a3a";
    ctx.beginPath(); ctx.arc(x, 22, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, open ? "🔓" : "🔒", x + 22, 23, 16, "#dcebe2", "left");
    text(ctx, label, x + 4, 45, 12, open ? "#9fe8ba" : "#e8a294", "center", "Courier New, monospace", "bold");
  });
  text(ctx, `${locksOpen(state)}/3`, 1254, 45, 13, "#c9bd9d", "right", "Courier New, monospace", "bold");
}

export const INVENTORY_Y = 648;
export const SLOT = 76;

export function inventorySlotAt(state, x, y) {
  if (y < INVENTORY_Y + 8 || y > INVENTORY_Y + 8 + 56) return null;
  const index = Math.floor((x - 300) / (SLOT + 8));
  if (index < 0 || index >= 8) return null;
  const sx = 300 + index * (SLOT + 8);
  if (x > sx + SLOT) return null;
  return state.inventory[index] || null;
}

function drawInventory(ctx, state) {
  const bar = ctx.createLinearGradient(0, INVENTORY_Y, 0, H);
  bar.addColorStop(0, "rgba(10,18,21,0.88)");
  bar.addColorStop(1, "rgba(4,8,10,0.97)");
  rect(ctx, 0, INVENTORY_Y, W, H - INVENTORY_Y, bar);
  ctx.strokeStyle = "rgba(160,140,90,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, INVENTORY_Y); ctx.lineTo(W, INVENTORY_Y); ctx.stroke();
  text(ctx, "CARRYING", 26, INVENTORY_Y + 26, 15, "#c9bd9d", "left", "Courier New, monospace", "bold");
  text(ctx, "click things in the room · F torch · H hint · M mute · Esc close", 26, INVENTORY_Y + 50, 12.5, "rgba(180,200,192,0.7)", "left");
  for (let i = 0; i < 8; i++) {
    const x = 300 + i * (SLOT + 8);
    const id = state.inventory[i];
    const selected = id && state.selected === id;
    panel(ctx, x, INVENTORY_Y + 8, SLOT, 56,
      selected ? "#3d4a38" : "rgba(24,38,44,0.9)",
      selected ? "#e3d3a4" : "rgba(120,140,145,0.55)");
    if (id) {
      const item = ITEMS[id];
      text(ctx, item.glyph, x + SLOT / 2, INVENTORY_Y + 28, 26, "#f0e4c0");
      text(ctx, item.name, x + SLOT / 2, INVENTORY_Y + 52, 11, "#dcebe2");
      if (id === "token" && state.tokensFound.length > 1) {
        text(ctx, `×${state.tokensFound.length}`, x + SLOT - 12, INVENTORY_Y + 16, 13, "#e3d3a4", "center", "Courier New, monospace", "bold");
      }
    }
  }
  const tokens = state.tokensFound.length;
  text(ctx, `◉ tokens ${tokens}/3`, 1254, INVENTORY_Y + 26, 15, tokens === 3 ? "#9fe8ba" : "#c9bd9d", "right", "Courier New, monospace", "bold");
  text(ctx, state.flags.logRead ? "log read ✓" : "log unread", 1254, INVENTORY_Y + 50, 12, "rgba(180,200,192,0.7)", "right");
}

function drawMessage(ctx, state, now) {
  if (!state.message || now > state.messageUntil) return;
  const fade = Math.min(1, (state.messageUntil - now) / 0.6);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = "19px Georgia, serif";
  const w = Math.min(1020, ctx.measureText(state.message).width + 56);
  panel(ctx, (W - w) / 2, 592, w, 44, "rgba(8,16,19,0.92)", "rgba(201,189,157,0.75)");
  text(ctx, state.message, W / 2, 615, 19, "#f0e6c8");
  ctx.restore();
}

function drawHover(ctx, state, view) {
  if (!view.hoverLabel || state.panel || state.phase !== "playing") return;
  const { x, y } = view.mouse;
  ctx.font = "14px Courier New, monospace";
  const w = ctx.measureText(view.hoverLabel).width + 24;
  const bx = Math.min(W - w - 8, x + 18);
  const by = Math.max(66, y - 38);
  panel(ctx, bx, by, w, 28, "rgba(8,16,19,0.9)", "rgba(201,189,157,0.6)");
  text(ctx, view.hoverLabel, bx + w / 2, by + 15, 14, "#e8ddba", "center", "Courier New, monospace");
}

// Close-up panels. Each returns its clickable buttons so main.js can route
// clicks without knowing the layout.
export function panelButtons(state) {
  const buttons = [];
  if (!state.panel) return buttons;
  buttons.push({ action: "close", x: 952, y: 108, w: 44, h: 44, label: "✕" });
  if (state.panel === "keypad") {
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "E"];
    keys.forEach((key, i) => {
      buttons.push({
        action: `key:${key}`,
        x: 540 + (i % 3) * 72,
        y: 330 + Math.floor(i / 3) * 62,
        w: 60, h: 52, label: key === "E" ? "↵" : key,
      });
    });
  }
  if (state.panel === "dial") {
    for (let i = 0; i < 3; i++) {
      buttons.push({ action: `dial:${i}`, x: 500 + i * 104, y: 300, w: 88, h: 104, label: SYMBOL_GLYPHS[state.dialGuess[i]] });
    }
    buttons.push({ action: "dial:try", x: 540, y: 440, w: 200, h: 54, label: "TURN THE DIAL" });
  }
  return buttons;
}

function drawPanelShell(ctx, title, subtitle) {
  rect(ctx, 0, 0, W, H, "rgba(3,7,9,0.62)");
  panel(ctx, 300, 96, 680, 500, "#16242a", "#8a7748");
  panel(ctx, 312, 108, 656, 476, "#1b2d34", "rgba(160,140,90,0.4)");
  text(ctx, title, W / 2, 142, 30, "#e3d3a4", "center", "Georgia, serif", "bold");
  if (subtitle) text(ctx, subtitle, W / 2, 174, 15, "rgba(200,218,208,0.85)");
  panel(ctx, 952, 108, 44, 44, "#26363e", "#8a7748");
  text(ctx, "✕", 974, 131, 20, "#e8ddba");
}

function drawPosterPanel(ctx, state) {
  drawPanelShell(ctx, "TIDE CHART", "Depths in metres. The keeper ringed four of them in red pencil.");
  panel(ctx, 420, 200, 440, 300, "#c9bd9d", "#6d6046");
  state.chart.cells.forEach((cell, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 478 + col * 82;
    const y = 248 + row * 62;
    text(ctx, cell.depth, x, y, 30, "#3a3428", "center", "Courier New, monospace", cell.ringed ? "bold" : "");
    if (cell.ringed) {
      ctx.strokeStyle = "rgba(178,44,36,0.95)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 36, 25, -0.08, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  text(ctx, "Read the ringed whole-metre digits in reading order.", W / 2, 540, 17, "#e8ddba");
  text(ctx, "“the ninth tide does not knock”", W / 2, 568, 15, "rgba(232,180,160,0.9)");
}

function drawKeypadPanel(ctx, state) {
  drawPanelShell(ctx, "KEYPAD LOCK", "Four digits. The tide chart knows them.");
  panel(ctx, 540, 216, 200, 72, "#0e2e20", "#3d7d5a");
  text(ctx, state.keypadEntry.padEnd(4, "·").split("").join(" "), W / 2, 254, 44, "#7fe8a8", "center", "Courier New, monospace", "bold");
  for (const b of panelButtons(state)) {
    if (!b.action.startsWith("key:")) continue;
    panel(ctx, b.x, b.y, b.w, b.h, "#26363e", "#8a7748");
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 26, "#f0e4c0", "center", "Courier New, monospace", "bold");
  }
  text(ctx, "keyboard digits work too · C clears", W / 2, 578, 14, "rgba(190,210,200,0.75)");
}

function drawDialPanel(ctx, state) {
  drawPanelShell(ctx, "SYMBOL DIAL", "Three symbols, in the order the pipes demand. Click a window to turn it.");
  for (const b of panelButtons(state)) {
    if (!b.action.startsWith("dial:")) continue;
    if (b.action === "dial:try") {
      panel(ctx, b.x, b.y, b.w, b.h, "#5d3a2a", "#e3d3a4");
      text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 19, "#f5e8c8", "center", "Courier New, monospace", "bold");
    } else {
      panel(ctx, b.x, b.y, b.w, b.h, "#d8cfb2", "#6d6046");
      text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 2, 56, "#33302a");
      text(ctx, "▲", b.x + b.w / 2, b.y - 16, 16, "#c9bd9d");
    }
  }
  text(ctx, state.flags.valveTurned
    ? "The gauges have settled: highest pressure first."
    : "The gauges are asleep. The pipes have not spoken yet.", W / 2, 540, 16, "#e8ddba");
}

function drawGaugesPanel(ctx, state) {
  drawPanelShell(ctx, "PRESSURE PIPES", state.flags.valveTurned
    ? "The needles have settled. Read them highest first."
    : "The needles sleep near zero. Something must turn first.");
  state.pipes.forEach((pipe, i) => {
    const x = 470 + i * 170;
    ctx.fillStyle = "#1c262b";
    ctx.beginPath(); ctx.arc(x, 330, 74, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d8cfb2";
    ctx.beginPath(); ctx.arc(x, 330, 64, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k <= 10; k += 2) {
      const a = Math.PI * 0.75 + (k / 10) * Math.PI * 1.5;
      text(ctx, String(k), x + Math.cos(a) * 48, 330 + Math.sin(a) * 48, 17, "#3a3428", "center", "Courier New, monospace");
    }
    const reading = state.flags.valveTurned ? pipe.pressure : 0.4;
    const a = Math.PI * 0.75 + (reading / 10) * Math.PI * 1.5;
    ctx.strokeStyle = "#a8322a";
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, 330); ctx.lineTo(x + Math.cos(a) * 52, 330 + Math.sin(a) * 52); ctx.stroke();
    ctx.fillStyle = "#22201a";
    ctx.beginPath(); ctx.arc(x, 330, 7, 0, Math.PI * 2); ctx.fill();
    panel(ctx, x - 30, 428, 60, 60, "#c9bd9d", "#6d6046");
    text(ctx, SYMBOL_GLYPHS[pipe.symbol], x, 459, 38, "#33302a");
    if (state.flags.valveTurned) {
      text(ctx, `${pipe.pressure} bar`, x, 516, 18, "#e8ddba", "center", "Courier New, monospace", "bold");
    }
  });
  text(ctx, "Each pipe wears a symbol tag. The dial wants them by falling pressure.", W / 2, 562, 16, "#e8ddba");
}

function drawLogPanel(ctx, state) {
  drawPanelShell(ctx, "THE KEEPER'S LOG", "Last entry, in a hand that gets less steady:");
  panel(ctx, 400, 204, 480, 300, "#d9cfae", "#6d6046");
  const lines = [
    "“Ninth tide tonight. If I am not out by",
    "the red line, the door decides, not me.",
    "",
    "Chart rings the keypad, as always.",
    "Pipes sing their order when the wheel turns:",
    "highest voice first.",
    "",
    "Three tokens for the ferryman, hidden",
    "where a keeper would hide them.",
    "Pay him, and do not look at the water.”",
  ];
  lines.forEach((line, i) => {
    text(ctx, line, W / 2, 244 + i * 27, 19, "#3a3428");
  });
  text(ctx, state.flags.logRead ? "" : "You commit it to memory.", W / 2, 542, 16, "#9fe8ba");
}

function drawTitle(ctx, state, t) {
  rect(ctx, 0, 0, W, H, "rgba(3,7,9,0.55)");
  text(ctx, "THE NINTH TIDE", W / 2, 196, 84, "#e9d9ab", "center", "Georgia, serif", "bold");
  text(ctx, "an escape room in one drowning pump room", W / 2, 252, 23, "#cfe3dd");
  const lines = [
    "The flood door has three locks: a keypad, a symbol dial, a brass key.",
    "The tide chart hides one answer in plain sight. The pipes hold another.",
    "You have ten minutes before the water takes the room — and the codes",
    "are re-rolled every run, so last time's answers will not save you.",
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 318 + i * 30, 19, "rgba(220,235,226,0.92)"));
  const pulse = 0.75 + 0.25 * Math.sin(t * 3);
  ctx.save();
  ctx.globalAlpha = pulse;
  panel(ctx, 490, 470, 300, 64, "#5d3a2a", "#e3d3a4");
  text(ctx, "▶  STEP INSIDE", W / 2, 503, 26, "#f5e8c8", "center", "Courier New, monospace", "bold");
  ctx.restore();
  text(ctx, "mouse to look and click · F torch · H hint · M mute · sound on, if you dare", W / 2, 572, 15, "rgba(190,210,200,0.8)");
  text(ctx, `run seed ${state.seed} · optional: 3 ferryman's tokens + the keeper's log change the ending`,
    W / 2, 602, 13.5, "rgba(190,210,200,0.6)");
}

function drawEnding(ctx, state) {
  const escaped = state.phase === "escaped";
  rect(ctx, 0, 0, W, H, escaped ? "rgba(20,16,6,0.55)" : "rgba(2,10,14,0.78)");
  if (!escaped) {
    text(ctx, "THE ROOM IS THE SEA'S", W / 2, 220, 58, "#a8c8c4", "center", "Georgia, serif", "bold");
    wrap(ctx, "The water reaches the red line, then the chart, then the clock — "
      + "which, for the first time in years, is wrong about the time. "
      + "Somewhere above, a bell counts to nine.", W / 2, 300, 760, 32, 20, "#dcebe2");
  } else {
    const ending = endingFor(state);
    text(ctx, ending.title, W / 2, 190, 56, "#f0dfae", "center", "Georgia, serif", "bold");
    wrap(ctx, ending.body, W / 2, 262, 780, 32, 20, "#f0e6c8");
    text(ctx, `escaped in ${formatTime(state.elapsed)} · hints ${state.hintsUsed} · wrong tries ${state.wrongTries} · tokens ${state.tokensFound.length}/3`,
      W / 2, 420, 18, "#cfe3dd", "center", "Courier New, monospace");
    text(ctx, `rating  ${ratingFor(state)}`, W / 2, 456, 24, "#9fe8ba", "center", "Courier New, monospace", "bold");
  }
  panel(ctx, 490, 510, 300, 60, "#26363e", "#e3d3a4");
  text(ctx, "↻  ANOTHER TIDE", W / 2, 541, 23, "#f5e8c8", "center", "Courier New, monospace", "bold");
  text(ctx, "new codes, new hiding places, same water", W / 2, 600, 14, "rgba(200,218,208,0.75)");
}

export function drawUi(ctx, state, view) {
  const { t, now } = view;
  if (state.phase === "playing" || state.phase === "title") {
    drawHud(ctx, state, t);
    drawInventory(ctx, state);
  }
  if (state.phase === "playing") {
    drawMessage(ctx, state, now);
    drawHover(ctx, state, view);
    if (state.panel === "poster") drawPosterPanel(ctx, state);
    else if (state.panel === "keypad") drawKeypadPanel(ctx, state);
    else if (state.panel === "dial") drawDialPanel(ctx, state);
    else if (state.panel === "gauges") drawGaugesPanel(ctx, state);
    else if (state.panel === "log") drawLogPanel(ctx, state);
    // A stalled room offers a hint on its own, quietly.
    if (!state.panel && now - state.lastProgressAt > 50 && now > state.messageUntil) {
      text(ctx, "stuck? press H — the keeper left hints, at a price", W / 2, 622, 14.5, "rgba(220,210,180,0.75)");
    }
  }
  if (state.phase === "title") drawTitle(ctx, state, t);
  if (state.phase === "escaped" || state.phase === "drowned") drawEnding(ctx, state);
}
