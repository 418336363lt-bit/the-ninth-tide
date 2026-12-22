// main.js — boots The Ninth Tide, runs the clock and the rising water,
// routes mouse and keyboard into puzzles.js, and keeps the room uneasy:
// a flickering tube, random knocks in the pipes, an alarm as the water
// climbs. Screenshot poses (?shot=cover|keypad|dial|escaped) and a full
// self-play test (?autotest=1) are built in for the maker's checks.

import { RUN_SECONDS, giveItem, hasItem, newRun, say } from "./state.js";
import { cycleDial, hintFor, hotspotAt, interact, pressKeypad, tryDial } from "./puzzles.js";
import { drawRoom } from "./render-room.js";
import { drawUi, inventorySlotAt, panelButtons } from "./render-ui.js";
import { createSfx } from "./audio.js";

const canvas = document.getElementById("room");
if (!canvas || !canvas.getContext) document.body.classList.add("no-canvas");
const ctx = canvas.getContext("2d");
const sfx = createSfx();
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
let state = newRun(seed);
const view = { mouse: { x: 640, y: 360 }, hoverLabel: null, t: 0, now: 0 };
let lastAlarmAt = 0;
let nextKnockAt = 14;
let lastFrame = performance.now();

function startRun() {
  state.phase = "playing";
  state.startedAt = view.now;
  state.lastProgressAt = view.now;
  say(state, "The door seals behind you. Ten minutes. Find the three locks' answers.", view.now, 5);
  sfx.startAmbient();
}

function restart() {
  state = newRun(Math.floor(Math.random() * 1e9));
  startRun();
}

function canvasPoint(event) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - r.left) / r.width) * 1280,
    y: ((event.clientY - r.top) / r.height) * 720,
  };
}

function handlePanelButton(action) {
  if (action === "close") { state.panel = null; sfx.click(); return; }
  if (action.startsWith("key:")) pressKeypad(state, action.slice(4), view.now, sfx);
  else if (action === "dial:try") tryDial(state, view.now, sfx);
  else if (action.startsWith("dial:")) cycleDial(state, Number(action.slice(5)), sfx);
}

canvas.addEventListener("pointermove", (event) => {
  view.mouse = canvasPoint(event);
  const spot = state.phase === "playing" && !state.panel
    ? hotspotAt(view.mouse.x, view.mouse.y) : null;
  view.hoverLabel = spot ? spot.label : null;
  canvas.style.cursor = spot || state.panel ? "pointer" : "crosshair";
});

