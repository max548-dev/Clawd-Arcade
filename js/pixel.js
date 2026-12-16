// Pixel-sprites: Clawd (het Claude Code poppetje), bugs en de ✻ token.
(function () {
  const PAL = { o: '#D97757', k: '#141413', w: '#ECE9E1' };

  const body = ['..ooooooo..', '..okoooko..', '..okoooko..', 'ooooooooooo', 'ooooooooooo', '..ooooooo..'];
  const SPR = {
    clawd: [...body, '..o.o.o.o..', '..o.o.o.o..'],
    clawd2: [...body, '..o.o.o.o..', '.o..o.o..o.'],
    clawdBlink: ['..ooooooo..', '..ooooooo..', '..okoooko..', ...body.slice(3), '..o.o.o.o..', '..o.o.o.o..'],
    clawdDead: ['..ooooooo..', '..ooooooo..', '..kkoookk..', ...body.slice(3), '..o.o.o.o..', '..o.o.o.o..'],
    bug: ['.w....w.', '..w..w..', '.wwwwww.', 'wwkwwkww', '.wwwwww.', 'w.w..w.w'],
    bug2: ['.w....w.', '..w..w..', '.wwwwww.', 'wwkwwkww', '.wwwwww.', '.w.ww.w.'],
    // virussen en voorwerpen uit hoofdstuk 3 en 4
    worm: ['.......ww.', '......wkwk', '.ww...wwww', 'wwww..www.', 'ww.wwwwww.', 'w...www...'],
    paard: ['......ww..', '.....wwkw.', '.....wwwww', 'wwwwwwww..', 'wwwwwwww..', 'w.wwwwww..', '..w....w..', '.www..www.'],
    oog: ['..wwwww..', '.wwwwwww.', 'wwwkkkwww', 'wwwkkkwww', '.wwwwwww.', '..wwwww..'],
    slot: ['..wwww..', '.ww..ww.', '.w....w.', 'wwwwwwww', 'wwwkkwww', 'wwwkkwww', 'wwwwwwww', 'wwwwwwww'],
    foto: ['wwwwwwww', 'wkkkkkkw', 'wkkwwkkw', 'wkwwwwkw', 'wkkwwkkw', 'wkwwwwkw', 'wwwwwwww', 'wwwwwwww'],
    beker: ['........', 'ww......', 'wwwwwww.', 'wkkwwkww', 'wwwwwwww', 'wwwwwww.', 'ww......'],
    // geheime superbaas: een berg dozen
    berg: ['.....ww.....', '....wwww....', '...wkwwkw...', '...wwwwww...', '..wwkwwkww..', '.wwwwkkwwww.', '.wkwwwwwwkw.', 'wwwwkwwkwwww', 'wkwwwwwwwwkw', 'wwwwkwwkwwww'],
    kast: ['wwwwwwwwww', 'wkkkkkkkkw', 'wkwwkkwwkw', 'wwwwwwwwww', 'wkkkkkkkkw', 'wkwwkkwwkw', 'wwwwwwwwww', 'wkkkkkkkkw', 'wkwwkkwwkw', 'wwwwwwwwww'],
  };

  function draw(ctx, name, x, y, s, tint) {
    const m = SPR[name];
    const look = !tint && name.startsWith('clawd') ? Pix.outfit : null; // de kleren die de speler heeft gekozen
    if (look && look.kleur) tint = look.kleur;
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m[r].length; c++) {
        const ch = m[r][c];
        if (ch === '.') continue;
        ctx.fillStyle = tint && ch !== 'k' ? tint : PAL[ch];
        ctx.fillRect(Math.round(x + c * s), Math.round(y + r * s), Math.ceil(s), Math.ceil(s));
      }
    }
    if (look) for (const a of look.accs) acc(ctx, a, x, y, s, performance.now() / 1000);
  }

  // Accessoires op een Clawd-lijf. a: { acc, accColor? }, x/y = linksboven van de sprite
  function acc(ctx, a, x, y, s, t = 0) {
    const px = (cx, cy, w = 1, h = 1) => ctx.fillRect(Math.round(x + cx * s), Math.round(y + cy * s), Math.ceil(w * s), Math.ceil(h * s));
    switch (a.acc) {
      case 'hat':
        ctx.fillStyle = '#5a3f85'; px(2, -1, 7); px(3, -2, 5); px(4, -3, 3); px(5, -4);
        ctx.fillStyle = '#F2D16B'; px(5, -2); break;
      case 'cap':
        ctx.fillStyle = a.accColor || '#4a4741'; px(2, -1, 7); px(3, -2, 5); px(9, -1, 2); break;
      case 'glasses':
        ctx.strokeStyle = '#141413'; ctx.lineWidth = Math.max(1, s * 0.4);
        ctx.strokeRect(x + 2.4 * s, y + 0.6 * s, 2.2 * s, 2.6 * s); ctx.strokeRect(x + 6.4 * s, y + 0.6 * s, 2.2 * s, 2.6 * s);
        ctx.fillStyle = '#141413'; px(4.6, 1.4, 1.8, 0.4); break;
      case 'zonnebril':
        ctx.fillStyle = '#141413'; px(2, 1, 7, 0.6); px(2.5, 1, 2.6, 1.9); px(6, 1, 2.6, 1.9);
        ctx.fillStyle = '#7FA7E8'; px(3, 1.3, 0.7, 0.5); px(6.5, 1.3, 0.7, 0.5); break;
      case 'snor':
        ctx.fillStyle = '#3a241b'; px(3.5, 3.2, 4, 0.8); px(3, 3.7, 1, 0.8); px(7, 3.7, 1, 0.8); break;
      case 'antenna':
        ctx.fillStyle = '#2a2a2a'; px(5, -2, 1, 2);
        ctx.fillStyle = Math.floor(t * 3) % 2 ? '#ffffff' : a.accColor || '#B5F0E6'; px(4.5, -3.5, 2, 1.5); break;
      case 'leaf':
        ctx.fillStyle = '#3f6b2f'; px(5, -1); px(6, -2, 2); px(6, -3); break;
      case 'scarf':
        ctx.fillStyle = a.accColor || '#E8D5A3'; px(2, 3, 7, 1); px(7, 4, 1, 2); break;
      case 'halo':
        ctx.strokeStyle = '#F2D16B'; ctx.lineWidth = Math.max(1, s * 0.5);
        ctx.beginPath(); ctx.ellipse(x + 5.5 * s, y - 1.6 * s, 3 * s, 0.8 * s, 0, 0, Math.PI * 2); ctx.stroke(); break;
      case 'kroon':
        ctx.fillStyle = '#F2D16B'; px(3, -1, 5); px(3, -2); px(5, -2.6, 1, 1.6); px(7, -2);
        ctx.fillStyle = '#C0392B'; px(5.1, -0.8, 0.8, 0.6); break;
      case 'feest':
        ctx.fillStyle = '#C94FD6'; px(3.5, -1, 4); px(4, -2, 3);
        ctx.fillStyle = '#7FA7E8'; px(4.5, -3, 2);
        ctx.fillStyle = '#F2D16B'; px(5, -4); px(4.2, -1.7, 0.7, 0.7); px(6, -0.8, 0.7, 0.7); break;
      case 'propeller': {
        ctx.fillStyle = '#C0392B'; px(2.5, -1, 3); ctx.fillStyle = '#4F7FC4'; px(5.5, -1, 3);
        ctx.fillStyle = '#ECE9E1'; px(5.2, -2, 0.6, 1);
        const b = 1 + Math.abs(Math.sin(t * 14)) * 5; px(5.5 - b / 2, -2.6, b, 0.7); break;
      }
      case 'glitch':
        if (Math.floor(t * 10) % 3 === 0) {
          const r = (a2, b) => a2 + Math.random() * (b - a2);
          ctx.fillStyle = 'rgba(201,79,214,.8)'; px(r(-2, 4), Math.floor(r(0, 7)), r(3, 7), 1);
          ctx.fillStyle = 'rgba(255,77,109,.6)'; px(r(4, 10), Math.floor(r(0, 7)), r(2, 5), 1);
        }
        break;
      case 'spinner':
        ctx.strokeStyle = PAL.w; ctx.lineWidth = Math.max(1, s * 0.5);
        ctx.beginPath(); ctx.arc(x + 5.5 * s, y - 2.5 * s, 1.6 * s, t * 6, t * 6 + 4.5); ctx.stroke(); break;
    }
  }

  function size(name, s) {
    return { w: SPR[name][0].length * s, h: SPR[name].length * s };
  }

  function toDataURL(name, s) {
    const { w, h } = size(name, s);
    const cv = document.createElement('canvas');
    const boven = name.startsWith('clawd') && Pix.outfit.accs.length ? 4 * s : 0; // ruimte voor een hoed
    cv.width = w; cv.height = h + boven;
    draw(cv.getContext('2d'), name, 0, boven, s);
    return cv.toDataURL();
  }

  // ✻ — acht armen, afgeronde uiteinden
  function spark(ctx, x, y, r, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, r * 0.3);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4;
      ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(-Math.cos(a) * r, -Math.sin(a) * r);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Deeltjes en zwevende "+10" teksten, herbruikbaar per spel
  function fx() {
    return {
      parts: [], pops: [],
      burst(x, y, n, color, power = 200) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, v = power * (0.3 + Math.random() * 0.7);
          this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, life: 0.3 + Math.random() * 0.4, s: 2 + Math.random() * 3, color });
        }
      },
      pop(x, y, text, color = PAL.o) { this.pops.push({ x, y, text, color, life: 0.7 }); },
      update(dt) {
        for (const q of this.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 650 * dt; q.life -= dt; }
        this.parts = this.parts.filter((q) => q.life > 0);
        for (const q of this.pops) { q.y -= 40 * dt; q.life -= dt; }
        this.pops = this.pops.filter((q) => q.life > 0);
      },
      draw(ctx) {
        for (const q of this.parts) {
          ctx.globalAlpha = Math.max(0, q.life / 0.7);
          ctx.fillStyle = q.color;
          ctx.fillRect(q.x, q.y, q.s, q.s);
        }
        ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        for (const q of this.pops) {
          ctx.globalAlpha = Math.max(0, q.life / 0.7);
          ctx.fillStyle = q.color;
          ctx.fillText(q.text, q.x, q.y);
        }
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
      },
    };
  }

  // outfit wordt gezet door js/profiel.js: { kleur, accs: [{ acc, accColor? }] }
  const Pix = window.Pix = { PAL, SPR, draw, acc, size, toDataURL, spark, fx, outfit: { kleur: null, accs: [] } };
})();
