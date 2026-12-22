// audio.js — every sound is synthesised with WebAudio: dripping water,
// relay clunks, the alarm that starts when the water gets high, and a
// slow, sparse score underneath it all — a low D-minor pad with single
// bell-like notes dropped into the silence, thickening as the water
// rises. No audio files, nothing loaded, works offline. The context is
// only created after the player's first click, as browsers require.
// M mutes everything.

export function createSfx() {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let ambientStarted = false;
  let muted = false;
  // 0 = the room is merely drowning, 1 = the water is at your chin.
  // main.js feeds this from the clock; the score listens.
  let tension = 0;
  let scene = "title";

  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // The score sits on its own bus so it can duck under the alarm and
    // fade out on its own when the run ends.
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.9;
    musicBus.connect(master);
    return true;
  }

  function tone(freq, dur, type = "sine", gain = 0.2, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, gain = 0.2, filterFreq = 800, delay = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(master);
    src.start(t);
  }

  // ---- the score -------------------------------------------------------
  // Four chords in D minor, each held long enough to feel like weather:
  // Dm — B♭ — Gm — A. The A major at the end never resolves home, which
  // is the point; the room is not going to let you settle.
  const CHORDS = [
    [146.83, 174.61, 220.0],   // D3 F3 A3
    [116.54, 146.83, 174.61],  // B♭2 D3 F3
    [98.0, 116.54, 146.83],    // G2 B♭2 D3
    [110.0, 138.59, 164.81],   // A2 C♯3 E3
  ];
  const CHORD_SECONDS = 14;
  // The motif pool: D minor, mostly stepwise, nothing cheerful.
  const MOTIF = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 440.0, 349.23];
  let chordIndex = 0;
  let motifStep = 0;

  // One pad chord: detuned triangle pairs through a soft lowpass,
  // swelling in over seconds and letting go just as slowly, so chords
  // overlap like tide over tide. No steady electrical tone anywhere.
  function padChord(freqs, when, dur) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    // As tension climbs the pad opens up a little — brighter, closer.
    filter.frequency.value = 520 + tension * 420;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.028, when + dur * 0.35);
    g.gain.setValueAtTime(0.028, when + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    filter.connect(g).connect(musicBus);
    for (const freq of freqs) {
      for (const detune of [-4, 4]) {
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.value = freq;
        osc.detune.value = detune;
        osc.connect(filter);
        osc.start(when);
        osc.stop(when + dur + 0.1);
      }
      // A breath of the octave below, felt more than heard.
      const sub = ctx.createOscillator();
      sub.type = "sine";
      sub.frequency.value = freq / 2;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.5;
      sub.connect(subGain).connect(filter);
      sub.start(when);
      sub.stop(when + dur + 0.1);
    }
  }

  // A single struck note: fundamental plus two fading harmonics, the
  // way a piano string or a small bell dies away in a wet room.
  function struckNote(freq, when, gain = 0.05) {
    const partials = [[1, 1], [2, 0.35], [3.01, 0.12]];
    for (const [mult, level] of partials) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * level, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 3.6);
      osc.connect(g).connect(musicBus);
      osc.start(when);
      osc.stop(when + 3.8);
    }
  }

  // The heartbeat under the floor: only once the water is past halfway,
  // a low double-thump that quickens as the clock runs out.
  function pulse(when, strength) {
    for (const [offset, level] of [[0, 1], [0.22, 0.6]]) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(58, when + offset);
      osc.frequency.exponentialRampToValueAtTime(40, when + offset + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11 * strength * level, when + offset);
      g.gain.exponentialRampToValueAtTime(0.0001, when + offset + 0.24);
      osc.connect(g).connect(musicBus);
      osc.start(when + offset);
      osc.stop(when + offset + 0.3);
    }
  }

  function scheduleChord() {
    if (!ctx) return;
    padChord(CHORDS[chordIndex % CHORDS.length], ctx.currentTime + 0.05, CHORD_SECONDS + 4);
    chordIndex++;
    setTimeout(scheduleChord, CHORD_SECONDS * 1000);
  }

  // Sparse single notes, walking the motif pool with long silences
  // between them. Late in the run the silences shrink and a second,
  // lower note sometimes answers the first.
  function scheduleMotif() {
    if (!ctx) return;
    if (scene === "playing") {
      const note = MOTIF[motifStep % MOTIF.length];
      motifStep += 1 + Math.floor(Math.random() * 2);
      struckNote(note, ctx.currentTime + 0.05, 0.045 + tension * 0.02);
      if (tension > 0.55 && Math.random() < 0.55) {
        struckNote(note / 2, ctx.currentTime + 1.1, 0.035);
      }
    }
    const gap = 5200 - tension * 2600 + Math.random() * 3200;
    setTimeout(scheduleMotif, Math.max(1800, gap));
  }

  function schedulePulse() {
    if (!ctx) return;
    if (scene === "playing" && tension > 0.45) {
      pulse(ctx.currentTime + 0.05, (tension - 0.45) / 0.55);
    }
    // From a slow resting beat to something you can feel in your teeth.
    const beat = 1500 - tension * 620;
    setTimeout(schedulePulse, Math.max(760, beat));
  }

  // Room tone and score together: slow water lapping, a drip that never
  // quite keeps time, and the music underneath. Started once, on the
  // first interaction. (There used to be a mains hum here; it read as
  // atmosphere on paper and as a headache in the room, so it is gone.)
  function startAmbient() {
    if (ambientStarted || !ensure()) return;
    ambientStarted = true;
    const lap = () => {
      noise(1.6, 0.045, 420);
      setTimeout(lap, 2600 + Math.random() * 2400);
    };
    const drip = () => {
      tone(1400 + Math.random() * 700, 0.14, "sine", 0.05, 620);
      setTimeout(drip, 1800 + Math.random() * 5200);
    };
    lap();
    setTimeout(drip, 900);
    scheduleChord();
    setTimeout(scheduleMotif, 2400);
    schedulePulse();
  }

  // main.js reports the phase and how much of the ten minutes is left;
  // the score thickens as the water climbs and steps aside for the
  // alarm in the final minute instead of fighting it.
  function setScene(nextScene, remainSeconds) {
    scene = nextScene;
    tension = Math.max(0, Math.min(1, 1 - remainSeconds / 600));
    if (!ctx || !musicBus) return;
    const t = ctx.currentTime;
    let target = 0.9;
    if (scene === "escaped") target = 0.35;
    else if (scene === "drowned") target = 0.12;
    else if (remainSeconds < 60) target = 0.55;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setTargetAtTime(target, t, 1.2);
  }

  function toggleMute() {
    muted = !muted;
    if (ctx && master) {
      master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.05);
    }
    return muted;
  }

  return {
    startAmbient,
    setScene,
    toggleMute,
    click: () => tone(2200, 0.05, "square", 0.05, 1400),
    beep: () => tone(1180, 0.09, "square", 0.07),
    deny: () => { tone(160, 0.28, "sawtooth", 0.16, 110); tone(150, 0.28, "sawtooth", 0.12, 100, 0.05); },
    pickup: () => { tone(660, 0.1, "triangle", 0.14); tone(990, 0.14, "triangle", 0.12, null, 0.07); },
    paper: () => noise(0.35, 0.1, 2600),
    rattle: () => { noise(0.16, 0.18, 900); noise(0.12, 0.14, 700, 0.13); },
    metal: () => { tone(320, 0.3, "square", 0.1, 180); noise(0.2, 0.14, 1800); },
    power: () => { tone(80, 0.5, "sawtooth", 0.16, 160); tone(1320, 0.12, "square", 0.06, null, 0.32); },
    valve: () => { noise(1.1, 0.2, 600); tone(140, 1.0, "sawtooth", 0.07, 70); },
    drip: () => tone(1500, 0.16, "sine", 0.08, 640),
    chime: () => { tone(1568, 0.5, "sine", 0.12); tone(2093, 0.7, "sine", 0.09, null, 0.12); },
    unlock: () => {
      tone(520, 0.12, "square", 0.1); tone(780, 0.12, "square", 0.1, null, 0.12);
      tone(1040, 0.2, "square", 0.1, null, 0.24); noise(0.3, 0.2, 500, 0.3);
    },
    keyTurn: () => { noise(0.18, 0.16, 1200); tone(240, 0.35, "square", 0.1, 150, 0.1); },
    door: () => { noise(1.6, 0.26, 380); tone(64, 1.8, "sine", 0.24, 42); tone(880, 0.6, "triangle", 0.1, null, 0.9); },
    alarm: () => { tone(740, 0.32, "square", 0.07); tone(554, 0.32, "square", 0.07, null, 0.36); },
    drown: () => { noise(2.4, 0.3, 500); tone(220, 2.2, "sine", 0.18, 36); },
  };
}
