// puzzles.js — the room's chain of locks and clues. Each hotspot answers a
// click immediately: it gives, opens, refuses with a reason, or shows a
// close-up panel. The chain, in order:
//   coat -> screwdriver -> vent -> fuse -> fuse box -> power for the keypad
//   clock -> iron key -> safe -> brass key + valve wheel
//   valve wheel -> pipes -> gauge pressures -> the dial order
//   tide chart (ringed depths) -> the keypad code
//   keypad + dial + brass key -> the door
// Three ferryman's tokens and the keeper's log are optional, and change
// the ending. Codes and hiding places are re-rolled every run (state.js).

import { SYMBOLS, giveItem, hasItem, locksOpen, progress, say } from "./state.js";

// Clickable regions of the single room, in canvas coordinates (1280x720).
// render-room.js draws exactly these places; keep the two in step.
export const HOTSPOTS = [
  { id: "coat", x: 148, y: 252, w: 92, h: 238, label: "Keeper's coat" },
  { id: "poster", x: 262, y: 146, w: 186, h: 212, label: "Tide chart" },
  { id: "clock", x: 478, y: 118, w: 92, h: 104, label: "Stopped clock" },
  { id: "vent", x: 478, y: 262, w: 104, h: 92, label: "Vent grille" },
  { id: "pipes", x: 604, y: 96, w: 176, h: 330, label: "Pressure pipes" },
  { id: "desk", x: 276, y: 438, w: 330, h: 168, label: "Keeper's desk" },
  { id: "safe", x: 622, y: 442, w: 158, h: 164, label: "Iron safe" },
  { id: "keypad", x: 792, y: 296, w: 58, h: 152, label: "Keypad lock" },
  { id: "dial", x: 898, y: 226, w: 108, h: 118, label: "Symbol dial" },
  { id: "door", x: 856, y: 116, w: 196, h: 492, label: "Flood door" },
  { id: "fusebox", x: 1072, y: 268, w: 88, h: 142, label: "Fuse box" },
  { id: "porthole", x: 1066, y: 112, w: 122, h: 124, label: "Porthole" },
];

export function hotspotAt(x, y) {
  // Small, specific regions win over the big door behind them.
  const ordered = HOTSPOTS.slice().sort((a, b) => a.w * a.h - b.w * b.h);
  return ordered.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) || null;
}

function takeTokenIfHidden(state, spot, now, sfx) {
  if (state.tokens.includes(spot) && !state.tokensFound.includes(spot)) {
    state.tokensFound.push(spot);
    giveItem(state, "token");
    sfx.chime();
    say(state, `A ferryman's token, hidden at the ${spot}. (${state.tokensFound.length} of 3)`, now);
    progress(state, now);
    return true;
  }
  return false;
}

export function interact(state, id, now, sfx) {
  const f = state.flags;
  if (state.phase !== "playing") return;
  switch (id) {
    case "coat": {
      if (!f.coatSearched) {
        f.coatSearched = true;
        giveItem(state, "screwdriver");
        sfx.pickup();
        say(state, "The coat is still damp. A screwdriver in the inside pocket.", now);
        progress(state, now);
      } else if (!takeTokenIfHidden(state, "coat", now, sfx)) {
        say(state, "Salt, lint, and a smell of diesel. Nothing else.", now);
      }
      break;
    }
    case "poster": {
      state.panel = "poster";
      sfx.paper();
      takeTokenIfHidden(state, "poster", now, sfx);
      break;
    }
    case "clock": {
      if (!hasItem(state, "smallKey")) {
        giveItem(state, "smallKey");
        sfx.pickup();
        say(state, "The clock stopped at 11:47. Behind the pendulum: an iron key.", now);
        progress(state, now);
      } else if (!takeTokenIfHidden(state, "clock", now, sfx)) {
        say(state, "11:47. It has been 11:47 for a long time.", now);
      }
      break;
    }
    case "vent": {
      if (!f.ventOpen) {
        if (hasItem(state, "screwdriver")) {
          f.ventOpen = true;
          giveItem(state, "fuse");
          sfx.metal();
          say(state, "Four screws, one held breath. Inside the duct: a ceramic fuse.", now);
          progress(state, now);
        } else {
          sfx.rattle();
          say(state, "The grille is screwed shut. You need a screwdriver.", now);
        }
      } else if (!takeTokenIfHidden(state, "vent", now, sfx)) {
        say(state, "The duct breathes cold air on your wrist.", now);
      }
      break;
    }
    case "fusebox": {
      if (!f.fuseIn) {
        if (hasItem(state, "fuse")) {
          f.fuseIn = true;
          f.powerOn = true;
          sfx.power();
          say(state, "The fuse seats with a clunk. Somewhere, relays wake up.", now);
          progress(state, now);
        } else {
          sfx.rattle();
          say(state, "One fuse missing. The keypad by the door is dead without it.", now);
        }
      } else {
        say(state, "Humming. The keypad light is green now.", now);
      }
      break;
    }
    case "desk": {
      if (!hasItem(state, "flashlight")) {
        giveItem(state, "flashlight");
        f.flashlightOn = true;
        sfx.pickup();
        say(state, "A torch, still warm. F toggles it — the corners are lying to you.", now);
        progress(state, now);
      } else if (!f.logRead) {
        state.panel = "log";
        sfx.paper();
      } else if (!takeTokenIfHidden(state, "desk", now, sfx)) {
        say(state, "Charts, a cold mug, pencil stubs worn to nothing.", now);
      }
      break;
    }
    case "safe": {
      if (!f.safeOpen) {
        if (hasItem(state, "smallKey")) {
          f.safeOpen = true;
          giveItem(state, "brassKey");
          giveItem(state, "valveHandle");
          sfx.metal();
          say(state, "Inside: a brass key and a valve wheel, wrapped in oilcloth.", now);
          progress(state, now);
        } else {
          sfx.rattle();
          say(state, "Locked. A small iron keyhole, stamped with a wave.", now);
        }
      } else if (!takeTokenIfHidden(state, "safe", now, sfx)) {
        say(state, "Oilcloth and the ghost of machine oil.", now);
      }
      break;
    }
    case "pipes": {
      if (!f.valveFitted) {
        if (hasItem(state, "valveHandle")) {
          f.valveFitted = true;
          sfx.metal();
          say(state, "The wheel fits the bare stem. Click the pipes again to turn it.", now);
          progress(state, now);
        } else {
          state.panel = "gauges";
          sfx.rattle();
        }
      } else if (!f.valveTurned) {
        f.valveTurned = true;
        state.elapsed = Math.max(0, state.elapsed - 45); // drained water buys time
        sfx.valve();
        say(state, "The wheel screams, then gives. Water drains — you bought time.", now);
        progress(state, now);
      } else {
        state.panel = "gauges";
        sfx.paper();
      }
      break;
    }
    case "keypad": {
      if (f.keypadOpen) { say(state, "Green. The first lock is open.", now); break; }
      if (!f.powerOn) {
        sfx.rattle();
        say(state, "Dead keys, dark screen. This lock needs power first.", now);
        break;
      }
      state.panel = "keypad";
      sfx.beep();
      break;
    }
    case "dial": {
      if (f.dialOpen) { say(state, "The dial sits loose. The second lock is open.", now); break; }
      state.panel = "dial";
      sfx.metal();
      break;
    }
    case "door": {
      if (locksOpen(state) === 3) {
        f.doorOpen = true;
        state.phase = "escaped";
        sfx.door();
      } else if (hasItem(state, "brassKey") && !f.keyTurned) {
        f.keyTurned = true;
        sfx.keyTurn();
        progress(state, now);
        const left = 3 - locksOpen(state);
        say(state, left === 0
          ? "The brass key turns like it remembers you. Click the door."
          : `The brass key turns. ${left} lock${left > 1 ? "s" : ""} still hold${left > 1 ? "" : "s"}.`, now);
        if (locksOpen(state) === 3) { f.doorOpen = true; state.phase = "escaped"; sfx.door(); }
      } else {
        sfx.rattle();
        const missing = [];
        if (!f.keypadOpen) missing.push("the keypad");
        if (!f.dialOpen) missing.push("the symbol dial");
        if (!f.keyTurned) missing.push("the brass keyhole");
        say(state, `The flood door does not move. Still holding: ${missing.join(", ")}.`, now);
      }
      break;
    }
    case "porthole": {
      say(state, "Black water, rising past the glass. It is not raining. It is arriving.", now);
      sfx.drip();
      break;
    }
    default:
      break;
  }
}

