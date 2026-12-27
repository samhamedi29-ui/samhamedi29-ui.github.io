/* Sam Hamedi: Director's Cut. Everything on the page follows from one number: how far somebody has scrolled. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const inv = (a, b, v) => clamp((v - a) / (b - a));
  const ease = t => t * t * (3 - 2 * t);
  const out3 = t => 1 - (1 - t) ** 3;
  const span = (v, a, b) => ease(inv(a, b, v));
  const narrowQ = matchMedia('(max-width: 820px), (max-aspect-ratio: 1/1)');
  const moving = root.classList.contains('motion');
  const lang = () => (root.lang === 'en' ? 'en' : 'de');
  const pick = o => (Array.isArray(o) ? o[lang() === 'en' ? 1 : 0] : o[lang()]);
  const num = n => Math.round(n).toLocaleString(lang() === 'en' ? 'en-GB' : 'de-DE');
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const both = (de, en) => { const f = document.createDocumentFragment(); for (const [l, t] of [['de', de], ['en', en]]) { const s = el('span', '', t); s.lang = l; f.append(s); } return f; };

  /* ---------- the six tracks: positions 0-100, childhood to now ---------- */
  const X = y => (y < 2020 ? 22 + (y - 2016) * 5.5 : y < 2026 ? 44 + (y - 2020) * 6 : 80 + (y - 2026) * 12);
  const NOW = 92, yearAt = x => [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026].filter(v => X(v) <= x + .3).pop();
  const TRACKS = {
    music: { c: 'var(--music)', clips: [[13, 22, 'Gesang', 'Singing'], [23, 43.5, 'Klavier', 'Piano'], [X(2023.25), X(2025.6), 'Big Band', 'Big band']] },
    games: { c: 'var(--games)', clips: [[1, 9, 'Autospiel', 'Car game'], [10, 42, 'Computerspiele', 'Computer games'], [X(2020.75), X(2021.7), 'Videos', 'Videos'], [X(2026.1), NOW, 'Feierabend', 'After work']] },
    study: { c: 'var(--study)', clips: [[14, 21.5, 'Naturwiss.', 'Science'], [X(2016.75), X(2020.6), 'Bachelor', 'Bachelor'], [X(2022.75), X(2025.7), 'Master + Breslau', 'Master + Wrocław']] },
    lang: { c: 'var(--lang)', clips: [[X(2020.25), X(2022.2), 'DailyArt', 'DailyArt'], [X(2022.3), X(2025.9), 'Deutsch B1, B2', 'German B1, B2'], [X(2026), X(2026.25), 'C1', 'C1']] },
    sport: { c: 'var(--sport)', clips: [[X(2021.5), X(2022.8), 'Gym', 'Gym'], [X(2022.9), X(2025.6), 'Gym + Volleyball', 'Gym + volleyball'], [X(2026), NOW, 'Gym + Tanz', 'Gym + dance']] },
    work: { c: 'var(--work)', clips: [[X(2021.85), X(2022.55), 'Irancell', 'Irancell'], [X(2023.45), X(2025.6), 'Restaurant', 'Restaurant'], [X(2026.25), NOW, 'CollectAirs', 'CollectAirs'], [NOW + .8, 100, '', '', 'next']] }
  };
  const LANES = Object.keys(TRACKS);
  /* what each chapter records: from progress a to b, playhead x0 to x1, tracks from-to */
  const I22 = X(2022.6), M25 = X(2025.65), E25 = X(2025.92);
  const PLAN = {
    start: { a: .86, b: 1.55, head: [NOW, 0], all: [100, 0] },
    musik: { a: 0, b: 2.6, head: [8, 46], music: [0, 46] },
    games: { a: 0, b: 3.3, head: [0, 54.4], games: [0, 55] },
    'plan-a': { a: 0, b: 1.9, head: [10, 48.5], study: [0, 48.5] },
    irancell: { a: 0, b: 1.6, head: [52, I22], work: [0, I22] },
    sprache: { a: 0, b: 4.8, head: [44, E25], lang: [0, E25] },
    woche: { a: -.1, b: .85, head: [55, M25], music: [46, M25], sport: [0, M25], work: [I22, M25], study: [48.5, 61] },
    menschen: { a: 0, b: 4.1, head: [60, X(2025.7)], study: [61, X(2025.7)] },
    arbeit: { a: .1, b: 5, head: [E25, NOW], work: [M25, NOW] },
    spuren: { a: -.4, b: .8, head: [E25, NOW], music: [M25, NOW], games: [55, NOW], study: [X(2025.7), NOW], lang: [E25, NOW], sport: [M25, NOW] },
    ende: { a: -.3, b: .5, head: [NOW, 97], work: [NOW, 100] }
  };

  /* ---------- text: language, personal link, headline words ---------- */
  function setLang(l) {
    root.lang = l;
    const C = l === 'en' ? 'En' : 'De';
    $$('[data-alt-de]').forEach(e => { e.alt = e.dataset['alt' + C]; });
    $$('[data-aria-label-de]').forEach(e => { e.setAttribute('aria-label', e.dataset['ariaLabel' + C]); });
    fillText(); nav();
    if (moving) { measure(); ask(); }
  }
  const mode = m => { try { sessionStorage.setItem('sam-lang', lang()); } catch { /* then the browser language decides */ } location.hash = m; location.reload(); };
  function company() {
    const q = new URLSearchParams(location.search), m = /^#(?:fuer|for)-(.+)$/.exec(location.hash);
    let c = q.get('fuer') || q.get('for') || '';
    if (!c && m) { try { c = decodeURIComponent(m[1]); } catch { c = ''; } }
    c = c.replace(/_/g, ' ').replace(/[^\p{L}\p{N} &.,'’()+-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!c) return;
    const hello = $('#hello'); hello.hidden = false; hello.append(both(`Hallo, ${c}!`, `Hello, ${c}!`));
    $('#finH').replaceChildren(both(`Nächste Szene: ${c}?`, `Next scene: ${c}?`));
  }
  function splitHeads() {
    $$('.beat h1, .beat h2:not(.sr)').forEach(h => {
      const parts = $$('[lang]', h);
      (parts.length ? parts : [h]).forEach(p => {
        const words = p.textContent.trim().split(/[ \n]+/);
        p.replaceChildren(...words.flatMap((w, i) => { const s = el('span', 'w', w); s.style.setProperty('--i', i); return i ? [' ', s] : [s]; }));
      });
    });
  }

  /* ---------- own photos and videos: the list is in js/media.js ---------- */
  const song = { on: false }; // the graduation video: a silent loop that turns into the whole song after a click
  const SPEAKER = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 6h3l4-4v12l-4-4H1z"/><path d="M10.500 5c1.600 1.500 1.600 4.500 0 6M12.500 3c3 2.500 3 7.500 0 10" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"/></svg>';
  $$('[data-slot]').forEach(f => {
    const m = (window.SAM_MEDIA || {})[f.dataset.slot];
    if (!m || !m.src) { f.remove(); return; }
    const away = /^https:/.test(m.song || ''); // the song can also live on YouTube: then the button is a link
    const clip = /\.(mp4|webm)$/i.test(m.src), n = el(clip ? 'video' : 'img'), box = el('div', 'in');
    if (m.form) f.style.setProperty('--ar', m.form);
    if (clip) { // calm version: nothing starts by itself, and the song has its sound right away
      const loud = !moving && !!m.song && !away;
      n.muted = n.defaultMuted = n.loop = !loud; n.playsInline = true; n.preload = 'none'; n.controls = !moving; n.poster = m.poster || ''; n.src = loud ? m.song : m.src;
      n.dataset.ariaLabelDe = m.alt.de; n.dataset.ariaLabelEn = m.alt.en;
    } else { n.loading = 'lazy'; n.src = m.src; n.dataset.altDe = m.alt.de; n.dataset.altEn = m.alt.en; }
    box.append(n); f.append(box);
    if (m.cap) { const c = el('figcaption'); c.append(both(m.cap.de, m.cap.en)); f.append(c); }
    if (away) {
      const a = el('a', 'btn snd'); a.href = m.song; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = SPEAKER; a.append(both('Mit Ton', 'With sound')); a.dataset.ariaLabelDe = 'Mit Ton auf YouTube ansehen'; a.dataset.ariaLabelEn = 'Watch with sound on YouTube';
      a.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3h8v8M13 3L3 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'); box.append(a);
    } else if (m.song && moving) {
      const b = el('button', 'btn snd'), a = el('span', 'a'), z = el('span', 'z');
      b.type = 'button'; b.dataset.act = 'song'; b.setAttribute('aria-pressed', false); b.innerHTML = SPEAKER;
      a.append(both('Mit Ton', 'With sound')); z.append(both('Stopp', 'Stop')); b.append(a, z); box.append(b, el('i', 'bar'));
      n.addEventListener('ended', () => { const go = song.film; sing(false); if (go) film.start(); });
      n.addEventListener('timeupdate', () => box.style.setProperty('--t', song.on && n.duration ? (n.currentTime / n.duration).toFixed(4) : 0));
      Object.assign(song, { v: n, b, m });
    }
  });
  function sing(on) {
    if (!song.v || song.on === on) return;
    const v = song.v; song.on = on; song.film = on && film.on; if (on) film.stop();
    song.b.setAttribute('aria-pressed', on); window.SamSound.hush(on);
    v.loop = v.muted = !on; v.src = on ? song.m.song : song.m.src; v.play().catch(() => {});
  }

  /* ---------- small builders ---------- */
  const MONTHS = [['Mai', 'May'], ['Juni', 'Jun'], ['Juli', 'Jul'], ['Aug', 'Aug'], ['Sep', 'Sep'], ['Okt', 'Oct']];
  const CLICKS = [169, 957, 1949, 2495, 2959, 3798];
  const WEEKS = [25, 30, 31, 51, 89, 159, 264, 262, 299, 379, 367, 472, 567, 565, 605, 539, 543, 535, 626, 684, 724, 814, 921, 888, 808, 857];
  const MONTH_AT = [1.57, 5.93, 10.29, 14.79, 19.14, 23.5];
  const PLANE = '<svg viewBox="0 0 124 50" aria-hidden="true"><path fill="#D62E47" d="M5 8l12-3 12 15 42-5c14-4 27-2 36 4 6 3 7 8 4 11-7 6-24 7-40 6l-34-3C19 31 9 26 7 20z"/><path fill="#fff" d="M29 20l42-5c14-4 27-2 36 4-20 1-52 4-78 1z"/><path fill="#14161B" d="M58 15c5-8 20-10 29-1zM48 29h38l-19 7H44zM5 8l12-3 5 6-13 4z"/><path fill="#8A90A0" d="M66 36l-3 8h4l4-8zM98 34l2 9h4l-1-10z"/><circle cx="64" cy="45" r="4.500" fill="#14161B"/><circle cx="102" cy="45" r="4" fill="#14161B"/><rect x="112" y="8" width="3.500" height="34" rx="1.700" fill="#14161B"/></svg>';
  const PEOPLE = window.SamPeople, ASKS = [['Rechnung', 'Bill'], ['Steuer', 'Tax return'], ['Anmeldung', 'Registration']];
  const ICONS = ['M12 2.500l8 3v6c0 5.500-3.500 8.500-8 10-4.500-1.500-8-4.500-8-10v-6z', 'M13.500 2L5 13.500h5.500L9.500 22 19 10h-6z', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9z'];
  const STAR = 'M12 2l3 6.700 7.200.8-5.400 4.900 1.500 7.200-6.300-3.700-6.300 3.700 1.500-7.200L1.800 9.500 9 8.700z';
  const guests = [], line = [];
  function drawn() { // people, houses, loot box
    const rows = [[15, 32.5, 50, 67.5, 85], [23.75, 41.25, 58.75, 76.25, 93.75], [15, 32.5, 50, 67.5, 85], [6.25, 23.75, 41.25, 58.75, 76.25]];
    rows.forEach((xs, r) => xs.forEach((x, i) => {
      const who = PEOPLE.GROUP[r * 5 + i], n = el('i'), j = Math.sin((r * 5 + i) * 12.9) * 1.2;
      n.innerHTML = who ? PEOPLE.bust(who) : PEOPLE.sam('#3E4350');
      n.style.cssText = `--x:${x + (who ? j : 0)};--y:${-7 + r * 14.5 + j};--i:${i + (r === 2 ? 5 : 0)}`;
      n.classList.toggle('on', !moving); guests.push([n, r === 0 ? 0 : r < 3 ? 1 : 2]); $('#folk').prepend(n);
    }));
    if (!moving) $('#group').dataset.k = 2;
    $('#gdansk').innerHTML = [[-8, 62, 172, '#D62E47'], [54, 50, 206, '#F6F2EA'], [104, 58, 184, '#2FB574'], [162, 46, 218, '#FF7F3F'], [208, 60, 178, '#21B8C4'], [268, 52, 210, '#FFC02E'], [320, 46, 190, '#F6C7A0'], [366, 50, 202, '#D62E47']].map(([x, w, h, c], i) => {
      const t = 300 - h, g = i % 3 === 0 ? `M${x} ${t}l${w / 2} -34 ${w / 2} 34z` : i % 3 === 1 ? `M${x} ${t}v-12h8v-12h8v-12h${w - 32}v12h8v12h8v12z` : `M${x} ${t}q${w * .1} -30 ${w / 2} -34 ${w * .4} 4 ${w / 2} 34z`;
      let win = ''; for (let y = t + 12; y < 290; y += 34) for (const k of [.17, .43, .69]) win += `M${(x + w * k).toFixed(1)} ${y}h${(w * .15).toFixed(1)}v19h-${(w * .15).toFixed(1)}z`;
      return `<path fill="${c}" d="M${x} ${t}h${w}v${h}h-${w}z${g}"/><path fill="#14161B" opacity=".62" d="${win}"/>`;
    }).join('');
    if (!moving) return;
    PEOPLE.QUEUE.forEach((who, j) => {
      const n = el('div', 'cust'), a = el('span', 'ask'); a.append(both(...ASKS[j % 3]));
      n.innerHTML = PEOPLE.bust(who); n.append(a, el('i', 'tick')); line.push(n); $('#queue').append(n);
    });
    const me = el('div', 'me-back'); me.id = 'meBack'; me.innerHTML = PEOPLE.samBack('#3E4350'); $('#queue').after(me);
    $('#samB').insertAdjacentHTML('afterbegin', PEOPLE.sam('#3E4350'));
    for (let i = 0; i < 40; i++) { // every twelfth card is the good one
      const gold = i % 12 === 7, d = el('div', gold ? 'gold' : '');
      d.style.setProperty('--c', gold ? 'var(--sun)' : ['#7C8494', '#2A9A63', '#3F86D8'][[0, 0, 1, 0, 2, 1, 0, 0, 2, 0, 1, 0][i % 12]]);
      d.innerHTML = `<svg viewBox="0 0 24 24"><path d="${gold ? STAR : ICONS[i % 3]}"/></svg>`; $('#lootS').append(d);
    }
    for (let i = 0; i < 64; i++) { const u = el('u'); u.style.setProperty('--v', (.18 + .72 * Math.abs(Math.sin(i * .37) * Math.sin(i * 1.7 + 1))).toFixed(2)); $('#edWave').append(u); }
  }

  function build() {
    const area = $('#tlArea'), mix = $$('#mix .mx');
    LANES.forEach((k, i) => {
      const lane = el('div', 'tl-lane'), box = el('div');
      lane.dataset.lane = k; lane.style.setProperty('--k', i); lane.style.setProperty('--c', TRACKS[k].c);
      TRACKS[k].clips.forEach(([a, b, , , cls]) => { const c = el('i', cls || ''); c.style.left = a + '%'; c.style.width = b - a - .35 + '%'; box.append(c); });
      lane.append(box); area.append(lane);
      const big = $('.mx-clips', mix[i]), mask = el('div', 'mask');
      TRACKS[k].clips.forEach(([a, b, de, en, cls]) => { const c = el('i', cls || ''); c.style.left = a + '%'; c.style.width = b - a - .35 + '%'; if (de && b - a > 4.5) c.append(both(de, en)); else if (de && k === 'work') { const o = el('b', 'out'); o.style.setProperty('--a', a); o.append(both(de, en)); mask.append(o); } mask.append(c); });
      big.append(mask);
    });
    const ruler = $('#tlRuler');
    [[0, 'Kindheit', 'Childhood'], [12, 'Schule', 'School'], ...[2016, 2018, 2020, 2022, 2024, 2026].map(y => [X(y), y, y])].forEach(([x, de, en]) => { const s = el('span'); s.style.left = x + '%'; s.append(both(de, en)); ruler.append(s); });
    const bars = $('#bars');
    CLICKS.forEach((v, i) => { const b = el('div', 'bar'); b.style.setProperty('--v', v / CLICKS[5]); b.style.setProperty('--k', i); b.append(el('b'), el('span')); bars.append(b); });
    if (moving) { const pl = el('div', 'plane'); pl.id = 'plane'; pl.innerHTML = PLANE; bars.append(pl); }
    MONTHS.forEach(m => { const s = el('span'); s.append(both(...m)); $('#cvMonths').append(s); });
    drawn();
    if (!moving) { window.SAM_JAR.wide.words.forEach(w => $('#words').append(el('span', '', w.w))); return; }
    const words = [['Handschlag', 'Handshake'], ['Umarmung', 'Hug'], ['Dap', 'Dap']];
    $$('#slotm .reel > div').forEach((r, i) => { for (let k = 0; k <= 9 + i * 3; k++) { const s = el('div'); s.append(both(...words[(k + (3 - (9 + i * 3) % 3) + i) % 3])); r.append(s); } });
    for (let i = 0; i < 7; i++) {
      const t = el('div'); t.append(both('Tisch ' + [7, 3, 12, 5, 9, 1, 8][i], 'Table ' + [7, 3, 12, 5, 9, 1, 8][i]));
      for (let k = 0; k < 2 + i % 3; k++) { const u = el('u'); u.style.setProperty('--w', 55 + (i * 31 + k * 23) % 45 + '%'); t.append(u); }
      const ok = el('em'); ok.append(both('stimmt', 'correct')); t.append(ok); $('#rail').append(t);
    }
    piano();
  }
  function fillText() {
    $$('#bars .bar').forEach((b, i) => { $('b', b).textContent = num(CLICKS[i]); $('span', b).textContent = pick(MONTHS[i]); });
    $('#viewsN').textContent = num(95848);
  }
  let keys = [];
  function piano() {
    const box = $('#piano'), white = narrowQ.matches ? 10 : 17, base = 57; // from A3
    box.replaceChildren(); keys = [];
    let m = base;
    for (let i = 0; i < white; i++) {
      const k = el('div'); k.dataset.m = m; keys.push({ m, n: k, x: (i + .5) / white, black: false });
      const step = [2, 1, 2, 2, 1, 2, 2][(i) % 7]; // A B C D E F G
      if (step === 2 && i < white - 1) { const u = el('u'); u.dataset.m = m + 1; k.append(u); keys.push({ m: m + 1, n: u, x: (i + 1) / white, black: true }); }
      m += step; box.append(k);
    }
  }

  /* ---------- scenes ---------- */
  const scenes = $$('.scene, .flow').map(e => ({
    el: e, id: e.id, stage: $('.stage', e) || e, len: +e.dataset.len || 0, from: e.dataset.from === undefined ? .25 : +e.dataset.from,
    ink: e.dataset.ink, name: e.dataset.name.split('||'), p: -1, live: false, clips: [], at: [], beats: $$('.beat', e), top0: [0], bot: [0]
  }));
  const by = Object.fromEntries(scenes.map(s => [s.id, s]));
  let W = 0, H = 0, VH = 0, tlW = 0, narrow = false;
  function measure() {
    narrow = narrowQ.matches; VH = innerHeight; tlW = $('#tlArea').clientWidth;
    for (const s of scenes) { const r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.h = r.height; s.sh = s.stage.offsetHeight; s.D = Math.max(1, s.h - s.sh); }
    W = by.start.stage.clientWidth; H = by.start.stage.clientHeight;
    /* where every text block begins (--u1, --u2 ...) and ends (--b1, --b2 ...): pictures and drawings keep clear of it */
    for (const s of scenes) s.beats.forEach((b, i) => { s.top0[i + 1] = b.offsetTop; s.bot[i + 1] = b.offsetTop + b.offsetHeight; });
    const clips = $$('.mx-clips .mask > i:not(.next)'), cut = clips.map(c => c.scrollWidth > c.clientWidth + 1);
    clips.forEach((c, i) => c.classList.toggle('mute', cut[i]));
    for (const s of scenes) {
      const tell = () => s.beats.forEach((_, i) => { s.stage.style.setProperty('--u' + (i + 1), s.top0[i + 1] + 'px'); s.stage.style.setProperty('--b' + (i + 1), s.bot[i + 1] + 'px'); });
      tell(); if ($('.more, .under', s.el)) { s.beats.forEach((b, i) => { s.top0[i + 1] = b.offsetTop; s.bot[i + 1] = b.offsetTop + b.offsetHeight; }); tell(); }
      s.lay && s.lay(); s.clips.forEach(c => { c.seen = c.v.offsetWidth > 1; });
    }
  }
  const set = (s, k, v) => s.stage.style.setProperty(k, typeof v === 'number' ? +v.toFixed(4) : v);
  function fit(cv, max = 2) {
    const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, max);
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    return [g, w, h];
  }

  /* 1 start: rewind from the airfield to the Caspian Sea */
  const yearN = $('#rewYear');
  by.start.draw = p => {
    const s = by.start, at = lerp(NOW, 0, span(p, PLAN.start.a, PLAN.start.b));
    set(s, '--drop', inv(.74, 1.3, p) ** 2); set(s, '--rew', span(p, .84, .98) * (1 - span(p, 1.55, 1.7)));
    set(s, '--land', span(p, 1.25, 1.95)); set(s, '--fa', out3(inv(1.5, 2.05, p))); set(s, '--fade', narrow ? span(p, 2.14, 2.26) : 0);
    const y = String(yearAt(at) || 2016); if (yearN.textContent !== y) yearN.textContent = y;
  };

  /* 2 music: two voices, falling notes, a hall */
  const seed = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
  const SONG = [[0, 57, 2], [0, 64, 2], [1.5, 72, .5], [2, 60, 1], [3, 76, 1], [4, 65, 2], [4, 69, 2], [5.5, 72, .5], [6, 76, 1], [7, 74, 1], [8, 60, 2], [8, 67, 2], [9.5, 76, .5], [10, 79, 1], [11, 76, 1], [12, 59, 2], [12, 67, 2], [13.5, 74, .5], [14, 71, 1], [15, 74, 1]];
  const crowd = Array.from({ length: 100 }, (_, i) => { const row = i < 29 ? 0 : i < 55 ? 1 : i < 79 ? 2 : 3, n = [29, 26, 24, 21][row], k = i - [0, 29, 55, 79][row]; return { row, x: (k + .5 + (seed(i) - .5) * .5) / n, o: seed(i + 200), light: seed(i + 90) > .8 }; });
  by.musik.busy = true;
  by.musik.lay = () => {
    const s = by.musik, top = s.bot[1] + 10, room = H - top - 8;
    s.A = narrow ? clamp((room - 66) / 4, 12, H * .085) : H * .1;
    s.y1 = narrow ? top + (room - 4 * s.A - 66) * .4 + 28 + s.A : H * .62; s.y2 = narrow ? s.y1 + 2 * s.A + 38 : H * .87;
    set(s, '--wa', s.y1 - s.A - 27 + 'px'); set(s, '--wb', s.y2 - s.A - 27 + 'px');
    const f = $('#musik .learn'); s.pic = f ? [f.offsetLeft, f.offsetLeft + f.offsetWidth, f.offsetTop + f.offsetHeight] : [0, 0, 0]; // the notes fall out of the piano video
  };
  by.musik.draw = (p, t) => {
    const [g, w, h] = fit($('#cvMusic')), sec = t / 1000;
    const a = 1 - span(p, .86, 1);
    if (a > 0) {
      const n = narrow ? 42 : 92, meet = span(p, -.1, .62), { y1, y2, A } = by.musik;
      const join = span(p, .7, .98), bw = w / n;
      for (let i = 0; i < n; i++) {
        const env = Math.abs(Math.sin(i * .31 + sec * 1.1) * .5 + Math.sin(i * .13 - sec * .8) * .35 + Math.sin(i * .71 + 1.3) * .3) * .92 + .06;
        const mine = lerp(clamp(Math.abs(Math.sin(i * .9 + sec * 2.2)) * .5 + seed(i + Math.floor(sec * 3)) * .75), env, meet);
        g.globalAlpha = a * .62; g.fillStyle = '#fff';
        const c1 = lerp(y1, (y1 + y2) / 2, join), c2 = lerp(y2, (y1 + y2) / 2, join);
        g.beginPath(); g.roundRect(i * bw + bw * .18, c1 - env * A, bw * .62, env * A * 2, bw * .3); g.fill();
        g.globalAlpha = a; g.fillStyle = '#FFC02E';
        g.beginPath(); g.roundRect(i * bw + bw * .18, c2 - mine * A, bw * .62, mine * A * 2, bw * .3); g.fill();
      }
    }
    const c = span(p, .92, 1.08) * (1 - span(p, 1.9, 2));
    if (c > 0) {
      const beat = (sec * 88 / 60) % 16, base = h * (narrow ? .79 : .73), px = h * (narrow ? .055 : .064), hit = new Set();
      for (const [at, m, len] of SONG) for (const off of [0, 16]) {
        const k = keys.find(q => q.m === m); if (!k) continue;
        const pic = by.musik.pic, topY = k.x * w > pic[0] - 12 && k.x * w < pic[1] + 12 ? pic[2] - 30 : Math.max(h * .46, by.musik.bot[2] + 12);
        const y = base - (at + off - beat) * px, hh = len * px - 6;
        if (beat >= at && beat < at + len && !off) hit.add(m);
        if (y < topY || y - hh > base) continue;
        const kw = w / (narrow ? 10 : 17), bwid = k.black ? kw * .5 : kw * .74, y1 = Math.max(topY, y - hh), y0 = Math.min(base, y);
        g.globalAlpha = c; g.fillStyle = m < 66 ? '#fff' : '#FFC02E'; g.beginPath(); g.roundRect(k.x * w - bwid / 2, y1, bwid, Math.max(2, y0 - y1), 7); g.fill();
      }
      keys.forEach(k => k.n.classList.toggle('hit', hit.has(k.m) || k.until > t));
    }
    const d = span(p, 1.95, 2.1);
    if (d > 0) {
      const shown = inv(1.98, 2.6, p) * 104;
      crowd.forEach((q, i) => {
        const up = clamp(shown - q.o * 100); if (!up) return;
        const r = h * (narrow ? [.018, .022, .027, .033][q.row] : [.026, .032, .039, .048][q.row]), y = h * [.8, .855, .915, .985][q.row] + (1 - out3(up)) * h * .3 + Math.sin(sec * 2.6 + i) * 2, x = q.x * w;
        g.globalAlpha = d; g.fillStyle = ['#5C1322', '#470F1B', '#320A13', '#1A060B'][q.row];
        g.beginPath(); g.arc(x, y - r * 1.5, r, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + r * 1.5, r * 1.9, r * 2.1, 0, 0, 7); g.fill();
        if (q.light && q.row > 0) { g.fillStyle = '#FFE9B8'; g.fillRect(x + r * 1.2, y - r * 3.6, r * .7, r * 1.1); g.fillStyle = ['', '#470F1B', '#320A13', '#1A060B'][q.row]; g.fillRect(x + r * 1.3, y - r * 2.5, r * .5, r * 2.8); }
      });
    }
    g.globalAlpha = 1;
  };

  /* 3 games: a pixel road along the Caspian Sea that ends up in the monitor of a video editor */
  const rd = $('#cvRoad'), cuts = $$('.ed-v i'), clipsOwn = $$('#clips .slot'); let pos = 0, speed = 2, bend = 0, metres = 0;
  by.games.busy = true;
  by.games.lay = () => {
    const s = by.games, side = narrow ? 12 : clamp(W * .045, 20, 72), top = narrow ? s.bot[3] + 12 : 78, room = H - top - (narrow ? 8 : 26), slim = narrow && room < 150, mid = narrow && !slim && room < 250, rows = slim ? 1 : mid ? 2 : 3;
    const bh = rows < 3 ? 10 : narrow ? 26 : 36, th = narrow ? clamp(room * .075, 16, 24) : clamp(H * .055, 28, 46), tg = narrow ? 4 : 6, tr = rows * th + (rows - 1) * tg + 22; $('.edit').classList.toggle('slim', slim); $('.edit').classList.toggle('mid', mid);
    const pw = narrow ? W - 24 : Math.min(W * .47, (room - bh - tr) * 16 / 9), mh = Math.max(40, Math.min(pw * 9 / 16, room - bh - tr)), mw = mh * 16 / 9, ph = bh + mh + tr;
    const px = W - side - pw, py = narrow ? H - 8 - ph : top + (room - ph) / 2, mx = px + (pw - mw) / 2, my = py + bh;
    for (const [k, v] of Object.entries({ px, py, pw, ph, mx, my, mw, mh, th, tg, bh })) set(s, '--' + k, v.toFixed(1) + 'px');
    const vh = Math.min(H, W * 9 / 16), vw = vh * 16 / 9, vx = (W - vw) / 2, vy = narrow ? H * .94 - vh : (H - vh) / 2, k = mw / vw;
    s.V = { t: vy, r: W - vx - vw, b: H - vy - vh, l: vx, k, x: mx - k * vx, y: my - k * vy }; // the part of the road that fills the monitor
  };
  by.games.draw = (p, t, dt) => {
    const s = by.games, w = narrow ? 156 : 256, h = Math.round(w * H / W), g = rd.getContext('2d'), q0 = span(p, 1.9, 2.3);
    if (rd.width !== w || rd.height !== h) { rd.width = w; rd.height = h; }
    speed = lerp(speed, 2.2 + Math.min(1, Math.abs(vel) / 2400) * 15, Math.min(1, dt * 3)); pos += speed * dt; bend += dt * speed * .05; metres += speed * dt * 9;
    const hor = Math.round(h * (narrow ? lerp(.56, .72, q0) : .46)), curve = Math.sin(bend * 1.7) * .8 + Math.sin(bend * .6) * .6;
    ['#1E8CC8', '#3FA3D3', '#6BBBDC', '#9BD2DF', '#CFE6D6', '#FFE2AE', '#FFC98C'].forEach((c, i, a) => { g.fillStyle = c; const y = Math.floor(hor * (i / a.length) ** .8); g.fillRect(0, y, w, hor - y + 1); });
    g.fillStyle = '#FFF3CF'; const sx = Math.round(w * .74 - curve * 10); for (let y = -9; y <= 9; y++) { const r = Math.floor(Math.sqrt(90 - y * y)); g.fillRect(sx - r, Math.round(hor * .8) + y, r * 2, 1); }
    for (let x = 0; x < w; x++) {
      const u = x + curve * 14, cone = Math.max(0, h * .2 - Math.abs(u - w * .3) * .62), hills = h * .035 + Math.sin(u * .05) * h * .018 + Math.sin(u * .13) * h * .01;
      if (cone > hills) { g.fillStyle = '#4F8792'; g.fillRect(x, hor - cone, 1, cone); if (cone > h * .135) { g.fillStyle = '#FFF8EC'; g.fillRect(x, hor - cone, 1, cone - h * .125 + Math.abs((x % 10) - 5)); } }
      if (x < w * .62 - curve * 8) { g.fillStyle = '#1B6E54'; g.fillRect(x, hor - hills, 1, hills + 1); }
    }
    const things = [];
    for (let y = hor; y < h; y++) {
      const q = (y - hor + 1) / (h - hor), z = 1 / (q + .035), seg = Math.floor(z * 3.2 + pos * 2.4) & 1, rw = (.035 + q * .4) * w, cx = w / 2 + curve * (1 - q) ** 2 * w * .3, line = Math.floor(z * 6.4 + pos * 4.8) & 1;
      const row = (x, ww, c) => { g.fillStyle = c; g.fillRect(Math.round(x), y, Math.ceil(ww), 1); };
      row(0, w, seg ? '#2F9A58' : '#2A8D50'); row(cx, w, seg ? '#F2D6A2' : '#E9C98F'); row(cx + rw * 1.75, w, seg ? '#14979B' : '#1BA3A6');
      if (((y * 7 + Math.floor(t / 180)) % 11) === 0) row(cx + rw * 2 + ((y * 37) % 40), 6 + q * 14, '#8FE0DA');
      row(cx - rw * 1.1, rw * 2.2, line ? '#D62E47' : '#fff'); row(cx - rw, rw * 2, seg ? '#4B4F59' : '#454953'); if (line) row(cx - rw * .025, Math.max(1, rw * .05), '#FFE9B8');
    }
    for (let i = 0; i < 7; i++) { const z = ((i * 1.15 - pos * .75) % 8 + 8) % 8 + .72, q = 1 / z - .035; if (q > .02 && q < 1.3) things.push([q, i]); }
    things.sort((a, b) => a[0] - b[0]).forEach(([q, i]) => {
      const y = hor + q * (h - hor), k = q * h * .3, cx = w / 2 + curve * (1 - q) ** 2 * w * .3, x = Math.round(cx - (.035 + q * .4) * w * (1.5 + (i % 3) * .5));
      g.fillStyle = '#5B3A21'; g.fillRect(x, Math.round(y - k * .5), Math.max(1, Math.round(k * .09)), Math.round(k * .5));
      g.fillStyle = i % 2 ? '#17644D' : '#1C7A46'; for (let r = 0; r < 4; r++) { const ww = Math.round(k * (.24 + r * .13)); g.fillRect(Math.round(x + k * .045 - ww / 2), Math.round(y - k * (1.05 - r * .17)), ww, Math.ceil(k * .18)); }
    });
    const cx = Math.round(w / 2 - 17 + Math.sin(t * .0011) * 5 + curve * 5), cy = Math.round(h * .87 - 18 + (Math.floor(t / 70) % 2 ? 1 : 0) * (speed > 6 ? 1 : 0)), R = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(cx + x, cy + y, ww, hh); };
    R(1, 16, 32, 4, 'rgba(20,22,27,.45)'); R(3, 12, 7, 7, '#14161B'); R(24, 12, 7, 7, '#14161B'); R(8, 0, 18, 2, '#A81D34'); R(6, 2, 22, 4, '#D62E47'); R(9, 2, 16, 4, '#9FD8E8'); R(9, 2, 6, 2, '#D5F0F5'); R(2, 6, 30, 7, '#D62E47'); R(2, 6, 30, 1, '#F0576E'); R(3, 8, 6, 3, '#FFC02E'); R(25, 8, 6, 3, '#FFC02E'); R(12, 9, 10, 3, '#fff'); R(2, 13, 30, 2, '#C9CED8');
    $('#hudM').textContent = num(metres) + ' m';
    const v = s.V, box = $('#road');
    box.style.clipPath = q0 ? `inset(${v.t * q0}px ${v.r * q0}px ${v.b * q0}px ${v.l * q0}px)` : 'none';
    box.style.transform = q0 ? `translate(${v.x * q0}px, ${v.y * q0}px) scale(${lerp(1, v.k, q0)})` : 'none';
    set(s, '--ed', inv(.6, 1, q0)); if (p < 1.9) return;
    /* the edit: cut out what is boring, close the gaps, add titles and music, play it */
    const c0 = span(p, 2.46, 2.56), c1 = span(p, 2.68, 2.78);
    [0, 18, 33 - 15 * c0, 62 - 15 * c0, 77 - 15 * (c0 + c1)].forEach((a, i) => cuts[i].style.setProperty('--a', a.toFixed(2)));
    cuts[1].style.setProperty('--d', inv(2.34, 2.48, p).toFixed(3)); cuts[3].style.setProperty('--d', inv(2.56, 2.7, p).toFixed(3));
    set(s, '--fx', inv(2.78, 3, p)); set(s, '--mu', inv(2.84, 3.08, p));
    const hd = p < 2.84 ? lerp(lerp(2, 18, inv(2.22, 2.33, p)), 47, span(p, 2.47, 2.56)) : (t / 255) % 70, cod = hd >= 18 && hd < 47; set(s, '--hd', hd.toFixed(2));
    /* the monitor shows what lies under the playhead: the two clips are Sam's own */
    clipsOwn.forEach(c => { const on = clipsOwn.length < 2 || (c.dataset.slot === 'cod') === cod; if (c.classList.contains('show') === on) return; c.classList.toggle('show', on); if (on) $('video', c).currentTime = cod || hd < 18 ? 0 : 3; });
  };
  by.games.when = v => by.games.p > 1.95 && v.closest('.slot').classList.contains('show');

  /* 4 plan a: the heartbeat becomes a real curve */
  by['plan-a'].busy = true;
  const beatY = u => { const f = u - Math.floor(u), b = (m, d, a) => a * Math.exp(-(((f - m) / d) ** 2)); return b(.16, .03, .13) + b(.285, .013, -.17) + b(.31, .015, 1) + b(.337, .015, -.3) + b(.55, .05, .24); };
  const TOP = Math.max(...WEEKS), weekAt = v => { const j = clamp(Math.floor(v), 0, WEEKS.length - 2); return lerp(WEEKS[j], WEEKS[j + 1], v - j) / TOP; };
  function ground() { // where the curve stands: left, right, bottom and height
    const s = by['plan-a'], w = moving ? s.stage.clientWidth : $('#curve').clientWidth, h = moving ? H : 260, base = !moving ? h - 34 : narrow ? h - 46 - $('#cvCap').offsetHeight : h * .86;
    return { w, h, xl: moving ? w * .05 : 3, xr: moving ? w * (narrow ? .93 : .955) : w - 12, base, rise: !moving ? h * .72 : narrow ? clamp((base - s.bot[2] - 60) / .93, 24, h * .3) : s.rise || h * .45 };
  }
  function curve(p, t) {
    const s = by['plan-a'], { w, h, xl, xr, base, rise } = ground(), m = moving ? span(p, .92, 1.32) : 1, n = 520, k = WEEKS.length - 1;
    const mid = moving ? h * (narrow ? .7 : .68) : 0, amp = h * (narrow ? .17 : .24), pts = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n, x = lerp(f * w, lerp(xl, xr, f), m);
      pts.push([x, lerp(mid - beatY(f * (narrow ? 2.4 : 5) + (t || 0) * .00042) * amp, base - weekAt(f * k) * rise, m)]);
    }
    const d = pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L');
    $('#ecgLine').setAttribute('d', 'M' + d);
    const lab = moving ? span(p, 1.22, 1.42) : 1; s.stage.style.setProperty('--lab', lab.toFixed(3));
    const area = $('#ecgArea'); area.style.opacity = lab * .5; if (lab) area.setAttribute('d', `M${xl} ${base}L${d}L${xr} ${base}Z`);
    const end = pts[n], dot = $('#ecgDot'); dot.setAttribute('cx', end[0]); dot.setAttribute('cy', end[1]); dot.style.opacity = m;
    Object.assign($('#cvStart').style, { left: xl + 'px', top: pts[0][1] - 34 + 'px' }); Object.assign($('#cvEnd').style, { right: w - end[0] + 'px', top: end[1] - (narrow ? 50 : 72) + 'px' });
    $('#cvMonths').style.top = base + 8 + 'px'; $$('#cvMonths > span').forEach((e, i) => { e.style.left = lerp(xl, xr, MONTH_AT[i] / k) + 'px'; });
  }
  by['plan-a'].draw = curve;
  by['plan-a'].lay = () => { // the curve stays below the white box
    const s = by['plan-a'], b = s.beats[1], e = $('.stay', b), v = clamp((b.offsetLeft + e.offsetLeft + e.offsetWidth + 14 - W * .05) / (W * .905)) * (WEEKS.length - 1);
    s.rise = clamp((H * .86 - s.bot[2] - 14) / Math.max(...WEEKS.slice(0, Math.floor(v) + 1).map(q => q / TOP), weekAt(v)), H * .3, H * .45);
    /* the Bachelor video: in the green below the curve, on phones above it where the curve is still low. As big as the curve allows */
    const f = $('#plan-a .slot'); if (!f) return;
    const { xl, xr, base, rise } = ground(), at = x => weekAt(clamp((x - xl) / (xr - xl)) * (WEEKS.length - 1)) * rise, end = xr - W * .03, ar = +f.style.getPropertyValue('--ar') || 1.778;
    let cw = 0, ch = 0;
    for (const bare of [false, true]) {
      f.classList.toggle('bare', bare); const rest = f.offsetHeight - $('.in', f).offsetHeight, least = bare ? 104 : 184;
      for (cw = narrow ? W * .6 : Math.min(W * .29, H * .56); cw >= least; cw -= 4) {
        ch = (cw - 12) / ar + rest; let room = narrow ? base - rise * weekAt(0) - 40 - s.bot[2] - 12 : H;
        for (let x = narrow ? xl : end - cw - 6; x < (narrow ? xl + cw + 10 : end); x += 10) room = Math.min(room, narrow ? base - at(x) - 12 - s.bot[2] - 12 : at(x) - 15);
        if (ch <= room) break;
      }
      if (cw >= least) break;
    }
    f.classList.toggle('gone', cw < 104);
    set(s, '--cw', cw.toFixed(1) + 'px'); set(s, '--cx', (narrow ? xl + 2 : end - cw).toFixed(1) + 'px'); set(s, '--cy', (narrow ? s.bot[2] + 12 : base - ch - 9).toFixed(1) + 'px');
  };

  /* 5 at the counter: the queue moves up, one question after another */
  by.irancell.lay = () => {
    const s = by.irancell, ch = narrow ? clamp(H * .13, 58, 92) : clamp(H * .165, 78, 190), vis = clamp(H - ch - s.bot[1] - (narrow ? 54 : 18), 32, H * (narrow ? .15 : .36)), wp = vis / .97; s.stage.classList.toggle('tight', narrow && H - ch - s.bot[1] < 98);
    s.gap = wp * (narrow ? .96 : 1.05); s.spot = W * (narrow ? .6 : .68) - wp / 2;
    set(s, '--ch', ch.toFixed(1) + 'px'); set(s, '--wp', wp.toFixed(1) + 'px'); $('#meBack').style.transform = `translateX(${s.spot + wp * .95}px)`;
  };
  by.irancell.draw = p => {
    const s = by.irancell, f = inv(-.08, 1.58, p), n = line.length - 1, v = f * n, k = Math.min(n, Math.floor(v)), c = k + (k < n ? ease(inv(.6, 1, v - k)) : 0);
    line.forEach((e, j) => {
      const d = c - j; e.style.transform = `translate(${(s.spot + d * s.gap).toFixed(1)}px, ${(-Math.abs(Math.sin(d * Math.PI * 2)) * 6).toFixed(1)}px)`;
      const done = d > .02 || j === k && v - k > .34 || f === 1; e.classList.toggle('ok', done); e.classList.toggle('now', !done && Math.abs(d) < .06);
    });
    const now = f > .985 ? '50+' : String(1 + Math.floor(f * 50)), b = $('#turnN'); if (b.textContent !== now) b.textContent = now;
  };

  /* 6 language */
  let jar = null; // the words fall as calculated beforehand (js/jar.js): x, y and angle for 24 pictures a second
  const LID = { wide: [50, 123, 4], narrow: [51, 90.8, -9] };
  by.sprache.lay = () => {
    const s = by.sprache, key = narrow ? 'narrow' : 'wide', J = window.SAM_JAR[key], sh = narrow ? 50 : 62;
    s.u = narrow ? Math.max(1, Math.min((W - 10) / 114, (H - sh - s.bot[4] - 8) / 102)) : Math.min(W * .0034, (H - sh - 70) / 127);
    /* the gym jar stands below the text, or next to it if the window is low */
    const pad = clamp(W * .045, 20, 72), under = (H - sh - s.bot[5] - 46) / .92, right = pad + Math.min(W * .46, 700), low = !narrow && under < 178, gap = W - pad - 131 * s.u - right; $('#jars').classList.toggle('low', low);
    const gw = narrow ? Math.min(W * .62, H * .4, under) : low ? Math.min(W * .16, H * .4, gap - 34) : Math.min(W * .175, H * .33, under), gl = narrow ? (W - gw) / 2 : low ? right + (gap - gw) / 2 : pad + 14;
    for (const [k, v] of Object.entries({ u: s.u.toFixed(3) + 'px', gw: gw.toFixed(1) + 'px', gl: gl.toFixed(1) + 'px', sl: (low ? pad + W * .1 : gl + gw + W * .06).toFixed(1) + 'px', sh: sh + 'px', em: J.em, hi: J.high, lx: LID[key][0], ly: LID[key][1], la: LID[key][2] })) set(s, '--' + k, v);
    if (!jar || jar.key !== key) {
      const box = $('#words'); box.replaceChildren();
      jar = { key, hits: J.hits, end: J.n / 24, t: -1, words: J.words.map(w => {
        const n = el('span', '', w.w), at = [], c = [0, 0, 0]; box.append(n);
        for (let i = 0; i < w.m.length; i += 3) at.push([c[0] += w.m[i], c[1] += w.m[i + 1], c[2] += w.m[i + 2]]);
        return { n, t: w.t, at };
      }) };
    }
    pour();
  };
  function pour() {
    const u = by.sprache.u / 10, f = jar.t * 24; let shake = 0;
    for (const w of jar.words) {
      const g = f - w.t; w.n.style.visibility = g < 0 ? 'hidden' : ''; if (g < 0) continue;
      const i = Math.min(w.at.length - 1, Math.floor(g)), a = w.at[i], b = w.at[Math.min(w.at.length - 1, i + 1)], k = clamp(g - i);
      w.n.style.transform = `translate(${(lerp(a[0], b[0], k) * u).toFixed(1)}px, ${(-lerp(a[1], b[1], k) * u).toFixed(1)}px) translate(-50%, 50%) rotate(${(-lerp(a[2], b[2], k) / 10).toFixed(2)}deg)`;
    }
    for (const [at, v] of jar.hits) { const d = jar.t - at; if (d >= 0 && d < .3) shake += v * Math.exp(-13 * d) * Math.sin(d * 62); }
    const bank = $('#jarBank'); bank.style.setProperty('--shk', shake.toFixed(3)); bank.classList.toggle('done', jar.t >= jar.end - .25);
    $('#samB').classList.toggle('lost', jar.t > 2.2);
  }
  const greets = [$('#gFa'), $('#gEn'), $('#gDe')];
  by.sprache.draw = (p, t, dt) => {
    const s = by.sprache;
    set(s, '--hang', out3(inv(-.5, .3, p)));
    const f = narrow ? inv(.74, .88, p) : inv(.44, .62, p), pl = $('#plaque'); pl.classList.toggle('fa', f >= .5); set(s, '--flip', (f < .5 ? f * 180 : (f - 1) * 180).toFixed(1) + 'deg');
    const now = p < 1.36 ? 0 : p < 1.66 ? 1 : 2; greets.forEach((g, i) => g.classList.toggle('now', i === now));
    if (p > 1.9 && p < 3.1) { const q = inv(2.08, 2.72, p); $$('#slotm .reel').forEach((r, i) => { const rh = r.clientHeight, k = 9 + i * 3; r.firstElementChild.style.transform = `translateY(${-out3(inv(0, .6 + i * .2, q)) * k * rh}px)`; }); set(s, '--pull', Math.sin(Math.PI * inv(2.02, 2.24, p)) * 150 + 'deg'); }
    /* first the note in the gym jar, then the bank: it runs by itself, and faster if somebody scrolls on */
    $('#jarGym').classList.toggle('in', p > 2.98);
    const from = narrow ? 3.5 : 3; s.busy = false;
    if (p < from - .06) { if (jar.t > -1.2) { jar.t = narrow ? -.25 : -1.2; pour(); } }
    else if (p < 4.6 && jar.t < jar.end) { jar.t = Math.min(jar.end, Math.max(jar.t + dt, inv(from + .3, 4.12, p) * jar.end)); pour(); s.busy = true; }
    if (p > 4.1) { const e = inv(4.32, 4.85, p); set(s, '--e', e); $('#examN').textContent = Math.round(75 * e); }
  };

  /* 7 the week */
  by.woche.draw = p => {
    const s = by.woche, wk = $('#week'), hi = p < 1.2 ? '' : p < 2.4 ? 'music' : 'work';
    set(s, '--w', inv(-.35, .62, p));
    if ((wk.dataset.hi || '') !== hi) { if (hi) wk.dataset.hi = hi; else delete wk.dataset.hi; }
    if (p > 2.3) { const box = $('#rail'), rw = box.clientWidth, n = narrow ? 3.1 : 3.4; [...box.children].forEach((e, i) => { const q = out3(inv(2.44 + i * .05, 2.8 + i * .05, p)), x = (i / n) * rw - inv(2.7, 3.4, p) * rw * (narrow ? 1.05 : .95); e.style.transform = `translateX(${lerp(rw * 1.3, x + 10, q)}px) rotate(${(1 - q) * 24 + clamp(vel / 300, -7, 7)}deg)`; }); }
  };

  /* 8 people: a loot box that never pays out, a group that keeps growing, a scanner */
  const loot = { at: 13.6, tries: 0, rolling: false };
  const roll = (at, ms) => { const s = $('#lootS'); loot.at = at; s.style.transition = ms ? `transform ${ms}ms cubic-bezier(.12, .72, .16, 1)` : 'none'; s.style.transform = `translateX(${(s.parentNode.clientWidth / 2 - at * (s.children[1].offsetLeft - s.children[0].offsetLeft)).toFixed(1)}px)`; };
  const euro = (n, l) => (l === 'de' ? (n * .99).toFixed(2).replace('.', ',') + ' €' : '€' + (n * .99).toFixed(2));
  function spin() { // the first one is on the house, like in real games
    if (loot.rolling) return;
    const n = ++loot.tries, s = $('#lootS'), b = $('#loot .btn'); loot.rolling = true; b.disabled = true; s.classList.remove('miss');
    $('#near').replaceChildren(); $('#lootN').replaceChildren(n < 2 ? both('0 €', '€0') : both(euro(n - 1, 'de'), euro(n - 1, 'en')));
    roll(loot.at > 24 ? loot.at - 24 : loot.at, 0); void s.offsetWidth; roll([30.9, 32.12, 30.94][n % 3], 2300);
    setTimeout(() => {
      loot.rolling = false; b.disabled = false; s.classList.add('miss');
      const de = ['', 'Fast!', 'Wieder fast!'][n] || `${['Dreimal', 'Viermal', 'Fünfmal', 'Sechsmal', 'Siebenmal'][n - 3] || n + '-mal'} fast gewonnen, ${euro(n - 1, 'de')} weg. Genau so funktioniert es.`;
      const en = ['', 'So close!', 'Close again!'][n] || `${['Three', 'Four', 'Five', 'Six', 'Seven'][n - 3] || n} near misses, ${euro(n - 1, 'en')} gone. That’s exactly how it works.`;
      $('#near').replaceChildren(both(de, en));
    }, 2340);
  }
  by.menschen.lay = () => { // the photo keeps the face in the middle, the frame follows the face
    if (moving && !loot.rolling) roll(loot.at, 0);
    const im = $('.scan img'), w = im.clientWidth, h = im.clientHeight, k = Math.max(w / 900, h / 1080), iw = 900 * k, ih = 1080 * k, top = clamp(h / 2 - ih * .31, h - ih, 0);
    im.style.objectPosition = `50% ${top}px`;
    const a = Math.max(6, top + ih * .085), z = Math.min(h - 6, top + ih * .525); Object.assign($('.scan-box').style, { left: im.offsetLeft + (w - iw) / 2 + iw * .31 + 'px', top: im.offsetTop + a + 'px', width: iw * .43 + 'px', height: z - a + 'px' });
  };
  by.menschen.draw = p => {
    set(by.menschen, '--m', span(p, 3.6, 4.2));
    if (!loot.tries && p > .1 && p < 1.4) spin();
    const k = p < 1.48 ? -1 : p < 1.8 ? 0 : p < 2.08 ? 1 : 2, g = $('#group');
    if (g.dataset.k !== String(k)) { g.dataset.k = k; guests.forEach(([n, from]) => n.classList.toggle('on', k >= from)); }
  };

  /* 9 work */
  const dotsAt = Array.from({ length: 479 }, (_, i) => { const x = (i % 24) / 23, y = Math.floor(i / 24) / 19; return { x, y, d: Math.hypot(x - .5, (y - .5) * .9) / .68 }; });
  by.arbeit.draw = (p, t) => {
    const s = by.arbeit;
    set(s, '--doors', ease(inv(.1, .74, p))); set(s, '--q', inv(1.4, 2.55, p));
    if (p > 1.4 && p < 2.6) $('#viewsN').textContent = num(95848 * out3(inv(1.5, 2.02, p)));
    if (p > 2.4 && p < 3.6) {
      const g = inv(2.52, 3.16, p), box = $('#bars'), bw = box.clientWidth, bh = box.clientHeight, pl = $('#plane'), ph = pl.offsetHeight, pw = pl.offsetWidth; set(s, '--g', g);
      const x = lerp(-.12, narrow ? .9 : 1.02, inv(2.5, 3.24, p)), top = u => { const v = clamp(u * 6 - .5, 0, 5), j = Math.min(4, Math.floor(v)); return 40 + lerp(CLICKS[j], CLICKS[j + 1], v - j) / CLICKS[5] * (bh - 40); };
      const y = bh - top(x) - ph - (narrow ? 26 : 44) - (x > .92 ? (x - .92) * bh * 1.5 : 0), slope = (top(x + .04) - top(x - .04)) / (.08 * bw);
      pl.style.transform = `translate(${x * bw - pw / 2}px, ${y}px) rotate(${-Math.atan(slope) * 57 * .8}deg)`;
    }
    if (p > 3.4 && p < 4.6) {
      const [c, w, h] = fit($('#cvDots')), x0 = narrow ? w * .07 : w * .5, x1 = narrow ? w * .93 : w * .955, y0 = narrow ? Math.max(h * .47, s.bot[4] + 16) : h * .14, y1 = h * (narrow ? .95 : .93), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, u = inv(3.66, 4.12, p), sz = Math.min((x1 - x0) / 24, (y1 - y0) / 20) * .82, R = Math.min(x1 - x0, y1 - y0) * .4 * (1 - out3(inv(0, .42, u)));
      c.fillStyle = '#14161B';
      for (const d of dotsAt) {
        const q = out3(clamp(u * 2.1 - d.d * .95)); if (q <= 0) continue;
        const x = lerp(cx, lerp(x0, x1, d.x), q), y = lerp(cy, lerp(y0, y1, d.y), q), k = sz * (.55 + .45 * q);
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + k); c.lineTo(x + k * .27, y + k * .77); c.lineTo(x + k * .45, y + k * 1.12); c.lineTo(x + k * .6, y + k * 1.04); c.lineTo(x + k * .43, y + k * .71); c.lineTo(x + k * .74, y + k * .7); c.closePath(); c.fill();
      }
      if (R > 2) {
        c.fillStyle = '#D62E47'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = R * .04; c.beginPath(); c.arc(cx, cy, R * .88, 0, 7); c.stroke();
        c.fillStyle = '#fff'; c.font = `900 ${R * .34}px "Sam Display"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lang() === 'en' ? '€39.62' : '39,62 €', cx, cy);
      }
    }
  };

  /* 11 all tracks */
  by.spuren.draw = p => {
    const x = lerp(0, 100, inv(-.25, .82, p)); set(by.spuren, '--p', x); set(by.spuren, '--q', span(p, .84, .95));
    $$('#mix .mx').forEach((m, i) => { const f = span(p, .98 + i * .07, 1.2 + i * .07); m.style.setProperty('--f', f.toFixed(3)); m.classList.toggle('full', f > .55); });
  };

  /* ---------- timeline ---------- */
  const lanesNow = {}, names = $$('.tl-names > span'), tlLanes = {};
  let chap = null, headX = NOW;
  function timeline() {
    LANES.forEach(k => { lanesNow[k] = 100; });
    let head = NOW, cur = scenes[0];
    for (const s of scenes) {
      const raw = y + VH * .45 >= s.top; if (raw) cur = s;
      const pl = PLAN[s.id]; if (!pl) continue;
      const pr = s.len ? s.from + (y - s.top) / s.D * (s.len - s.from - .25) : 0, lead = s.from - s.sh / s.D * (s.len - s.from - .25);
      if (pr <= lead && s !== scenes[0]) break;
      const f = span(pr, pl.a, pl.b);
      head = pr < pl.a && s !== scenes[0] ? lerp(head, pl.head[0], span(pr, lead, pl.a)) : lerp(pl.head[0], pl.head[1], f);
      for (const k of LANES) { const r = pl[k] || pl.all; if (r && (f > 0 || pl.all)) lanesNow[k] = lerp(r[0], r[1], f); }
    }
    headX = head;
    LANES.forEach(k => tlLanes[k].style.setProperty('--p', lanesNow[k].toFixed(2)));
    $('#tlHead').style.setProperty('--x', (head / 100 * tlW).toFixed(1));
    const yr = head < 9 ? ['Kindheit', 'Childhood'] : head < 21.5 ? ['Schule', 'School'] : yearAt(head) || 2016;
    const label = String(Array.isArray(yr) ? pick(yr) : yr); if ($('#dkYear').textContent !== label) $('#dkYear').textContent = label;
    if (cur !== chap) {
      chap = cur; $('#dkName').textContent = pick(cur.name);
      const lane = { musik: 'music', games: 'games', 'plan-a': 'study', irancell: 'work', sprache: 'lang', woche: 'sport', menschen: 'study', arbeit: 'work' }[cur.id];
      $('#dkName').style.setProperty('--rec', lane ? TRACKS[lane].c : '#C9CED8');
      $$('#chapters a').forEach(a => { a.hash === '#' + cur.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
      const i = scenes.indexOf(cur), at = id => i >= scenes.indexOf(by[id]), all = at('spuren');
      names.forEach((n, k) => n.classList.toggle('got', at(['games', 'plan-a', 'irancell', 'woche', 'menschen', 'details'][k])));
      const lv = cur.id === 'start' ? { music: .7, lang: .6 } : { music: at('musik') ? 1 : 0, games: at('games') ? (cur.id === 'games' ? 1 : .6) : 0, study: at('plan-a') ? 1 : 0, lang: at('sprache') ? 1 : 0, sport: at('woche') ? 1 : 0, work: at('arbeit') ? 1 : at('irancell') ? .5 : 0 };
      if (all) LANES.forEach(k => { lv[k] = 1; });
      window.SamSound.levels(lv);
    }
    const mid = y + 30, topS = scenes.filter(s => s.top <= mid).pop() || scenes[0], t = $('#top');
    let light = topS.ink === 'light';
    if (topS.id === 'arbeit') light = topS.p > 1.5 && topS.p < 2.5 || topS.p < .5;
    if (topS.id === 'games') light = topS.p > 1.94;
    t.classList.toggle('light', light); t.classList.toggle('solid', topS.id === 'details' || topS.id === 'nachspann'); t.classList.toggle('sunny', topS.id === 'nachspann');
    t.classList.toggle('over', topS.id === 'ende' || topS.id === 'arbeit' && topS.p < 2.55);
  }

  /* ---------- the loop ---------- */
  let y = 0, vel = 0, last = 0, raf = 0, prevY = 0;
  const run = (v, want) => { if (want && v.paused) v.play().catch(() => {}); else if (!want && !v.paused) v.pause(); };
  function render(t, dt) {
    let busy = false;
    for (const s of scenes) {
      const vis = y + VH > s.top && y < s.top + s.h;
      if (vis !== s.live) { s.live = vis; s.stage.classList.toggle('live', vis); }
      if (song.on && song.s === s && !vis) sing(false);
      if (!vis) { if (s.playing) s.clips.forEach(c => run(c.v, false)); s.playing = false; continue; }
      if (!s.len) continue;
      s.p = s.from + (y - s.top) / s.D * (s.len - s.from - .25);
      for (const b of s.at) { const [a, z] = narrow && b.n2 ? b.n2 : [b.a, b.z], on = s.p >= a && s.p < z; if (on !== b.on) { b.on = on; b.n.classList.toggle('on', on); } }
      set(s, '--exit', inv(s.len - .28, s.len - .02, s.p));
      s.draw && s.draw(s.p, t, dt);
      if (song.on && song.s === s && !song.at.on) sing(false);
      s.clips.forEach(c => run(c.v, c.seen && (c.at ? c.at.on : s.when(c.v)))); s.playing = true; // a video runs only while it can be seen
      busy = busy || s.busy;
    }
    timeline();
    return busy;
  }
  function tick(t) {
    raf = 0;
    const dt = clamp((t - last) / 1000, .001, .05); last = t;
    if (film.on) film.step(dt);
    const ty = scrollY, d = ty - y;
    if (Math.abs(d) > VH * 2.5) y = ty - Math.sign(d) * VH * .6;
    y += Math.abs(ty - y) < .5 ? ty - y : (ty - y) * Math.min(1, dt * 12);
    vel = lerp(vel, (y - prevY) / dt, .2); prevY = y;
    const busy = render(t, dt);
    if (busy || film.on || Math.abs(ty - y) > .4) ask();
  }
  const ask = () => { if (!raf && moving) raf = requestAnimationFrame(tick); };

  /* ---------- play the film ---------- */
  const film = {
    on: false, at: 0, v: 0,
    start() { if (scrollY > document.body.scrollHeight - innerHeight - 40) scrollTo(0, 0); this.on = true; this.at = scrollY; this.v = 0; this.show(); ask(); },
    stop() { if (!this.on) return; this.on = false; this.show(); },
    show() { $('#playBtn').setAttribute('aria-pressed', this.on); },
    step(dt) {
      const s = scenes.filter(q => q.top <= this.at + 2).pop() || scenes[0];
      let v = VH / 2.6;
      if (s.len) v = this.at - s.top < s.D ? s.D / ((s.len - s.from - .25) * 6.2) : s.sh / 1.6;
      this.v = lerp(this.v || v * .2, v, Math.min(1, dt * 3));
      this.at += this.v * dt; scrollTo(0, this.at);
      if (this.at >= document.body.scrollHeight - innerHeight - 1) this.stop();
    }
  };

  /* ---------- buttons ---------- */
  function nav() {
    const box = $('#chapters'); box.replaceChildren();
    scenes.forEach(s => { if ('extra' in s.el.dataset) return; const a = el('a', '', pick(s.name)); a.href = '#' + s.id; if (chap === s) a.setAttribute('aria-current', 'true'); box.append(a); });
    const pf = $('.top-r a'); if (pf) { const a = pf.cloneNode(true); a.className = 'pf'; box.append(a); } // the portfolio, if there is one
    const law = $('#law'); if (law) { const a = law.cloneNode(true); a.removeAttribute('id'); a.className = 'law'; box.append(a); } // reachable from everywhere
    if (chap) $('#dkName').textContent = pick(chap.name);
  }
  const menu = open => { $('#chapters').hidden = !open; $('#chapBtn').setAttribute('aria-expanded', open); };
  const short = $('#kurz');
  const acts = {
    play() { film.on ? film.stop() : film.start(); },
    sound(b) { b.setAttribute('aria-pressed', window.SamSound.toggle()); },
    lang() { setLang(lang() === 'de' ? 'en' : 'de'); try { sessionStorage.setItem('sam-lang', lang()); } catch { /* fine without */ } },
    chapters() { menu($('#chapters').hidden); },
    short() { film.stop(); short.showModal(); },
    loot() { spin(); },
    song() { sing(!song.on); },
    close() { short.close(); },
    calm() { mode('ruhig'); },
    motion() { mode('film'); }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b) { if (b.dataset.act === 'calm') e.preventDefault(); acts[b.dataset.act](b); return; }
    if (!e.target.closest('.dock')) menu(false);
    if (e.target === short) short.close();
    const a = e.target.closest('a[href^="#"]');
    if (a) { film.stop(); menu(false); if (moving && by[a.hash.slice(1)]) { e.preventDefault(); scrollTo(0, Math.ceil(by[a.hash.slice(1)].top) + (a.hash === '#start' ? 0 : 2)); } }
  });
  for (const ev of ['wheel', 'touchstart']) addEventListener(ev, e => { if (film.on && !(e.target.closest && e.target.closest('.dock'))) film.stop(); }, { passive: true });
  addEventListener('keydown', e => { if (film.on && /^(Arrow|Page|Home|End| |Escape)/.test(e.key) && !e.target.closest('button')) film.stop(); if (e.key === 'Escape') menu(false); });
  $('#piano').addEventListener('pointerdown', e => {
    const m = +(e.target.dataset.m || 0); if (!m) return;
    window.SamSound.note(m); const k = keys.find(q => q.m === m); if (k) { k.until = performance.now() + 260; }
  });

  /* ---------- go ---------- */
  build(); splitHeads(); company();
  LANES.forEach(k => { tlLanes[k] = $(`.tl-lane[data-lane=${k}]`); });
  for (const s of scenes) {
    if (s.len) { s.el.style.setProperty('--len', s.len); s.el.style.setProperty('--from', s.from); }
    s.at = $$('[data-at]', s.el).map(n => { const [a, z] = n.dataset.at.split(' ').map(Number); return { n, a, z, on: null, n2: n.dataset.atn ? n.dataset.atn.split(' ').map(Number) : null }; });
    s.clips = $$('video', s.el).map(v => ({ v, at: s.at.find(b => b.n === v.closest('[data-at]')) }));
    const mine = s.clips.find(c => c.v === song.v); if (mine) Object.assign(song, { s, at: mine.at });
  }
  setLang(lang());
  if (moving) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', () => { if (narrowQ.matches !== narrow) piano(); measure(); ask(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { film.stop(); sing(false); } else ask(); });
    document.fonts && document.fonts.ready.then(() => { measure(); ask(); });
    new ResizeObserver(() => { measure(); ask(); }).observe($('#details')); // unfolding a case moves everything below
    addEventListener('load', () => { measure(); y = scrollY; ask(); });
    y = scrollY; measure(); ask();
  } else {
    const still = () => { curve(1, 0); by.menschen.lay(); };
    still(); addEventListener('resize', still); addEventListener('load', still);
  }
  if (location.hash === '#kurz') short.showModal();
  /* turning a phone on its side leaves too little height for the stages: then the calm version takes over, and back */
  matchMedia('(max-height: 480px)').addEventListener('change', () => mode(chap ? chap.id : 'start'));
  window.SamFilm = { scenes, by, film, measure, get y() { return y; }, settle() { y = scrollY; prevY = y; vel = 0; measure(); render(performance.now(), .016); } };
})();
