/* Music made in the browser, no audio files. One loop of four chords, six instruments: every chapter of the story adds one.
   Silent until somebody presses the sound button. */
window.SamSound = (() => {
  'use strict';
  const BPM = 88, STEP = 60 / BPM / 4;                                        // sixteenth notes
  const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]]; // Am7, F, C, G
  const MELODY = { 0: 76, 6: 74, 12: 72, 20: 69, 26: 72, 32: 79, 38: 76, 44: 74, 52: 71, 56: 74 };
  const LANES = ['music', 'games', 'study', 'lang', 'sport', 'work'];
  const MIX = { music: .85, games: .5, study: .8, lang: .7, sport: .5, work: .8 };
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  function band(ctx) {
    const master = ctx.createGain(), comp = ctx.createDynamicsCompressor(), room = ctx.createConvolver(), wet = ctx.createGain();
    master.gain.value = .95; wet.gain.value = .22;
    const len = Math.floor(ctx.sampleRate * 1.7), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    room.buffer = ir;
    master.connect(comp); master.connect(room); room.connect(wet); wet.connect(comp); comp.connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate), nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const bus = {};
    for (const l of LANES) { bus[l] = ctx.createGain(); bus[l].gain.value = 0; bus[l].connect(master); }

    function tone(out, type, f, t, peak, dur, cut, attack = .006) {
      const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = cut;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
      o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
      return o;
    }
    const piano = (out, m, t, v = 1) => {
      tone(out, 'triangle', hz(m), t, .20 * v, 1.7, 1900);
      tone(out, 'sine', hz(m + 12), t, .05 * v, .8, 4000);
    };
    const hiss = (out, t, peak, dur, freq, q) => {
      const s = ctx.createBufferSource(), g = ctx.createGain(), bp = ctx.createBiquadFilter();
      s.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
      g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
      s.connect(bp); bp.connect(g); g.connect(out); s.start(t); s.stop(t + dur + .02);
    };
    function step(n, t) {
      const i = n % 64, s = i % 16, ch = CHORDS[i >> 4];
      const k = { 0: 0, 3: 1, 6: 2, 8: 3, 11: 2, 14: 1 }[s];                    // piano: broken chord
      if (k !== undefined) piano(bus.music, ch[k] + (s === 8 ? 12 : 0), t, s === 0 ? 1 : .72);
      if (s % 2 === 0) tone(bus.games, 'square', hz(ch[(s / 2) % 4] + 24), t, .045, .11, 2600); // games: chip arpeggio
      if (s === 0 || s === 3) { const o = tone(bus.study, 'sine', 62, t, s ? .4 : .6, .26, 400); o.frequency.setValueAtTime(s ? 74 : 92, t); o.frequency.exponentialRampToValueAtTime(44, t + .14); } // studies: heartbeat
      if (MELODY[i] !== undefined) { const m = MELODY[i]; tone(bus.lang, 'sine', hz(m), t, .16, .9, 5000); tone(bus.lang, 'triangle', hz(m), t + STEP * 3, .05, .7, 3000); } // language: melody with an echo
      if (s % 4 === 2) hiss(bus.sport, t, .10, .06, 7600, .8);                  // sport: shaker and clap
      if (s === 4 || s === 12) hiss(bus.sport, t, .30, .15, 1700, 1.1);
      if (s === 0 || s === 7 || s === 10) tone(bus.work, 'triangle', hz(ch[0] - 12), t, .34, s ? .32 : .6, 520, .012); // work: bass
    }
    return { bus, step, piano, master };
  }

  let ctx = null, b = null, on = false, quiet = false, timer = 0, n = 0, next = 0, want = {};
  function wake() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = new AC(); b = band(ctx); b.keys = ctx.createGain(); b.keys.gain.value = 1; b.keys.connect(b.master); if (quiet) b.master.gain.value = 0; }
    if (ctx.state !== 'running') ctx.resume();
    return true;
  }
  function apply(sec = .8) {
    if (!b) return;
    for (const l of LANES) b.bus[l].gain.setTargetAtTime(on ? (want[l] || 0) * MIX[l] : 0, ctx.currentTime, sec / 3);
  }
  function pump() { while (next < ctx.currentTime + .25) { b.step(n++, next); next += STEP; } }
  return {
    get on() { return on; },
    toggle() {
      if (!wake()) return false;
      on = !on; clearInterval(timer);
      if (on) { n = 0; next = ctx.currentTime + .06; pump(); timer = setInterval(pump, 90); }
      apply(.4);
      return on;
    },
    levels(v) { want = v; apply(); },
    hush(v) { quiet = v; if (b) b.master.gain.setTargetAtTime(v ? 0 : .95, ctx.currentTime, .12); }, // makes room for Sam's own song
    note(m) { if (wake()) b.piano(b.keys, m, ctx.currentTime + .005, 1.5); },
    async render(seconds, levels) {                                             // for tests: renders the mix without playing it
      const off = new OfflineAudioContext(2, 44100 * seconds, 44100), x = band(off);
      for (const l of LANES) x.bus[l].gain.value = (levels[l] || 0) * MIX[l];
      for (let i = 0; i * STEP < seconds; i++) x.step(i, i * STEP);
      return off.startRendering();
    }
  };
})();
