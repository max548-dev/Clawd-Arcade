// Context Snake — Clawd eet tokens en zijn context window groeit. Raak niets aan.
(function () {
  const W = 800, H = 450, C = 25, COLS = W / C, ROWS = H / C;
  const ORANGE = '#D97757', LIGHT = '#F5B593';
  const DIRS = {
    ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  };

  const game = {
    id: 'snake', W, H, geluid: true, muziek: 'slang', vegen: true,

    init(cfg) {
      this.cfg = Object.assign({ startStep: 0.12, minStep: 0.055 }, cfg);
      this.reset();
    },

    reset() {
      this.snake = [{ x: 8, y: 9 }, { x: 7, y: 9 }, { x: 6, y: 9 }];
      this.dir = [1, 0]; this.queue = [];
      this.stepT = 0; this.grow = 0;
      this.bugs = []; this.gold = null;
      this.eaten = 0; this.pts = 0; this.t = 0;
      this.over = false; this.shake = 0;
      this.fx = Pix.fx();
      this.food = this.free();
    },

    get feiten() { return { lengte: this.snake.length }; },
    get score() { return this.pts; },

    taken(x, y) {
      return this.snake.some((s) => s.x === x && s.y === y) || this.bugs.some((b) => b.x === x && b.y === y) ||
        (this.food && this.food.x === x && this.food.y === y) || (this.gold && this.gold.x === x && this.gold.y === y);
    },

    free(minDist = 0) {
      const h = this.snake[0];
      for (let i = 0; i < 800; i++) {
        const x = 1 + Math.floor(Math.random() * (COLS - 2)), y = 1 + Math.floor(Math.random() * (ROWS - 2));
        if (!this.taken(x, y) && Math.abs(x - h.x) + Math.abs(y - h.y) >= minDist) return { x, y };
      }
      return null;
    },

    die() {
      this.over = true; this.shake = 0.35;
      const h = this.snake[0];
      this.fx.burst(h.x * C + C / 2, h.y * C + C / 2, 30, ORANGE, 300);
    },

    step() {
      if (this.queue.length) this.dir = this.queue.shift();
      const h = this.snake[0];
      const n = { x: h.x + this.dir[0], y: h.y + this.dir[1] };
      const body = this.grow > 0 ? this.snake : this.snake.slice(0, -1); // staart schuift weg
      if (n.x < 0 || n.y < 0 || n.x >= COLS || n.y >= ROWS ||
        body.some((s) => s.x === n.x && s.y === n.y) || this.bugs.some((b) => b.x === n.x && b.y === n.y)) {
        return this.die();
      }
      this.snake.unshift(n);
      const cx = n.x * C + C / 2, cy = n.y * C + C / 2;

      if (this.food && n.x === this.food.x && n.y === this.food.y) {
        this.eaten++; this.pts += 10; this.grow += 1; Sound.sfx('hap');
        this.fx.burst(cx, cy, 10, ORANGE, 160);
        this.fx.pop(cx, cy - 14, '+10');
        this.food = this.free();
        if (this.eaten % 4 === 0 && this.bugs.length < 14) { const b = this.free(5); if (b) this.bugs.push(b); }
        if (this.eaten % 7 === 0 && !this.gold) { const g = this.free(); if (g) this.gold = { ...g, life: 6 }; }
      } else if (this.gold && n.x === this.gold.x && n.y === this.gold.y) {
        this.pts += 50; this.grow += 2; Sound.sfx('item');
        this.fx.burst(cx, cy, 20, LIGHT, 220);
        this.fx.pop(cx, cy - 14, '+50', LIGHT);
        this.gold = null;
      }

      if (this.grow > 0) this.grow--;
      else this.snake.pop();
    },

    update(dt, inp) {
      this.fx.update(dt);
      this.shake = Math.max(0, this.shake - dt);
      if (this.over) return;
      this.t += dt;

      for (const code of inp.presses) {
        const d = DIRS[code];
        if (!d) continue;
        const last = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
        if ((d[0] === last[0] && d[1] === last[1]) || (d[0] === -last[0] && d[1] === -last[1])) continue;
        if (this.queue.length < 3) this.queue.push(d);
      }

      if (this.gold && (this.gold.life -= dt) <= 0) this.gold = null;

      const interval = Math.max(this.cfg.minStep, this.cfg.startStep - this.eaten * 0.002);
      this.stepT += dt;
      while (this.stepT >= interval && !this.over) { this.stepT -= interval; this.step(); }
    },

    draw(ctx) {
      ctx.save();
      if (this.shake > 0) ctx.translate((Math.random() * 2 - 1) * this.shake * 20, (Math.random() * 2 - 1) * this.shake * 20);
      ctx.fillStyle = '#0f0f0e';
      ctx.fillRect(-30, -30, W + 60, H + 60);
      Pix.decor.raster(ctx, W, H, C);
      // het context window: hoe langer Clawd, hoe meer regels er vol staan
      ctx.fillStyle = 'rgba(217,119,87,0.07)';
      for (let r = 0; r < ROWS; r++) {
        const vol = Math.min(1, Math.max(0, this.snake.length / 4 - r));
        ctx.fillRect(C * (1 + (r * 3) % 4), r * C + 10, vol * C * (8 + (r * 7) % 18), 5);
      }
      ctx.strokeStyle = ORANGE; ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, W - 2, H - 2);

      ctx.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = 'rgba(236,233,225,.3)';
      ctx.fillText(`context: ${this.snake.length} tokens`, 14, H - 14);

      for (const b of this.bugs) Pix.draw(ctx, Math.floor(this.t * 6) % 2 ? 'bug' : 'bug2', b.x * C + 0.5, b.y * C + 3.5, 3);
      if (this.food) Pix.spark(ctx, this.food.x * C + C / 2, this.food.y * C + C / 2, 8, this.t * 2, ORANGE);
      if (this.gold && (this.gold.life > 2 || Math.floor(this.t * 8) % 2)) {
        ctx.save(); ctx.shadowColor = LIGHT; ctx.shadowBlur = 14;
        Pix.spark(ctx, this.gold.x * C + C / 2, this.gold.y * C + C / 2, 10, -this.t * 3, LIGHT);
        ctx.restore();
      }

      const n = this.snake.length;
      for (let i = n - 1; i >= 1; i--) {
        const s = this.snake[i];
        ctx.globalAlpha = 1 - (i / n) * 0.6;
        ctx.fillStyle = Pix.outfit.kleur || ORANGE;
        ctx.beginPath(); ctx.roundRect(s.x * C + 3, s.y * C + 3, C - 6, C - 6, 4); ctx.fill();
      }
      ctx.globalAlpha = 1;
      const h = this.snake[0];
      const spr = this.over ? 'clawdDead' : this.t % 3 < 0.12 ? 'clawdBlink' : 'clawd';
      Pix.draw(ctx, spr, h.x * C + 1.5, h.y * C + 4.5, 2);

      this.fx.draw(ctx);
      ctx.restore();
    },
  };

  (window.Games = window.Games || {}).snake = game;
})();
