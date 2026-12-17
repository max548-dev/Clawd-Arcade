// Clawd Run — endless runner door de terminal.
(function () {
  const W = 800, H = 450, GROUND = H - 64, S = 4;
  const ORANGE = '#D97757';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hit = (a, b, i = 5) =>
    a.x + i < b.x + b.w - i && a.x + a.w - i > b.x + i && a.y + i < b.y + b.h - i && a.y + a.h - i > b.y + i;

  const game = {
    id: 'run', W, H, geluid: true, muziek: 'ren',

    init(cfg) {
      this.cfg = Object.assign({ startSpeed: 320, maxSpeed: 760, accel: 9, gravity: 2300, jump: 780 }, cfg);
      this.reset();
    },

    reset() {
      const sz = Pix.size('clawd', S);
      this.p = { x: 110, y: GROUND - sz.h, w: sz.w, h: sz.h, vy: 0, jumps: 0, ground: true };
      this.obs = []; this.toks = []; this.parts = []; this.pops = [];
      this.speed = this.cfg.startSpeed;
      this.dist = 0; this.bonus = 0; this.t = 0;
      this.nextObs = 500; this.nextTok = 250;
      this.over = false; this.shake = 0;
    },

    get feiten() { return { tokens: this.bonus / 10 }; },
    get score() { return Math.floor(this.dist / 12) + this.bonus; },

    burst(x, y, n, color, power = 220) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), v = rnd(power * 0.3, power);
        this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: rnd(0.3, 0.7), max: 0.7, color, s: rnd(2, 5) });
      }
    },

    spawnObs() {
      const b = Pix.size('bug', S);
      const r = Math.random(), sc = this.score;
      if (sc > 200 && r < 0.22) {
        const base = GROUND - this.p.h - 10 - b.h; // net boven Clawd: niet springen!
        this.obs.push({ fly: true, x: W + 20, y: base, base, w: b.w, h: b.h, ph: rnd(0, 6) });
      } else if (sc > 80 && r < 0.5) {
        this.obs.push({ x: W + 20, y: GROUND - b.h, w: b.w, h: b.h });
        this.obs.push({ x: W + 24 + b.w, y: GROUND - b.h, w: b.w, h: b.h });
      } else {
        this.obs.push({ x: W + 20, y: GROUND - b.h, w: b.w, h: b.h });
      }
    },

    spawnToks() {
      const n = 3 + Math.floor(Math.random() * 3);
      const y = rnd(GROUND - 160, GROUND - 50);
      const arc = Math.random() < 0.5;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1);
        this.toks.push({ x: W + 30 + i * 36, y: arc ? y - Math.sin(k * Math.PI) * 40 : y, w: 20, h: 20, ph: i * 0.6 });
      }
    },

    update(dt, inp) {
      this.t += dt;
      this.shake = Math.max(0, this.shake - dt);
      for (const q of this.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 700 * dt; q.life -= dt; }
      this.parts = this.parts.filter((q) => q.life > 0);
      for (const q of this.pops) { q.y -= 40 * dt; q.life -= dt; }
      this.pops = this.pops.filter((q) => q.life > 0);
      if (this.over) return;

      const c = this.cfg, p = this.p;
      this.speed = Math.min(c.maxSpeed, this.speed + c.accel * dt);
      const dx = this.speed * dt;
      this.dist += dx;

      // springen (+ dubbele sprong), kort indrukken = lage sprong
      if (inp.action && p.jumps < 2) {
        p.vy = p.jumps === 0 ? -c.jump : -c.jump * 0.85;
        p.jumps++; p.ground = false; Sound.sfx('spring');
        this.burst(p.x + p.w / 2, p.y + p.h, 6, 'rgba(217,119,87,.6)', 120);
      }
      if (!inp.held && p.vy < -260) p.vy = -260;
      p.vy += c.gravity * dt;
      p.y += p.vy * dt;
      if (p.y >= GROUND - p.h) { p.y = GROUND - p.h; p.vy = 0; p.jumps = 0; p.ground = true; }

      // spawnen op afstand
      this.nextObs -= dx;
      if (this.nextObs <= 0) {
        this.spawnObs();
        const min = 260 + this.speed * 0.5;
        this.nextObs = rnd(min, min + 340);
      }
      this.nextTok -= dx;
      if (this.nextTok <= 0) { this.spawnToks(); this.nextTok = rnd(450, 950); }

      for (const o of this.obs) {
        o.x -= dx + (o.fly ? 50 * dt : 0);
        if (o.fly) o.y = o.base + Math.sin(this.t * 6 + o.ph) * 3;
      }
      this.obs = this.obs.filter((o) => o.x + o.w > -20);
      for (const t of this.toks) t.x -= dx;
      this.toks = this.toks.filter((t) => t.x > -30 && !t.got);

      // tokens pakken
      for (const t of this.toks) {
        if (hit(p, { x: t.x - 10, y: t.y - 10, w: t.w, h: t.h }, 2)) {
          t.got = true; this.bonus += 10; Sound.sfx('ster');
          this.burst(t.x, t.y, 10, ORANGE, 180);
          this.pops.push({ x: t.x, y: t.y - 12, text: '+10', life: 0.6 });
        }
      }

      // botsing
      for (const o of this.obs) {
        if (hit(p, o)) {
          this.over = true; this.shake = 0.35;
          this.burst(p.x + p.w / 2, p.y + p.h / 2, 30, ORANGE, 320);
          break;
        }
      }
    },

    draw(ctx) {
      ctx.save();
      if (this.shake > 0) ctx.translate(rnd(-1, 1) * this.shake * 24, rnd(-1, 1) * this.shake * 24);

      ctx.fillStyle = '#0f0f0e';
      ctx.fillRect(-30, -30, W + 60, H + 60);

      // serverruimte in twee lagen: ver weg schuift langzamer
      Pix.decor.kasten(ctx, W, GROUND, this.dist * 0.08, this.t, { breed: 46, hoog: 270, kleur: '#111110', rand: '#171614', zaad: 500, licht: 0.4 });
      Pix.decor.kasten(ctx, W, GROUND, this.dist * 0.22, this.t, { hoog: 170, licht: 0.7 });

      // prompt in de hoek
      ctx.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = 'rgba(236,233,225,.35)';
      ctx.fillText(`> clawd run --speed ${Math.round(this.speed)}`, 18, 30);

      // grond
      ctx.fillStyle = ORANGE;
      ctx.fillRect(-30, GROUND, W + 60, 2);
      ctx.fillStyle = 'rgba(217,119,87,.35)';
      const o2 = this.dist % 48;
      for (let x = -o2; x < W; x += 48) ctx.fillRect(x, GROUND + 14, 20, 2);
      const o3 = (this.dist * 1.2) % 70;
      for (let x = -o3; x < W; x += 70) ctx.fillRect(x + 30, GROUND + 32, 8, 2);

      for (const t of this.toks) Pix.spark(ctx, t.x, t.y + Math.sin(this.t * 4 + t.ph) * 3, 9, this.t * 2, ORANGE);

      const legs = Math.floor(this.t * 8) % 2 ? 'bug' : 'bug2';
      for (const o of this.obs) {
        if (o.fly) {
          const flap = Math.floor(this.t * 16) % 2 ? 6 : 2;
          ctx.fillStyle = 'rgba(236,233,225,.55)';
          ctx.fillRect(o.x + 4, o.y - flap, 10, 3);
          ctx.fillRect(o.x + o.w - 14, o.y - flap, 10, 3);
        }
        Pix.draw(ctx, legs, o.x, o.y, S);
      }

      const p = this.p;
      let spr = 'clawd';
      if (this.over) spr = 'clawdDead';
      else if (this.t % 3.2 < 0.12) spr = 'clawdBlink';
      else if (p.ground) spr = Math.floor(this.t * 12) % 2 ? 'clawd2' : 'clawd';
      Pix.draw(ctx, spr, p.x, p.y, S);

      for (const q of this.parts) {
        ctx.globalAlpha = Math.max(0, q.life / q.max);
        ctx.fillStyle = q.color;
        ctx.fillRect(q.x, q.y, q.s, q.s);
      }
      ctx.globalAlpha = 1;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      for (const q of this.pops) {
        ctx.globalAlpha = Math.max(0, q.life / 0.6);
        ctx.fillStyle = ORANGE;
        ctx.fillText(q.text, q.x - 14, q.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    },
  };

  (window.Games = window.Games || {}).run = game;
})();
