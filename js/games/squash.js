// Bug Squash — bugs duiken op in je editor-vensters. Klik ze weg, maar sla Clawd niet!
(function () {
  const W = 800, H = 450;
  const COLS = 5, ROWS = 3, PW = 130, PH = 100, GX = 22, GY = 18, BAR = 18;
  const OX = (W - (COLS * PW + (COLS - 1) * GX)) / 2, OY = 76;
  const ORANGE = '#D97757', CREAM = '#ECE9E1';
  const FILES = ['main.js', 'app.py', 'index.ts', 'utils.go', 'lib.rs', 'api.rb', 'App.tsx', 'db.sql', 'style.css', 'build.sh', 'test.py', 'core.c', 'Main.kt', 'view.vue', 'auth.php'];
  const rnd = (a, b) => a + Math.random() * (b - a);

  const game = {
    id: 'squash', W, H, geluid: true, muziek: 'klap', overTitle: 'Tijd is om!', overSprite: 'clawd', overGeluid: 'win',

    init(cfg) {
      this.cfg = Object.assign({ time: 45 }, cfg);
      this.reset();
    },

    reset() {
      this.holes = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        this.holes.push({ x: OX + c * (PW + GX), y: OY + r * (PH + GY), name: FILES[r * COLS + c], occ: null });
      }
      this.time = this.cfg.time; this.pts = 0; this.combo = 0; this.maxCombo = 0;
      this.spawnT = 0.5; this.t = 0; this.over = false; this.shake = 0; this.ptr = null;
      this.fx = Pix.fx();
    },

    get feiten() { return { combo: this.maxCombo }; },
    get score() { return this.pts; },

    rise(o) {
      if (o.hit) return 1;
      const up = 0.15;
      if (o.t < up) return o.t / up;
      if (o.t > o.dur - up) return Math.max(0, (o.dur - o.t) / up);
      return 1;
    },

    spawn() {
      const free = this.holes.filter((h) => !h.occ);
      if (!free.length) return;
      const h = free[Math.floor(Math.random() * free.length)];
      const r = Math.random();
      const type = r < 0.15 ? 'clawd' : r < 0.27 ? 'fast' : 'bug';
      const dur = Math.max(0.65, 1.4 - this.t * 0.016) * (type === 'fast' ? 0.6 : 1);
      h.occ = { type, t: 0, dur, hit: false };
    },

    update(dt, inp) {
      this.fx.update(dt);
      this.shake = Math.max(0, this.shake - dt);
      this.ptr = inp.pointerX != null ? { x: inp.pointerX, y: inp.pointerY } : null;
      if (this.over) return;
      this.t += dt;
      this.time -= dt;
      if (this.time <= 0) { this.time = 0; this.over = true; return; }

      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawn();
        if (this.t > 15 && Math.random() < 0.3) this.spawn(); // later soms twee tegelijk
        this.spawnT = Math.max(0.3, 0.85 - this.t * 0.012) * rnd(0.7, 1.2);
      }

      for (const h of this.holes) {
        const o = h.occ;
        if (!o) continue;
        o.t += dt;
        if (o.hit) { if (o.t >= 0.3) h.occ = null; }
        else if (o.t >= o.dur) { if (o.type !== 'clawd') this.combo = 0; h.occ = null; }
      }

      for (const c of inp.clicks) {
        const h = this.holes.find((h) => c.x >= h.x && c.x <= h.x + PW && c.y >= h.y + BAR && c.y <= h.y + PH);
        if (!h || !h.occ || h.occ.hit || this.rise(h.occ) < 0.35) continue;
        const o = h.occ;
        o.hit = true; o.t = 0;
        const cx = h.x + PW / 2, cy = h.y + PH - 30;
        if (o.type === 'clawd') {
          this.pts = Math.max(0, this.pts - 30); this.combo = 0; this.shake = 0.25; Sound.sfx('fout');
          this.fx.burst(cx, cy, 16, ORANGE, 220);
          this.fx.pop(cx, cy - 20, 'au! -30', CREAM);
        } else {
          this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo); Sound.sfx('klap');
          const gain = (o.type === 'fast' ? 30 : 10) * (1 + Math.floor(this.combo / 8));
          this.pts += gain;
          this.fx.burst(cx, cy, 14, o.type === 'fast' ? ORANGE : CREAM, 220);
          this.fx.pop(cx, cy - 20, '+' + gain, ORANGE);
        }
      }
    },

    draw(ctx) {
      ctx.save();
      if (this.shake > 0) ctx.translate(rnd(-1, 1) * this.shake * 20, rnd(-1, 1) * this.shake * 20);
      ctx.fillStyle = '#0f0f0e';
      ctx.fillRect(-30, -30, W + 60, H + 60);

      // tijdbalk
      const frac = this.time / this.cfg.time;
      ctx.fillStyle = '#2a2825';
      ctx.fillRect(OX, 30, W - OX * 2, 6);
      ctx.fillStyle = frac < 0.2 && Math.floor(this.t * 6) % 2 ? CREAM : ORANGE;
      ctx.fillRect(OX, 30, (W - OX * 2) * frac, 6);
      ctx.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = 'rgba(236,233,225,.6)';
      ctx.fillText(`> squash --time ${Math.ceil(this.time)}s`, OX, 22);
      if (this.combo >= 3) {
        ctx.textAlign = 'right'; ctx.fillStyle = ORANGE;
        ctx.fillText(`combo ${this.combo}  ×${1 + Math.floor(this.combo / 8)}`, W - OX, 22);
        ctx.textAlign = 'left';
      }

      for (const h of this.holes) {
        const hover = this.ptr && this.ptr.x >= h.x && this.ptr.x <= h.x + PW && this.ptr.y >= h.y && this.ptr.y <= h.y + PH;
        ctx.fillStyle = '#151513';
        ctx.strokeStyle = hover ? ORANGE : '#2a2825';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(h.x, h.y, PW, PH, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1e1d1a';
        ctx.beginPath(); ctx.roundRect(h.x + 1, h.y + 1, PW - 2, BAR, [7, 7, 0, 0]); ctx.fill();
        ['#D97757', '#5a5650', '#5a5650'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(h.x + 8 + i * 9, h.y + 7, 5, 5); });
        ctx.font = '400 10px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = '#8d897f';
        ctx.fillText(h.name, h.x + 40, h.y + 13);
        // "codelijntjes"
        ctx.fillStyle = 'rgba(141,137,127,.18)';
        for (let i = 0; i < 4; i++) ctx.fillRect(h.x + 10 + (i % 2) * 10, h.y + BAR + 10 + i * 12, 40 + ((i * 37 + h.x) % 50), 3);

        const o = h.occ;
        if (!o) continue;
        ctx.save();
        ctx.beginPath(); ctx.rect(h.x, h.y + BAR, PW, PH - BAR); ctx.clip();
        const sprite = o.type === 'clawd' ? (o.hit ? 'clawdDead' : 'clawd') : 'bug';
        const s = o.type === 'bug' ? 6 : 5;
        const sz = Pix.size(sprite, s);
        const bottom = h.y + PH - 6;
        const y = bottom - (sz.h + 6) * this.rise(o);
        ctx.translate(h.x + PW / 2, bottom);
        if (o.hit && o.type !== 'clawd') ctx.scale(1.2, 0.35); // platgeslagen
        Pix.draw(ctx, sprite, -sz.w / 2, y - bottom + (o.hit ? 6 : 0), s, o.type === 'fast' ? ORANGE : null);
        ctx.restore();
      }

      if (this.ptr && !this.over) Pix.spark(ctx, this.ptr.x, this.ptr.y, 7, this.t * 3, CREAM);
      this.fx.draw(ctx);
      ctx.restore();
    },
  };

  (window.Games = window.Games || {}).squash = game;
})();
