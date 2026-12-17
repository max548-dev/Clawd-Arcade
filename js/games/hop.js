// Clawd Hop — stuiter zo hoog mogelijk omhoog over de platforms.
(function () {
  const W = 800, H = 450, S = 4, FLOOR = H - 60;
  const ORANGE = '#D97757', LIGHT = '#F5B593', CREAM = '#ECE9E1';
  const rnd = (a, b) => a + Math.random() * (b - a);

  const game = {
    id: 'hop', W, H, geluid: true, muziek: 'hop',

    init(cfg) {
      this.cfg = Object.assign({ gravity: 1500, bounce: 740, moveSpeed: 440 }, cfg);
      this.reset();
    },

    reset() {
      const sz = Pix.size('clawd', S);
      this.p = { x: W / 2 - sz.w / 2, y: FLOOR - sz.h, w: sz.w, h: sz.h, vy: -this.cfg.bounce, vx: 0, sq: 0 };
      this.startY = this.p.y;
      this.plats = [{ x: -20, y: FLOOR, w: W + 40, type: 'ground' }];
      this.toks = [];
      this.camY = 0; this.topY = FLOOR; this.climb = 0; this.bonus = 0;
      this.t = 0; this.over = false;
      this.fx = Pix.fx();
      this.gen();
    },

    get feiten() { return { hoogte: Math.floor(this.climb / 10) }; },
    get score() { return Math.floor(this.climb / 10) + this.bonus; },

    gen() {
      while (this.topY > this.camY - 120) {
        const climb = FLOOR - this.topY;
        this.topY -= rnd(60, Math.min(150, 80 + climb * 0.012));
        const w = Math.max(64, 110 - climb * 0.004);
        const x = rnd(10, W - 10 - w);
        const moving = climb > 1500 && Math.random() < 0.28;
        this.plats.push({ x, y: this.topY, w, type: moving ? 'move' : 'normal', vx: moving ? rnd(60, 150) * (Math.random() < 0.5 ? -1 : 1) : 0 });
        if (climb > 400 && Math.random() < 0.3) {
          this.plats.push({ x: rnd(10, W - 10 - w), y: this.topY - rnd(20, 40), w, type: 'break', vy: 0 });
        }
        if (Math.random() < 0.2) this.toks.push({ x: x + w / 2, y: this.topY - 45, ph: rnd(0, 6) });
      }
    },

    update(dt, inp) {
      this.fx.update(dt);
      this.t += dt;
      const p = this.p, c = this.cfg;
      for (const pl of this.plats) {
        if (pl.type === 'move') { pl.x += pl.vx * dt; if (pl.x < 0 || pl.x + pl.w > W) pl.vx *= -1; }
        if (pl.broken) { pl.vy += c.gravity * dt; pl.y += pl.vy * dt; }
      }
      if (this.over) return;

      // links/rechts
      const k = inp.keys;
      const left = k.has('ArrowLeft') || k.has('KeyA'), right = k.has('ArrowRight') || k.has('KeyD');
      const oldX = p.x;
      if (left || right) {
        p.x += ((right ? 1 : 0) - (left ? 1 : 0)) * c.moveSpeed * dt;
        if (p.x + p.w / 2 < 0) p.x += W;
        if (p.x + p.w / 2 > W) p.x -= W;
      } else if (inp.pointerX != null) {
        p.x += (inp.pointerX - p.w / 2 - p.x) * Math.min(1, dt * 10);
      }
      p.vx = (p.x - oldX) / Math.max(dt, 1e-4);

      // val + stuiter
      const prevBottom = p.y + p.h;
      p.vy += c.gravity * dt;
      p.y += p.vy * dt;
      p.sq = Math.max(0, p.sq - dt);
      if (p.vy > 0) {
        for (const pl of this.plats) {
          if (pl.broken) continue;
          if (prevBottom <= pl.y && p.y + p.h >= pl.y && p.x + p.w - 8 > pl.x && p.x + 8 < pl.x + pl.w) {
            if (pl.type === 'break') {
              pl.broken = true; Sound.sfx('mis');
              this.fx.burst(p.x + p.w / 2, pl.y, 10, CREAM, 150);
              continue;
            }
            p.y = pl.y - p.h; p.vy = -c.bounce; p.sq = 0.12; Sound.sfx('boing');
            this.fx.burst(p.x + p.w / 2, pl.y, 5, 'rgba(217,119,87,.7)', 110);
            break;
          }
        }
      }

      // tokens
      for (const t of this.toks) {
        if (!t.got && Math.hypot(t.x - (p.x + p.w / 2), t.y - (p.y + p.h / 2)) < 28) {
          t.got = true; this.bonus += 25; Sound.sfx('ster');
          this.fx.burst(t.x, t.y, 12, ORANGE, 180);
          this.fx.pop(t.x, t.y - 14, '+25');
        }
      }

      // camera volgt omhoog, nooit omlaag
      const target = p.y - H * 0.42;
      if (target < this.camY) this.camY = target;
      this.climb = Math.max(this.climb, this.startY - p.y);

      this.gen();
      const cut = this.camY + H + 80;
      this.plats = this.plats.filter((pl) => pl.y < cut);
      this.toks = this.toks.filter((t) => t.y < cut && !t.got);

      if (p.y > this.camY + H + 30) {
        this.over = true;
        this.fx.burst(p.x + p.w / 2, this.camY + H - 4, 30, ORANGE, 340);
      }
    },

    draw(ctx) {
      ctx.fillStyle = '#0f0f0e';
      ctx.fillRect(0, 0, W, H);
      // van de serverruimte, door de wolken, naar de sterren
      const op = -this.camY;
      Pix.decor.sterren(ctx, W, H, op * 0.1, this.t, Math.min(1, op / 2500));
      if (op * 0.4 < 320) Pix.decor.kasten(ctx, W, FLOOR + 180 + op * 0.4, 0, this.t, { hoog: 430, licht: 0.6, zaad: 20 });
      for (let i = 0; i < 3; i++) {
        const y = ((op * 0.3 + i * 230) % 690) - 80;
        if (op * 0.3 > y + 80) Pix.decor.wolken(ctx, W, y, this.t * (5 + i * 3) + i * 900, '#1a1917');
      }

      ctx.save();
      ctx.translate(0, -this.camY);

      for (const pl of this.plats) {
        if (pl.type === 'ground') {
          ctx.fillStyle = '#0f0f0e'; ctx.fillRect(0, pl.y, W, H); // de kasten staan achter de vloer
          ctx.fillStyle = ORANGE; ctx.fillRect(0, pl.y, W, 2);
          ctx.fillStyle = 'rgba(217,119,87,.35)';
          for (let x = 0; x < W; x += 48) ctx.fillRect(x, pl.y + 14, 20, 2);
        } else if (pl.type === 'break') {
          ctx.globalAlpha = pl.broken ? 0.4 : 1;
          ctx.fillStyle = CREAM;
          for (let x = pl.x; x < pl.x + pl.w; x += 14) ctx.fillRect(x, pl.y, Math.min(9, pl.x + pl.w - x), 6);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = pl.type === 'move' ? LIGHT : ORANGE;
          ctx.beginPath(); ctx.roundRect(pl.x, pl.y, pl.w, 8, 4); ctx.fill();
        }
      }

      for (const t of this.toks) Pix.spark(ctx, t.x, t.y + Math.sin(this.t * 4 + t.ph) * 3, 9, this.t * 2, ORANGE);

      const p = this.p;
      const spr = this.over ? 'clawdDead' : p.vy < 0 ? 'clawd2' : 'clawd';
      const drawAt = (x) => {
        ctx.save();
        ctx.translate(x + p.w / 2, p.y + p.h);
        const q = p.sq > 0 ? 0.25 : 0;
        ctx.scale(1 + q, 1 - q);
        ctx.rotate(Math.max(-0.2, Math.min(0.2, p.vx * 0.0004)));
        Pix.draw(ctx, spr, -p.w / 2, -p.h, S);
        ctx.restore();
      };
      drawAt(p.x);
      if (p.x < 0) drawAt(p.x + W);           // half door de rand: aan de andere kant ook tekenen
      if (p.x + p.w > W) drawAt(p.x - W);

      this.fx.draw(ctx);
      ctx.restore();

      ctx.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = 'rgba(236,233,225,.45)';
      ctx.fillText(`> hoogte ${Math.floor(this.climb / 10)}m`, 18, 28);
    },
  };

  (window.Games = window.Games || {}).hop = game;
})();
