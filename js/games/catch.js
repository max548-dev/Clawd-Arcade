// Token Regen — vang de ✻, ontwijk de bugs.
(function () {
  const W = 800, H = 450, FLOOR = H - 30, S = 5;
  const ORANGE = '#D97757', LIGHT = '#F5B593';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  const game = {
    id: 'catch', W, H, geluid: true, muziek: 'regen',

    init(cfg) {
      this.cfg = Object.assign({ lives: 3, moveSpeed: 540 }, cfg);
      this.reset();
    },

    reset() {
      const sz = Pix.size('clawd', S);
      this.p = { x: W / 2 - sz.w / 2, y: FLOOR - sz.h, w: sz.w, h: sz.h, vx: 0 };
      this.items = []; this.parts = []; this.pops = [];
      this.lives = this.cfg.lives; this.pts = 0; this.combo = 0; this.maxCombo = 0;
      this.t = 0; this.spawnT = 0.6; this.hurt = 0;
      this.over = false; this.shake = 0;
    },

    get feiten() { return { combo: this.maxCombo }; },
    get score() { return this.pts; },

    burst(x, y, n, color, power = 200) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), v = rnd(power * 0.3, power);
        this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: rnd(0.3, 0.7), max: 0.7, color, s: rnd(2, 5) });
      }
    },

    spawn() {
      const r = Math.random();
      const bugChance = 0.22 + Math.min(0.2, this.t * 0.004);
      const vy = Math.min(560, rnd(170, 230) + this.t * 5);
      if (r < bugChance) {
        const b = Pix.size('bug', 4);
        this.items.push({ type: 'bug', x: rnd(10, W - 10 - b.w), y: -b.h, w: b.w, h: b.h, vy: vy * 1.05 });
      } else if (r < bugChance + 0.05) {
        this.items.push({ type: 'gold', x: rnd(30, W - 30), y: -20, w: 34, h: 34, vy: vy * 1.25, rot: 0 });
      } else {
        this.items.push({ type: 'tok', x: rnd(20, W - 20), y: -16, w: 24, h: 24, vy, rot: rnd(0, 3) });
      }
    },

    update(dt, inp) {
      this.t += dt;
      this.shake = Math.max(0, this.shake - dt);
      this.hurt = Math.max(0, this.hurt - dt);
      for (const q of this.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 600 * dt; q.life -= dt; }
      this.parts = this.parts.filter((q) => q.life > 0);
      for (const q of this.pops) { q.y -= 40 * dt; q.life -= dt; }
      this.pops = this.pops.filter((q) => q.life > 0);
      if (this.over) return;

      // bewegen: toetsen of muis/vinger
      const p = this.p, k = inp.keys;
      const left = k.has('ArrowLeft') || k.has('KeyA'), right = k.has('ArrowRight') || k.has('KeyD');
      const oldX = p.x;
      if (left || right) {
        p.x += ((right ? 1 : 0) - (left ? 1 : 0)) * this.cfg.moveSpeed * dt;
      } else if (inp.pointerX != null) {
        p.x += (inp.pointerX - p.w / 2 - p.x) * Math.min(1, dt * 14);
      }
      p.x = Math.max(0, Math.min(W - p.w, p.x));
      p.vx = (p.x - oldX) / Math.max(dt, 1e-4);

      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawn(); this.spawnT = Math.max(0.24, 0.85 - this.t * 0.012); }

      const catchBox = { x: p.x + 4, y: p.y, w: p.w - 8, h: p.h - 8 };
      for (const it of this.items) {
        it.y += it.vy * dt;
        if (it.rot != null) it.rot += dt * 3;
        const box = it.type === 'bug' ? it : { x: it.x - it.w / 2, y: it.y - it.h / 2, w: it.w, h: it.h };
        if (hit(catchBox, box)) {
          it.dead = true;
          if (it.type === 'bug') {
            this.lives--; this.combo = 0; this.hurt = 0.6; this.shake = 0.25; Sound.sfx('au');
            this.burst(it.x + it.w / 2, it.y + it.h / 2, 18, '#ECE9E1', 260);
            this.pops.push({ x: it.x, y: it.y, text: 'bug!', life: 0.7, color: '#ECE9E1' });
            if (this.lives <= 0) {
              this.over = true; this.shake = 0.4;
              this.burst(p.x + p.w / 2, p.y + p.h / 2, 30, ORANGE, 320);
            }
          } else {
            this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
            Sound.sfx(it.type === 'gold' ? 'item' : 'ster');
            const mult = 1 + Math.floor(this.combo / 10);
            const gain = (it.type === 'gold' ? 50 : 10) * mult;
            this.pts += gain;
            this.burst(it.x, it.y, it.type === 'gold' ? 22 : 10, it.type === 'gold' ? LIGHT : ORANGE);
            this.pops.push({ x: it.x, y: it.y - 10, text: '+' + gain, life: 0.7, color: it.type === 'gold' ? LIGHT : ORANGE });
          }
        } else if (it.y - 20 > H) {
          it.dead = true;
          if (it.type !== 'bug') this.combo = 0; // gemiste token = combo weg
        }
      }
      this.items = this.items.filter((it) => !it.dead);
    },

    draw(ctx) {
      ctx.save();
      if (this.shake > 0) ctx.translate(rnd(-1, 1) * this.shake * 24, rnd(-1, 1) * this.shake * 24);

      ctx.fillStyle = '#0f0f0e';
      ctx.fillRect(-30, -30, W + 60, H + 60);

      // vallende "regen"-streepjes op de achtergrond
      ctx.fillStyle = 'rgba(217,119,87,0.10)';
      for (let i = 0; i < 40; i++) {
        const x = (i * 97) % W;
        const y = ((i * 53 + this.t * (60 + (i % 5) * 25)) % (H + 40)) - 20;
        ctx.fillRect(x, y, 2, 12);
      }

      Pix.decor.kasten(ctx, W, FLOOR, 0, this.t, { hoog: 130, kleur: '#131311', rand: '#1a1917', zaad: 70, licht: 0.5 });
      Pix.decor.wolken(ctx, W, 4, this.t * 8);

      ctx.fillStyle = ORANGE;
      ctx.fillRect(-30, FLOOR, W + 60, 2);

      for (const it of this.items) {
        if (it.type === 'bug') Pix.draw(ctx, Math.floor(this.t * 8) % 2 ? 'bug' : 'bug2', it.x, it.y, 4);
        else if (it.type === 'gold') {
          ctx.save();
          ctx.shadowColor = LIGHT; ctx.shadowBlur = 18;
          Pix.spark(ctx, it.x, it.y, 16, it.rot, LIGHT);
          ctx.restore();
        } else Pix.spark(ctx, it.x, it.y, 11, it.rot, ORANGE);
      }

      const p = this.p;
      const blinkHurt = this.hurt > 0 && Math.floor(this.hurt * 20) % 2;
      if (!blinkHurt || this.over) {
        ctx.save();
        ctx.translate(p.x + p.w / 2, p.y + p.h);
        ctx.rotate(Math.max(-0.2, Math.min(0.2, p.vx * 0.0003)));
        let spr = Math.abs(p.vx) > 40 && Math.floor(this.t * 12) % 2 ? 'clawd2' : 'clawd';
        if (this.over) spr = 'clawdDead';
        else if (this.t % 3.4 < 0.12) spr = 'clawdBlink';
        Pix.draw(ctx, spr, -p.w / 2, -p.h, S);
        ctx.restore();
      }

      for (const q of this.parts) {
        ctx.globalAlpha = Math.max(0, q.life / q.max);
        ctx.fillStyle = q.color;
        ctx.fillRect(q.x, q.y, q.s, q.s);
      }
      ctx.globalAlpha = 1;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      for (const q of this.pops) {
        ctx.globalAlpha = Math.max(0, q.life / 0.7);
        ctx.fillStyle = q.color;
        ctx.fillText(q.text, q.x - 14, q.y);
      }
      ctx.globalAlpha = 1;

      // levens als mini-Clawds + combo
      for (let i = 0; i < this.cfg.lives; i++) {
        ctx.globalAlpha = i < this.lives ? 1 : 0.2;
        Pix.draw(ctx, 'clawd', 18 + i * 30, 16, 2);
      }
      ctx.globalAlpha = 1;
      if (this.combo >= 3) {
        ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = ORANGE;
        ctx.textAlign = 'right';
        ctx.fillText(`combo ${this.combo}  ×${1 + Math.floor(this.combo / 10)}`, W - 18, 30);
        ctx.textAlign = 'left';
      }
      ctx.restore();
    },
  };

  (window.Games = window.Games || {}).catch = game;
})();
