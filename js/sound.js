// Geluid: muziek en effecten via WebAudio (geen audiobestanden) en stemmen via de spraak van de browser.
// Alles werkt ook "stil": zonder audio-ondersteuning doen de functies gewoon niets.
(function () {
  const KEY = 'clawd-arcade-geluid';
  const STEMMEN = ['voorlezen', 'piepjes', 'uit'];
  const AC = window.AudioContext || window.webkitAudioContext;
  const synth = window.speechSynthesis;

  const opt = { muziek: true, effecten: true, stem: 'voorlezen' };
  try { Object.assign(opt, JSON.parse(localStorage.getItem(KEY))); } catch { /* standaard */ }
  const bewaar = () => { try { localStorage.setItem(KEY, JSON.stringify(opt)); } catch { /* privémodus */ } };

  // ---------- muziek ----------
  // Een token per stap: getal = halve tonen boven de grondtoon, "." = rust, "-" = noot aanhouden.
  // drum: k = kick, s = snare, h = hihat.
  const TRACKS = {
    titel: {
      bpm: 92, root: 57, golf: 'triangle', vol: 0.13,
      lead: '0 - 3 - 7 - 12 10 8 - 7 - 3 - - . 5 - 8 - 12 - 10 8 7 - - - . . . . 0 - 3 - 7 - 12 14 15 - 14 - 12 - 10 - 8 - 7 - 5 - 3 2 0 - - - . . . .',
      bas: '0 . 7 . 0 . 7 . -4 . 3 . -4 . 3 . 5 . 0 . 5 . 0 . 7 . 2 . 7 . 2 . 0 . 7 . 0 . 7 . -4 . 3 . -4 . 3 . 5 . 0 . 7 . 2 . 0 . 7 . 0 . . .',
    },
    dorp: {
      bpm: 104, root: 60, golf: 'triangle', vol: 0.12,
      lead: '4 - 7 - 9 7 4 . 2 - 4 - 0 - - . 5 - 9 - 12 - 9 . 7 - - - 4 - 2 . 4 - 7 - 9 7 12 . 11 - 9 - 7 - - . 5 - 4 - 2 - 4 2 0 - - - . . . .',
      bas: '0 . 7 . 4 . 7 . -3 . 4 . 0 . 4 . 5 . 0 . 5 . 0 . 7 . 2 . 7 . 2 . 0 . 7 . 4 . 7 . -3 . 4 . 0 . 4 . 5 . 0 . 7 . 2 . 0 . 7 . 0 . . .',
      drum: 'h . . . h . . .',
    },
    natuur: {
      bpm: 112, root: 62, golf: 'triangle', vol: 0.11,
      lead: '0 . 3 5 7 - 5 3 0 . -2 . 0 - - . 3 . 5 7 10 - 7 5 7 - - . . . . . 12 . 10 7 10 - 7 5 3 . 5 . 7 - - . 5 . 3 0 -2 - 0 3 0 - - - . . . .',
      bas: '0 . . 0 7 . . . -2 . . -2 5 . . . -4 . . -4 3 . . . -2 . . -2 5 . . . 0 . . 0 7 . . . -4 . . -4 3 . . . -2 . . -2 5 . . . 0 . . 0 7 . . .',
      drum: 'k . h . s . h .',
    },
    grot: {
      bpm: 72, root: 52, golf: 'sine', vol: 0.17,
      lead: '12 - - - 15 - - - 14 - - - - . . . 10 - - - 12 - - - 7 - - - - . . . 12 - - - 19 - - - 17 - 15 - 14 - . . 10 - 8 - 7 - - - 0 - - - - . . .',
      bas: '0 - - - . . . . -2 - - - . . . . -4 - - - . . . . -5 - - - . . . .',
    },
    kantoor: { // bewust een beetje liftmuziek
      bpm: 98, root: 58, golf: 'sine', vol: 0.15,
      lead: '4 . 4 7 . 11 - . 9 . 7 . 4 - - . 2 . 2 5 . 9 - . 7 . 5 . 2 - - . 4 . 4 7 . 11 - . 14 . 12 . 9 - - . 7 . 5 4 . 2 . -1 0 - - - . . . .',
      bas: '0 . . 7 . . 4 . -3 . . 4 . . 0 . 2 . . 9 . . 5 . -5 . . 2 . . -1 .',
      drum: 'k . h h s . h .',
    },
    gevecht: {
      bpm: 148, root: 57, golf: 'square', vol: 0.055,
      lead: '0 . 0 3 . 5 . 7 . 5 3 . 0 . -2 . 0 . 0 3 . 5 . 8 7 - - . 5 3 2 . 0 . 0 3 . 5 . 7 . 10 . 8 7 . 5 . 8 . 7 . 5 . 3 . 2 . 3 . 2 . -1 .',
      bas: '0 0 12 0 0 0 12 0 0 0 12 0 -2 -2 10 -2 -4 -4 8 -4 -4 -4 8 -4 -5 -5 7 -5 -5 -5 7 -5',
      drum: 'k . h . s . h h k k h . s . h .',
    },
    baas: {
      bpm: 160, root: 52, golf: 'sawtooth', vol: 0.05,
      lead: '12 . 12 11 12 . 15 . 14 . 12 . 11 - - . 12 . 12 11 12 . 17 . 15 . 14 . 12 - - . 19 . 18 19 . 15 . 12 18 . 17 18 . 14 . 11 12 . 15 . 14 . 12 . 11 . 8 . 11 - - .',
      bas: '0 0 0 12 0 0 11 0 0 0 0 12 0 0 11 0 -4 -4 -4 8 -4 -4 7 -4 -5 -5 -5 7 -5 -5 6 -5',
      drum: 'k . h k s . h . k k h . s . s h',
    },
    besmet: {
      bpm: 84, root: 50, golf: 'sawtooth', vol: 0.045,
      lead: '12 - . 13 . . 12 - . . 6 - - . . . 12 - . 13 . . 18 - - . 17 - 13 - . . 11 - . 12 . . 11 - . . 5 - - . . . 6 - 7 - 6 - 1 - 0 - - - . . . .',
      bas: '0 . . 0 . . 1 . 0 . . 0 . . -1 . 0 . . 0 . . 1 . -5 . . -5 . . -6 .',
      drum: 'k . . h . . h .',
    },
    virus: {
      bpm: 138, root: 50, golf: 'square', vol: 0.05,
      lead: '12 13 . 12 . 18 . 17 12 13 . 12 . 6 . . 12 13 . 12 . 18 . 19 20 . 19 . 18 . 13 . 24 . 23 . 18 . 17 . 13 . 12 . 6 . 7 . 12 13 . 12 . 18 . 17 13 . 12 . 11 - - .',
      bas: '0 . 0 1 . 0 . 0 0 . 0 1 . 6 . 5 0 . 0 1 . 0 . 0 -4 . -4 -3 . -5 . -6',
      drum: 'k . h s . k h . k . h s . h s h',
    },
    vuur: {
      bpm: 88, root: 50, golf: 'triangle', vol: 0.14,
      lead: '12 - - 14 15 - - - 19 - - 17 15 - 14 - 12 - - 10 12 - - - 7 - - - . . . . 12 - - 14 15 - - - 19 - - 22 24 - 22 - 20 - 19 - 17 - 15 14 12 - - - - . . .',
      bas: '0 . 7 . 0 . 7 . -4 . 3 . -4 . 3 . 5 . 0 . 5 . 0 . -5 . 2 . 7 . 2 .',
      drum: 'k . . . s . . k k . . . s . h h',
    },
    leegte: {
      bpm: 60, root: 48, golf: 'sine', vol: 0.17,
      lead: '24 - - - - - . . . . 19 - - - . . 22 - - - - - . . . . . . . . . . 17 - - - - - . . . . 15 - - - . . 12 - - - - - - . . . . . . . . .',
      bas: '0 - - - - - - . 3 - - - - - - . -4 - - - - - - . -5 - - - - - - .',
    },
    // --- arcadespellen ---
    ren: {
      bpm: 152, root: 57, golf: 'square', vol: 0.045,
      lead: '0 . 3 . 7 . 3 . 5 . 8 . 7 - . . 0 . 3 . 7 . 10 . 12 - 10 . 7 - . . 8 . 7 . 5 . 3 . 5 . 7 . 3 - . . 2 . 3 . 5 . 2 . 0 - - - . . . .',
      bas: '0 . 12 0 . 0 12 . 0 . 12 0 . 0 12 . -4 . 8 -4 . -4 8 . -2 . 10 -2 . -2 10 .',
      drum: 'k . h . s . h . k k h . s . h h',
    },
    regen: {
      bpm: 108, root: 62, golf: 'triangle', vol: 0.11,
      lead: '12 . 7 . 9 . 4 . 7 - - . . . . . 11 . 7 . 9 . 2 . 4 - - . . . . . 12 . 14 . 16 . 12 . 9 - - . 7 . 9 . 12 . 11 . 7 . 4 . 0 - - - . . . .',
      bas: '0 . . 7 . . 4 . -3 . . 4 . . 0 . 5 . . 12 . . 9 . -5 . . 2 . . 7 .',
      drum: 'h . h . h . h h',
    },
    klap: {
      bpm: 140, root: 60, golf: 'square', vol: 0.045,
      lead: '0 0 . 7 . 7 5 . 4 4 . 0 . . . . 2 2 . 9 . 9 7 . 5 5 . 2 . . . . 4 . 5 . 7 . 9 . 12 - 9 . 7 - . . 5 . 4 . 2 . 7 . 0 - . . 0 . . .',
      bas: '0 . 7 . 0 . 7 . 0 . 7 . 0 . 7 . 2 . 9 . 2 . 9 . -5 . 2 . -5 . 2 .',
      drum: 'k . s . k k s .',
    },
    slang: {
      bpm: 116, root: 55, golf: 'triangle', vol: 0.11,
      lead: '0 - 1 . 4 - 1 . 0 - - . . . . . 5 - 4 . 1 - 4 . 0 - - . . . . . 7 - 8 . 7 . 5 . 4 - 5 . 4 . 1 . 0 - 1 - 4 - 1 - 0 - - - . . . .',
      bas: '0 . . 0 . . 7 . 0 . . 0 . . 1 . -2 . . -2 . . 5 . 0 . . 0 . . 7 .',
      drum: 'k . . h k . s .',
    },
    hop: {
      bpm: 126, root: 64, golf: 'triangle', vol: 0.11,
      lead: '0 . 4 . 7 . 12 - . . 9 . 7 - . . 5 . 9 . 12 . 9 - . . 7 . 4 - . . 2 . 5 . 9 . 11 - . . 12 . 14 - . . 12 . 7 . 4 . 2 . 0 - - - . . . .',
      bas: '0 . 12 . 7 . 12 . 0 . 12 . 7 . 12 . 5 . 12 . 9 . 12 . -5 . 7 . 2 . 7 .',
      drum: 'k . h . s . h .',
    },
    toren: {
      bpm: 112, root: 55, golf: 'square', vol: 0.04,
      lead: '0 . 0 3 . . 7 - . . 5 . 3 - . . 0 . 0 3 . . 8 - . . 7 . 5 - . . 10 . 10 8 . . 7 - . . 5 . 3 . 5 . 7 - 5 . 3 . 2 . 0 - - - . . . .',
      bas: '0 . 0 . 7 . 0 . 0 . 0 . 7 . 0 . -4 . -4 . 3 . -4 . -5 . -5 . 2 . -5 .',
      drum: 'k . h . s . h h k . k . s . h .',
    },
    einde: {
      bpm: 90, root: 60, golf: 'triangle', vol: 0.14,
      lead: '7 - 4 - 7 - 12 - 11 - 9 - 7 - - . 5 - 9 - 12 - 14 - 12 - 11 - 7 - - . 16 - 14 - 12 - 9 - 7 - 9 - 12 - - . 5 - 4 - 2 - 7 - 0 - - - - . . .',
      bas: '0 . 7 . 4 . 7 . -3 . 4 . 0 . 4 . 5 . 0 . 9 . 0 . -5 . 2 . 7 . 2 .',
    },
  };
  for (const t of Object.values(TRACKS)) for (const k of ['lead', 'bas', 'drum']) t[k] = t[k] ? t[k].split(' ') : [];

  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
  let ac = null, uit, muziekBus, fxBus, ruis;
  let nu = null;      // huidige track: { naam, t, bus, stap, tijd }
  let gewenst = null; // gevraagde track, ook als de audio nog niet aan mag
  let pauze = false;

  function unlock() {
    if (!AC) return;
    if (!ac) {
      ac = new AC();
      uit = ac.createDynamicsCompressor(); uit.connect(ac.destination);
      muziekBus = ac.createGain(); muziekBus.connect(uit);
      fxBus = ac.createGain(); fxBus.connect(uit);
      ruis = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = ruis.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      setInterval(plan, 50);
      volumes();
    }
    if (ac.state === 'suspended' && !pauze) ac.resume();
    if (gewenst) muziek(gewenst);
  }
  function volumes() {
    if (!ac) return;
    muziekBus.gain.setTargetAtTime(opt.muziek ? 1 : 0, ac.currentTime, 0.05);
    fxBus.gain.setTargetAtTime(opt.effecten ? 1 : 0, ac.currentTime, 0.02);
  }

  function toon(bus, f, t, duur, golf, vol, naar) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = golf; o.frequency.setValueAtTime(f, t);
    if (naar) o.frequency.exponentialRampToValueAtTime(naar, t + duur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + duur + 0.02);
  }
  function sis(bus, t, duur, vol, freq, type = 'bandpass', naar) {
    const b = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    b.buffer = ruis; b.loop = true;
    f.type = type; f.frequency.setValueAtTime(freq, t);
    if (naar) f.frequency.exponentialRampToValueAtTime(naar, t + duur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    b.connect(f); f.connect(g); g.connect(bus); b.start(t, Math.random() * 0.5); b.stop(t + duur);
  }

  function muziek(naam) {
    gewenst = naam;
    if (!ac || pauze || (nu && nu.naam === naam)) return;
    if (nu) { const b = nu.bus; b.gain.setTargetAtTime(0, ac.currentTime, 0.12); setTimeout(() => b.disconnect(), 900); nu = null; }
    if (!TRACKS[naam]) return;
    const bus = ac.createGain(); bus.connect(muziekBus);
    nu = { naam, t: TRACKS[naam], bus, stap: 0, tijd: ac.currentTime + 0.15 };
  }

  // Plant steeds een klein stukje muziek vooruit
  function plan() {
    if (!nu || pauze || ac.state !== 'running') return;
    const { t, bus } = nu, stapDuur = 30 / t.bpm;
    if (nu.tijd < ac.currentTime - 0.5) nu.tijd = ac.currentTime + 0.05; // tabblad sliep
    while (nu.tijd < ac.currentTime + 0.3) {
      const i = nu.stap++, T = nu.tijd;
      for (const [rij, okt, golf, vol] of [[t.lead, 0, t.golf, t.vol], [t.bas, -12, 'triangle', 0.15]]) {
        const tok = rij[i % rij.length];
        if (!tok || tok === '.' || tok === '-') continue;
        let n = 1;
        while (n < 16 && rij[(i + n) % rij.length] === '-') n++;
        toon(bus, hz(t.root + okt + Number(tok)), T, n * stapDuur * 1.05 + 0.08, golf, vol);
      }
      const dr = t.drum[i % (t.drum.length || 1)];
      if (dr === 'k') toon(bus, 130, T, 0.14, 'sine', 0.28, 42);
      if (dr === 's') sis(bus, T, 0.12, 0.09, 1900);
      if (dr === 'h') sis(bus, T, 0.04, 0.035, 8000, 'highpass');
      nu.tijd += stapDuur;
    }
  }

  // ---------- effecten ----------
  const FX = {
    kies: (b, t) => toon(b, 620, t, 0.05, 'square', 0.05),
    ok: (b, t) => { toon(b, 660, t, 0.06, 'square', 0.06); toon(b, 990, t + 0.05, 0.09, 'square', 0.06); },
    klap: (b, t) => { sis(b, t, 0.15, 0.4, 1300, 'lowpass', 200); toon(b, 220, t, 0.14, 'square', 0.12, 60); },
    au: (b, t) => { toon(b, 300, t, 0.25, 'sawtooth', 0.13, 70); sis(b, t, 0.12, 0.2, 700); },
    mis: (b, t) => sis(b, t, 0.2, 0.15, 3000, 'bandpass', 600),
    schild: (b, t) => { toon(b, 1400, t, 0.35, 'triangle', 0.16, 1250); toon(b, 2100, t, 0.25, 'sine', 0.1, 1900); },
    heel: (b, t) => [0, 4, 7, 12].forEach((n, i) => toon(b, hz(72 + n), t + i * 0.07, 0.22, 'triangle', 0.14)),
    munt: (b, t) => { toon(b, 988, t, 0.07, 'square', 0.07); toon(b, 1319, t + 0.07, 0.25, 'square', 0.07); },
    item: (b, t) => [0, 5, 9].forEach((n, i) => toon(b, hz(72 + n), t + i * 0.08, 0.16, 'square', 0.06)),
    skill: (b, t) => { toon(b, 400, t, 0.3, 'sawtooth', 0.09, 1600); sis(b, t + 0.1, 0.25, 0.15, 2000, 'bandpass', 500); },
    level: (b, t) => [0, 4, 7, 12, 7, 12].forEach((n, i) => toon(b, hz(67 + n), t + i * 0.09, 0.2, 'square', 0.07)),
    win: (b, t) => [0, 0, 0, 5, 9, 12].forEach((n, i) => toon(b, hz(65 + n), t + [0, 0.1, 0.2, 0.3, 0.45, 0.6][i], 0.28, 'square', 0.07)),
    verlies: (b, t) => [7, 6, 5, 0].forEach((n, i) => toon(b, hz(55 + n), t + i * 0.22, 0.35, 'triangle', 0.18)),
    vlucht: (b, t) => [0, 1, 2, 3].forEach((i) => sis(b, t + i * 0.07, 0.06, 0.2, 900 + i * 300)),
    afleiden: (b, t) => { toon(b, 500, t, 0.15, 'sine', 0.16, 900); toon(b, 900, t + 0.16, 0.2, 'sine', 0.16, 600); },
    fout: (b, t) => { toon(b, 170, t, 0.16, 'square', 0.1); toon(b, 130, t + 0.17, 0.28, 'square', 0.1); },
    vuur: (b, t) => { sis(b, t, 0.9, 0.5, 400, 'lowpass', 2600); toon(b, 90, t, 0.8, 'sawtooth', 0.12, 320); },
    virus: (b, t) => { for (let i = 0; i < 9; i++) toon(b, 90 + Math.random() * 900, t + i * 0.055, 0.06, i % 2 ? 'square' : 'sawtooth', 0.09); sis(b, t, 0.5, 0.12, 3000); },
    deur: (b, t) => { toon(b, 240, t, 0.1, 'triangle', 0.12, 330); toon(b, 330, t + 0.08, 0.14, 'triangle', 0.12, 480); },
    rol: (b, t) => { [0, 0.16, 0.28, 0.37, 0.43].forEach((d, i) => toon(b, 320 - i * 30, t + d, 0.09, 'triangle', 0.2, 120)); },
    ping: (b, t) => toon(b, 1320, t, 0.7, 'sine', 0.2),
    spring: (b, t) => toon(b, 260, t, 0.16, 'square', 0.05, 620),
    boing: (b, t) => toon(b, 180, t, 0.2, 'triangle', 0.16, 520),
    ster: (b, t) => { toon(b, 1175, t, 0.06, 'square', 0.045); toon(b, 1568, t + 0.05, 0.12, 'square', 0.045); },
    hap: (b, t) => { toon(b, 420, t, 0.06, 'square', 0.07, 700); toon(b, 700, t + 0.06, 0.07, 'square', 0.06, 420); },
    plop: (b, t) => toon(b, 700, t, 0.1, 'sine', 0.2, 220),
    tik: (b, t) => { sis(b, t, 0.06, 0.12, 2200); toon(b, 520, t, 0.06, 'square', 0.04, 260); },
    straal: (b, t) => toon(b, 1500, t, 0.16, 'sawtooth', 0.035, 400),
    miauw: (b, t) => { toon(b, 520, t, 0.16, 'sawtooth', 0.09, 900); toon(b, 900, t + 0.15, 0.4, 'sawtooth', 0.09, 420); },
    spin: (b, t) => { for (let i = 0; i < 22; i++) toon(b, 52 + (i % 2) * 8, t + i * 0.05, 0.05, 'sawtooth', 0.16); },
  };
  function sfx(naam) { if (ac && !pauze && opt.effecten && FX[naam]) FX[naam](fxBus, ac.currentTime); }

  // ---------- stemmen ----------
  let nlStemmen = [];
  function zoekStemmen() {
    const nl = synth.getVoices().filter((v) => /^nl/i.test(v.lang));
    const lokaal = nl.filter((v) => v.localService); // lokale stemmen luisteren beter naar toonhoogte
    nlStemmen = lokaal.length ? lokaal : nl;
  }
  if (synth) { zoekStemmen(); synth.addEventListener?.('voiceschanged', zoekStemmen); }

  const leestVoor = () => opt.stem === 'voorlezen' && nlStemmen.length > 0;
  let wacht = null;
  function stil() {
    clearTimeout(wacht);
    if (synth && (synth.speaking || synth.pending)) synth.cancel();
  }
  // stem: { hoogte: 0-2, tempo: 0.5-2, nr: welke Nederlandse stem }
  function spreek(tekst, stem = {}) {
    if (!synth) return;
    stil();
    if (!leestVoor() || pauze) return;
    const schoon = tekst.replace(/ \/ /g, ', ').replace(/\.exe/g, ' punt exe').replace(/[✻^$\\|{}()[\]<>*_"]/g, ' ').replace(/(^|\s)'|'(?=[\s.,!?]|$)/g, '$1').trim();
    if (!/[\p{L}\p{N}]/u.test(schoon)) return;
    const u = new SpeechSynthesisUtterance(schoon);
    u.voice = nlStemmen[(stem.nr || 0) % nlStemmen.length];
    u.lang = u.voice.lang; u.pitch = stem.hoogte ?? 1; u.rate = stem.tempo ?? 1.1; u.volume = 1;
    wacht = setTimeout(() => synth.speak(u), 60); // direct na cancel() slikken browsers soms de zin in
  }
  // Dierengeluid-achtige piepjes per letter, als er niet wordt voorgelezen
  function piep(stem = {}) {
    if (!ac || pauze || opt.stem === 'uit' || leestVoor()) return;
    toon(fxBus, 260 * (stem.hoogte ?? 1) + 120 + Math.random() * 70, ac.currentTime, 0.05, 'square', 0.035);
  }

  window.Sound = {
    unlock, muziek, sfx, spreek, piep, stil, tracks: TRACKS, effecten: FX,
    get opt() { return opt; },
    get heeftStem() { return nlStemmen.length > 0; },
    pauzeer(aan) {
      pauze = aan;
      if (aan) stil();
      if (!ac) return;
      if (aan) ac.suspend(); else { ac.resume(); if (gewenst) muziek(gewenst); }
    },
    wissel(wat) {
      if (wat === 'stem') { opt.stem = STEMMEN[(STEMMEN.indexOf(opt.stem) + 1) % STEMMEN.length]; stil(); }
      else if (wat === 'alles') { const aan = !(opt.muziek || opt.effecten); opt.muziek = opt.effecten = aan; }
      else opt[wat] = !opt[wat];
      volumes(); bewaar();
    },
  };
})();
