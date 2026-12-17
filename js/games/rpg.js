// Clawd en het Gebroken Kristal — RPG. Verhaal, kaarten, vijanden en personages staan in data/rpg.json.
// Zie AGENTS.md voor het formaat van rpg.json en de script-stappen.
(function () {
  const W = 800, H = 450, T = 32;
  const ORANGE = '#D97757', CREAM = '#ECE9E1', MUTED = '#8d897f', FOCUS = '#7FA7E8', VIRUS = '#9BE564', VUUR = '#F2A03D';
  const Snd = window.Sound || new Proxy({}, { get: () => () => {} }); // zonder sound.js blijft alles werken
  const MONO = '"JetBrains Mono", ui-monospace, monospace';
  const SERIF = '"Source Serif 4", Georgia, serif';
  const SAVE_KEY = 'clawd-rpg-save-v1';
  const BOEK_KEY = 'clawd-rpg-boek', PLUS_KEY = 'clawd-rpg-plus';
  const WALK = '.,=frg'; // g = geheime doorgang: ziet eruit als een muur
  const ACTION_KEYS = ['Space', 'Enter', 'KeyE', 'KeyZ'];
  const BACK_KEYS = ['Backspace', 'KeyX', 'KeyQ'];
  const DIRS = {
    ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  };
  // wall = hoe '#' eruitziet: tree | rock | pillar | panel · muziek = track uit js/sound.js
  const THEMES = {
    dorp: { muziek: 'dorp', floor: '#15140f', dot: 'rgba(217,119,87,.12)', wall: '#26331f', wallHi: '#34452a', grass: '#5d6e3d', path: '#29231b', water: '#1b3140', waterHi: '#3a6680', wallType: 'tree' },
    bos: { muziek: 'natuur', floor: '#0f140f', dot: 'rgba(127,176,105,.12)', wall: '#1b2e1c', wallHi: '#2a472b', grass: '#4a7d43', path: '#221e18', water: '#16303a', waterHi: '#336677', wallType: 'tree' },
    grot: { muziek: 'grot', floor: '#101218', dot: 'rgba(127,167,232,.12)', wall: '#262b38', wallHi: '#363e52', grass: '#4d6fa8', path: '#1a1c24', water: '#12223a', waterHi: '#2c5088', wallType: 'rock', dark: true },
    ruine: { muziek: 'grot', floor: '#130f18', dot: 'rgba(201,79,214,.12)', wall: '#2e2438', wallHi: '#45375a', grass: '#7a4a8a', path: '#1e1824', water: '#08060b', waterHi: '#7a2f85', wallType: 'pillar' },
    kust: { muziek: 'natuur', floor: '#1d1912', dot: 'rgba(236,210,160,.14)', wall: '#2f2a22', wallHi: '#433b2f', grass: '#7c7a45', path: '#3a2c1e', water: '#12283c', waterHi: '#2f6a8f', wallType: 'rock' },
    toren: { muziek: 'kantoor', floor: '#1a1418', dot: 'rgba(217,119,87,.08)', wall: '#3b2f35', wallHi: '#54434b', grass: '#6b5560', path: '#241b20', water: '#12223a', waterHi: '#2c5088', wallType: 'panel' },
    vlakte: { muziek: 'natuur', floor: '#151514', dot: 'rgba(160,156,148,.12)', wall: '#2b2a27', wallHi: '#3e3c38', grass: '#77714f', path: '#22211e', water: '#141a20', waterHi: '#2d3a46', wallType: 'rock' },
    kantoor: { muziek: 'kantoor', floor: '#16171a', dot: 'rgba(127,167,232,.08)', wall: '#30333a', wallHi: '#454953', grass: '#55606e', path: '#1d1f24', water: '#12223a', waterHi: '#2c5088', wallType: 'panel' },
    directie: { muziek: 'kantoor', floor: '#140e0e', dot: 'rgba(242,209,107,.08)', wall: '#3a2323', wallHi: '#563232', grass: '#6e3a3a', path: '#201414', water: '#12223a', waterHi: '#2c5088', wallType: 'panel' },
    as: { muziek: 'vuur', floor: '#171312', dot: 'rgba(242,160,61,.14)', wall: '#2c2422', wallHi: '#443733', grass: '#6b5148', path: '#241c19', water: '#5c1f0c', waterHi: '#F2A03D', wallType: 'rock' },
    vuur: { muziek: 'vuur', floor: '#1a100c', dot: 'rgba(242,160,61,.2)', wall: '#3a1c12', wallHi: '#5f2d1a', grass: '#8a4a2a', path: '#2b1a12', water: '#6b230c', waterHi: '#F2A03D', wallType: 'rock' },
    archief: { muziek: 'grot', floor: '#13120f', dot: 'rgba(236,233,225,.06)', wall: '#2d2a22', wallHi: '#454032', grass: '#5b5540', path: '#1c1a15', water: '#12223a', waterHi: '#2c5088', wallType: 'panel', dark: true },
    leegte: { muziek: 'leegte', floor: '#08090a', dot: 'rgba(155,229,100,.16)', wall: '#14181a', wallHi: '#243029', grass: '#3d6b35', path: '#121a14', water: '#020303', waterHi: '#2d5a2a', wallType: 'pillar' },
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const leesLS = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const zetLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privémodus */ } };
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // ---------- tekenhulpjes ----------
  function px(ctx, x, y, s, cx, cy, w = 1, h = 1) {
    ctx.fillRect(Math.round(x + cx * s), Math.round(y + cy * s), Math.ceil(w * s), Math.ceil(h * s));
  }

  // Foto → kleine gepixelde versie (gecachet per resolutie)
  function pixelFace(ch, res) {
    if (!ch._img || !ch._img.complete || !ch._img.naturalWidth) return null;
    ch._px = ch._px || {};
    if (!ch._px[res]) {
      const c = document.createElement('canvas');
      c.width = res; c.height = res;
      const g = c.getContext('2d');
      const [sx, sy, sw, sh] = ch.crop || [0, 0, ch._img.naturalWidth, ch._img.naturalHeight];
      g.drawImage(ch._img, sx, sy, sw, sh, 0, 0, res, res);
      ch._px[res] = c;
    }
    return ch._px[res];
  }

  function head(ctx, ch, cx, cy, d, flash) {
    const face = pixelFace(ch, clamp(Math.round(d / 2.6), 14, 40));
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.closePath();
    ctx.fillStyle = ch.color; ctx.fill();
    ctx.clip();
    if (face) { ctx.imageSmoothingEnabled = false; ctx.drawImage(face, cx - d / 2, cy - d / 2, d, d); }
    if (ch.virus) { ctx.fillStyle = 'rgba(110,210,60,.38)'; ctx.fillRect(cx - d / 2, cy - d / 2, d, d); }
    if (flash) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(cx - d / 2, cy - d / 2, d, d); }
    ctx.restore();
    ctx.strokeStyle = ch.ring || ch.color; ctx.lineWidth = Math.max(1.5, d / 16);
    ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.stroke();
  }

  // Groene storing over een besmet personage
  function ruis(ctx, x, y, s, t) {
    for (let i = 0; i < 4; i++) {
      const k = Math.floor(t * 9 + i * 5), h = (k * 7919) % 97;
      if (h % 3 === 0) continue;
      ctx.fillStyle = i % 2 ? 'rgba(155,229,100,.75)' : 'rgba(60,140,50,.7)';
      px(ctx, x, y, s, (h % 11) - 1.5, (h * 3) % 13, 2 + (h % 3), 0.6);
    }
  }

  // Een Clawd-beestje in elke kleur. Met "img" krijgt het een foto-hoofd.
  function creature(ctx, ch, x, y, s, t = 0, o = {}) {
    const m = Pix.SPR[o.dead ? 'clawdDead' : o.blink ? 'clawdBlink' : o.frame ? 'clawd2' : 'clawd'];
    const body = o.flash ? '#ffffff' : ch.color || ORANGE;
    if (ch.virus) ch = { ...ch, eye: VIRUS };
    const photo = !!ch.img;
    // Per kleur in één keer vullen, anders zie je een raster als het poppetje doorzichtig is
    for (const oog of [false, true]) {
      ctx.beginPath();
      for (let r = 0; r < m.length; r++) for (let c = 0; c < m[r].length; c++) {
        const k = m[r][c];
        if (k !== '.' && (k === 'k' && !photo) === oog) ctx.rect(Math.round(x + c * s), Math.round(y + r * s), Math.ceil(s), Math.ceil(s));
      }
      ctx.fillStyle = oog ? ch.eye || '#141413' : body;
      ctx.fill();
    }
    if (photo) {
      const d = 8.4 * s, cx = x + 5.5 * s, cy = y - d * 0.28;
      if (ch.acc === 'ears') {
        ctx.fillStyle = ch.color;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx + side * d * 0.18, cy - d * 0.42); ctx.lineTo(cx + side * d * 0.5, cy - d * 0.72); ctx.lineTo(cx + side * d * 0.46, cy - d * 0.2);
          ctx.closePath(); ctx.fill();
        }
      }
      head(ctx, ch, cx, cy, d, o.flash);
      if (ch.acc === 'crown') {
        ctx.fillStyle = '#F2D16B';
        const w = d * 0.6, by = cy - d * 0.46;
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, by); ctx.lineTo(cx - w / 2, by - d * 0.2); ctx.lineTo(cx - w / 4, by - d * 0.08);
        ctx.lineTo(cx, by - d * 0.26); ctx.lineTo(cx + w / 4, by - d * 0.08); ctx.lineTo(cx + w / 2, by - d * 0.2); ctx.lineTo(cx + w / 2, by);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#C0392B'; ctx.fillRect(cx - d * 0.04, by - d * 0.1, d * 0.08, d * 0.07);
      }
      if (ch.acc === 'headset') {
        ctx.strokeStyle = '#1e1d1a'; ctx.lineWidth = Math.max(2, d / 10);
        ctx.beginPath(); ctx.arc(cx, cy, d * 0.56, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
        ctx.fillStyle = '#1e1d1a'; ctx.fillRect(cx + d * 0.46, cy - d * 0.1, d * 0.14, d * 0.26);
        ctx.fillStyle = ORANGE; ctx.fillRect(cx + d * 0.3, cy + d * 0.3, d * 0.14, d * 0.08);
      }
      if (ch.virus) ruis(ctx, x, y - 6 * s, s, t);
      if (ch._schouder) creature(ctx, { ...ch._schouder, virus: ch.virus }, x + 8.2 * s, y - 2.6 * s, s * 0.55, t, o);
      return;
    }
    if (ch.virus) ruis(ctx, x, y, s, t);
    for (const a of ch.accs || [ch]) Pix.acc(ctx, a, x, y, s, t);
  }

  // Vijanden en voorwerpen: bug, stapel, slot, kist, automaat, printer, spatie
  function special(ctx, ch, cx, by, s, t, flash) {
    const tint = flash ? '#ffffff' : ch.color;
    const legs = Math.floor(t * 6) % 2 ? 'bug' : 'bug2';
    switch (ch.sprite) {
      case 'stack':
        for (let i = 0; i < 3; i++) Pix.draw(ctx, legs, cx - 4 * s + Math.sin(t * 3 + i) * s * 0.6, by - 6 * s * (i + 1) + i * s * 0.6, s, tint);
        break;
      case 'lock':
        Pix.draw(ctx, legs, cx - 10 * s, by - 6 * s, s, tint);
        Pix.draw(ctx, legs, cx + 2 * s, by - 6 * s, s, tint);
        ctx.fillStyle = flash ? '#fff' : '#6E6A63';
        for (let i = 0; i < 3; i++) ctx.fillRect(cx - 2 * s + i * 1.4 * s, by - 3.4 * s + (i % 2) * s * 0.5, s, s * 0.6);
        break;
      case 'chest':
        ctx.fillStyle = '#6b3d2c'; ctx.fillRect(cx - 12, by - 18, 24, 16);
        ctx.fillStyle = ch.opened ? '#2a1a14' : '#8a5038'; ctx.fillRect(cx - 12, by - 22, 24, 6);
        ctx.fillStyle = ORANGE; ctx.fillRect(cx - 2, by - 14, 4, 5);
        break;
      case 'machine': {
        const k = s / 2;
        ctx.fillStyle = '#3a3733'; ctx.fillRect(cx - 11 * k, by - 30 * k, 22 * k, 30 * k);
        ctx.fillStyle = '#1e1d1a'; ctx.fillRect(cx - 8 * k, by - 26 * k, 16 * k, 8 * k);
        ctx.fillStyle = Math.floor(t * 2) % 2 ? ORANGE : '#7a4030'; ctx.fillRect(cx - 6 * k, by - 24 * k, 6 * k, 3 * k);
        ctx.fillStyle = CREAM; ctx.fillRect(cx - 3 * k, by - 10 * k, 6 * k, 7 * k);
        break;
      }
      case 'printer': {
        const k = s / 2;
        ctx.fillStyle = '#5a5650'; ctx.fillRect(cx - 12 * k, by - 16 * k, 24 * k, 14 * k);
        ctx.fillStyle = CREAM; ctx.fillRect(cx - 8 * k, by - 22 * k + Math.sin(t * 8) * k, 16 * k, 7 * k);
        ctx.fillStyle = '#E86A5A'; ctx.fillRect(cx + 6 * k, by - 12 * k, 3 * k, 3 * k);
        break;
      }
      case 'spatie': {
        ctx.save();
        ctx.shadowColor = CREAM; ctx.shadowBlur = 10 + Math.sin(t * 4) * 5;
        ctx.fillStyle = CREAM;
        ctx.beginPath(); ctx.roundRect(cx - 13, by - 12 + Math.sin(t * 3) * 2, 26, 8, 3); ctx.fill();
        ctx.restore();
        break;
      }
      case 'clawd':
        creature(ctx, ch, cx - 5.5 * s, by - 8 * s, s, t, { flash, frame: Math.floor(t * 3) % 2 });
        break;
      case 'portaal': {
        const R = 13 * (s / 2);
        ctx.save(); ctx.translate(cx, by - R);
        for (let i = 4; i > 0; i--) {
          ctx.rotate(t * 0.5 + i);
          ctx.fillStyle = i % 2 ? '#0b0b0a' : `rgba(155,229,100,${0.25 + 0.1 * i})`;
          ctx.beginPath(); ctx.ellipse(0, 0, (R * i) / 4, (R * i) / 5, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        break;
      }
      default: {
        const naam = Pix.SPR[ch.sprite] ? ch.sprite : legs, m = Pix.SPR[naam];
        const zweef = ch.sprite === 'oog' ? Math.sin(t * 3) * s - 3 * s : 0;
        Pix.draw(ctx, naam, cx - (m[0].length / 2) * s, by - m.length * s + zweef, s, tint);
      }
    }
  }

  function wrap(ctx, text, maxW) {
    const out = [];
    for (const para of text.split(' / ')) {
      let line = '';
      for (const word of para.split(' ')) {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width > maxW && line) { out.push(line); line = word; } else line = test;
      }
      out.push(line);
    }
    return out;
  }

  function panel(ctx, x, y, w, h, border = ORANGE) {
    ctx.fillStyle = 'rgba(15,15,14,.94)';
    ctx.strokeStyle = border; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  }

  function bar(ctx, x, y, w, h, frac, color) {
    ctx.fillStyle = '#2a2825'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  }

  const game = {
    id: 'rpg', W, H, geluid: true, stemmen: true,
    cheats: { onsterfelijk: false, klap: false, rust: false }, // zie js/admin.js
    get valsgespeeld() { return !!(this.s && this.s.admin); },
    overTitle: 'Einde',
    overSprite: 'clawd',

    init(cfg) {
      this.cfg = cfg;
      this.data = null; this.err = false;
      fetch('data/rpg.json', { cache: 'no-store' })
        .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
        .then((d) => {
          this.data = d;
          for (const ch of Object.values(d.characters)) {
            if (ch.van) for (const [k, v] of Object.entries(d.characters[ch.van])) if (!(k in ch) && k[0] !== '_') ch[k] = v;
            if (ch.schouder) ch._schouder = d.characters[ch.schouder];
            if (!ch.img) continue;
            ch._px = {}; // gedeelde cache, ook voor kopieën van dit personage
            ch._img = new Image();
            ch._img.src = ch.img;
          }
          if (this.mode === 'loading') this.toTitle();
        })
        .catch(() => { this.err = true; });
      this.reset();
    },

    reset() {
      this.t = 0; this.over = false; this.hits = []; this.fx = Pix.fx();
      this.dialog = null; this.choice = null; this.battle = null; this.script = null;
      this.ending = null; this.endBonus = 0; this.banner = null; this.fade = 0; this.lockMove = false;
      this.boek = null; this.s = null; this.schud = 0; this.flits = null; this.kiesHoofdstuk = false;
      if (this.data) this.toTitle(); else this.mode = 'loading';
    },

    get score() {
      const S = this.s;
      return S ? S.level * 100 + S.gold + S.kills * 5 + (S.bonus || 0) + this.endBonus : 0;
    },

    char(id) {
      const ch = this.data.characters[id] || { name: id, color: ORANGE }, o = Pix.outfit;
      return id === 'clawd' && (o.kleur || o.accs.length) ? { ...ch, color: o.kleur || ch.color, accs: o.accs } : ch; // kleren uit de kleedkamer
    },
    // "vlag" · ["a", "b"] = allebei · "a|b" = minstens één
    flag(f) {
      if (!this.s) return false;
      if (Array.isArray(f)) return f.every((x) => this.flag(x));
      return f.split('|').some((x) => !!this.s.flags[x]);
    },
    cond(o) { return (!o.if || this.flag(o.if)) && (!o.ifNot || !this.flag(o.ifNot)); },

    // ---------- opslaan ----------
    loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; } },
    save() {
      // Nooit midden in een script opslaan: dan zou je na herladen halverwege het verhaal vastzitten.
      if (!this.s || this.script || this.mode === 'ending' || this.mode === 'interlude') return;
      Object.assign(this.s, { map: this.mapId, x: this.p.x, y: this.p.y });
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.s)); } catch { /* privémodus */ }
    },

    toTitle() { this.mode = 'title'; this.titleSel = 0; this.hasSave = !!this.loadSave(); },
    titleOpts() {
      if (this.kiesHoofdstuk) return [...this.data.hoofdstukken.map((h) => h.naam), '← Terug'];
      const plus = leesLS(PLUS_KEY);
      return [...(this.hasSave ? ['Doorgaan'] : []), 'Nieuw spel', ...(plus ? [`Nieuw spel+ (ronde ${plus.ronde + 1})`] : []), 'Kies hoofdstuk', 'Boek'];
    },

    freshState() {
      this.cheats = { onsterfelijk: false, klap: false, rust: false };
      const d = this.data, p = d.player;
      return {
        level: 1, xp: 0, hp: p.hp, maxHp: p.hp, atk: p.atk, def: p.def, focus: p.focus, maxFocus: p.focus, gold: p.gold,
        inv: {}, gear: {}, skills: ['refactor'], flags: {}, kills: 0, bonus: 0, ally: null, helper: null, firewall: 0, tel: {}, ronde: 1,
        respawn: { map: d.start.map, x: 12, y: 9 },
      };
    },

    // plus: opnieuw beginnen met je level, skills en spullen, tegen sterkere vijanden
    newGame(plus) {
      const d = this.data;
      this.s = this.freshState();
      if (plus) { Object.assign(this.s, plus, { ronde: plus.ronde + 1 }); this.s.hp = this.s.maxHp; this.s.focus = this.s.maxFocus; }
      this.mode = 'world';
      this.script = { steps: [], i: 0 }; // pas opslaan als de intro klaar is
      this.enterMap(d.start.map, d.start.x, d.start.y, true);
      this.run(d.scripts.intro);
    },

    // Wat je meeneemt naar Nieuw spel+
    bewaarPlus() {
      const { level, xp, maxHp, atk, def, maxFocus, gold, inv, gear, skills, ronde, admin } = this.s;
      zetLS(PLUS_KEY, { level, xp, maxHp, atk, def, maxFocus, gold, inv, gear, skills, ronde: ronde || 1, ...(admin ? { admin } : {}) });
    },

    // Prestaties en uitdagingen; tellen niet mee als het adminmenu is gebruikt
    meld(stat, sleutel) {
      const P = window.Profiel;
      if (!P || this.valsgespeeld) return;
      if (sleutel) P.eens(stat, sleutel); else P.tel(stat);
    },

    // Begin bij een later hoofdstuk, met een level en spullen die daarbij passen
    startHoofdstuk(h) {
      const d = this.data, S = this.s = this.freshState();
      for (let i = 1; i < h.level; i++) this.levelUp();
      Object.assign(S, { gold: h.gold, inv: { ...h.inv }, skills: h.skills.slice() });
      for (const id of h.gear || []) { const it = d.items[id]; S.gear[id] = true; S.atk += it.atk || 0; S.def += it.def || 0; }
      for (const f of h.flags) S.flags[f] = true;
      this.mode = 'world'; this.kiesHoofdstuk = false;
      this.script = { steps: [], i: 0 };
      this.enterMap(d.start.map, d.start.x, d.start.y, true);
      this.run(h.script);
    },

    // ---------- adminmenu (js/admin.js) ----------
    // Alle vlaggen die bij een springpunt horen: die van het punt zelf plus alles ervoor
    adminFlags(i) { return this.data.admin.slice(0, i + 1).flatMap((p) => p.erbij); },

    // Stats, spullen en cheats
    zetStats(cfg) {
      const S = this.s, p = this.data.player, n = cfg.level - 1;
      Object.assign(S, {
        admin: true, level: cfg.level, xp: 0, maxHp: p.hp + n * 8, atk: p.atk + n * 2, def: p.def + n, maxFocus: p.focus + n,
        gold: cfg.gold, firewall: cfg.firewall, skills: cfg.skills.slice(), inv: { ...cfg.inv }, gear: {},
      });
      for (const id of cfg.gear) { const it = this.data.items[id]; S.gear[id] = true; S.atk += it.atk || 0; S.def += it.def || 0; }
      S.hp = S.maxHp; S.focus = S.maxFocus;
      this.cheats = { ...cfg.cheats };
    },

    // Keuzes gelden alleen als je dat deel van het verhaal al voorbij bent. Wat niet in cfg staat, blijft zoals het was.
    zetKeuzes(cfg) {
      const S = this.s, f = S.flags, zet = (naam, aan) => { if (aan) f[naam] = true; else delete f[naam]; };
      if ('hallu' in cfg) {
        if (f.shard3) zet('friend', cfg.hallu === 'vriend');
        if (f.ch2) S.ally = f.friend ? 'hallu' : 'backup';
      }
      if ('ping' in cfg && f.ch2) zet('ping_done', cfg.ping || f.ping_klaar);
      if ('dennis' in cfg && (f.ch3 || f.dennis_af)) {
        zet('dennis_thee', cfg.dennis === 'thee'); zet('smoesboek', cfg.dennis === 'thee'); zet('dennis_freeze', cfg.dennis === 'freeze');
      }
      if ('tim' in cfg && f.tim_beslist) {
        const gered = cfg.tim === 'gered';
        zet('tim_gered', gered); zet('tim_kwijt', !gered);
        S.helper = gered ? 'timlarry' : null;
      }
      if ('losgeld' in cfg && f.scroll2) zet('losgeld', cfg.losgeld);
      if ('genezen' in cfg && f.besmet) {
        for (const g of this.data.besmetting.genezen) zet(g, cfg.genezen.includes(g));
        zet('alles_genezen', cfg.genezen.length === this.data.besmetting.genezen.length);
      }
      if ('firewall' in cfg && f.besmet) zet('scroll3', cfg.firewall >= 3);
    },

    springNaar(cfg) {
      const punt = this.data.admin[cfg.punt], ronde = (this.s && this.s.ronde) || 1;
      Snd.stil();
      Object.assign(this, { dialog: null, choice: null, battle: null, script: null, scene: null, boek: null, over: false, endBonus: 0, kiesHoofdstuk: false });
      this.s = this.freshState(); this.s.ronde = ronde;
      for (const f of this.adminFlags(cfg.punt)) this.s.flags[f] = true;
      this.zetStats(cfg); this.zetKeuzes(cfg);
      this.s.respawn = { map: punt.map, x: punt.x, y: punt.y };
      this.mode = 'world'; this.lockMove = true;
      if (punt.script) this.script = { steps: [], i: 0 }; // pas opslaan als het begin klaar is
      this.enterMap(punt.map, punt.x, punt.y, !!punt.script);
      if (punt.script) this.run([{ include: punt.script }]);
    },

    // Aanpassen tijdens het spelen: alleen wat in `wat` staat verandert, een lopend gevecht of gesprek gaat gewoon door
    pasAan(wat) {
      const S = this.s, b = this.battle;
      if (!S) return;
      S.admin = true;
      if ('level' in wat) {
        const n = wat.level - S.level;
        S.level += n; S.maxHp += n * 8; S.atk += n * 2; S.def += n; S.maxFocus += n; S.xp = 0;
      }
      if ('level' in wat || wat.heel) { S.hp = S.maxHp; S.focus = S.maxFocus; }
      for (const k of ['gold', 'firewall', 'skills']) if (k in wat) S[k] = wat[k];
      Object.assign(S.inv, wat.inv);
      Object.assign(this.cheats, wat.cheats);
      for (const [id, aan] of Object.entries(wat.gear || {})) {
        if (!!S.gear[id] === aan) continue;
        const it = this.data.items[id], n = aan ? 1 : -1;
        S.atk += n * (it.atk || 0); S.def += n * (it.def || 0);
        if (aan) S.gear[id] = true; else delete S.gear[id];
      }
      // het skill- of tasmenu kan net korter zijn geworden
      if (b && b.phase === 'menu' && (b.sub === 'skills' || b.sub === 'items')) { b.sub = null; b.sel = 0; }
      this.zetKeuzes(wat); this.save();
    },

    // Loop je vrij rond? Alleen dan kun je ergens heen, een vijand oproepen of opslaan zonder het verhaal te breken.
    vrij() { return !!this.s && this.mode === 'world' && !this.script && !this.dialog && !this.choice && !this.battle; },
    roepOp(id) {
      if (!this.vrij()) return;
      this.s.admin = true; this.boek = null; this.startBattle(id);
    },
    // Zoekt het dichtstbijzijnde vrije vakje bij x, y
    teleport(map, x, y) {
      if (!this.vrij()) return;
      const m = this.data.maps[map], bezet = (a, b) => this.data.npcs.some((n) => n.map === map && n.x === a && n.y === b && this.visible(n));
      let best = null, afst = Infinity;
      m.tiles.forEach((rij, b) => [...rij].forEach((c, a) => {
        const d = Math.hypot(a - x, b - y);
        if (d < afst && WALK.includes(c) && !bezet(a, b) && !(m.exits || []).some((e) => e.x === a && e.y === b)) { afst = d; best = [a, b]; }
      }));
      if (!best) return;
      this.s.admin = true; this.boek = null; this.lockMove = true;
      this.enterMap(map, best[0], best[1], true);
    },
    // Kopie van de voortgang voor de opslagplekken in het adminmenu
    kopie() { return this.vrij() ? JSON.parse(JSON.stringify({ ...this.s, map: this.mapId, x: this.p.x, y: this.p.y })) : null; },

    herstelSave(oud) {
      localStorage.setItem(SAVE_KEY, JSON.stringify(oud));
      this.cheats = { onsterfelijk: false, klap: false, rust: false };
      this.reset(); this.continueGame();
    },

    levelUp() {
      const S = this.s;
      S.level++; S.maxHp += 8; S.atk += 2; S.def += 1; S.maxFocus += 1;
      S.hp = S.maxHp; S.focus = S.maxFocus;
    },

    continueGame() {
      this.s = Object.assign({ gear: {}, bonus: 0, ally: null, helper: null, firewall: 0, tel: {}, ronde: 1 }, this.loadSave());
      if (!this.s.admin) this.cheats = { onsterfelijk: false, klap: false, rust: false };
      this.mode = 'world';
      this.enterMap(this.s.map, this.s.x, this.s.y, true);
    },

    // ---------- wereld ----------
    enterMap(id, x, y, silent) {
      this.mapId = id;
      this.map = this.data.maps[id];
      this.p = { x, y, px: x * T, py: y * T, moving: false, t: 0, dir: [0, 1] };
      this.follow = { px: x * T, py: y * T, tx: x * T, ty: y * T };
      this.follow2 = { ...this.follow };
      this.banner = { text: this.map.name + (this.besmet() ? ' (besmet)' : ''), t: 2.5 };
      this.fade = 1;
      const en = this.map.enter;
      if (!silent && en && !this.s.flags[en.once]) { this.s.flags[en.once] = true; this.run(en.script); }
      this.save();
    },

    // Tijdens hoofdstuk 3 en 4 zijn ook de oude kaarten besmet
    besmet() { const b = this.data.besmetting; return this.flag(b.if) && !b.niet.includes(this.mapId); },

    tile(x, y) { const row = this.map.tiles[y]; return row ? row[x] || '#' : '#'; },
    visible(n) { return (!n.hideIf || !this.flag(n.hideIf)) && (!n.showIf || this.flag(n.showIf)); },
    npcs() { return this.data.npcs.filter((n) => n.map === this.mapId && this.visible(n)); },
    npcAt(x, y) { return this.npcs().find((n) => n.x === x && n.y === y); },

    tryMove(dir) {
      const p = this.p;
      p.dir = dir;
      const nx = p.x + dir[0], ny = p.y + dir[1];
      const ex = (this.map.exits || []).find((e) => e.x === nx && e.y === ny);
      if (ex && ex.need && !this.flag(ex.need)) { this.run([{ say: '', text: ex.msg }]); return; }
      if (!WALK.includes(this.tile(nx, ny)) || this.npcAt(nx, ny)) return;
      this.follow2.tx = this.follow.tx; this.follow2.ty = this.follow.ty;
      this.follow.tx = p.x * T; this.follow.ty = p.y * T;
      Object.assign(p, { moving: true, t: 0, fx: p.x, fy: p.y, tx: nx, ty: ny });
    },

    arrive() {
      const p = this.p;
      const ex = (this.map.exits || []).find((e) => e.x === p.x && e.y === p.y);
      if (ex) { Snd.sfx('deur'); this.enterMap(ex.to, ex.tx, ex.ty); return; }
      const enc = this.map.encounters;
      const onEnc = enc && (enc.anyTile ? true : this.tile(p.x, p.y) === ',');
      if (onEnc && !this.cheats.rust && Math.random() < enc.rate) this.startBattle(pick(this.besmet() ? this.data.besmetting.enemies : enc.enemies));
    },

    interact(target) {
      const p = this.p;
      let n = target || this.npcAt(p.x + p.dir[0], p.y + p.dir[1]);
      if (!n) n = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => this.npcAt(p.x + dx, p.y + dy)).find(Boolean);
      if (!n) return this.praatMaatje();
      p.dir = [Math.sign(n.x - p.x), Math.sign(n.y - p.y)];
      this.run(n.script);
    },

    // Niemand in de buurt? Dan praat je met wie er met je meeloopt.
    praatMaatje() {
      const wie = [this.s.ally, this.s.helper].filter((id) => id && this.char(id).praat);
      if (!wie.length) return;
      this.praatBeurt = (this.praatBeurt || 0) + 1;
      const id = wie[this.praatBeurt % wie.length];
      const regels = this.char(id).praat.filter((l) => typeof l === 'string' || this.cond(l)).map((l) => l.text || l);
      if (regels.length) this.run([{ say: id, text: pick(regels) }]);
    },

    // ---------- scripts (verhaal) ----------
    run(steps, done) { this.script = { steps: steps.slice(), i: 0, done }; this.next(); },
    insert(steps) { if (this.script) this.script.steps.splice(this.script.i, 0, ...steps); },

    say(who, text) {
      this.dialog = { who, ch: who ? this.char(who) : null, text, shown: 0 };
      this.lockMove = true;
      this.stem(who, text);
    },
    // Elk personage krijgt een eigen stem; Larry miauwt gewoon.
    stemVan(who) {
      const ch = who ? this.char(who) : null;
      if (!ch) return this.data.verteller;
      if (ch.stem) return ch.stem;
      let h = 0;
      for (const c of who) h = (h * 31 + c.charCodeAt(0)) % 997;
      return { hoogte: 0.75 + (h % 11) / 10, tempo: 1.05 + (h % 4) / 20, nr: h % 3 };
    },
    stem(who, text) {
      const st = this.stemVan(who);
      if (st === 'miauw') { Snd.stil(); Snd.sfx(/^Pr/.test(text) ? 'spin' : 'miauw'); } else Snd.spreek(text, st);
    },

    shopOptions(list, wie) {
      const S = this.s, d = this.data;
      const options = list.map((id) => {
        const it = d.items[id];
        const owned = it.gear && S.gear[id];
        return { label: `${it.name}  ${owned ? '(heb je al)' : it.price + 'g'}  ${it.desc}`, then: [{ buy: id, wie }, { shop: list, wie }] };
      });
      options.push({ label: 'Klaar', then: [{ say: wie, text: wie === 'cache' ? 'Tot ziens! Ik vergeet je niet. Tot de volgende flush.' : 'Tot de volgende ronde. Ik ben altijd stipt.' }] });
      return options;
    },

    next() {
      const sc = this.script;
      if (!sc) return;
      const S = this.s, d = this.data;
      while (sc.i < sc.steps.length) {
        const st = sc.steps[sc.i++];
        if ('say' in st) return this.say(st.say, st.text);
        if (st.set) { S.flags[st.set] = true; continue; }
        if (st.if) { this.insert(this.flag(st.if) ? st.then || [] : st.else || []); continue; }
        if (st.betaal) {
          const kan = S.gold >= st.betaal;
          if (kan) { S.gold -= st.betaal; Snd.sfx('munt'); }
          this.insert((kan ? st.then : st.else) || []); continue;
        }
        if (st.gear) {
          const it = d.items[st.gear];
          if (S.gear[st.gear]) continue;
          S.gear[st.gear] = true; S.atk += it.atk || 0; S.def += it.def || 0; Snd.sfx('level');
          return this.say('', `✻ Je krijgt: ${it.name}! ${it.desc}.`);
        }
        if (st.opdracht) {
          S.flags['q_' + st.opdracht] = true; Snd.sfx('item');
          return this.say('', `✻ Nieuwe zijmissie: ${d.opdrachten.find((o) => o.id === st.opdracht).naam}. Druk op B om je boek te openen.`);
        }
        if (st.klaar) {
          S.flags[`q_${st.klaar}_klaar`] = true; S.bonus = (S.bonus || 0) + 200; Snd.sfx('win');
          this.meld('missies', st.klaar);
          return this.say('', `✻ Zijmissie voltooid: ${d.opdrachten.find((o) => o.id === st.klaar).naam}!`);
        }
        if (st.sfx) { Snd.sfx(st.sfx); continue; }
        if (st.schud) { this.schud = st.schud; continue; }
        if (st.flits) { this.flits = { kleur: st.flits, t: 0.6 }; continue; }
        if ('helper' in st) { S.helper = st.helper; continue; }
        if (st.firewall) {
          S.firewall = Math.max(S.firewall || 0, st.firewall);
          const k = d.firewall[st.firewall - 1];
          Snd.sfx('vuur'); this.flits = { kleur: VUUR, t: 0.6 };
          return this.say('', `✻ Firewall-techniek ${st.firewall}: ${k.name}! ${k.desc}`);
        }
        if (st.include) { this.insert(d.scripts[st.include]); continue; }
        if (st.heal) {
          S.hp = S.maxHp; S.focus = S.maxFocus; Snd.sfx('heel');
          if (st.checkpoint) S.respawn = { map: this.mapId, x: this.p.x, y: this.p.y };
          continue;
        }
        if (st.goto) {
          // "in": true draait ook het binnenkomst-script van de kaart (gebruik dit alleen als laatste stap)
          if (st.goto.in) { this.script = null; this.enterMap(st.goto.map, st.goto.x, st.goto.y); return; }
          this.enterMap(st.goto.map, st.goto.x, st.goto.y, true); continue;
        }
        if ('ally' in st) { S.ally = st.ally; continue; }
        if (st.bonus) { S.bonus = (S.bonus || 0) + st.bonus; continue; }
        if (st.give) {
          const n = st.n || 1;
          S.inv[st.give] = (S.inv[st.give] || 0) + n; Snd.sfx('item');
          return this.say('', `✻ Je krijgt ${n}× ${d.items[st.give].name}.`);
        }
        if (st.gold) { S.gold += st.gold; Snd.sfx('munt'); return this.say('', `✻ Je krijgt ${st.gold} gold.`); }
        if (st.learn) {
          if (!S.skills.includes(st.learn)) S.skills.push(st.learn);
          const k = d.skills[st.learn]; Snd.sfx('level');
          return this.say('', `✻ Je leert ${k.name}! ${k.desc} (kost ${k.cost} Focus)`);
        }
        if (st.battle) return this.startBattle(st.battle, st.ontsnap);
        if (st.choice) { Snd.spreek(st.choice, d.verteller); this.choice = { text: st.choice, options: st.options.filter((o) => this.cond(o)), sel: 0 }; return; }
        if (st.shop) { this.choice = { text: `Wat wil je kopen? Je hebt ${S.gold} gold.`, options: this.shopOptions(st.shop, st.wie || 'cache'), sel: 0 }; return; }
        if (st.buy) {
          const it = d.items[st.buy];
          if (it.gear && S.gear[st.buy]) return this.say(st.wie, 'Die heb je al! Ik onthoud dat soort dingen. Meestal.');
          if (S.gold < it.price) return this.say(st.wie, 'Hmm, daar heb je niet genoeg gold voor.');
          S.gold -= it.price; Snd.sfx('munt');
          if (it.gear) {
            S.gear[st.buy] = true;
            S.atk += it.atk || 0; S.def += it.def || 0;
            return this.say('', `✻ Je koopt ${it.name}. ${it.desc}!`);
          }
          S.inv[st.buy] = (S.inv[st.buy] || 0) + 1;
          return this.say('', `✻ Je koopt ${it.name}. Je hebt er nu ${S.inv[st.buy]}.`);
        }
        if (st.interlude) return this.startScene('interlude', d.interludes[st.interlude]);
        if (st.ending) return this.startScene('ending', d.endings[st.ending]);
      }
      const done = sc.done;
      this.script = null;
      this.save();
      if (done) done();
    },

    // ---------- gevechten ----------
    // ontsnap: het script gaat ook verder als je vlucht
    startBattle(id, ontsnap) {
      const base = this.data.enemies[id];
      const e = { ...(base.char ? this.char(base.char) : {}), ...base };
      // keuzes uit het verhaal maken een gevecht makkelijker of moeilijker
      const extra = [];
      for (const m of e.mods || []) {
        if (!this.cond(m)) continue;
        e.hp = Math.round(e.hp * (m.hp || 1)); e.atk = Math.round(e.atk * (m.atk || 1));
        if (m.text) extra.push(m.text);
      }
      const extraRonde = (this.s.ronde || 1) - 1;
      if (extraRonde > 0) { // Nieuw spel+: zwakke vijanden groeien het hardst, zodat ook het begin weer spannend is
        e.hp = Math.round(e.hp * 1.3 + 180 * extraRonde);
        e.atk = Math.round(e.atk * 1.1 + 30 * extraRonde * clamp(1 - e.atk / 90, 0.2, 1));
        e.def += 6 * extraRonde;
        if (e.xp) { e.xp = Math.round(e.xp * 1.5 + 60 * extraRonde); e.gold = Math.round(e.gold * 1.5); }
      }
      // smoezen om af te leiden: in willekeurige volgorde; met het Smoesjesboek valt er een foute weg
      let smoezen = (e.smoezen || []).map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      if (this.flag('smoesboek') && smoezen.length > 2) { const weg = smoezen.find((x) => !x.ok); smoezen = smoezen.filter((x) => x !== weg); }
      this.battle = {
        id, smoezen, ontsnap, vuur: 0, afgeleid: 0, steun: [], getroost: false, e: { ...e, hp: e.hp, maxHp: e.hp, atk: e.atk }, turn: 0, enraged: false,
        msgs: [], shown: 0, ran: false, after: null, phase: 'msg', sel: 0, sub: null,
        dispE: e.hp, dispP: this.s.hp, shakeE: 0, shakeP: 0, flashE: 0, flashP: 0, intro: 0.7,
      };
      this.mode = 'battle';
      this.lockMove = true;
      Snd.stil(); Snd.sfx(e.virus ? 'virus' : 'skill');
      const tip = [];
      if (e.virus && !this.s.flags.tip_virus) {
        this.s.flags.tip_virus = true;
        tip.push('Dit is een virus. Het is immuun: je aanvallen doen niets!', 'Kies Afleiden met een smoes die bij je tegenstander past. Kies daarna Vlucht, dan kom je altijd weg.');
      }
      this.bmsg([`${e.name} ${e.intro || 'duikt op!'}`, ...extra, ...tip], () => this.bmenu());
    },

    bmsg(msgs, after) { Object.assign(this.battle, { msgs: msgs.slice(), shown: 0, ran: false, after, phase: 'msg' }); },
    bmenu() { Object.assign(this.battle, { phase: 'menu', sub: null, sel: 0 }); },

    battleItems() { const S = this.s, d = this.data; return Object.keys(d.items).filter((id) => !d.items[id].gear && S.inv[id] > 0); },

    menuItems() {
      const b = this.battle, S = this.s, d = this.data;
      if (b.sub === 'skills') {
        const list = S.skills.map((id) => ({ kind: 'skill', id, label: `${d.skills[id].name} (${d.skills[id].cost})`, desc: d.skills[id].desc, off: S.focus < d.skills[id].cost }));
        return [...list, { kind: 'back', label: '← Terug' }];
      }
      if (b.sub === 'items') {
        const list = this.battleItems().map((id) => ({ kind: 'item', id, label: `${d.items[id].name} ×${S.inv[id]}`, desc: d.items[id].desc }));
        return [...list, { kind: 'back', label: '← Terug' }];
      }
      if (b.sub === 'smoezen') return [...b.smoezen.map((x) => ({ kind: 'smoes', smoes: x, label: x.tekst, desc: `Trapt ${b.e.name} hierin?` })), { kind: 'back', label: '← Terug' }];
      const immuun = this.immuun(), fw = d.firewall[(S.firewall || 0) - 1];
      const virusOpties = !b.e.virus ? [] : [
        { kind: 'afleiden', label: 'Afleiden', desc: b.afgeleid ? `${b.e.name} is al afgeleid. Vlucht nu, of sla toe!` : 'Verzin een passende smoes. Werkt hij? Dan lukt vluchten altijd.', off: !!b.afgeleid },
        { kind: 'firewall', label: fw ? `Firewall (${fw.cost})` : 'Firewall ???', desc: fw ? `${fw.name}: ${fw.desc}` : 'Deze oude techniek ken je nog niet.', off: !fw || S.focus < fw.cost },
      ];
      return [
        { kind: 'attack', label: 'Aanval', desc: immuun ? 'Ketst af op het virusschild. Laadt wel 1 Focus op.' : 'Gewone aanval. Laadt 1 Focus op.' },
        { kind: 'skills', label: 'Skills', desc: 'Speciale aanvallen die Focus kosten.' },
        { kind: 'items', label: 'Tas', desc: 'Koffie, taart en andere dingen.' },
        ...virusOpties,
        { kind: 'flee', label: 'Vlucht', desc: b.afgeleid ? 'Je tegenstander let niet op. Dit lukt zeker!' : b.e.virus ? 'Een virus laat je bijna nooit gaan. Leid hem eerst af.' : b.e.boss ? 'Dit gevecht kun je niet ontlopen.' : 'Misschien lukt het, misschien niet.' },
      ];
    },

    dmg(atk, def) { return Math.max(1, Math.round(atk * rnd(0.85, 1.15) - def / 2)); },

    immuun() { const b = this.battle; return !!b.e.virus && b.vuur <= 0 && !this.cheats.klap; },

    hitEnemy(d) {
      const b = this.battle;
      Snd.sfx('klap');
      if (this.cheats.klap) d = b.e.hp;
      b.e.hp = Math.max(0, b.e.hp - d); b.shakeE = 0.3; b.flashE = 0.3;
      this.fx.burst(560, 160, 16, b.e.color, 240);
    },
    hitPlayer(d) {
      const b = this.battle, S = this.s;
      Snd.sfx('au');
      if (!this.cheats.onsterfelijk) S.hp = Math.max(0, S.hp - d); b.shakeP = 0.3; b.flashP = 0.3;
      this.fx.burst(220, 285, 16, ORANGE, 240);
    },

    choose(item) {
      const b = this.battle, S = this.s, d = this.data;
      if (item.kind === 'back') { b.sub = null; b.sel = 0; return; }
      if (item.kind === 'skills') { b.sub = 'skills'; b.sel = 0; return; }
      if (item.kind === 'items') {
        if (!this.battleItems().length) return this.bmsg(['Je tas is leeg.'], () => this.bmenu());
        b.sub = 'items'; b.sel = 0; return;
      }
      if (item.kind === 'afleiden') {
        if (b.afgeleid) return this.bmsg([`${b.e.name} is al afgeleid! Vlucht nu, of sla toe.`], () => this.bmenu());
        b.sub = 'smoezen'; b.sel = 0; return;
      }
      if (item.kind === 'smoes') {
        const x = item.smoes;
        this.stem('clawd', x.tekst);
        return this.bmsg([`Clawd: '${x.tekst}'`, {
          text: x.reactie || (x.ok ? `${b.e.name} trapt erin!` : `${b.e.name} trapt er niet in.`),
          fn: () => { Snd.sfx(x.ok ? 'afleiden' : 'fout'); if (x.ok) b.afgeleid = 2; },
        }], () => this.allyTurn());
      }
      if (item.kind === 'firewall') {
        const fw = d.firewall[(S.firewall || 0) - 1];
        if (!fw) return this.bmsg(['Je kent nog geen firewall-techniek.'], () => this.bmenu());
        if (S.focus < fw.cost) return this.bmsg(['Niet genoeg Focus! Een gewone aanval laadt Focus op, ook als hij afketst.'], () => this.bmenu());
        if ((b.e.fwMin || 1) > S.firewall) return this.bmsg([`Het virus in ${b.e.name} is te sterk voor deze techniek. Je hebt een betere nodig.`], () => this.bmenu());
        S.focus -= fw.cost;
        return this.bmsg([{
          text: `Clawd gebruikt ${fw.name}! Een muur van vuur sluit ${b.e.name} in.`,
          fn: () => { b.vuur = fw.turns + 1; b.shakeE = 0.5; Snd.sfx('vuur'); this.fx.burst(560, 180, 40, VUUR, 320); },
        }, 'Het virusschild breekt! Nu kun je het virus eruit slaan.'], () => this.allyTurn());
      }
      if (item.kind === 'flee' && b.afgeleid) return this.ontkom();
      if (item.kind === 'flee' && b.e.virus) {
        if (Math.random() < 0.15) return this.ontkom();
        return this.bmsg([`Vluchten mislukt! ${b.e.name} let veel te goed op. Leid hem eerst af.`], () => this.enemyTurn());
      }
      if (item.kind === 'flee') {
        if (b.e.boss) return this.bmsg(['Je kunt niet vluchten! Dit is te belangrijk.'], () => this.bmenu());
        if (Math.random() < 0.6) return this.bmsg([{ text: 'Je glipt ongezien weg.', fn: () => Snd.sfx('vlucht') }], () => this.endBattle(false));
        return this.bmsg(['Vluchten mislukt!'], () => this.enemyTurn());
      }
      if (item.kind === 'attack') {
        S.focus = Math.min(S.maxFocus, S.focus + 1);
        if (this.immuun()) return this.bmsg([{ text: 'Clawd valt aan... en ketst af op het virusschild! 0 schade.', fn: () => { Snd.sfx('schild'); b.shakeP = 0.2; } }], () => this.afterPlayer());
        if (Math.random() < 0.05) return this.bmsg(['Clawd valt aan... en mist!'], () => this.afterPlayer());
        const crit = Math.random() < 0.1;
        const dm = Math.round(this.dmg(S.atk, b.e.def) * (crit ? 1.5 : 1));
        return this.bmsg([{ text: `Clawd valt aan! ${crit ? 'Kritiek! ' : ''}${dm} schade.`, fn: () => this.hitEnemy(dm) }], () => this.afterPlayer());
      }
      if (item.kind === 'skill') {
        const k = d.skills[item.id];
        if (S.focus < k.cost) return this.bmsg(['Niet genoeg Focus!'], () => this.bmenu());
        if (!k.heal && this.immuun()) return this.bmsg([{ text: `${b.e.name} is immuun. ${k.name} zou zonde van je Focus zijn.`, fn: () => Snd.sfx('schild') }], () => this.bmenu());
        S.focus -= k.cost;
        if (k.heal) {
          const amt = Math.min(S.maxHp - S.hp, Math.round(S.maxHp * k.heal));
          return this.bmsg([{ text: `Clawd gebruikt ${k.name}! +${amt} HP.`, fn: () => { S.hp += amt; Snd.sfx('heel'); this.fx.burst(220, 285, 20, '#7FB069', 180); } }], () => this.afterPlayer());
        }
        const dm = Math.round(this.dmg(S.atk, b.e.def) * k.power);
        return this.bmsg([{ text: `Clawd gebruikt ${k.name}! ${dm} schade.`, fn: () => this.hitEnemy(dm) }], () => this.afterPlayer());
      }
      if (item.kind === 'item') {
        const it = d.items[item.id];
        S.inv[item.id]--; Snd.sfx('heel');
        const parts = [];
        if (it.hp) { const a = Math.min(S.maxHp - S.hp, it.hp); S.hp += a; parts.push(`+${a} HP`); }
        if (it.focus) { const a = Math.min(S.maxFocus - S.focus, it.focus); S.focus += a; parts.push(`+${a} Focus`); }
        return this.bmsg([`Clawd neemt ${it.name}. ${parts.join(', ')}.`], () => this.allyTurn());
      }
    },

    afterPlayer() { if (this.battle.e.hp <= 0) this.winBattle(); else this.allyTurn(); },

    // Succesvol weggekomen van een virus: je leert er ook iets van
    ontkom() {
      const b = this.battle, S = this.s, msgs = [`Clawd sluipt weg terwijl ${b.e.name} niet oplet.`];
      const xp = b.e.boss ? 0 : Math.round(b.e.xp * 0.4);
      Snd.sfx('vlucht');
      if (xp) { S.xp += xp; msgs.push(`Slim ontsnapt! +${xp} XP`, ...this.checkLevel()); }
      this.bmsg(msgs, () => this.endBattle(false));
    },

    // Na je maatje: eerst de helper, dan iemand die je genezen hebt, dan pas de vijand
    naMaatje() { if (this.battle.e.hp <= 0) this.winBattle(); else this.helperTurn(); },

    // Tim en Larry: om de beurt afleiden of meppen
    helperTurn() {
      const S = this.s, b = this.battle, h = S.helper && this.char(S.helper).helpt;
      if (!h || b.turn % 2 === 0) return this.steunTurn();
      if (b.e.virus && !b.afgeleid && Math.random() < 0.35) {
        return this.bmsg([{ text: pick(h.afleiden), fn: () => { b.afgeleid = 2; Snd.sfx('afleiden'); } }], () => this.steunTurn());
      }
      if (this.immuun()) return this.steunTurn();
      const dm = Math.max(1, Math.round(S.atk * h.kracht * rnd(0.85, 1.15) - b.e.def / 4));
      this.bmsg([{ text: `${pick(h.meppen)} ${dm} schade.`, fn: () => this.hitEnemy(dm) }], () => (b.e.hp <= 0 ? this.winBattle() : this.steunTurn()));
    },

    // Iedereen die je genezen hebt, helpt één keer in het laatste gevecht (veld "steun")
    steunTurn() {
      const S = this.s, b = this.battle;
      const x = b.turn > 0 && (b.e.steun || []).find((y) => !b.steun.includes(y) && this.cond(y) && !(y.schade && this.immuun()));
      if (!x) return this.enemyTurn();
      b.steun.push(x);
      this.bmsg([{
        text: x.text, fn: () => {
          if (x.schade) this.hitEnemy(x.schade); else Snd.sfx('heel');
          if (x.hp) S.hp = Math.min(S.maxHp, S.hp + x.hp);
          if (x.focus) S.focus = Math.min(S.maxFocus, S.focus + x.focus);
          if (x.zwak) b.e.atk = Math.max(1, b.e.atk - x.zwak);
        },
      }], () => (b.e.hp <= 0 ? this.winBattle() : this.enemyTurn()));
    },

    // Je maatje (Hallu of Backup) doet ook iets
    allyTurn() {
      const S = this.s, b = this.battle;
      if (!S.ally) return this.naMaatje();
      const ch = this.char(S.ally);
      if (b.e.virus && ch.troost && !b.getroost && S.hp < S.maxHp * 0.45) {
        b.getroost = true;
        const a = Math.min(S.maxHp - S.hp, Math.round(S.maxHp * 0.2));
        return this.bmsg([{ text: `${ch.name}: ${pick(ch.troost)} +${a} HP, +3 Focus.`, fn: () => { S.hp += a; S.focus = Math.min(S.maxFocus, S.focus + 3); Snd.sfx('heel'); this.fx.burst(220, 285, 16, ORANGE, 160); } }], () => this.naMaatje());
      }
      if (ch.allyHeal && S.hp < S.maxHp * 0.5) {
        const a = Math.min(S.maxHp - S.hp, Math.round(S.maxHp * ch.allyHeal));
        return this.bmsg([{ text: `${ch.name}: ${pick(ch.allyHealLines)} +${a} HP.`, fn: () => { S.hp += a; Snd.sfx('heel'); this.fx.burst(220, 285, 16, ch.color, 160); } }], () => this.naMaatje());
      }
      // Alleen Hallu komt door het virusschild heen; een ander maatje geeft je Focus
      if (this.immuun() && !ch.virusVecht) {
        return this.bmsg([{ text: `${ch.name}: 'Ik kom er niet doorheen. Hier, concentreer je.' +1 Focus.`, fn: () => { S.focus = Math.min(S.maxFocus, S.focus + 1); } }], () => this.naMaatje());
      }
      const dm = Math.max(1, Math.round(S.atk * (ch.allyPower || 0.5) * rnd(0.85, 1.15) - b.e.def / 3));
      const regels = b.e.virus && ch.virusLines ? ch.virusLines : ch.allyLines;
      this.bmsg([{ text: `${ch.name}: ${pick(regels)} ${dm} schade.`, fn: () => this.hitEnemy(dm) }], () => this.naMaatje());
    },

    enemyTurn() {
      const b = this.battle, e = b.e, S = this.s, msgs = [];
      b.turn++;
      // de firewall brandt langzaam op
      const dooft = () => {
        if (b.vuur <= 0 || b.vuur > 90) return [];
        b.vuur--;
        return b.vuur ? [] : [{ text: `De firewall dooft. ${e.name} is weer immuun!`, fn: () => Snd.sfx('virus') }];
      };
      if (b.afgeleid === 2) {
        b.afgeleid = 1;
        return this.bmsg([`${e.name} is afgeleid en doet even niets.`, ...dooft()], () => this.bmenu());
      }
      b.afgeleid = 0;
      if (e.enrage && !b.enraged && e.hp <= e.maxHp / 2) {
        b.enraged = true;
        msgs.push({ text: e.enrage.text, fn: () => { e.atk += e.enrage.atk || 0; b.shakeE = 0.5; } });
      }
      const move = e.moves && b.turn % 3 === 0 ? e.moves[(b.turn / 3 - 1) % e.moves.length] : null;
      if (move) {
        if (move.type === 'big') {
          const dm = Math.round(this.dmg(e.atk, S.def) * move.value);
          msgs.push(move.text, { text: `Je krijgt ${dm} schade!`, fn: () => this.hitPlayer(dm) });
        } else {
          msgs.push({
            text: move.text, fn: () => {
              if (move.type === 'buff') e.atk += move.value;
              if (move.type === 'heal') e.hp = Math.min(e.maxHp, e.hp + move.value);
              if (move.type === 'drain') S.focus = Math.max(0, S.focus - move.value);
            },
          });
        }
      } else {
        for (let i = 0; i < (e.double ? 2 : 1); i++) {
          if (Math.random() < 0.08) { msgs.push({ text: `${e.name} valt aan... en mist!`, fn: () => Snd.sfx('mis') }); continue; }
          const dm = this.dmg(e.atk, S.def);
          msgs.push({ text: `${e.name} ${e.attack || 'valt aan!'} ${dm} schade.${i ? ' (Nog een keer!)' : ''}`, fn: () => this.hitPlayer(dm) });
        }
      }
      this.bmsg([...msgs, ...dooft()], () => (S.hp <= 0 ? this.loseBattle() : this.bmenu()));
    },

    checkLevel() {
      const S = this.s, msgs = [];
      while (S.xp >= S.level * 20) {
        S.xp -= S.level * 20; this.levelUp();
        msgs.push({ text: `✻ Level up! Clawd is nu level ${S.level}. HP en Focus hersteld.`, fn: () => Snd.sfx('level') });
      }
      return msgs;
    },

    // In het bestiarium schrijven en zijmissies bijwerken; geeft meldingen terug
    versla(id) {
      const e = this.data.enemies[id], S = this.s, msgs = [];
      if (!this.valsgespeeld) {
        const boek = leesLS(BOEK_KEY) || {};
        boek[id] = (boek[id] || 0) + 1; zetLS(BOEK_KEY, boek);
        this.meld('rpg_vijanden');
        if (e.boek) this.meld('boek', id);
        if (e.superbaas) this.meld('superbaas', id);
      }
      for (const o of this.data.opdrachten) {
        if (!o.doel || !S.flags['q_' + o.id] || S.flags[`q_${o.id}_af`] || o.doel.vijand !== id) continue;
        const n = S.tel[o.id] = (S.tel[o.id] || 0) + 1;
        if (n >= o.doel.n) S.flags[`q_${o.id}_af`] = true;
        msgs.push(`${o.naam}: ${n}/${o.doel.n}${n >= o.doel.n ? '. Ga terug naar ' + o.van + '!' : ''}`);
      }
      return msgs;
    },

    winBattle() {
      const e = this.battle.e, S = this.s;
      const msgs = [{ text: e.winText || (e.virus ? `${e.name} is opgeruimd. Virus verwijderd!` : `${e.name} is verslagen!`), fn: () => Snd.sfx('win') }];
      S.kills++;
      if (e.xp || e.gold) { S.xp += e.xp; S.gold += e.gold; msgs.push(`+${e.xp} XP  ·  +${e.gold} gold`); }
      msgs.push(...this.checkLevel(), ...this.versla(this.battle.id));
      if (!e.boss && Math.random() < 0.15) {
        const drop = e.drop || 'koffie';
        S.inv[drop] = (S.inv[drop] || 0) + 1;
        msgs.push(`${e.name} liet ${this.data.items[drop].name} vallen!`);
      }
      this.bmsg(msgs, () => this.endBattle(true));
    },

    loseBattle() {
      Snd.sfx('verlies');
      this.bmsg(['Clawd crasht... alles wordt zwart.'], () => {
        const S = this.s, r = S.respawn;
        this.battle = null; this.mode = 'world'; this.script = null;
        S.gold = Math.floor(S.gold / 2); S.hp = S.maxHp; S.focus = S.maxFocus;
        this.enterMap(r.map, r.x, r.y, true);
        this.run([{ say: '', text: 'Je wordt wakker op een bekende plek. Je bent de helft van je gold kwijt, maar je bent er nog.' }]);
      });
    },

    endBattle(won) {
      const verder = won || this.battle.ontsnap;
      this.battle = null; this.mode = 'world'; this.fade = 0.7;
      if (this.script && verder) this.next();
      else { this.script = null; this.save(); } // gevlucht: het gesprek kun je later opnieuw beginnen
    },

    // ---------- tussenschermen en einde ----------
    startScene(kind, scene) {
      const lines = scene.lines.filter((l) => typeof l === 'string' || this.cond(l)).map((l) => (typeof l === 'string' ? l : l.text));
      const cast = (scene.cast || []).filter((c) => typeof c === 'string' || this.cond(c)).map((c) => (typeof c === 'string' ? c : c.id));
      this.scene = { kind, muziek: scene.muziek, title: scene.title, lines, cast, i: 0, t: 0 };
      this.mode = kind;
      this.dialog = null;
      Snd.spreek(lines[0], this.data.verteller);
      if (kind === 'ending') {
        this.endBonus = scene.bonus || 0;
        this.meld('einden', Object.keys(this.data.endings).find((k) => this.data.endings[k] === scene));
        if ((this.s.ronde || 1) > 1) this.meld('plus');
        this.bewaarPlus();
        this.script = null;
        try { localStorage.removeItem(SAVE_KEY); } catch { /* ok */ }
      }
    },

    // ---------- update ----------
    update(dt, inp) {
      this.t += dt;
      this.fx.update(dt);
      this.fade = Math.max(0, this.fade - dt * 2);
      if (this.banner) this.banner.t -= dt;
      this.schud = Math.max(0, this.schud - dt);
      if (this.flits && (this.flits.t -= dt) <= 0) this.flits = null;
      if (this.mode === 'loading' || this.over) return;
      Snd.muziek(this.track());

      const press = inp.presses.some((c) => ACTION_KEYS.includes(c));
      const back = inp.presses.some((c) => BACK_KEYS.includes(c));
      const nav = inp.presses.map((c) => DIRS[c]).find(Boolean) || null;
      let clicked = null;
      for (const c of inp.clicks) {
        clicked = this.hits.find((b) => c.x >= b.x && c.x <= b.x + b.w && c.y >= b.y && c.y <= b.y + b.h) || null;
        if (clicked) break;
      }
      const tapped = inp.clicks.length > 0;
      const toetsB = inp.presses.includes('KeyB');
      if (this.boek) return this.updBoek(nav, back || toetsB, clicked);
      if ((toetsB || (clicked && clicked.boek)) && (this.mode === 'title' || this.vrij())) return this.openBoek();

      if (this.mode === 'title') return this.updTitle(press, nav, clicked);
      if (this.mode === 'ending' || this.mode === 'interlude') return this.updScene(dt, press || tapped);
      if (this.choice) return this.updChoice(press, nav, clicked);
      if (this.dialog) return this.updDialog(dt, press || tapped);
      if (this.mode === 'battle') return this.updBattle(dt, press || (tapped && this.battle.phase === 'msg'), back, nav, clicked);
      this.updWorld(dt, inp, press);
    },

    track() {
      if (this.mode === 'title') return 'titel';
      if (this.mode === 'battle') { const e = this.battle.e; return e.virus ? 'virus' : e.boss ? 'baas' : 'gevecht'; }
      if (this.mode === 'ending') return 'einde';
      if (this.mode === 'interlude') return this.scene.muziek || 'titel';
      return this.besmet() ? 'besmet' : THEMES[this.map.theme].muziek;
    },

    updTitle(press, nav, clicked) {
      const opts = this.titleOpts();
      if (nav) Snd.sfx('kies');
      if (nav) this.titleSel = (this.titleSel + nav[1] + opts.length) % opts.length;
      if (clicked && clicked.title != null) { this.titleSel = clicked.title; press = true; }
      if (!press) return;
      Snd.sfx('ok');
      if (this.kiesHoofdstuk) {
        const h = this.data.hoofdstukken[this.titleSel];
        if (h) return this.startHoofdstuk(h);
        this.kiesHoofdstuk = false; this.titleSel = 0; return;
      }
      const keuze = opts[this.titleSel];
      if (keuze === 'Doorgaan') this.continueGame();
      else if (keuze === 'Nieuw spel') this.newGame();
      else if (keuze.startsWith('Nieuw spel+')) this.newGame(leesLS(PLUS_KEY));
      else if (keuze === 'Boek') this.openBoek();
      else { this.kiesHoofdstuk = true; this.titleSel = 0; }
    },

    // ---------- boek: zijmissies en bestiarium ----------
    openBoek() {
      const missies = this.mode !== 'title';
      this.boek = { tab: missies ? 'missies' : 'vijanden', sel: 0, gezien: leesLS(BOEK_KEY) || {} };
      Snd.sfx('ok');
    },
    boekLijst() {
      if (this.boek.tab === 'missies') return this.data.opdrachten.map((o) => ({ ...o, bekend: this.flag('q_' + o.id) || this.flag(`q_${o.id}_klaar`) }));
      return Object.entries(this.data.enemies).filter(([, e]) => e.boek).sort(([, a], [, b]) => !!a.superbaas - !!b.superbaas).map(([id, e]) => ({ id, e, naam: e.name, n: this.boek.gezien[id] || 0, bekend: !!this.boek.gezien[id] }));
    },
    updBoek(nav, dicht, clicked) {
      const b = this.boek, n = this.boekLijst().length;
      if (dicht || (clicked && clicked.dicht)) { this.boek = null; this.lockMove = true; Snd.sfx('kies'); return; }
      const wissel = (tab) => { if (tab !== b.tab) { b.tab = tab; b.sel = 0; } };
      if (nav) Snd.sfx('kies');
      if (nav && nav[0]) wissel(b.tab === 'missies' ? 'vijanden' : 'missies');
      else if (nav) b.sel = (b.sel + nav[1] + n) % n;
      if (clicked && clicked.tab) wissel(clicked.tab);
      if (clicked && clicked.rij != null) b.sel = clicked.rij;
    },

    drawBoek(ctx) {
      this.hits = [];
      const b = this.boek, lijst = this.boekLijst(), cur = lijst[b.sel];
      ctx.fillStyle = 'rgba(11,11,10,.9)'; ctx.fillRect(0, 0, W, H);
      panel(ctx, 24, 20, W - 48, H - 40);
      [['missies', 'Zijmissies'], ['vijanden', 'Bestiarium']].forEach(([tab, naam], i) => {
        const x = 44 + i * 150;
        ctx.font = `600 21px ${SERIF}`; ctx.fillStyle = b.tab === tab ? ORANGE : MUTED; ctx.fillText(naam, x, 54);
        if (b.tab === tab) ctx.fillRect(x, 62, ctx.measureText(naam).width, 2);
        this.hits.push({ x, y: 30, w: 130, h: 36, tab });
      });
      ctx.font = `500 12px ${MONO}`; ctx.fillStyle = MUTED; ctx.textAlign = 'right';
      ctx.fillText('↑↓ bladeren · ←→ wisselen · B = dicht  ✕', W - 44, 52); ctx.textAlign = 'left';
      this.hits.push({ x: W - 130, y: 30, w: 100, h: 34, dicht: true });

      // lijst, met een stukje tegelijk in beeld
      const rijen = 12, van = clamp(b.sel - 5, 0, Math.max(0, lijst.length - rijen));
      lijst.slice(van, van + rijen).forEach((x, i) => {
        const nr = van + i, y = 78 + i * 26, aan = nr === b.sel;
        if (aan) { ctx.fillStyle = 'rgba(217,119,87,.18)'; ctx.fillRect(40, y, 290, 25); }
        ctx.font = `${aan ? 700 : 400} 13px ${MONO}`; ctx.fillStyle = aan ? ORANGE : x.bekend ? CREAM : '#5a5650';
        ctx.fillText(x.bekend ? x.naam : '???', 50, y + 17);
        ctx.textAlign = 'right'; ctx.fillStyle = MUTED; ctx.font = `500 11px ${MONO}`;
        ctx.fillText(b.tab === 'vijanden' ? (x.n ? `${x.n}×` : '') : this.flag(`q_${x.id}_klaar`) ? 'klaar ✻' : x.bekend ? 'bezig' : '', 322, y + 17); ctx.textAlign = 'left';
        this.hits.push({ x: 40, y, w: 290, h: 25, rij: nr });
      });
      ctx.font = `500 11px ${MONO}`; ctx.fillStyle = MUTED;
      ctx.fillText(`${lijst.filter((x) => (b.tab === 'vijanden' ? x.bekend : this.flag(`q_${x.id}_klaar`))).length} van ${lijst.length}${b.tab === 'vijanden' && this.valsgespeeld ? ' · adminmenu telt niet mee' : ''}`, 50, H - 32);

      ctx.fillStyle = '#2a2825'; ctx.fillRect(344, 78, 1, 320);
      const tekst = (t, y, font, kleur, lh = 22) => { ctx.font = font; ctx.fillStyle = kleur; const r = wrap(ctx, t, 400); r.forEach((l, i) => ctx.fillText(l, 366, y + i * lh)); return y + r.length * lh; };
      const kop = `600 24px ${SERIF}`, gewoon = `400 14px ${MONO}`;
      if (b.tab === 'missies') {
        const klaar = this.flag(`q_${cur.id}_klaar`);
        let y = tekst(cur.bekend ? cur.naam : 'Nog te ontdekken', 108, kop, cur.bekend ? ORANGE : MUTED) + 12;
        y = tekst(cur.bekend ? cur.tekst : cur.hint, y, gewoon, CREAM) + 14;
        if (!cur.bekend) return;
        const af = this.flag(`q_${cur.id}_af`);
        const st = klaar ? '✻ Voltooid' : af ? `Ga terug naar ${cur.van}` : cur.doel ? `${(this.s && this.s.tel[cur.id]) || 0} van de ${cur.doel.n}` : 'Nog bezig';
        tekst(st, y, `700 14px ${MONO}`, klaar ? '#7FB069' : ORANGE);
        return;
      }
      const base = cur.e, ch = { ...(base.char ? this.char(base.char) : {}), ...base };
      const schim = cur.bekend ? ch : { ...ch, color: '#2a2825', eye: '#151513', img: null, acc: null, virus: false, _schouder: null };
      ctx.save(); ctx.beginPath(); ctx.rect(346, 74, 420, 160); ctx.clip();
      special(ctx, schim, 560, 226, ch.sprite === 'stack' || ch.sprite === 'lock' ? 6 : ch.img ? 9 : 10, this.t, false);
      ctx.restore();
      let y = tekst(cur.bekend ? cur.naam : '???', 264, kop, cur.bekend ? ORANGE : MUTED, 26) + 2;
      if (!cur.bekend) return tekst('Deze vijand heb je nog niet verslagen.', y + 4, gewoon, MUTED);
      y = tekst(`HP ${base.hp} · aanval ${base.atk} · verdediging ${base.def}${base.boss ? ' · baas' : ''}${base.virus ? ' · virus' : ''}`, y, `500 12px ${MONO}`, MUTED) + 4;
      tekst(base.boek, y, gewoon, CREAM);
    },

    updScene(dt, adv) {
      const sc = this.scene;
      sc.t += dt;
      if (!adv || sc.t < 0.5) return;
      sc.i++; sc.t = 0;
      if (sc.i < sc.lines.length) return Snd.spreek(sc.lines[sc.i], this.data.verteller);
      Snd.stil();
      sc.i = sc.lines.length - 1;
      if (sc.kind === 'ending') { this.over = true; return; }
      this.mode = 'world'; this.scene = null; this.fade = 1;
      this.next();
    },

    updChoice(press, nav, clicked) {
      const c = this.choice;
      if (nav) Snd.sfx('kies');
      if (nav) c.sel = (c.sel + (nav[1] || nav[0]) + c.options.length) % c.options.length;
      if (clicked && clicked.choice != null) { c.sel = clicked.choice; press = true; }
      if (!press) return;
      const o = c.options[c.sel];
      Snd.stil(); Snd.sfx('ok');
      this.choice = null;
      this.insert(o.then || []);
      this.next();
    },

    updDialog(dt, adv) {
      const d = this.dialog;
      const voor = Math.floor(d.shown / 4);
      d.shown = Math.min(d.text.length, d.shown + dt * 60);
      if (d.who && Math.floor(d.shown / 4) > voor) { const st = this.stemVan(d.who); if (st !== 'miauw') Snd.piep(st); }
      if (!adv) return;
      if (d.shown < d.text.length) d.shown = d.text.length;
      else { Snd.stil(); this.dialog = null; this.next(); }
    },

    updBattle(dt, press, back, nav, clicked) {
      const b = this.battle, S = this.s;
      b.intro = Math.max(0, b.intro - dt);
      S.hp = Math.min(S.hp, S.maxHp); // het adminmenu kan tussendoor geheeld hebben
      for (const k of ['shakeE', 'shakeP', 'flashE', 'flashP']) b[k] = Math.max(0, b[k] - dt);
      b.dispE += (b.e.hp - b.dispE) * Math.min(1, dt * 8);
      b.dispP += (S.hp - b.dispP) * Math.min(1, dt * 8);
      if (b.intro > 0) return;

      if (b.phase === 'msg') {
        const m = b.msgs[0];
        if (!m) { b.phase = 'wait'; const a = b.after; b.after = null; if (a) a(); return; }
        if (!b.ran) { b.ran = true; if (m.fn) m.fn(); }
        const text = m.text || m;
        b.shown += dt * 60;
        if (press) {
          if (b.shown < text.length) b.shown = text.length;
          else { b.msgs.shift(); b.shown = 0; b.ran = false; }
        }
        return;
      }
      if (b.phase !== 'menu') return;

      const items = this.menuItems();
      if (back && b.sub) { b.sub = null; b.sel = 0; return; }
      if (nav) Snd.sfx('kies');
      if (nav && b.sub === 'smoezen') b.sel = (b.sel + (nav[1] || nav[0]) + items.length) % items.length;
      else if (nav) {
        let col = b.sel % 2, row = Math.floor(b.sel / 2);
        const rows = Math.ceil(items.length / 2);
        col = (col + nav[0] + 2) % 2; row = (row + nav[1] + rows) % rows;
        b.sel = Math.min(items.length - 1, row * 2 + col);
      }
      if (clicked && clicked.menu != null) { b.sel = clicked.menu; press = true; }
      if (press && items[b.sel]) { Snd.sfx('ok'); this.choose(items[b.sel]); }
    },

    updWorld(dt, inp, press) {
      const p = this.p;
      for (const f of [this.follow, this.follow2]) {
        f.px += (f.tx - f.px) * Math.min(1, dt * 9);
        f.py += (f.ty - f.py) * Math.min(1, dt * 9);
      }
      if (p.moving) {
        p.t += dt / 0.14;
        if (p.t >= 1) {
          p.moving = false; p.x = p.tx; p.y = p.ty; p.px = p.x * T; p.py = p.y * T;
          this.arrive();
        } else {
          p.px = (p.fx + (p.tx - p.fx) * p.t) * T;
          p.py = (p.fy + (p.ty - p.fy) * p.t) * T;
        }
        return;
      }
      if (press) return this.interact();
      for (const c of inp.clicks) {
        const n = this.npcAt(Math.floor(c.x / T), Math.floor(c.y / T));
        if (n && Math.abs(n.x - p.x) + Math.abs(n.y - p.y) === 1) return this.interact(n);
      }

      let dir = null;
      for (const code in DIRS) if (inp.keys.has(code)) { dir = DIRS[code]; break; }
      if (!dir && inp.pointerHeld && inp.pointerX != null) {
        const dx = inp.pointerX - (p.px + T / 2), dy = inp.pointerY - (p.py + T / 2);
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) dir = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
      }
      if (this.lockMove) { if (!dir) this.lockMove = false; return; }
      if (dir) this.tryMove(dir);
    },

    // ---------- tekenen ----------
    draw(ctx) {
      this.hits = [];
      ctx.fillStyle = '#0f0f0e';
      ctx.fillRect(0, 0, W, H);
      ctx.textBaseline = 'alphabetic';

      if (this.mode === 'loading') {
        ctx.font = `500 15px ${MONO}`;
        ctx.fillStyle = this.err ? ORANGE : MUTED;
        ctx.textAlign = 'center';
        ctx.fillText(this.err ? 'Kon data/rpg.json niet laden. Start de site met server.js (start.bat).' : 'Laden…', W / 2, H / 2);
        ctx.textAlign = 'left';
        return;
      }
      if (this.mode === 'title') { this.drawTitle(ctx); if (this.boek) this.drawBoek(ctx); return; }
      if (this.mode === 'ending' || this.mode === 'interlude') return this.drawScene(ctx);

      ctx.save();
      if (this.schud > 0) ctx.translate(rnd(-5, 5), rnd(-5, 5));
      if (this.mode === 'battle') this.drawBattle(ctx);
      else this.drawWorld(ctx);
      ctx.restore();
      if (this.flits) { ctx.globalAlpha = clamp(this.flits.t, 0, 0.6); ctx.fillStyle = this.flits.kleur; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      if (this.choice) this.drawChoice(ctx);
      else if (this.dialog) this.drawDialog(ctx);
      if (this.boek) this.drawBoek(ctx);

      if (this.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, this.fade)})`; ctx.fillRect(0, 0, W, H); }
    },

    drawTile(ctx, c, x, y, th) {
      const X = x * T, Y = y * T;
      const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      ctx.fillStyle = th.floor; ctx.fillRect(X, Y, T, T);
      switch (c) {
        case '.':
          if (h % 4 === 0) { ctx.fillStyle = th.dot; ctx.fillRect(X + (h % 20) + 6, Y + ((h >> 5) % 20) + 6, 2, 2); }
          break;
        case 'f':
          ctx.fillStyle = th.grass; ctx.fillRect(X + 9, Y + 14, 2, 6); ctx.fillRect(X + 21, Y + 22, 2, 6);
          ctx.fillStyle = ORANGE; ctx.fillRect(X + 7, Y + 10, 6, 5);
          ctx.fillStyle = CREAM; ctx.fillRect(X + 19, Y + 18, 6, 5);
          break;
        case ',': {
          ctx.fillStyle = th.grass;
          const sway = Math.round(Math.sin(this.t * 2 + x * 0.7 + y) * 1.2);
          for (const [gx, gy] of [[4, 8], [15, 3], [24, 12], [8, 19], [19, 21]]) {
            ctx.fillRect(X + gx + sway, Y + gy, 2, 9);
            ctx.fillRect(X + gx - 2 + sway, Y + gy + 3, 2, 6);
            ctx.fillRect(X + gx + 2 + sway, Y + gy + 2, 2, 7);
          }
          break;
        }
        case '=':
          ctx.fillStyle = th.path; ctx.fillRect(X, Y, T, T);
          if (this.map.theme === 'kust') { ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) ctx.fillRect(X, Y + i * 8 + 7, T, 1); }
          else if (h % 3 === 0) { ctx.fillStyle = 'rgba(236,233,225,.07)'; ctx.fillRect(X + (h % 22) + 4, Y + ((h >> 4) % 22) + 4, 3, 2); }
          break;
        case 'r':
          ctx.fillStyle = '#5a1f1f'; ctx.fillRect(X, Y, T, T);
          ctx.fillStyle = 'rgba(242,209,107,.35)';
          if (this.tile(x, y - 1) !== 'r') ctx.fillRect(X, Y + 2, T, 2);
          if (this.tile(x, y + 1) !== 'r') ctx.fillRect(X, Y + T - 4, T, 2);
          if (this.tile(x - 1, y) !== 'r') ctx.fillRect(X + 2, Y, 2, T);
          if (this.tile(x + 1, y) !== 'r') ctx.fillRect(X + T - 4, Y, 2, T);
          break;
        case '~':
          ctx.fillStyle = th.water; ctx.fillRect(X, Y, T, T);
          ctx.fillStyle = th.waterHi;
          ctx.fillRect(X + ((this.t * 10 + y * 9 + x * 5) % 24), Y + 9 + (x % 2) * 10, 8, 2);
          break;
        case '#':
          if (th.wallType === 'rock') {
            ctx.fillStyle = th.wall; ctx.fillRect(X + 1, Y + 1, T - 2, T - 2);
            ctx.fillStyle = th.wallHi; ctx.fillRect(X + 4, Y + 4, T - 14, 6); ctx.fillRect(X + 18, Y + 16, 8, 4);
          } else if (th.wallType === 'pillar') {
            ctx.fillStyle = th.wall; ctx.fillRect(X + 5, Y + 2, T - 10, T - 4);
            ctx.fillStyle = th.wallHi; ctx.fillRect(X + 3, Y + 2, T - 6, 5); ctx.fillRect(X + 3, Y + T - 7, T - 6, 5);
          } else if (th.wallType === 'panel') {
            ctx.fillStyle = th.wall; ctx.fillRect(X, Y, T, T);
            ctx.fillStyle = th.wallHi; ctx.fillRect(X, Y, T, 3);
            ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(X + T / 2, Y + 3, 1, T - 3);
          } else {
            ctx.fillStyle = '#3a2a1e'; ctx.fillRect(X + 13, Y + 20, 6, 11);
            ctx.fillStyle = th.wall; ctx.fillRect(X + 3, Y + 6, T - 6, 16); ctx.fillRect(X + 7, Y + 1, T - 14, 24);
            ctx.fillStyle = th.wallHi; ctx.fillRect(X + 8, Y + 5, 8, 6);
          }
          break;
        case 'g': // geheime doorgang: een muur met een barst die zachtjes gloeit
          this.drawTile(ctx, '#', x, y, th);
          ctx.fillStyle = `rgba(217,119,87,${0.25 + Math.sin(this.t * 2) * 0.15})`;
          ctx.fillRect(X + 8, Y + 8, 2, 8); ctx.fillRect(X + 10, Y + 15, 2, 7); ctx.fillRect(X + 8, Y + 21, 2, 6);
          break;
        case 'W': { // de letterlijke Firewall: bakstenen met vlammen erop
          ctx.fillStyle = '#5a2413'; ctx.fillRect(X, Y, T, T);
          ctx.fillStyle = '#8a3a1c';
          for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) ctx.fillRect(X + k * 16 + (r % 2) * 4 + 1, Y + r * 8 + 1, 11, 6);
          ctx.fillStyle = `rgba(242,160,61,${0.1 + Math.sin(this.t * 3 + x * 0.8 + y) * 0.07})`; ctx.fillRect(X, Y, T, T);
          if (this.tile(x, y - 1) !== 'W') for (let i = 0; i < 4; i++) {
            const vh = 14 + Math.sin(this.t * 7 + x * 2 + i * 1.9) * 7;
            ctx.fillStyle = '#E8743B'; ctx.fillRect(X + i * 8, Y - vh + 6, 7, vh);
            ctx.fillStyle = '#F2D16B'; ctx.fillRect(X + i * 8 + 2, Y - vh / 2 + 6, 3, vh / 2);
          }
          break;
        }
        case 'd':
          ctx.fillStyle = '#4a3324'; ctx.fillRect(X + 2, Y + 12, T - 4, 14);
          ctx.fillStyle = '#2a1d14'; ctx.fillRect(X + 4, Y + 26, 3, 5); ctx.fillRect(X + T - 7, Y + 26, 3, 5);
          ctx.fillStyle = '#1e1d1a'; ctx.fillRect(X + 9, Y + 2, 14, 11);
          ctx.fillStyle = (h + Math.floor(this.t)) % 5 ? 'rgba(217,119,87,.7)' : 'rgba(127,167,232,.7)'; ctx.fillRect(X + 11, Y + 4, 10, 7);
          break;
        case 'c':
          ctx.fillStyle = '#23252b'; ctx.fillRect(X + 3, Y + 1, T - 6, T - 2);
          for (let i = 0; i < 4; i++) {
            ctx.fillStyle = '#30333a'; ctx.fillRect(X + 5, Y + 3 + i * 7, T - 10, 5);
            ctx.fillStyle = (h >> i) % 2 && Math.floor(this.t * 3 + i + x) % 3 ? '#7FB069' : ORANGE;
            ctx.fillRect(X + T - 10, Y + 5 + i * 7, 2, 2);
          }
          break;
        case 'p':
          ctx.fillStyle = '#6b3d2c'; ctx.fillRect(X + 10, Y + 20, 12, 10);
          ctx.fillStyle = '#4a7d43'; ctx.fillRect(X + 8, Y + 8, 6, 12); ctx.fillRect(X + 18, Y + 6, 6, 14); ctx.fillRect(X + 13, Y + 3, 6, 17);
          break;
        case 'H': case 'D': {
          ctx.fillStyle = '#4a2f24'; ctx.fillRect(X, Y, T, T);
          ctx.fillStyle = '#3a241b';
          for (let r = 0; r < 4; r++) ctx.fillRect(X, Y + r * 8 + 7, T, 1);
          const above = this.tile(x, y - 1);
          if (above !== 'H' && above !== 'D') { ctx.fillStyle = '#a65a40'; ctx.fillRect(X, Y, T, 10); ctx.fillStyle = ORANGE; ctx.fillRect(X, Y, T, 3); }
          if (c === 'D') {
            ctx.fillStyle = '#1a1210'; ctx.fillRect(X + 8, Y + 8, 16, 24);
            ctx.fillStyle = ORANGE; ctx.fillRect(X + 19, Y + 20, 3, 3);
          } else if (h % 3 === 0 && above !== 'H' && above !== 'D') {
            ctx.fillStyle = 'rgba(242,209,107,.55)'; ctx.fillRect(X + 11, Y + 15, 10, 8);
          }
          break;
        }
        case '*': {
          ctx.fillStyle = '#2a2825'; ctx.fillRect(X + 6, Y + 20, 20, 11);
          ctx.fillStyle = '#3a3733'; ctx.fillRect(X + 4, Y + 18, 24, 4);
          const fl = this.s.flags, dorp = this.map.theme === 'dorp';
          const n = !dorp || fl.ch3 ? 3 : fl.ch2 ? 0 : (fl.shard1 ? 1 : 0) + (fl.shard2 ? 1 : 0) + (fl.shard3 ? 1 : 0);
          if (dorp && fl.ch4) break; // hier zit nu het portaal
          if (dorp && fl.ch2 && !fl.ch3) break; // gestolen door Larry
          const color = this.map.theme === 'ruine' ? '#C94FD6' : fl.besmet ? VIRUS : ORANGE;
          ctx.save();
          ctx.shadowColor = color; ctx.shadowBlur = 6 + n * 6 + Math.sin(this.t * 3) * 3;
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.45 + n * 0.18;
          ctx.beginPath();
          ctx.moveTo(X + 16, Y - 2); ctx.lineTo(X + 24, Y + 9); ctx.lineTo(X + 16, Y + 18); ctx.lineTo(X + 8, Y + 9);
          ctx.closePath(); ctx.fill();
          ctx.restore();
          break;
        }
      }
    },

    drawActor(ctx, ch, pxX, pxY, frame, extra = {}) {
      const cx = pxX + T / 2, by = pxY + T - 3;
      if (ch.sprite === 'none') return;
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath(); ctx.ellipse(cx, by + 1, 13, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      if (ch.sprite) return special(ctx, { ...ch, opened: extra.opened }, cx, by, 2 * (ch.scale || 1), this.t, false);
      const s = 3 * (ch.scale || 1);
      creature(ctx, ch, cx - 5.5 * s, by - 8 * s, s, this.t, { frame, blink: extra.blink });
    },

    drawWorld(ctx) {
      const th = THEMES[this.map.theme];
      for (let y = 0; y < this.map.tiles.length; y++) for (let x = 0; x < this.map.tiles[y].length; x++) this.drawTile(ctx, this.map.tiles[y][x], x, y, th);

      const p = this.p, f = this.follow;
      const actors = this.npcs().map((n, i) => ({
        y: n.y * T, draw: () => this.drawActor(ctx, this.char(n.char), n.x * T, n.y * T + Math.round(Math.sin(this.t * 2 + i) * 1),
          Math.floor(this.t * 2 + i) % 2, { opened: n.open && this.s.flags[n.open], blink: (this.t + i * 0.7) % 3.5 < 0.12 }),
      }));
      if (this.s.ally) {
        const moving = Math.abs(f.tx - f.px) + Math.abs(f.ty - f.py) > 1;
        actors.push({ y: f.py - 1, draw: () => this.drawActor(ctx, this.char(this.s.ally), f.px, f.py, moving ? Math.floor(this.t * 10) % 2 : 0, { blink: (this.t + 1.3) % 3.6 < 0.12 }) });
      }
      if (this.s.helper) {
        const g = this.follow2, moving = Math.abs(g.tx - g.px) + Math.abs(g.ty - g.py) > 1;
        actors.push({ y: g.py - 2, draw: () => this.drawActor(ctx, this.char(this.s.helper), g.px, g.py, moving ? Math.floor(this.t * 10) % 2 : 0) });
      }
      actors.push({ y: p.py, draw: () => this.drawActor(ctx, this.char('clawd'), p.px, p.py, p.moving ? Math.floor(this.t * 10) % 2 : 0, { blink: this.t % 3.2 < 0.12 }) });
      actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());
      this.fx.draw(ctx);

      if (this.besmet() || this.map.theme === 'leegte') this.drawRuis(ctx);
      if (th.dark) {
        const g = ctx.createRadialGradient(p.px + 16, p.py + 16, 60, p.px + 16, p.py + 16, 340);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.72)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      this.drawHud(ctx);

      if (this.banner && this.banner.t > 0) {
        ctx.globalAlpha = Math.min(1, this.banner.t);
        ctx.font = `600 26px ${SERIF}`;
        ctx.textAlign = 'center';
        const w = ctx.measureText(this.banner.text).width + 48;
        panel(ctx, W / 2 - w / 2, 18, w, 44);
        ctx.fillStyle = CREAM;
        ctx.fillText(this.banner.text, W / 2, 49);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
      }
    },

    // Groen waas met langzaam vallende nullen en enen
    drawRuis(ctx) {
      ctx.fillStyle = `rgba(90,190,60,${0.07 + Math.sin(this.t * 1.5) * 0.025})`; ctx.fillRect(0, 0, W, H);
      ctx.font = `500 12px ${MONO}`;
      for (let i = 0; i < 34; i++) {
        const x = (i * 97) % W, y = (this.t * (14 + (i % 5) * 7) + i * 61) % (H + 20);
        ctx.fillStyle = `rgba(155,229,100,${0.12 + (i % 4) * 0.07})`;
        ctx.fillText((Math.floor(this.t * 2) + i) % 2 ? '1' : '0', x, y);
      }
    },

    drawHud(ctx) {
      const S = this.s;
      ctx.fillStyle = 'rgba(15,15,14,.82)';
      ctx.beginPath(); ctx.roundRect(232, 8, 74, 22, 6); ctx.fill();
      ctx.font = `500 11px ${MONO}`; ctx.fillStyle = MUTED; ctx.fillText('[B] boek', 241, 23);
      this.hits.push({ x: 232, y: 8, w: 74, h: 22, boek: true });
      if (S.ronde > 1) { ctx.fillStyle = ORANGE; ctx.fillText(`ronde ${S.ronde}`, 314, 23); }
      ctx.fillStyle = 'rgba(15,15,14,.82)';
      ctx.beginPath(); ctx.roundRect(8, 8, 216, 62, 8); ctx.fill();
      ctx.font = `700 12px ${MONO}`;
      ctx.fillStyle = ORANGE; ctx.fillText(`Clawd  Lv ${S.level}`, 18, 25);
      ctx.fillStyle = MUTED; ctx.textAlign = 'right'; ctx.fillText(`✻ ${S.gold}`, 214, 25); ctx.textAlign = 'left';
      bar(ctx, 18, 32, 120, 6, S.hp / S.maxHp, ORANGE);
      bar(ctx, 18, 44, 120, 6, S.focus / S.maxFocus, FOCUS);
      ctx.font = `500 10px ${MONO}`; ctx.fillStyle = CREAM;
      ctx.fillText(`${S.hp}/${S.maxHp}`, 144, 39);
      ctx.fillText(`${S.focus}/${S.maxFocus}`, 144, 51);
      if (S.flags.ch3) {
        const lijst = this.data.besmetting.genezen, gen = lijst.filter((f) => S.flags[f]).length;
        ctx.fillStyle = VIRUS; ctx.fillText(S.flags.ch4 ? 'H4' : 'H3', 18, 64);
        ctx.fillStyle = MUTED; ctx.fillText(`firewall ${S.firewall || 0}/3 · genezen ${gen}/${lijst.length}`, 40, 64);
      } else if (S.flags.ch2) {
        ctx.fillStyle = ORANGE; ctx.fillText('H2', 18, 64);
        ctx.fillStyle = MUTED; ctx.fillText(`pas ${S.flags.badge ? '✓' : '·'} kristal ${S.flags.larry_done ? '✓' : '·'}`, 40, 64);
      } else {
        ['shard1', 'shard2', 'shard3'].forEach((fl, i) => {
          const x = 22 + i * 14, y = 60;
          ctx.fillStyle = S.flags[fl] ? ORANGE : '#3a3733';
          ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill();
        });
        ctx.fillStyle = MUTED; ctx.fillText(`koffie ${S.inv.koffie || 0} · espresso ${S.inv.espresso || 0}`, 70, 64);
      }
      [S.ally, S.helper].filter(Boolean).forEach((id, i) => {
        const ch = this.char(id), y = 74 + i * 23;
        ctx.fillStyle = 'rgba(15,15,14,.82)';
        ctx.beginPath(); ctx.roundRect(8, y, 216, 20, 6); ctx.fill();
        ctx.fillStyle = ch.tekstKleur || ch.color;
        ctx.fillText(`+ ${ch.name} ${id !== S.helper ? 'vecht mee' : ch._schouder ? 'helpen mee' : 'helpt mee'}`, 18, y + 14);
      });
    },

    drawPortrait(ctx, ch, x, y, size) {
      ctx.fillStyle = '#1e1d1a';
      ctx.beginPath(); ctx.roundRect(x, y, size, size, 8); ctx.fill();
      if (ch.img) {
        const face = pixelFace(ch, 42);
        if (face) {
          ctx.save();
          ctx.beginPath(); ctx.roundRect(x, y, size, size, 8); ctx.clip();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(face, x, y, size, size);
          if (ch.virus) { ctx.fillStyle = 'rgba(110,210,60,.38)'; ctx.fillRect(x, y, size, size); ruis(ctx, x + 10, y, 6, this.t); }
          ctx.restore();
          ctx.strokeStyle = ch.color; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(x, y, size, size, 8); ctx.stroke();
          return;
        }
      }
      if (ch.sprite) return special(ctx, ch, x + size / 2, y + size - 4, 4, this.t, false);
      const s = 6 * (ch.scale || 1);
      creature(ctx, ch, x + size / 2 - 5.5 * s, y + size - 12 - 8 * s, s, this.t, { frame: this.dialog && this.dialog.shown < this.dialog.text.length ? Math.floor(this.t * 8) % 2 : 0 });
    },

    drawDialog(ctx) {
      const d = this.dialog;
      const bx = 16, by = H - 124, bw = W - 32, bh = 108;
      panel(ctx, bx, by, bw, bh, d.ch && d.ch.color ? d.ch.color : ORANGE);
      let tx = bx + 18;
      if (d.ch && d.ch.sprite !== 'none') {
        this.drawPortrait(ctx, d.ch, bx + 12, by + 12, 84);
        tx = bx + 110;
      }
      let ty = by + 30;
      if (d.ch) {
        ctx.font = `700 14px ${MONO}`;
        ctx.fillStyle = d.ch.color || ORANGE;
        ctx.fillText(d.ch.name, tx, ty);
        ty += 22;
      }
      const narrator = !d.ch;
      ctx.font = narrator ? `italic 400 18px ${SERIF}` : `400 14px ${MONO}`;
      if (!d.lines) d.lines = wrap(ctx, d.text, bx + bw - tx - 24);
      ctx.fillStyle = CREAM;
      let left = Math.floor(d.shown);
      const lh = narrator ? 24 : 20;
      if (narrator) ty = by + 34;
      for (const line of d.lines) {
        if (left <= 0) break;
        ctx.fillText(line.slice(0, left), tx, ty);
        left -= line.length + 1;
        ty += lh;
      }
      if (d.shown >= d.text.length && Math.floor(this.t * 2.5) % 2) {
        ctx.fillStyle = ORANGE; ctx.font = `700 14px ${MONO}`;
        ctx.fillText('▼', bx + bw - 28, by + bh - 14);
      }
    },

    drawChoice(ctx) {
      const c = this.choice;
      panel(ctx, 16, H - 124, W - 32, 108);
      ctx.font = `italic 400 19px ${SERIF}`;
      ctx.fillStyle = CREAM;
      ctx.fillText(c.text, 34, H - 88);
      ctx.font = `500 12px ${MONO}`; ctx.fillStyle = MUTED;
      ctx.fillText('↑ ↓ kiezen · spatie bevestigen', 34, H - 60);

      const ow = 420, oh = 30, ox = W - 16 - ow, oy = H - 134 - c.options.length * oh - 16;
      panel(ctx, ox, oy, ow, c.options.length * oh + 16);
      c.options.forEach((o, i) => {
        const y = oy + 8 + i * oh;
        if (i === c.sel) { ctx.fillStyle = 'rgba(217,119,87,.18)'; ctx.fillRect(ox + 6, y, ow - 12, oh); }
        ctx.font = `${i === c.sel ? 700 : 400} 13px ${MONO}`;
        ctx.fillStyle = i === c.sel ? ORANGE : CREAM;
        ctx.fillText((i === c.sel ? '▶ ' : '  ') + o.label, ox + 14, y + 20);
        this.hits.push({ x: ox, y, w: ow, h: oh, choice: i });
      });
    },

    drawBattle(ctx) {
      const b = this.battle, S = this.s, e = b.e, th = THEMES[this.map.theme];
      ctx.fillStyle = th.floor; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = th.dot;
      for (let x = 10; x < W; x += 30) for (let y = 10; y < 330; y += 30) ctx.fillRect(x + ((y / 30) % 2) * 15, y, 2, 2);
      ctx.fillStyle = e.boss ? 'rgba(217,119,87,.2)' : 'rgba(217,119,87,.13)';
      ctx.beginPath(); ctx.ellipse(560, 222, 120, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(200, 322, 140, 22, 0, 0, Math.PI * 2); ctx.fill();

      const intro = b.intro / 0.7;
      const eOff = intro * 400, pOff = -intro * 400;
      const flashE = b.flashE > 0 && Math.floor(b.flashE * 20) % 2 === 0;
      const flashP = b.flashP > 0 && Math.floor(b.flashP * 20) % 2 === 0;
      const sE = b.shakeE > 0 ? rnd(-6, 6) : 0, sP = b.shakeP > 0 ? rnd(-6, 6) : 0;

      const es = e.sprite === 'stack' || e.sprite === 'lock' ? 6 : e.img ? 9 : 10;
      ctx.globalAlpha = e.hp <= 0 ? clamp(b.dispE / 5, 0.15, 1) : 1;
      if (b.enraged) { ctx.save(); ctx.shadowColor = '#E86A5A'; ctx.shadowBlur = 20 + Math.sin(this.t * 8) * 8; }
      special(ctx, e, 560 + eOff + sE, 222 + Math.sin(this.t * 2) * 3, es, this.t, flashE);
      if (b.enraged) ctx.restore();
      ctx.globalAlpha = 1;
      if (e.virus && e.hp > 0) this.drawSchild(ctx, 560 + eOff, 170);

      if (S.ally) {
        const ac = this.char(S.ally);
        creature(ctx, ac, 90 - 27.5 + pOff, 318 - 40 + Math.sin(this.t * 2.2 + 1) * 2, 5, this.t, { frame: Math.floor(this.t * 2 + 1) % 2 });
      }
      if (S.helper) creature(ctx, this.char(S.helper), 20 + pOff, 236 + Math.sin(this.t * 2 + 2) * 2, 3.4, this.t, { frame: Math.floor(this.t * 2) % 2 });
      creature(ctx, this.char('clawd'), 230 - 44 + pOff + sP, 322 - 64 + Math.sin(this.t * 2.4) * 2, 8, this.t, { flash: flashP, frame: Math.floor(this.t * 2) % 2, dead: S.hp <= 0 });
      this.fx.draw(ctx);

      // vijand-info
      panel(ctx, 24, 22, 300, 62, e.boss ? ORANGE : '#3a3733');
      ctx.font = `700 15px ${MONO}`; ctx.fillStyle = e.nameColor || e.color;
      ctx.fillText(e.name + (e.boss ? '  ✻ BAAS' : ''), 38, 46);
      if (e.virus) {
        const beurten = Math.max(1, b.vuur - (b.phase === 'menu' ? 0 : 1));
        const [st, kleur] = b.afgeleid ? ['AFGELEID · vluchten lukt nu altijd', FOCUS]
          : b.vuur > 90 ? ['FIREWALL · blijft branden', VUUR]
            : b.vuur > 0 ? [`FIREWALL · nog ${beurten} ${beurten === 1 ? 'beurt' : 'beurten'}`, VUUR] : ['IMMUUN', VIRUS];
        ctx.font = `700 11px ${MONO}`;
        panel(ctx, 24, 90, ctx.measureText(st).width + 20, 22, kleur);
        ctx.fillStyle = kleur; ctx.fillText(st, 34, 105);
      }
      bar(ctx, 38, 58, 200, 8, b.dispE / e.maxHp, b.enraged ? '#E86A5A' : ORANGE);
      ctx.font = `500 11px ${MONO}`; ctx.fillStyle = CREAM;
      ctx.fillText(`${Math.max(0, Math.round(b.dispE))}/${e.maxHp}`, 246, 66);

      // speler-info
      panel(ctx, W - 314, 250, 290, 72, '#3a3733');
      ctx.font = `700 14px ${MONO}`; ctx.fillStyle = ORANGE;
      ctx.fillText(`Clawd  Lv ${S.level}`, W - 300, 272);
      ctx.font = `500 11px ${MONO}`; ctx.fillStyle = MUTED;
      ctx.fillText(`XP ${S.xp}/${S.level * 20}`, W - 120, 272);
      bar(ctx, W - 300, 282, 170, 8, b.dispP / S.maxHp, ORANGE);
      bar(ctx, W - 300, 298, 170, 8, S.focus / S.maxFocus, FOCUS);
      ctx.fillStyle = CREAM;
      ctx.fillText(`HP ${Math.max(0, Math.round(b.dispP))}/${S.maxHp}`, W - 122, 290);
      ctx.fillText(`Focus ${S.focus}/${S.maxFocus}`, W - 122, 306);

      // onderste paneel
      const bx = 16, by = H - 118, bw = W - 32, bh = 104;
      panel(ctx, bx, by, bw, bh);
      if (b.phase === 'msg' && b.msgs[0]) {
        const text = b.msgs[0].text || b.msgs[0];
        ctx.font = `400 16px ${MONO}`; ctx.fillStyle = CREAM;
        const lines = wrap(ctx, text, bw - 60);
        let left = Math.floor(b.shown);
        lines.forEach((l, i) => { if (left > 0) ctx.fillText(l.slice(0, left), bx + 22, by + 32 + i * 22); left -= l.length + 1; });
        if (b.shown >= text.length && Math.floor(this.t * 2.5) % 2) { ctx.fillStyle = ORANGE; ctx.fillText('▼', bx + bw - 30, by + bh - 16); }
      } else if (b.phase === 'menu') {
        const items = this.menuItems();
        const cur = items[b.sel];
        ctx.font = `700 15px ${MONO}`; ctx.fillStyle = CREAM;
        ctx.fillText(b.sub === 'skills' ? 'Welke skill?' : b.sub === 'items' ? 'Wat pak je uit je tas?' : b.sub === 'smoezen' ? 'Welke smoes?' : 'Wat doet Clawd?', bx + 22, by + 30);
        ctx.font = `400 13px ${MONO}`; ctx.fillStyle = MUTED;
        wrap(ctx, (cur && cur.desc) || '', b.sub === 'smoezen' ? 270 : 330).forEach((l, i) => ctx.fillText(l, bx + 22, by + 54 + i * 18));
        if (b.sub) ctx.fillText('X / Backspace = terug', bx + 22, by + bh - 12);

        const lijst = b.sub === 'smoezen'; // smoezen zijn lang, dus één kolom
        const rows = lijst ? items.length : Math.ceil(items.length / 2);
        const cw = lijst ? 440 : 190, gap = lijst ? 2 : rows > 2 ? 3 : 4, chh = lijst ? 21 : rows > 3 ? Math.floor(90 / rows) - gap : rows > 2 ? 26 : 38;
        const gx = bx + bw - (lijst ? cw + 12 : cw * 2 + 18), gy = by + (lijst ? 6 : 10);
        items.forEach((it, i) => {
          const x = lijst ? gx : gx + (i % 2) * (cw + 6), y = gy + (lijst ? i : Math.floor(i / 2)) * (chh + gap);
          const on = i === b.sel;
          ctx.fillStyle = on ? 'rgba(217,119,87,.2)' : '#1e1d1a';
          ctx.strokeStyle = on ? ORANGE : '#2a2825';
          ctx.beginPath(); ctx.roundRect(x, y, cw, chh, 6); ctx.fill(); ctx.stroke();
          ctx.font = `${on ? 700 : 500} ${rows > 2 ? 12 : 14}px ${MONO}`;
          ctx.fillStyle = it.off ? '#5a5650' : on ? ORANGE : CREAM;
          ctx.fillText(it.label, x + 10, y + chh / 2 + (rows > 2 ? 4 : 5));
          this.hits.push({ x, y, w: cw, h: chh, menu: i });
        });
      }

      if (b.intro > 0) {
        ctx.fillStyle = '#000';
        const k = b.intro / 0.7;
        for (let i = 0; i < 8; i++) ctx.fillRect(i % 2 ? W - W * k : 0, (i * H) / 8, W * k, H / 8 + 1);
      }
    },

    // Virusschild (groen, immuun) of firewall (vlammen, kwetsbaar) rond de vijand
    drawSchild(ctx, cx, cy) {
      const b = this.battle;
      if (b.vuur > 0) {
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * Math.PI * 2, x = cx + Math.cos(a) * 118, y = cy + 52 + Math.sin(a) * 22;
          const vh = 20 + Math.sin(this.t * 8 + i * 2.3) * 9;
          ctx.globalAlpha = 0.8;
          ctx.fillStyle = '#E8743B'; ctx.fillRect(x - 5, y - vh, 10, vh);
          ctx.fillStyle = '#F2D16B'; ctx.fillRect(x - 2, y - vh / 2, 4, vh / 2);
        }
        ctx.globalAlpha = 1;
        return;
      }
      ctx.save();
      ctx.strokeStyle = VIRUS; ctx.lineWidth = 2; ctx.shadowColor = VIRUS; ctx.shadowBlur = 14;
      ctx.globalAlpha = 0.45 + Math.sin(this.t * 4) * 0.2;
      for (const R of [100, 108]) {
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2 + this.t * (R === 100 ? 0.3 : -0.2); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.75); }
        ctx.stroke();
      }
      ctx.restore();
    },

    drawTitle(ctx) {
      ctx.fillStyle = 'rgba(217,119,87,0.1)';
      for (let x = 12; x < W; x += 28) for (let y = 12; y < H; y += 28) ctx.fillRect(x, y, 2, 2);
      const cast = ['opus', 'haiku', 'sonnet', 'clawd', 'lint', 'regex', 'cache'];
      cast.forEach((id, i) => {
        const ch = this.char(id), s = id === 'clawd' ? 6 : 4 * (ch.scale || 1);
        const cx = W / 2 + (i - 3) * 84;
        const by = 196 + Math.sin(this.t * 2 + i) * 4;
        creature(ctx, ch, cx - 5.5 * s, by - 8 * s, s, this.t, { frame: Math.floor(this.t * 2 + i) % 2, blink: (this.t + i) % 4 < 0.12 });
      });
      // de schurken loeren vanuit de hoeken
      [['tim', 70, 330], ['dennis', W - 80, 330], ['larry', W / 2 + 290, 120]].forEach(([id, cx, by], i) => {
        const ch = this.char(id);
        ctx.globalAlpha = 0.55 + Math.sin(this.t * 1.5 + i) * 0.2;
        creature(ctx, ch, cx - 5.5 * 3.5, by - 8 * 3.5, 3.5, this.t, { frame: Math.floor(this.t * 2 + i) % 2 });
        ctx.globalAlpha = 1;
      });
      ctx.textAlign = 'center';
      ctx.font = `600 40px ${SERIF}`; ctx.fillStyle = CREAM;
      ctx.fillText('Clawd', W / 2, 64);
      ctx.font = `italic 400 22px ${SERIF}`; ctx.fillStyle = ORANGE;
      ctx.fillText('en het Gebroken Kristal', W / 2, 94);

      const opts = this.titleOpts();
      opts.forEach((o, i) => {
        const krap = opts.length > 3, vol = opts.length > 4, bh = vol ? 28 : krap ? 32 : 36, bw = this.kiesHoofdstuk ? 360 : 220;
        const y = (vol ? 240 : krap ? 250 : 262) + i * (vol ? 33 : krap ? 38 : 46), on = i === this.titleSel;
        ctx.fillStyle = on ? ORANGE : '#1e1d1a';
        ctx.beginPath(); ctx.roundRect(W / 2 - bw / 2, y, bw, bh, 8); ctx.fill();
        ctx.font = `700 ${this.kiesHoofdstuk ? 13 : 15}px ${MONO}`; ctx.fillStyle = on ? '#141413' : CREAM;
        ctx.fillText(o, W / 2, y + bh / 2 + 5);
        this.hits.push({ x: W / 2 - bw / 2, y, w: bw, h: bh, title: i });
      });
      ctx.font = `400 12px ${MONO}`; ctx.fillStyle = MUTED;
      ctx.fillText('pijltjes/WASD = lopen · spatie/E = praten · X = terug in menu\'s · B = boek · P = pauze', W / 2, H - 22);
      ctx.textAlign = 'left';
    },

    drawScene(ctx) {
      const sc = this.scene;
      ctx.fillStyle = 'rgba(217,119,87,0.08)';
      for (let x = 12; x < W; x += 28) for (let y = 12; y < H; y += 28) ctx.fillRect(x, y, 2, 2);
      ctx.textAlign = 'center';
      if (sc.title) {
        ctx.font = `600 30px ${SERIF}`; ctx.fillStyle = ORANGE;
        ctx.fillText(sc.title, W / 2, 70);
      } else {
        ctx.save();
        ctx.shadowColor = ORANGE; ctx.shadowBlur = 30 + Math.sin(this.t * 2) * 10;
        ctx.fillStyle = ORANGE;
        ctx.beginPath(); ctx.moveTo(W / 2, 30); ctx.lineTo(W / 2 + 26, 70); ctx.lineTo(W / 2, 110); ctx.lineTo(W / 2 - 26, 70); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      const n = sc.cast.length;
      const gap = Math.min(70, (W - 80) / Math.max(1, n));
      sc.cast.forEach((id, i) => {
        let ch = this.char(id);
        if (id === 'hallu' && this.flag('friend')) ch = { ...ch, eye: ORANGE, acc: null };
        const s = 3.2 * (ch.scale || 1);
        const cx = W / 2 + (i - (n - 1) / 2) * gap;
        const by = 210 + Math.sin(this.t * 3 + i) * 4;
        creature(ctx, ch, cx - 5.5 * s, by - 8 * s, s, this.t, { frame: Math.floor(this.t * 2 + i) % 2 });
      });
      ctx.font = `italic 400 21px ${SERIF}`;
      ctx.globalAlpha = clamp(sc.t * 2, 0, 1);
      ctx.fillStyle = CREAM;
      wrap(ctx, sc.lines[sc.i], W - 140).forEach((l, i) => ctx.fillText(l, W / 2, 275 + i * 30));
      ctx.globalAlpha = 1;
      if (sc.kind === 'ending' && sc.i === sc.lines.length - 1) {
        ctx.font = `700 16px ${MONO}`; ctx.fillStyle = ORANGE;
        ctx.fillText(`Eindscore: ${this.score}`, W / 2, 392);
      }
      ctx.font = `400 12px ${MONO}`; ctx.fillStyle = MUTED;
      ctx.fillText(`${sc.i + 1}/${sc.lines.length} · spatie ▶`, W / 2, H - 22);
      ctx.textAlign = 'left';
    },
  };

  (window.Games = window.Games || {}).rpg = game;
})();
