// Server Verdediging — zet Clawds langs het pad en hou de bugs bij de server vandaan.
(function () {
  const W = 800, H = 450, C = 50, COLS = 16, ROWS = 8, BALK = ROWS * C;
  const ORANGE = '#D97757', CREAM = '#ECE9E1', MUTED = '#8d897f';
  const MONO = '"JetBrains Mono", ui-monospace, monospace';
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Hoekpunten van het pad, in vakjes
  const PADEN = [
    [[-1, 1], [3, 1], [3, 6], [7, 6], [7, 2], [11, 2], [11, 5], [15, 5]],
    [[-1, 4], [2, 4], [2, 1], [8, 1], [8, 6], [12, 6], [12, 3], [15, 3]],
    [[-1, 6], [5, 6], [5, 3], [1, 3], [1, 1], [10, 1], [10, 5], [15, 5]],
  ];
  const TORENS = [
    { naam: 'Clawd', prijs: 50, kleur: null, schade: 10, tempo: 0.6, bereik: 120, uitleg: 'Snelle ✻. Goed tegen alles.' },
    { naam: 'Haiku', prijs: 60, kleur: '#7FB069', acc: { acc: 'leaf' }, schade: 5, tempo: 0.8, bereik: 115, traag: 1.6, uitleg: 'Kalmeert: bugs lopen half zo snel.' },
    { naam: 'Sonnet', prijs: 110, kleur: '#7FA7E8', acc: { acc: 'scarf' }, schade: 32, tempo: 1.4, bereik: 210, straal: true, uitleg: 'Ver bereik. Raakt alles op één lijn.' },
    { naam: 'Opus', prijs: 140, kleur: '#B08BE8', acc: { acc: 'hat' }, schade: 30, tempo: 1.7, bereik: 130, knal: 60, uitleg: 'Zware knal die een hele groep raakt.' },
  ];
  const BUGS = {
    bug: { spr: 'bug', s: 3, hp: 1, v: 55, geld: 5, pt: 5 },
    snel: { spr: 'bug', s: 2.4, hp: 0.6, v: 105, geld: 5, pt: 8, kleur: ORANGE },
    worm: { spr: 'worm', s: 3, hp: 2.2, v: 45, geld: 8, pt: 12, kleur: '#E7A0A0' },
    paard: { spr: 'paard', s: 3.2, hp: 4, v: 36, geld: 14, pt: 20, kleur: '#B5834A' },
    baas: { spr: 'oog', s: 5, hp: 14, v: 30, geld: 60, pt: 100, kleur: '#C94FD6', kost: 3 },
  };
  const MAX = 3; // hoogste niveau van een toren

  const game = {
    id: 'toren', W, H, geluid: true, muziek: 'toren', overTitle: 'Server plat!',

    init(cfg) {
      this.cfg = Object.assign({ levens: 10, geld: 130, pauze: 12 }, cfg);
      this.reset();
    },

    reset() {
      const hoeken = PADEN[Math.floor(Math.random() * PADEN.length)];
      this.punten = hoeken.map(([x, y]) => ({ x: x * C + C / 2, y: y * C + C / 2 }));
      this.pad = new Set();
      hoeken.slice(1).forEach(([x, y], i) => {
        const [ax, ay] = hoeken[i], dx = Math.sign(x - ax), dy = Math.sign(y - ay);
        for (let cx = ax, cy = ay; ; cx += dx, cy += dy) { this.pad.add(cx + ',' + cy); if (cx === x && cy === y) break; }
      });
      this.torens = []; this.bugs = []; this.kogels = []; this.lijnen = [];
      this.levens = this.cfg.levens; this.geld = this.cfg.geld;
      this.golf = 0; this.rij = []; this.rijT = 0; this.wacht = this.cfg.pauze;
      this.pts = 0; this.t = 0; this.over = false; this.schud = 0;
      this.kies = 0; this.sel = null; this.muis = null; this.hits = [];
      this.fx = Pix.fx();
    },

    get score() { return this.pts; },
    // De golf waar je in zit telt pas mee als hij verslagen is
    get feiten() { return { golf: Math.max(0, this.golf - (this.bezig ? 1 : 0)) }; },
    get bezig() { return this.rij.length > 0 || this.bugs.length > 0; },

    // ---------- golven ----------
    startGolf() {
      if (this.bezig) return;
      const extra = Math.ceil(Math.max(0, this.wacht)); // eerder beginnen levert tokens op
      if (extra > 0 && this.golf > 0) { this.geld += extra; this.fx.pop(W / 2, 60, `+${extra} vroege start`); }
      const n = ++this.golf;
      this.rij = [];
      for (let i = 0; i < 5 + Math.floor(n * 1.4); i++) {
        const r = Math.random();
        this.rij.push(n >= 6 && r < 0.15 ? 'paard' : n >= 4 && r < 0.35 ? 'worm' : n >= 2 && r < 0.6 ? 'snel' : 'bug');
      }
      if (n % 5 === 0) this.rij.push('baas');
      this.rijT = 0;
      Sound.sfx(n % 5 ? 'ok' : 'virus');
    },
    nieuweBug(soort) {
      const b = BUGS[soort], hp = Math.round(24 * 1.22 ** (this.golf - 1) * b.hp);
      this.bugs.push({ ...b, soort, hp, max: hp, x: this.punten[0].x, y: this.punten[0].y, stap: 1, weg: 0, rem: 0, raak: 0 });
    },

    // ---------- torens ----------
    torenOp(cx, cy) { return this.torens.find((t) => t.cx === cx && t.cy === cy); },
    vrij(cx, cy) { return cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS && !this.pad.has(cx + ',' + cy) && !this.torenOp(cx, cy); },
    stats(t) {
      const b = TORENS[t.soort], n = t.niveau - 1;
      return { schade: b.schade * 1.8 ** n, bereik: b.bereik + n * 14, tempo: b.tempo * 0.9 ** n };
    },
    prijsHoger(t) { return Math.round(TORENS[t.soort].prijs * (t.niveau === 1 ? 0.9 : 1.6)); },
    bouw(cx, cy) {
      const b = TORENS[this.kies];
      if (this.geld < b.prijs) { Sound.sfx('fout'); this.fx.pop(cx * C + C / 2, cy * C + 20, 'te weinig ✻', CREAM); return; }
      this.geld -= b.prijs;
      this.torens.push({ cx, cy, x: cx * C + C / 2, y: cy * C + C / 2, soort: this.kies, niveau: 1, t: 0, uit: b.prijs, spring: 0.2 });
      this.fx.burst(cx * C + C / 2, cy * C + C / 2, 10, b.kleur || ORANGE, 140);
      Sound.sfx('plop');
    },
    hoger(t) {
      const prijs = this.prijsHoger(t);
      if (t.niveau >= MAX) return;
      if (this.geld < prijs) { Sound.sfx('fout'); return; }
      this.geld -= prijs; t.uit += prijs; t.niveau++; t.spring = 0.2;
      this.fx.burst(t.x, t.y, 18, ORANGE, 180); Sound.sfx('item');
    },
    verkoop(t) {
      this.geld += Math.floor(t.uit * 0.7);
      this.torens = this.torens.filter((x) => x !== t); this.sel = null;
      Sound.sfx('munt');
    },

    raak(b, schade, rem) {
      if (b.hp <= 0) return;
      b.hp -= schade; b.raak = 0.1;
      if (rem) b.rem = Math.max(b.rem, rem);
      if (b.hp > 0) return;
      this.geld += b.geld; this.pts += b.pt;
      this.fx.burst(b.x, b.y, b.soort === 'baas' ? 40 : 10, b.kleur || CREAM, b.soort === 'baas' ? 300 : 150);
      this.fx.pop(b.x, b.y - 12, '+' + b.geld);
      Sound.sfx(b.soort === 'baas' ? 'win' : 'tik');
    },

    schiet(t, st, doel) {
      const b = TORENS[t.soort];
      t.t = st.tempo; t.spring = 0.12;
      if (!b.straal) { this.kogels.push({ x: t.x, y: t.y - 8, doel, schade: st.schade, knal: b.knal, rem: b.traag, kleur: b.kleur || Pix.outfit.kleur || ORANGE, t: 0 }); return; }
      const a = Math.atan2(doel.y - t.y, doel.x - t.x), ex = t.x + Math.cos(a) * st.bereik, ey = t.y + Math.sin(a) * st.bereik;
      for (const v of this.bugs) {
        const langs = (v.x - t.x) * Math.cos(a) + (v.y - t.y) * Math.sin(a), naast = Math.abs(-(v.x - t.x) * Math.sin(a) + (v.y - t.y) * Math.cos(a));
        if (langs > 0 && langs < st.bereik + 10 && naast < 18) this.raak(v, st.schade);
      }
      this.lijnen.push({ x: t.x, y: t.y - 8, ex, ey, t: 0.18 });
      Sound.sfx('straal');
    },

    // ---------- update ----------
    update(dt, inp) {
      this.fx.update(dt);
      this.schud = Math.max(0, this.schud - dt);
      if (this.over) return;
      this.t += dt;
      this.muis = inp.pointerX != null ? { x: inp.pointerX, y: inp.pointerY } : null;
      this.invoer(inp);

      if (this.rij.length) {
        this.rijT -= dt;
        if (this.rijT <= 0) { this.nieuweBug(this.rij.shift()); this.rijT = Math.max(0.35, 0.95 - this.golf * 0.02); }
      } else if (!this.bugs.length) {
        this.wacht -= dt;
        if (this.wacht <= 0) this.startGolf();
      }

      for (const b of this.bugs) this.loop(b, dt);
      for (const t of this.torens) {
        t.t -= dt; t.spring = Math.max(0, t.spring - dt);
        if (t.t > 0) continue;
        const st = this.stats(t);
        // wie het verst is gaat voor; Haiku pakt liever iemand die nog niet geremd is
        const doel = this.bugs.filter((b) => b.hp > 0 && Math.hypot(b.x - t.x, b.y - t.y) <= st.bereik)
          .sort((a, b) => (TORENS[t.soort].traag ? (a.rem > 0.3) - (b.rem > 0.3) : 0) || b.weg - a.weg)[0];
        if (doel) this.schiet(t, st, doel);
      }
      for (const k of this.kogels) {
        k.t += dt;
        const dx = k.doel.x - k.x, dy = k.doel.y - k.y, d = Math.hypot(dx, dy), v = 460 * dt;
        if (d > v) { k.x += (dx / d) * v; k.y += (dy / d) * v; continue; }
        k.klaar = true;
        if (!k.knal) { this.raak(k.doel, k.schade, k.rem); continue; }
        this.fx.burst(k.doel.x, k.doel.y, 16, k.kleur, 220); Sound.sfx('klap');
        for (const b of this.bugs) if (Math.hypot(b.x - k.doel.x, b.y - k.doel.y) < k.knal) this.raak(b, k.schade);
      }
      for (const l of this.lijnen) l.t -= dt;
      this.kogels = this.kogels.filter((k) => !k.klaar);
      this.lijnen = this.lijnen.filter((l) => l.t > 0);

      const wasBezig = this.bugs.length > 0;
      this.bugs = this.bugs.filter((b) => b.hp > 0 && !b.binnen);
      if (wasBezig && !this.bezig && this.levens > 0) {
        const bonus = 15 + this.golf * 2;
        this.geld += bonus; this.pts += 20 + this.golf * 5; this.wacht = this.cfg.pauze;
        this.fx.pop(W / 2, 80, `golf ${this.golf} verslagen! +${bonus} ✻`); Sound.sfx('heel');
      }
    },

    loop(b, dt) {
      b.raak = Math.max(0, b.raak - dt); b.rem = Math.max(0, b.rem - dt);
      let rest = b.v * (b.rem > 0 ? 0.5 : 1) * dt;
      b.weg += rest;
      while (rest > 0) {
        const doel = this.punten[b.stap];
        if (!doel) {
          b.binnen = true;
          this.levens = Math.max(0, this.levens - (b.kost || 1)); this.schud = 0.25;
          this.fx.burst(b.x, b.y, 20, CREAM, 220); Sound.sfx('au');
          if (this.levens <= 0) this.over = true;
          return;
        }
        const dx = doel.x - b.x, dy = doel.y - b.y, d = Math.hypot(dx, dy);
        if (d <= rest) { b.x = doel.x; b.y = doel.y; b.stap++; rest -= d; } else { b.x += (dx / d) * rest; b.y += (dy / d) * rest; rest = 0; }
      }
    },

    invoer(inp) {
      for (const c of inp.presses) {
        const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(c);
        if (n >= 0) { this.kies = n; this.sel = null; Sound.sfx('kies'); }
        if (c === 'Space') this.startGolf();
        if (c === 'KeyU' && this.sel) this.hoger(this.sel);
        if (c === 'KeyX' && this.sel) this.verkoop(this.sel);
      }
      for (const k of inp.clicks) {
        const h = this.hits.find((b) => k.x >= b.x && k.x <= b.x + b.w && k.y >= b.y && k.y <= b.y + b.h);
        if (h) { h.fn(); continue; }
        if (k.y >= BALK) continue;
        const cx = Math.floor(k.x / C), cy = Math.floor(k.y / C), t = this.torenOp(cx, cy);
        if (t) { this.sel = this.sel === t ? null : t; Sound.sfx('kies'); }
        else if (this.sel) this.sel = null;
        else if (this.vrij(cx, cy)) this.bouw(cx, cy);
      }
    },

    // ---------- tekenen ----------
    knop(ctx, x, y, w, h, aan, fn) {
      ctx.fillStyle = aan ? 'rgba(217,119,87,.22)' : '#1e1d1a';
      ctx.strokeStyle = aan ? ORANGE : '#2a2825'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill(); ctx.stroke();
      this.hits.push({ x, y, w, h, fn });
    },
    poppetje(ctx, t, x, y, s) {
      const b = TORENS[t.soort], spr = Math.floor(this.t * 2 + x) % 2 ? 'clawd' : 'clawd2';
      const px = x - 5.5 * s, py = y - 4 * s;
      Pix.draw(ctx, spr, px, py, s, b.kleur);
      if (b.acc) Pix.acc(ctx, b.acc, px, py, s, this.t);
    },

    draw(ctx) {
      this.hits = [];
      ctx.save();
      if (this.schud > 0) ctx.translate(rnd(-1, 1) * this.schud * 20, rnd(-1, 1) * this.schud * 20);
      ctx.fillStyle = '#0f0f0e'; ctx.fillRect(-30, -30, W + 60, H + 60);
      ctx.fillStyle = 'rgba(217,119,87,0.13)';
      for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) ctx.fillRect(x * C + C / 2 - 1, y * C + C / 2 - 1, 2, 2);

      // pad
      ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
      for (const [breed, kleur] of [[40, '#3a2c22'], [36, '#1d1916']]) {
        ctx.strokeStyle = kleur; ctx.lineWidth = breed; ctx.beginPath();
        this.punten.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(217,119,87,.3)'; ctx.lineWidth = 2; ctx.setLineDash([6, 12]); ctx.lineDashOffset = -this.t * 20;
      ctx.beginPath(); this.punten.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke(); ctx.setLineDash([]);

      // de server
      const eind = this.punten[this.punten.length - 1];
      Pix.draw(ctx, 'kast', eind.x - 20, eind.y - 22, 4, this.levens > 3 ? '#9DB4C0' : Math.floor(this.t * 5) % 2 ? '#E86A5A' : '#9DB4C0');

      // waar je gaat bouwen
      const m = this.muis, cx = m ? Math.floor(m.x / C) : -1, cy = m ? Math.floor(m.y / C) : -1;
      if (m && !this.sel && !this.over && this.vrij(cx, cy)) {
        const b = TORENS[this.kies], kan = this.geld >= b.prijs;
        ctx.strokeStyle = kan ? 'rgba(217,119,87,.7)' : 'rgba(236,233,225,.2)'; ctx.lineWidth = 1.5;
        ctx.strokeRect(cx * C + 3, cy * C + 3, C - 6, C - 6);
        if (kan) { ctx.beginPath(); ctx.arc(cx * C + C / 2, cy * C + C / 2, b.bereik, 0, Math.PI * 2); ctx.globalAlpha = 0.4; ctx.stroke(); ctx.globalAlpha = 1; }
      }
      if (this.sel) {
        ctx.strokeStyle = ORANGE; ctx.lineWidth = 1.5; ctx.fillStyle = 'rgba(217,119,87,.07)';
        ctx.beginPath(); ctx.arc(this.sel.x, this.sel.y, this.stats(this.sel).bereik, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      for (const b of this.bugs) {
        const spr = b.spr === 'bug' && Math.floor(this.t * 8) % 2 ? 'bug2' : b.spr, z = Pix.size(spr, b.s);
        Pix.draw(ctx, spr, b.x - z.w / 2, b.y - z.h / 2, b.s, b.raak > 0 ? '#ffffff' : b.rem > 0 ? '#7FB069' : b.kleur);
        if (b.hp < b.max) {
          ctx.fillStyle = '#2a2825'; ctx.fillRect(b.x - 14, b.y - z.h / 2 - 8, 28, 4);
          ctx.fillStyle = ORANGE; ctx.fillRect(b.x - 14, b.y - z.h / 2 - 8, 28 * Math.max(0, b.hp / b.max), 4);
        }
      }
      for (const t of this.torens) {
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(t.x, t.y + 15, 17, 4, 0, 0, Math.PI * 2); ctx.fill();
        this.poppetje(ctx, t, t.x, t.y - t.spring * 30, 3);
        ctx.fillStyle = '#F2D16B';
        for (let i = 1; i < t.niveau; i++) ctx.fillRect(t.x - 10 + i * 7, t.y + 19, 4, 4);
      }
      for (const k of this.kogels) Pix.spark(ctx, k.x, k.y, k.knal ? 9 : 6, k.t * 10, k.kleur);
      for (const l of this.lijnen) {
        ctx.globalAlpha = l.t / 0.18; ctx.strokeStyle = '#7FA7E8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.ex, l.ey); ctx.stroke(); ctx.globalAlpha = 1;
      }
      this.fx.draw(ctx);
      ctx.restore();
      this.tekenBalk(ctx);
      if (this.sel) this.tekenKeuze(ctx);
    },

    tekenBalk(ctx) {
      ctx.fillStyle = '#151513'; ctx.fillRect(0, BALK, W, H - BALK);
      ctx.fillStyle = ORANGE; ctx.fillRect(0, BALK, W, 2);
      ctx.font = `700 14px ${MONO}`; ctx.fillStyle = ORANGE;
      ctx.fillText(`✻ ${this.geld}`, 14, BALK + 22);
      ctx.fillStyle = this.levens > 3 ? CREAM : '#E86A5A'; ctx.fillText(`server ${this.levens}/${this.cfg.levens}`, 14, BALK + 41);

      TORENS.forEach((b, i) => {
        const x = 138 + i * 124, aan = this.kies === i && !this.sel;
        this.knop(ctx, x, BALK + 7, 118, 37, aan, () => { this.kies = i; this.sel = null; Sound.sfx('kies'); });
        ctx.globalAlpha = this.geld >= b.prijs ? 1 : 0.4;
        this.poppetje(ctx, { soort: i }, x + 20, BALK + 28, 2.2);
        ctx.font = `700 12px ${MONO}`; ctx.fillStyle = aan ? ORANGE : CREAM; ctx.fillText(b.naam, x + 39, BALK + 23);
        ctx.font = `500 11px ${MONO}`; ctx.fillStyle = MUTED; ctx.fillText(`${b.prijs}✻  [${i + 1}]`, x + 39, BALK + 38);
        ctx.globalAlpha = 1;
      });

      const wacht = !this.bezig;
      this.knop(ctx, 640, BALK + 7, 150, 37, wacht, () => this.startGolf());
      ctx.font = `700 12px ${MONO}`; ctx.fillStyle = wacht ? ORANGE : MUTED;
      ctx.fillText(wacht ? `Start golf ${this.golf + 1}` : `Golf ${this.golf}`, 652, BALK + 23);
      ctx.font = `500 11px ${MONO}`; ctx.fillStyle = MUTED;
      ctx.fillText(wacht ? `spatie · over ${Math.ceil(this.wacht)}s` : `nog ${this.rij.length + this.bugs.length} bugs`, 652, BALK + 38);

      if (!this.sel) {
        ctx.font = `500 12px ${MONO}`; ctx.fillStyle = 'rgba(236,233,225,.5)'; ctx.textAlign = 'center';
        ctx.fillText(`${TORENS[this.kies].naam}: ${TORENS[this.kies].uitleg}`, W / 2, BALK - 8); ctx.textAlign = 'left';
      }
    },

    // Kaartje bij een aangeklikte toren: verbeteren of verkopen
    tekenKeuze(ctx) {
      const t = this.sel, b = TORENS[t.soort], st = this.stats(t), vol = t.niveau >= MAX, prijs = this.prijsHoger(t);
      const w = 190, h = 92, x = Math.max(6, Math.min(W - w - 6, t.x - w / 2)), y = t.y > 150 ? t.y - h - 32 : t.y + 32;
      ctx.fillStyle = 'rgba(15,15,14,.95)'; ctx.strokeStyle = ORANGE; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
      this.hits.unshift({ x, y, w, h, fn() {} }); // klikken op het kaartje zelf doet niets
      ctx.font = `700 13px ${MONO}`; ctx.fillStyle = b.kleur || ORANGE; ctx.fillText(`${b.naam} · niveau ${t.niveau}`, x + 10, y + 19);
      ctx.font = `500 11px ${MONO}`; ctx.fillStyle = MUTED; ctx.fillText(`schade ${Math.round(st.schade)} · bereik ${Math.round(st.bereik)}`, x + 10, y + 36);
      const eerste = this.hits.shift();
      this.knop(ctx, x + 8, y + 46, 100, 36, !vol && this.geld >= prijs, () => this.hoger(t));
      this.knop(ctx, x + 114, y + 46, 68, 36, false, () => this.verkoop(t));
      const [beter, weg] = this.hits.splice(-2);
      this.hits.unshift(beter, weg, eerste);
      ctx.font = `700 11px ${MONO}`; ctx.fillStyle = vol ? MUTED : CREAM;
      ctx.fillText(vol ? 'Hoogste' : 'Beter [U]', x + 18, y + 61); ctx.fillText('Weg [X]', x + 122, y + 61);
      ctx.font = `500 11px ${MONO}`; ctx.fillStyle = MUTED;
      ctx.fillText(vol ? 'niveau' : `${prijs} ✻`, x + 18, y + 75); ctx.fillText(`+${Math.floor(t.uit * 0.7)} ✻`, x + 122, y + 75);
    },
  };

  (window.Games = window.Games || {}).toren = game;
})();