export function pressKeypad(state, digit, now, sfx) {
  const f = state.flags;
  if (f.keypadOpen) return;
  if (digit === "C") { state.keypadEntry = ""; sfx.beep(); return; }
  if (digit === "E") {
    if (state.keypadEntry === state.chart.code) {
      f.keypadOpen = true;
      state.panel = null;
      sfx.unlock();
      say(state, "Four tones, then a bolt slides home. First lock open.", now);
      progress(state, now);
    } else {
      state.wrongTries++;
      state.keypadEntry = "";
      state.shake = 1;
      sfx.deny();
      say(state, "A flat buzz. The chart knows the code — read the ringed depths.", now);
    }
    return;
  }
  if (state.keypadEntry.length < 4) {
    state.keypadEntry += digit;
    sfx.beep();
    if (state.keypadEntry.length === 4) pressKeypad(state, "E", now, sfx);
  }
}

export function cycleDial(state, index, sfx) {
  const current = SYMBOLS.indexOf(state.dialGuess[index]);
  state.dialGuess[index] = SYMBOLS[(current + 1) % SYMBOLS.length];
  sfx.click();
}

export function tryDial(state, now, sfx) {
  const ok = state.dialGuess.every((symbol, i) => symbol === state.dialOrder[i]);
  if (ok) {
    state.flags.dialOpen = true;
    state.panel = null;
    sfx.unlock();
    say(state, "Three symbols settle with a deep clunk. Second lock open.", now);
    progress(state, now);
  } else {
    state.wrongTries++;
    state.shake = 1;
    sfx.deny();
    say(state, state.flags.valveTurned
      ? "It refuses. Falling pressure, highest first — check the gauges."
      : "It refuses. The gauges are asleep; the pipes know the order.", now);
  }
}

// A hint is offered only once the room has stalled, and it names the next
// link in the chain rather than the answer itself. H asks sooner, at a
// cost to the final rating.
export function hintFor(state) {
  const f = state.flags;
  if (!hasItem(state, "flashlight")) return "The desk. Take the torch first — darkness hides things here.";
  if (!f.coatSearched) return "The keeper's coat still hangs by the wall. Search it.";
  if (!f.ventOpen) return "The vent grille is screwed shut. You are carrying the answer.";
  if (!f.powerOn) return "The fuse belongs in the fuse box, right of the door.";
  if (!hasItem(state, "smallKey")) return "The stopped clock is keeping something behind its pendulum.";
  if (!f.safeOpen) return "An iron key, a wave stamp, an iron safe under the pipes.";
  if (!f.valveTurned) return "Fit the valve wheel to the pipes and turn it. Watch the gauges.";
  if (!f.keypadOpen) return "The tide chart rings four depths in red pencil. Reading order.";
  if (!f.dialOpen) return "Dial order: pipe symbols by falling pressure, highest first.";
  if (!f.keyTurned) return "The brass key. The door. Now.";
  return "Click the door. Go.";
}