canvas.addEventListener("pointerdown", (event) => {
  const p = canvasPoint(event);
  view.mouse = p;
  sfx.startAmbient();
  if (state.phase === "title") {
    if (p.x > 490 && p.x < 790 && p.y > 470 && p.y < 534) { sfx.door(); startRun(); }
    return;
  }
  if (state.phase === "escaped" || state.phase === "drowned") {
    if (p.x > 490 && p.x < 790 && p.y > 510 && p.y < 570) restart();
    return;
  }
  if (state.panel) {
    const button = panelButtons(state).find(
      (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (button) handlePanelButton(button.action);
    else if (p.x < 300 || p.x > 980 || p.y < 96 || p.y > 596) state.panel = null;
    return;
  }
  const item = inventorySlotAt(state, p.x, p.y);
  if (item) {
    state.selected = state.selected === item ? null : item;
    sfx.click();
    return;
  }
  const spot = hotspotAt(p.x, p.y);
  if (spot) interact(state, spot.id, view.now, sfx);
  if (state.panel === "log" && !state.flags.logRead) {
    state.flags.logRead = true;
    state.lastProgressAt = view.now;
  }
});

window.addEventListener("keydown", (event) => {
  const key = event.key;
  if (key === "m" || key === "M") {
    const nowMuted = sfx.toggleMute();
    say(state, nowMuted ? "Sound off. The water keeps its own counsel." : "Sound on.", view.now, 2.5);
    return;
  }
  if (state.phase === "title" && (key === "Enter" || key === " ")) { startRun(); return; }
  if (state.phase !== "playing") return;
  if (key === "Escape") { state.panel = null; return; }
  if (key === "f" || key === "F") {
    if (hasItem(state, "flashlight")) {
      state.flags.flashlightOn = !state.flags.flashlightOn;
      sfx.click();
    }
    return;
  }
  if (key === "h" || key === "H") {
    state.hintsUsed++;
    say(state, `Hint: ${hintFor(state)}`, view.now, 6);
    sfx.paper();
    return;
  }
  if (state.panel === "keypad") {
    if (/^[0-9]$/.test(key)) pressKeypad(state, key, view.now, sfx);
    else if (key === "Backspace" || key === "c" || key === "C") pressKeypad(state, "C", view.now, sfx);
    else if (key === "Enter") pressKeypad(state, "E", view.now, sfx);
    return;
  }
  if (state.panel === "dial" && ["1", "2", "3"].includes(key)) {
    cycleDial(state, Number(key) - 1, sfx);
  }
});

// Unease, on a schedule the player cannot learn: the tube stutters, a
// pipe knocks somewhere inside the wall, the alarm starts late and slow.
function updateAtmosphere(dt) {
  const t = view.t;
  const stutter = Math.sin(t * 31) * Math.sin(t * 7.3) > 0.93 ? 0.25 : 1;
  const sag = 0.9 + 0.1 * Math.sin(t * 2.2);
  state.flicker += ((stutter * sag) - state.flicker) * Math.min(1, dt * 24);
  if (state.phase === "playing" && t > nextKnockAt) {
    nextKnockAt = t + 9 + Math.random() * 16;
    sfx.rattle();
    if (Math.random() < 0.4) say(state, "Something knocks inside the wall. Twice. Then not.", view.now, 3);
  }
  const remain = RUN_SECONDS - state.elapsed;
  // The score follows the water: pad, motif and pulse all listen to how
  // much of the ten minutes is left.
  sfx.setScene(state.phase, remain);
  if (state.phase === "playing" && remain < 150 && t - lastAlarmAt > (remain < 60 ? 2.2 : 5)) {
    lastAlarmAt = t;
    sfx.alarm();
  }
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.4);
}

function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastFrame) / 1000);
  lastFrame = nowMs;
  view.t += dt;
  view.now = view.t;
  if (state.phase === "playing") {
    state.elapsed += dt;
    state.water = Math.min(1, state.elapsed / RUN_SECONDS);
    if (state.elapsed >= RUN_SECONDS) {
      state.phase = "drowned";
      state.panel = null;
      sfx.drown();
    }
  }
  updateAtmosphere(dt);
  drawRoom(ctx, state, view);
  drawUi(ctx, state, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- maker's poses and self-test (not part of play) -------------------
// ?shot=cover|chart|keypad|dial|gauges|escaped poses a real mid-game
// state so screenshots are honest renders of the game's own code.
// ?autotest=1 plays the whole chain by calling the same handlers a
// click calls, then reports the result in the document title.
function pose(name) {
  startRun();
  state.elapsed = 150;
  state.water = 0.25;
  for (const id of ["flashlight", "screwdriver", "smallKey", "fuse"]) giveItem(state, id);
  Object.assign(state.flags, {
    flashlightOn: true, coatSearched: true, ventOpen: true,
    fuseIn: true, powerOn: true,
  });
  view.mouse = { x: 954, y: 330 };
  if (name === "cover") {
    giveItem(state, "brassKey");
    giveItem(state, "valveHandle");
    giveItem(state, "token");
    state.tokensFound = ["coat"];
    Object.assign(state.flags, { safeOpen: true, valveFitted: true, valveTurned: true, logRead: true });
    say(state, "Three locks. The chart, the pipes and the brass key know the way out.", view.now, 999);
  } else if (name === "chart") {
    state.panel = "poster";
  } else if (name === "keypad") {
    state.panel = "keypad";
    state.keypadEntry = state.chart.code.slice(0, 2);
  } else if (name === "dial" || name === "gauges") {
    giveItem(state, "brassKey");
    giveItem(state, "valveHandle");
    Object.assign(state.flags, { safeOpen: true, valveFitted: true, valveTurned: true, keypadOpen: true });
    state.panel = name;
  } else if (name === "escaped") {
    giveItem(state, "brassKey");
    giveItem(state, "valveHandle");
    giveItem(state, "token");
    state.tokensFound = ["coat", "desk", "vent"];
    Object.assign(state.flags, {
      safeOpen: true, valveFitted: true, valveTurned: true, logRead: true,
      keypadOpen: true, dialOpen: true, keyTurned: true, doorOpen: true,
    });
    state.elapsed = 284;
    state.water = 0.47;
    state.phase = "escaped";
  }
  // Freeze the pose: no clock, no flicker surprises in the render.
  state.phase = name === "escaped" ? "escaped" : "playing";
  const frozen = state.elapsed;
  setInterval(() => { state.elapsed = frozen; state.flicker = 1; }, 16);
}

function autotest() {
  const log = [];
  const check = (label, ok) => log.push(`${ok ? "ok" : "FAIL"} ${label}`);
  startRun();
  const click = (id) => { interact(state, id, view.now, sfx); state.panel = null; };
  click("desk"); check("torch", hasItem(state, "flashlight"));
  click("coat"); check("screwdriver", hasItem(state, "screwdriver"));
  click("vent"); check("fuse", hasItem(state, "fuse"));
  click("fusebox"); check("power", state.flags.powerOn);
  click("clock"); check("iron key", hasItem(state, "smallKey"));
  click("safe"); check("brass key + wheel", hasItem(state, "brassKey") && hasItem(state, "valveHandle"));
  click("pipes"); check("wheel fitted", state.flags.valveFitted);
  click("pipes"); check("valve turned", state.flags.valveTurned);
  for (const digit of state.chart.code) pressKeypad(state, digit, view.now, sfx);
  check("keypad lock", state.flags.keypadOpen);
  state.dialGuess = state.dialOrder.slice();
  tryDial(state, view.now, sfx);
  check("dial lock", state.flags.dialOpen);
  click("door"); check("escaped", state.phase === "escaped");
  document.title = `AUTOTEST ${log.every((l) => l.startsWith("ok")) ? "PASS" : "FAIL"} ${log.join("; ")}`;
}

if (params.get("shot")) pose(params.get("shot"));
if (params.get("autotest")) autotest();
