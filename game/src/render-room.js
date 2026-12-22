// render-room.js — the whole room in one frame, drawn with canvas paths:
// a tidal pump room at night, one flood door with three locks, the tide
// chart hiding its code in plain sight, pipes, desk, safe and coat. Low
// light, a flickering tube, emergency red, water on the floor, and the
// player's torch. No images: every stain and rivet is code.

import { SYMBOL_GLYPHS, hasItem } from "./state.js";

export const W = 1280;
export const H = 720;
const FLOOR_Y = 606;

// Deterministic speckle so stains do not crawl between frames.
function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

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

function drawWalls(ctx, state, t) {
  // Back wall with a cold gradient, side walls falling into dark.
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  wall.addColorStop(0, "#22343a");
  wall.addColorStop(0.55, "#18272c");
  wall.addColorStop(1, "#101b1f");
  rect(ctx, 0, 0, W, FLOOR_Y, wall);
  const left = ctx.createLinearGradient(0, 0, 190, 0);
  left.addColorStop(0, "#05090b");
  left.addColorStop(1, "rgba(5,9,11,0)");
  rect(ctx, 0, 0, 190, FLOOR_Y, left);
  const right = ctx.createLinearGradient(W, 0, W - 170, 0);
  right.addColorStop(0, "#05090b");
  right.addColorStop(1, "rgba(5,9,11,0)");
  rect(ctx, W - 170, 0, 170, FLOOR_Y, right);
  // Concrete block courses.
  ctx.strokeStyle = "rgba(0,0,0,0.34)";
  ctx.lineWidth = 1;
  for (let y = 64; y < FLOOR_Y; y += 54) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    for (let x = (y / 54 % 2) * 90; x < W; x += 180) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 54); ctx.stroke();
    }
  }
  // Damp stains bleeding down from the ceiling and up from the floor.
  for (let i = 0; i < 46; i++) {
    const x = hash(i) * W;
    const len = 60 + hash(i + 90) * 300;
    const g = ctx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, `rgba(8,18,16,${0.24 + hash(i + 7) * 0.3})`);
    g.addColorStop(1, "rgba(8,18,16,0)");
    rect(ctx, x, 0, 8 + hash(i + 3) * 42, len, g);
  }
  for (let i = 0; i < 30; i++) {
    const x = hash(i + 200) * W;
    const y = FLOOR_Y - hash(i + 210) * 120;
    ctx.fillStyle = `rgba(46,74,58,${0.1 + hash(i + 220) * 0.18})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 30 + hash(i + 230) * 90, 10 + hash(i + 240) * 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stencilled warning, half drowned in grime, clear of the HUD strip.
  text(ctx, "PUMP ROOM 9 — NINTH TIDE PROTOCOL", 405, 104, 17, "rgba(214,196,150,0.55)", "center", "Courier New, monospace", "bold");
  text(ctx, "IF THE WATER REACHES THE RED LINE, THE DOOR IS THE ONLY WAY OUT", 405, 126, 11.5, "rgba(200,120,100,0.6)", "center", "Courier New, monospace");
  // The red line itself, at chest height on the back wall.
  ctx.strokeStyle = "rgba(190,52,44,0.65)";
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 10]);
  ctx.beginPath(); ctx.moveTo(120, 392); ctx.lineTo(820, 392); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, "RED LINE", 150, 380, 12, "rgba(220,90,80,0.8)", "left", "Courier New, monospace", "bold");
  void state; void t;
}

function drawCeilingLights(ctx, state, t) {
  // Fluorescent tube, flickering; emergency lamp breathing red.
  const flick = state.flicker;
  rect(ctx, 430, 8, 420, 10, "#2a3438");
  const tube = ctx.createLinearGradient(440, 0, 840, 0);
  tube.addColorStop(0, `rgba(190,225,215,${0.25 * flick})`);
  tube.addColorStop(0.5, `rgba(225,245,235,${0.95 * flick})`);
  tube.addColorStop(1, `rgba(190,225,215,${0.25 * flick})`);
  rect(ctx, 442, 11, 396, 5, tube);
  const glow = ctx.createRadialGradient(640, 30, 10, 640, 30, 620);
  glow.addColorStop(0, `rgba(180,220,205,${0.20 * flick})`);
  glow.addColorStop(1, "rgba(180,220,205,0)");
  rect(ctx, 0, 0, W, FLOOR_Y, glow);
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.1);
  ctx.fillStyle = `rgba(200,40,34,${0.55 + 0.45 * pulse})`;
  ctx.beginPath(); ctx.arc(1188, 52, 11, 0, Math.PI * 2); ctx.fill();
  const red = ctx.createRadialGradient(1188, 52, 4, 1188, 52, 360);
  red.addColorStop(0, `rgba(190,36,30,${0.30 * pulse + 0.08})`);
  red.addColorStop(1, "rgba(190,36,30,0)");
  rect(ctx, W - 420, 0, 420, 430, red);
  panel(ctx, 1172, 34, 32, 22, "#1c2226", "#39464c");
}

function drawCoat(ctx, state) {
  ctx.strokeStyle = "#0c1214";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(194, 240); ctx.lineTo(194, 262); ctx.stroke();
  const coat = ctx.createLinearGradient(150, 260, 240, 500);
  coat.addColorStop(0, "#4a5a44");
  coat.addColorStop(1, "#2a362a");
  ctx.fillStyle = coat;
  // Shoulders, sleeves and a flared hem, so it reads as a coat, not a stone.
  ctx.beginPath();
  ctx.moveTo(170, 266);
  ctx.quadraticCurveTo(194, 254, 218, 266);
  ctx.lineTo(238, 300);
  ctx.lineTo(228, 452);
  ctx.lineTo(238, 490);
  ctx.quadraticCurveTo(194, 502, 150, 490);
  ctx.lineTo(160, 452);
  ctx.lineTo(150, 300);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.5)";
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(166, 292); ctx.quadraticCurveTo(158, 380, 164, 452); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(222, 292); ctx.quadraticCurveTo(230, 380, 224, 452); ctx.stroke();
  // Collar and brass buttons.
  ctx.fillStyle = "#333f31";
  ctx.beginPath();
  ctx.moveTo(178, 262); ctx.lineTo(194, 292); ctx.lineTo(210, 262);
  ctx.quadraticCurveTo(194, 254, 178, 262);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c8b06a";
  for (const y of [318, 352, 386]) { ctx.beginPath(); ctx.arc(200, y, 3.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(194, 276); ctx.lineTo(194, 488); ctx.stroke();
  panel(ctx, 162, 398, 26, 30, "rgba(0,0,0,0.25)", "rgba(210,220,200,0.25)");
  panel(ctx, 202, 398, 26, 30, "rgba(0,0,0,0.25)", "rgba(210,220,200,0.25)");
  if (!state.flags.coatSearched) {
    ctx.fillStyle = "rgba(232,214,160,0.9)";
    ctx.beginPath(); ctx.arc(215, 410, 4, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, "KEEPER", 194, 516, 12, "rgba(200,214,198,0.55)", "center", "Courier New, monospace");
}

function drawPoster(ctx, state) {
  panel(ctx, 262, 146, 186, 212, "#c9bd9d", "#6d6046");
  rect(ctx, 262, 146, 186, 34, "#31454d");
  text(ctx, "TIDE CHART", 355, 158, 19, "#e8ddba", "center", "Georgia, serif", "bold");
  text(ctx, "depths in metres · ringed = keeper's mark", 355, 174, 9.5, "#b9c8bd");
  // The chart grid: four depths are ringed in red pencil. Reading order
  // of their whole-metre digits is the keypad code.
  state.chart.cells.forEach((cell, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 282 + col * 36;
    const y = 202 + row * 34;
    text(ctx, cell.depth, x, y, 15, "#3a3428", "center", "Courier New, monospace", cell.ringed ? "bold" : "");
    if (cell.ringed) {
      ctx.strokeStyle = "rgba(178,44,36,0.92)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(x, y + 1, 17, 12.5, -0.08, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  text(ctx, "the ninth tide does not knock", 355, 346, 11, "#6d3a30", "center", "Georgia, serif");
  // Pins and a curled, damp corner.
  for (const [x, y] of [[270, 154], [440, 154]]) {
    ctx.fillStyle = "#7a2e28";
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(90,76,50,0.5)";
  ctx.beginPath();
  ctx.moveTo(448, 358); ctx.lineTo(418, 358); ctx.lineTo(448, 330); ctx.closePath(); ctx.fill();
}

function drawClock(ctx, state) {
  ctx.fillStyle = "#20282c";
  ctx.beginPath(); ctx.arc(524, 164, 48, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d8cfb2";
  ctx.beginPath(); ctx.arc(524, 164, 41, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = "#3a3428";
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.4;
    ctx.beginPath();
    ctx.moveTo(524 + Math.sin(a) * 34, 164 - Math.cos(a) * 34);
    ctx.lineTo(524 + Math.sin(a) * 39, 164 - Math.cos(a) * 39);
    ctx.stroke();
  }
  // Stopped at 11:47, forever.
  const hourA = ((11 + 47 / 60) / 12) * Math.PI * 2;
  const minA = (47 / 60) * Math.PI * 2;
  ctx.strokeStyle = "#22201a";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(524, 164); ctx.lineTo(524 + Math.sin(hourA) * 22, 164 - Math.cos(hourA) * 22); ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(524, 164); ctx.lineTo(524 + Math.sin(minA) * 33, 164 - Math.cos(minA) * 33); ctx.stroke();
  ctx.fillStyle = "#7a2e28";
  ctx.beginPath(); ctx.arc(524, 164, 4, 0, Math.PI * 2); ctx.fill();
  text(ctx, hasItem(state, "smallKey") ? "11:47" : "11:47 ?", 524, 226, 12, "rgba(216,207,178,0.65)", "center", "Courier New, monospace");
}

function drawVent(ctx, state) {
  panel(ctx, 478, 262, 104, 92, state.flags.ventOpen ? "#070d0f" : "#2b383d", "#46565e");
  if (!state.flags.ventOpen) {
    for (let i = 0; i < 5; i++) rect(ctx, 488, 276 + i * 15, 84, 7, "#141e22");
    for (const [x, y] of [[486, 270], [574, 270], [486, 346], [574, 346]]) {
      ctx.fillStyle = "#8fa3ab";
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#22303a";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x + 3, y); ctx.stroke();
    }
  } else {
    text(ctx, "dark", 530, 308, 14, "rgba(150,180,175,0.5)");
    rect(ctx, 478, 348, 104, 8, "#3a4a50");
  }
  text(ctx, "VENT", 530, 366, 11, "rgba(190,205,198,0.5)", "center", "Courier New, monospace");
}

function drawPipes(ctx, state, t) {
  const xs = [632, 692, 752];
  state.pipes.forEach((pipe, i) => {
    const x = xs[i];
    const grad = ctx.createLinearGradient(x - 17, 0, x + 17, 0);
    grad.addColorStop(0, "#27363c");
    grad.addColorStop(0.45, "#54686e");
    grad.addColorStop(1, "#1d2a2f");
    rect(ctx, x - 17, 84, 34, 356, grad);
    for (const y of [150, 300, 424]) {
      rect(ctx, x - 21, y, 42, 14, "#33454c");
      ctx.fillStyle = "#7e939c";
      for (const dx of [-14, 14]) { ctx.beginPath(); ctx.arc(x + dx, y + 7, 3, 0, Math.PI * 2); ctx.fill(); }
    }
    // Symbol tag riveted to each pipe.
    panel(ctx, x - 19, 322, 38, 38, "#c9bd9d", "#6d6046");
    text(ctx, SYMBOL_GLYPHS[pipe.symbol], x, 342, 24, "#33302a");
    // Pressure gauge.
    ctx.fillStyle = "#1c262b";
    ctx.beginPath(); ctx.arc(x, 226, 31, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d8cfb2";
    ctx.beginPath(); ctx.arc(x, 226, 26, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k <= 10; k += 2) {
      const a = Math.PI * 0.75 + (k / 10) * Math.PI * 1.5;
      text(ctx, String(k), x + Math.cos(a) * 19, 226 + Math.sin(a) * 19, 9, "#3a3428", "center", "Courier New, monospace");
    }
    const settled = state.flags.valveTurned;
    const wobble = settled ? Math.sin(t * 7 + i * 2) * 0.14 : Math.sin(t * 1.3 + i) * 0.05;
    const reading = settled ? pipe.pressure + wobble : 0.4 + wobble;
    const a = Math.PI * 0.75 + (Math.min(10, reading) / 10) * Math.PI * 1.5;
    ctx.strokeStyle = "#a8322a";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 226); ctx.lineTo(x + Math.cos(a) * 21, 226 + Math.sin(a) * 21); ctx.stroke();
    ctx.fillStyle = "#22201a";
    ctx.beginPath(); ctx.arc(x, 226, 3.4, 0, Math.PI * 2); ctx.fill();
  });
  // The valve stem, bare until the wheel is fitted.
  rect(ctx, 684, 392, 16, 26, "#46565e");
  if (state.flags.valveFitted) {
    ctx.strokeStyle = state.flags.valveTurned ? "#5d7d68" : "#a8402f";
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(692, 404, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + (state.flags.valveTurned ? 0.9 : 0);
      ctx.beginPath();
      ctx.moveTo(692, 404);
      ctx.lineTo(692 + Math.cos(a) * 30, 404 + Math.sin(a) * 30);
      ctx.stroke();
    }
    ctx.fillStyle = "#d8cfb2";
    ctx.beginPath(); ctx.arc(692, 404, 7, 0, Math.PI * 2); ctx.fill();
  } else {
    text(ctx, "no wheel", 692, 434, 12, "rgba(220,170,140,0.75)");
  }
}

function drawDesk(ctx, state) {
  // Desk body, drawers, and what lies on top.
  panel(ctx, 292, 486, 300, 120, "#3a2f26", "#1e1712");
  rect(ctx, 276, 468, 332, 20, "#54402e");
  rect(ctx, 276, 468, 332, 5, "#6d543c");
  for (const x of [306, 452]) {
    panel(ctx, x, 500, 126, 42, "#463829", "#241a12");
    rect(ctx, x + 44, 516, 38, 6, "#a8895a");
    panel(ctx, x, 552, 126, 42, "#403325", "#241a12");
    rect(ctx, x + 44, 568, 38, 6, "#a8895a");
  }
  // The keeper's log, open.
  ctx.fillStyle = "#d9cfae";
  ctx.beginPath();
  ctx.moveTo(398, 468); ctx.quadraticCurveTo(438, 452, 474, 466);
  ctx.lineTo(474, 442); ctx.quadraticCurveTo(438, 430, 398, 444);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,76,50,0.7)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(406, 448 + i * 7);
    ctx.quadraticCurveTo(438, 438 + i * 7, 466, 448 + i * 7);
    ctx.stroke();
  }
  text(ctx, "LOG", 436, 424, 11, "rgba(216,207,178,0.6)", "center", "Courier New, monospace");
  if (!hasItem(state, "flashlight")) {
    // The torch, lying lit-side toward the door.
    ctx.save();
    ctx.translate(548, 456);
    ctx.rotate(-0.16);
    rect(ctx, -34, -8, 52, 16, "#8c2f26");
    rect(ctx, 18, -11, 18, 22, "#c8b06a");
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath(); ctx.arc(36, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const beam = ctx.createRadialGradient(590, 452, 4, 590, 452, 130);
    beam.addColorStop(0, "rgba(255,240,190,0.35)");
    beam.addColorStop(1, "rgba(255,240,190,0)");
    rect(ctx, 470, 340, 260, 220, beam);
  }
  // Cold mug, pencil.
  rect(ctx, 322, 440, 24, 28, "#5d6e66");
  rect(ctx, 322, 440, 24, 6, "#2c1f16");
}

function drawSafe(ctx, state) {
  panel(ctx, 622, 442, 158, 164, "#26333a", "#0f181c");
  panel(ctx, 636, 456, 130, 136, state.flags.safeOpen ? "#0a1214" : "#31434b", "#576b73");
  if (!state.flags.safeOpen) {
    ctx.strokeStyle = "#93a8b0";
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(701, 512, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      ctx.beginPath(); ctx.moveTo(701, 512); ctx.lineTo(701 + Math.cos(a) * 26, 512 + Math.sin(a) * 26); ctx.stroke();
    }
    ctx.fillStyle = "#10181c";
    ctx.beginPath(); ctx.arc(701, 560, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, "≈", 701, 560, 13, "#c9bd9d");
    text(ctx, "SAFE", 701, 478, 13, "rgba(216,207,178,0.75)", "center", "Courier New, monospace", "bold");
  } else {
    rect(ctx, 636, 456, 18, 136, "#1b292f");
    // Interior shelf, folded oilcloth, and the outline where the key lay.
    rect(ctx, 662, 516, 96, 6, "#31434b");
    panel(ctx, 676, 540, 68, 34, "#4a4232", "#2c2618");
    ctx.strokeStyle = "rgba(201,189,157,0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(690, 486, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(700, 492); ctx.lineTo(730, 492); ctx.stroke();
    text(ctx, "empty", 712, 500, 14, "rgba(160,190,182,0.55)");
  }
}

function lockLamp(ctx, x, y, open, label) {
  ctx.fillStyle = open ? "#57d98a" : "#e04a3a";
  ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.6)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke();
  text(ctx, label, x, y + 22, 11, open ? "rgba(140,230,170,0.9)" : "rgba(240,160,145,0.85)", "center", "Courier New, monospace", "bold");
}

function drawDoor(ctx, state, t) {
  const f = state.flags;
  // Frame and the great flood door itself.
  panel(ctx, 848, 108, 212, 500, "#141e23", "#39464c");
  const steel = ctx.createLinearGradient(856, 0, 1052, 0);
  steel.addColorStop(0, "#2e4048");
  steel.addColorStop(0.5, "#43565f");
  steel.addColorStop(1, "#26363e");
  panel(ctx, 860, 118, 188, 490, steel, "#10181c");
  if (f.doorOpen) {
    const dawn = ctx.createLinearGradient(860, 118, 860, 608);
    dawn.addColorStop(0, "#f2d492");
    dawn.addColorStop(0.6, "#c8a86a");
    dawn.addColorStop(1, "#7d6a44");
    rect(ctx, 868, 126, 172, 482, dawn);
    ctx.fillStyle = "rgba(60,50,30,0.85)";
    ctx.beginPath();
    ctx.moveTo(868, 608); ctx.lineTo(868, 470); ctx.quadraticCurveTo(954, 420, 1040, 470);
    ctx.lineTo(1040, 608); ctx.closePath(); ctx.fill();
    text(ctx, "OUT", 954, 240, 44, "rgba(70,54,26,0.9)", "center", "Georgia, serif", "bold");
    return;
  }
  // Rivets and cross-bracing.
  ctx.fillStyle = "#71868f";
  for (let y = 140; y < 600; y += 46) {
    for (const x of [876, 1032]) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.strokeStyle = "rgba(10,16,19,0.55)";
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(868, 580); ctx.lineTo(1040, 400); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(868, 400); ctx.lineTo(1040, 580); ctx.stroke();
  text(ctx, "FLOOD DOOR", 954, 152, 20, "rgba(226,216,186,0.85)", "center", "Courier New, monospace", "bold");
  text(ctx, "three locks · one way out", 954, 176, 13, "rgba(190,205,198,0.7)");

  // Lock 2 on the door: the symbol dial, three windows.
  panel(ctx, 898, 226, 108, 118, "#1b292f", "#576b73");
  text(ctx, "DIAL", 952, 244, 13, "#c9bd9d", "center", "Courier New, monospace", "bold");
  state.dialGuess.forEach((symbol, i) => {
    const x = 920 + i * 32;
    panel(ctx, x - 14, 262, 28, 40, "#d8cfb2", "#6d6046");
    text(ctx, SYMBOL_GLYPHS[symbol], x, 283, 22, "#33302a");
  });
  lockLamp(ctx, 952, 322, f.dialOpen, f.dialOpen ? "OPEN" : "LOCKED");

  // Lock 3: the brass keyhole plate.
  panel(ctx, 916, 392, 76, 104, "#6d5836", "#3a2f1c");
  ctx.fillStyle = "#191307";
  ctx.beginPath(); ctx.arc(954, 430, 13, 0, Math.PI * 2); ctx.fill();
  rect(ctx, 948, 430, 12, 30, "#191307");
  if (f.keyTurned) {
    ctx.strokeStyle = "#e8cf8e";
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(954, 430, 20, -0.6, 2.4); ctx.stroke();
  }
  lockLamp(ctx, 954, 474, f.keyTurned, f.keyTurned ? "OPEN" : "BRASS KEY");

  // The wheel handle, useless until all three locks yield.
  ctx.strokeStyle = "#93a8b0";
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(954, 548, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.sin(t * 0.7) * 0.02;
    ctx.beginPath(); ctx.moveTo(954, 548); ctx.lineTo(954 + Math.cos(a) * 34, 548 + Math.sin(a) * 34); ctx.stroke();
  }
}

function drawKeypad(ctx, state, t) {
  const f = state.flags;
  panel(ctx, 792, 296, 58, 152, "#1b292f", "#576b73");
  rect(ctx, 800, 306, 42, 26, f.powerOn ? "#173d2c" : "#10181c");
  text(ctx, f.keypadOpen ? "OPEN" : f.powerOn ? (state.keypadEntry.padEnd(4, "·")) : "····",
    821, 320, 15, f.powerOn ? "#7fe8a8" : "#44565e", "center", "Courier New, monospace", "bold");
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const x = 802 + c * 16;
      const y = 342 + r * 20;
      const lit = f.powerOn && !f.keypadOpen && Math.sin(t * 2 + r + c) > 0.86;
      panel(ctx, x, y, 13, 16, lit ? "#3d6b52" : "#2b3d44", "#10181c");
    }
  }
  lockLamp(ctx, 821, 432, f.keypadOpen, f.keypadOpen ? "OPEN" : "KEYPAD");
}

function drawFuseBoxAndPorthole(ctx, state, t) {
  const f = state.flags;
  // Porthole: black water outside, rising.
  ctx.fillStyle = "#39464c";
  ctx.beginPath(); ctx.arc(1127, 174, 62, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(1127, 174, 52, 0, Math.PI * 2); ctx.clip();
  rect(ctx, 1075, 122, 104, 104, "#0d1c24");
  const level = 226 - state.water * 86;
  const sea = ctx.createLinearGradient(0, level, 0, 226);
  sea.addColorStop(0, "#1d4a56");
  sea.addColorStop(1, "#08161c");
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.moveTo(1075, 226);
  for (let x = 1075; x <= 1179; x += 8) {
    ctx.lineTo(x, level + Math.sin(x * 0.09 + t * 2.4) * 3.4);
  }
  ctx.lineTo(1179, 226);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(190,230,220,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 1075; x <= 1179; x += 8) {
    const y = level + Math.sin(x * 0.09 + t * 2.4) * 3.4;
    if (x === 1075) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#71868f";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(1127 + Math.cos(a) * 57, 174 + Math.sin(a) * 57, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Fuse box.
  panel(ctx, 1072, 268, 88, 142, "#26333a", "#0f181c");
  text(ctx, "FUSES", 1116, 286, 13, "#c9bd9d", "center", "Courier New, monospace", "bold");
  for (let i = 0; i < 3; i++) {
    const y = 306 + i * 32;
    const present = i !== 1 || f.fuseIn;
    panel(ctx, 1092, y, 48, 20, present ? "#c9bd9d" : "#10181c", "#6d6046");
    if (present) rect(ctx, 1108, y + 4, 16, 12, "#8c6a3a");
    else text(ctx, "missing", 1116, y + 11, 10, "#e08a7a");
  }
  if (f.powerOn) {
    ctx.fillStyle = "#57d98a";
    ctx.beginPath(); ctx.arc(1116, 396, 5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFloorWater(ctx, state, t) {
  // Floor slabs in perspective, then the water that is eating them.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, H);
  floor.addColorStop(0, "#1a262b");
  floor.addColorStop(1, "#0a1216");
  rect(ctx, 0, FLOOR_Y, W, H - FLOOR_Y, floor);
  ctx.strokeStyle = "rgba(0,0,0,0.5)";
  ctx.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 90, FLOOR_Y);
    ctx.lineTo(640 + i * 190, H);
    ctx.stroke();
  }
  for (const y of [624, 650, 684]) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  const depth = 20 + state.water * 54;
  const surface = FLOOR_Y + 42 - depth;
  const water = ctx.createLinearGradient(0, surface, 0, H);
  water.addColorStop(0, `rgba(38,92,104,${0.5 + state.water * 0.3})`);
  water.addColorStop(1, "rgba(10,32,40,0.88)");
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) {
    ctx.lineTo(x, surface + Math.sin(x * 0.02 + t * 1.8) * 2.6 + Math.sin(x * 0.005 - t) * 2);
  }
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  // Reflections of the tube and the red lamp, smeared on the water.
  ctx.fillStyle = `rgba(200,235,220,${0.10 * state.flicker})`;
  for (let i = 0; i < 26; i++) {
    const x = 470 + hash(i + 400) * 340;
    const y = surface + 6 + hash(i + 420) * 44;
    rect(ctx, x + Math.sin(t * 2 + i) * 4, y, 22 + hash(i + 440) * 50, 2.4, ctx.fillStyle);
  }
  ctx.fillStyle = "rgba(220,70,58,0.16)";
  for (let i = 0; i < 12; i++) {
    const x = 1060 + hash(i + 460) * 180;
    const y = surface + 4 + hash(i + 480) * 40;
    rect(ctx, x + Math.sin(t * 2.4 + i) * 4, y, 16 + hash(i + 500) * 34, 2.4, ctx.fillStyle);
  }
}

function drawDarkness(ctx, state, view) {
  // The room is under-lit on purpose. The torch cuts a warm hole in the
  // dark around the cursor; without it, only the tube's mercy remains.
  const dark = ctx.createRadialGradient(640, 300, 180, 640, 340, 880);
  dark.addColorStop(0, "rgba(2,6,8,0.06)");
  dark.addColorStop(0.62, "rgba(2,6,8,0.34)");
  dark.addColorStop(1, "rgba(1,4,6,0.82)");
  rect(ctx, 0, 0, W, H, dark);
  if (state.flags.flashlightOn && hasItem(state, "flashlight")) {
    const { x, y } = view.mouse;
    const beam = ctx.createRadialGradient(x, y, 10, x, y, 330);
    beam.addColorStop(0, "rgba(255,238,190,0.30)");
    beam.addColorStop(0.55, "rgba(255,232,175,0.13)");
    beam.addColorStop(1, "rgba(255,232,175,0)");
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    rect(ctx, 0, 0, W, H, beam);
    ctx.restore();
  }
}

export function drawRoom(ctx, state, view) {
  const t = view.t;
  ctx.save();
  // Breathing sway, and a shake when a lock refuses.
  const swayX = Math.sin(t * 0.55) * 2.2 + (state.shake > 0 ? Math.sin(t * 70) * 5 * state.shake : 0);
  const swayY = Math.cos(t * 0.42) * 1.6;
  ctx.translate(swayX, swayY);
  drawWalls(ctx, state, t);
  drawCeilingLights(ctx, state, t);
  drawCoat(ctx, state);
  drawPoster(ctx, state);
  drawClock(ctx, state);
  drawVent(ctx, state);
  drawPipes(ctx, state, t);
  drawDesk(ctx, state);
  drawSafe(ctx, state);
  drawDoor(ctx, state, t);
  drawKeypad(ctx, state, t);
  drawFuseBoxAndPorthole(ctx, state, t);
  drawFloorWater(ctx, state, t);
  ctx.restore();
  drawDarkness(ctx, state, view);
}
