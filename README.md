# The Ninth Tide

![make.fun bounty](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)
![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/418336363lt-bit/the-ninth-tide/rank.svg)
![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/418336363lt-bit/the-ninth-tide/reward.svg)

An escape room in one drowning pump room, built for the
[make.fun bounty “Make the best escape room game”](https://make.fun/bounty/best-escape-room-game-20261221-1600).

The flood door has three locks — a keypad, a symbol dial and a brass key.
The tide chart on the wall hides the keypad code in plain sight, the
pressure pipes sing the dial order once their wheel turns, and the water
gives you ten minutes. Codes and hiding places are re-rolled every run.
Three ferryman's tokens and the keeper's log are optional, and change
the ending.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game
```

Mouse to look and click, `F` for the torch, `H` for a hint, `M` to mute,
`Esc` to close a close-up. No network, no build step, no assets — every sound is
synthesised with WebAudio and every rivet is drawn in code.

## Layout

- `game/src/state.js` — seeded codes, inventory, endings, rating
- `game/src/puzzles.js` — the lock-and-clue chain and its hints
- `game/src/render-room.js` — the room in one frame
- `game/src/render-ui.js` — HUD, inventory, close-up panels
- `game/src/audio.js` — synthesised D-minor score, drips, clunks and alarm
- `game/src/main.js` — clock, rising water, input, atmosphere
- `main.ts` — copies `game/` and `screenshots/` out and writes the dossier

MIT licensed; see `LICENSE`.
