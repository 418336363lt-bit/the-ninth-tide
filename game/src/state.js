// state.js — one run of The Ninth Tide: the seeded codes, what the player
// carries, which locks have yielded, and how much water is in the room.
// Every run re-rolls the keypad code, the dial order and the token hiding
// places, so a memorised answer from a previous escape is worthless.

export const SYMBOLS = ["wave", "moon", "anchor", "shell", "star", "key"];
export const SYMBOL_GLYPHS = { wave: "≈", moon: "☾", anchor: "⚓", shell: "◉", star: "★", key: "⚿" };
export const RUN_SECONDS = 600; // ten minutes until the ninth tide takes the room

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// The tide chart on the wall prints a grid of depths. Four of them are
// ringed in red pencil, in reading order: that is the keypad code, hidden
// in plain sight. The chart numbers are generated around the code so the
// ringed digits never stand out by value.
function makeTideChart(rng) {
  const code = Array.from({ length: 4 }, () => Math.floor(rng() * 10));
  const cells = [];
  const ringedAt = shuffled(rng, [1, 3, 6, 8, 10, 13, 15, 17]).slice(0, 4).sort((x, y) => x - y);
  let codeIndex = 0;
  for (let i = 0; i < 20; i++) {
    if (ringedAt.includes(i)) {
      cells.push({ depth: `${code[codeIndex]}.${Math.floor(rng() * 9)}`, ringed: true, digit: code[codeIndex] });
      codeIndex++;
    } else {
      cells.push({ depth: `${Math.floor(rng() * 10)}.${Math.floor(rng() * 9)}`, ringed: false, digit: null });
    }
  }
  return { code: code.join(""), cells };
}

// Three pipes carry three symbol tags. Their pressure gauges settle at
// different readings once the valve is turned; the dial lock wants the
// symbols in order of falling pressure. The order is re-rolled each run.
function makePipes(rng) {
  const symbols = shuffled(rng, SYMBOLS).slice(0, 3);
  const pressures = shuffled(rng, [2, 5, 8]);
  const pipes = symbols.map((symbol, i) => ({ symbol, pressure: pressures[i] }));
  const dialOrder = pipes.slice().sort((a, b) => b.pressure - a.pressure).map((p) => p.symbol);
  return { pipes, dialOrder };
}

const TOKEN_SPOTS = ["coat", "desk", "vent", "safe", "poster", "clock"];

export function newRun(seed) {
  const rng = makeRng(seed);
  const chart = makeTideChart(rng);
  const { pipes, dialOrder } = makePipes(rng);
  return {
    seed,
    phase: "title", // title -> playing -> escaped | drowned
    startedAt: 0,
    elapsed: 0,
    water: 0, // 0..1, rises with elapsed time
    chart,
    pipes,
    dialOrder,
    dialGuess: [SYMBOLS[0], SYMBOLS[1], SYMBOLS[2]],
    keypadEntry: "",
    inventory: [], // item ids, in pickup order
    selected: null,
    flags: {
      flashlightOn: false,
      coatSearched: false,
      ventOpen: false,
      fuseIn: false,
      powerOn: false,
      safeOpen: false,
      valveFitted: false,
      valveTurned: false,
      logRead: false,
      keypadOpen: false,
      dialOpen: false,
      keyTurned: false,
      doorOpen: false,
    },
    tokens: shuffled(rng, TOKEN_SPOTS).slice(0, 3),
    tokensFound: [],
    hintsUsed: 0,
    wrongTries: 0,
    lastProgressAt: 0,
    message: "",
    messageUntil: 0,
    panel: null, // null | poster | keypad | dial | safe | log | gauges
    hover: null,
    shake: 0,
    flicker: 1,
    ending: null,
  };
}

export const ITEMS = {
  flashlight: { name: "Torch", glyph: "🔦", hint: "F toggles it. The room is darker than it looks." },
  screwdriver: { name: "Screwdriver", glyph: "🪛", hint: "Four screws hold the vent grille." },
  smallKey: { name: "Iron key", glyph: "🗝", hint: "Small, cold, stamped with a wave." },
  fuse: { name: "Ceramic fuse", glyph: "▦", hint: "The fuse box by the door is missing exactly this." },
  valveHandle: { name: "Valve wheel", glyph: "✳", hint: "It fits the bare valve stem on the pipes." },
  brassKey: { name: "Brass key", glyph: "🔑", hint: "Heavy. It belongs to the door's last lock." },
  token: { name: "Tide token", glyph: "◉", hint: "A ferryman's token. Someone hid three of them." },
};

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function giveItem(state, id) {
  if (!hasItem(state, id)) state.inventory.push(id);
}

export function say(state, text, now, seconds = 4.2) {
  state.message = text;
  state.messageUntil = now + seconds;
}

export function progress(state, now) {
  state.lastProgressAt = now;
}

export function locksOpen(state) {
  const f = state.flags;
  return (f.keypadOpen ? 1 : 0) + (f.dialOpen ? 1 : 0) + (f.keyTurned ? 1 : 0);
}

export function ratingFor(state) {
  const minutes = state.elapsed / 60;
  let score = 100 - minutes * 6 - state.hintsUsed * 7 - state.wrongTries * 2 + state.tokensFound.length * 6;
  if (state.flags.logRead) score += 5;
  if (score >= 92) return "S — the ferryman nods";
  if (score >= 76) return "A — dry shoes, steady hands";
  if (score >= 58) return "B — wet cuffs, whole skin";
  if (score >= 40) return "C — the tide nearly kept you";
  return "D — out, and that is enough";
}

export function endingFor(state) {
  if (state.tokensFound.length === 3 && state.flags.logRead) {
    return {
      title: "THE FERRYMAN'S FARE",
      body: "Three tokens and the keeper's last page. On the far bank a lantern "
        + "answers yours, though no ferry has run this channel in forty years. "
        + "You step aboard anyway. The ninth tide closes over the pump room behind you.",
    };
  }
  if (state.tokensFound.length === 3) {
    return {
      title: "PAID IN FULL",
      body: "The tokens are heavy in your pocket as the door gives. Whatever they "
        + "were fare for, you never learn — but the water, oddly, stops rising "
        + "the moment you cross the threshold.",
    };
  }
  return {
    title: "OUT BEFORE THE NINTH",
    body: "Cold air, wet stone, the channel already over the sill. Behind you the "
      + "pump room lights gutter and go out one by one, like something counting.",
  };
}
