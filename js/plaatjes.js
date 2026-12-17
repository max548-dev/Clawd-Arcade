// Plaatjes op de startpagina: per spel een klein tafereel, getekend met dezelfde sprites als in het spel.
// Elk plaatje is een functie (ctx, b, h, f): b en h zijn de maten, f telt de animatiestapjes.
(function () {
  const ORANGE = '#D97757', LIGHT = '#F5B593', CREAM = '#ECE9E1';
  const lijf = (f) => (f % 14 === 0 ? 'clawdBlink' : f % 2 ? 'clawd2' : 'clawd');
  const bug = (f) => (f % 2 ? 'bug' : 'bug2');
  const grond = (ctx, b, y) => { ctx.fillStyle = ORANGE; ctx.fillRect(0, y, b, 2); };

  const TEKEN = {
    run(ctx, b, h, f) {
      const g = h - 26;
      Pix.decor.kasten(ctx, b, g, f * 2, f * 0.2);
      grond(ctx, b, g);
      ctx.fillStyle = 'rgba(217,119,87,.35)';
      for (let x = -(f * 8) % 48; x < b; x += 48) ctx.fillRect(x, g + 12, 20, 2);
      Pix.draw(ctx, f % 2 ? 'clawd2' : 'clawd', 60, g - 62, 5);
      ctx.fillStyle = 'rgba(217,119,87,.5)';
      for (let i = 0; i < 3; i++) ctx.fillRect(22 + ((f + i) % 3) * 6, g - 48 + i * 14, 20, 3);
      for (let i = 0; i < 3; i++) Pix.spark(ctx, 170 + i * 34, g - 72 - Math.sin((i / 2) * Math.PI) * 18, 9, f * 0.2, ORANGE);
      Pix.draw(ctx, bug(f), b - 108, g - 30, 5);
    },
    catch(ctx, b, h, f) {
      const g = h - 18;
      Pix.decor.wolken(ctx, b, 6, f * 0.8);
      for (let i = 0; i < 9; i++) {
        const x = 24 + ((i * 89) % (b - 48)), y = ((i * 47 + f * 6) % (h + 10)) - 10;
        if (i === 4) Pix.draw(ctx, bug(f), x, y, 4);
        else if (y < g - 12) Pix.spark(ctx, x, y, i === 7 ? 13 : 9, f * 0.2 + i, i === 7 ? LIGHT : ORANGE);
      }
      grond(ctx, b, g);
      Pix.draw(ctx, lijf(f), b / 2 - 33 + Math.round(Math.sin(f * 0.25) * 40), g - 48, 6);
    },
    squash(ctx, b, h, f) {
      const wie = Math.floor(f / 8) % 3;
      for (let i = 0; i < 3; i++) {
        const w = (b - 64) / 3, x = 16 + i * (w + 16), y = 22, hh = h - 44;
        ctx.fillStyle = '#171715'; ctx.fillRect(x, y, w, hh);
        ctx.fillStyle = '#24231f'; ctx.fillRect(x, y, w, 16);
        ['#D97757', '#5b574f', '#5b574f'].forEach((k, j) => { ctx.fillStyle = k; ctx.fillRect(x + 7 + j * 9, y + 6, 5, 5); });
        ctx.fillStyle = '#2f2d29';
        [0.6, 0.45, 0.7, 0.35].forEach((l, j) => ctx.fillRect(x + 9 + (j % 2) * 10, y + 28 + j * 13, w * l, 4));
        if (i === wie) Pix.draw(ctx, bug(f), x + w / 2 - 24, y + hh - 40, 6, i === 1 ? ORANGE : null);
      }
    },
    snake(ctx, b, h, f) {
      const c = 24, y = Math.floor(h / 2 / c) * c;
      Pix.decor.raster(ctx, b, h, c);
      const pad = [[2, 1], [2, 0], [1, 0], [0, 0], [0, -1], [0, -2], [-1, -2], [-2, -2], [-3, -2]];
      pad.forEach(([dx, dy], i) => {
        if (!i) return;
        ctx.globalAlpha = 1 - (i / pad.length) * 0.6; ctx.fillStyle = Pix.outfit.kleur || ORANGE;
        ctx.beginPath(); ctx.roundRect(c * (7 + dx) + 2, y + c * (dy + 1) + 2, c - 4, c - 4, 4); ctx.fill();
      });
      ctx.globalAlpha = 1;
      Pix.draw(ctx, f % 14 === 0 ? 'clawdBlink' : 'clawd', c * 9 + 1, y + c * 2 + 4, 2);
      Pix.spark(ctx, c * 12.5, y + c * 2.5, 9 + (f % 4 < 2 ? 1 : 0), f * 0.15, ORANGE);
      Pix.draw(ctx, bug(f), c * 12, y - c + 4, 3);
    },
    hop(ctx, b, h, f) {
      Pix.decor.wolken(ctx, b, h * 0.3, f * 0.4);
      ctx.fillStyle = ORANGE;
      for (const [x, y, w] of [[0.1, 0.84, 84], [0.42, 0.72, 90], [0.14, 0.4, 76]]) { ctx.beginPath(); ctx.roundRect(b * x, h * y, w, 8, 4); ctx.fill(); }
      ctx.fillStyle = LIGHT; ctx.beginPath(); ctx.roundRect(b * 0.7 + Math.sin(f * 0.3) * 14, h * 0.46, 76, 8, 4); ctx.fill();
      ctx.fillStyle = CREAM; for (let i = 0; i < 5; i++) ctx.fillRect(b * 0.72 + i * 14, h * 0.88, 9, 6);
      const hoog = Math.abs(Math.sin(f * 0.35)) * 46;
      Pix.draw(ctx, hoog > 12 ? 'clawd2' : 'clawd', b * 0.42 + 17, h * 0.72 - 40 - hoog, 5);
      Pix.spark(ctx, b * 0.7 + 38, h * 0.22, 10, f * 0.2, ORANGE);
    },
    toren(ctx, b, h, f) {
      Pix.decor.raster(ctx, b, h, 24);
      const pad = [[-10, h * 0.28], [b * 0.4, h * 0.28], [b * 0.4, h * 0.72], [b - 50, h * 0.72]];
      const lijn = (k, w) => { ctx.strokeStyle = k; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath(); pad.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); };
      lijn('#3a2c25', 36); lijn('#1e1a17', 32);
      for (let i = 0; i < 4; i++) {
        let s = (f * 4 + i * 95) % (b + h * 0.44 - 60), x = s, y = h * 0.28;
        if (s > b * 0.4) { x = b * 0.4; y += Math.min(h * 0.44, s - b * 0.4); s -= b * 0.4 + h * 0.44; if (s > 0) x += s; }
        Pix.draw(ctx, bug(f + i), x - 12, y - 9, 3);
      }
      Pix.draw(ctx, 'kast', b - 62, h * 0.72 - 25, 5, '#9DB4C0');
      Pix.draw(ctx, lijf(f), b * 0.14, h * 0.56, 4);
      Pix.draw(ctx, lijf(f + 5), b * 0.56, h * 0.2, 4, '#7FB069');
      Pix.acc(ctx, { acc: 'leaf' }, b * 0.56, h * 0.2, 4);
      Pix.spark(ctx, b * 0.56 - 12 - (f % 4) * 8, h * 0.3 + (f % 4) * 5, 5, f, ORANGE);
    },
    rpg(ctx, b, h, f) {
      const g = h - 46, m = b / 2;
      // nacht boven Terminalia: sterren, bomen en het gebroken kristal
      Pix.decor.sterren(ctx, b, g - 20, 0, f * 0.2);
      const gloed = ctx.createRadialGradient(m, g - 70, 5, m, g - 70, 150);
      gloed.addColorStop(0, 'rgba(217,119,87,.34)'); gloed.addColorStop(1, 'rgba(217,119,87,0)');
      ctx.fillStyle = gloed; ctx.fillRect(m - 150, 0, 300, h);
      ctx.fillStyle = '#151b12'; ctx.fillRect(0, g, b, h - g);
      ctx.fillStyle = '#2c241d'; ctx.fillRect(0, g + 12, b, 18);
      for (let i = 0; i * 44 < b; i++) {
        const x = i * 44, y = g - 34 - (i % 3) * 6;
        if (Math.abs(x + 18 - m) < 70) continue;
        ctx.fillStyle = '#33241b'; ctx.fillRect(x + 14, g - 10, 8, 12);
        ctx.fillStyle = '#1f3019'; ctx.fillRect(x, y + 6, 36, g - y - 14); ctx.fillRect(x + 6, y, 24, 8);
        ctx.fillStyle = '#2b4422'; ctx.fillRect(x + 6, y + 8, 12, 8);
      }
      // sokkel en kristal, met een losse scherf
      ctx.fillStyle = '#3a3733'; ctx.fillRect(m - 22, g - 14, 44, 16); ctx.fillStyle = '#4a4741'; ctx.fillRect(m - 28, g - 18, 56, 6);
      const z = g - 72 + Math.round(Math.sin(f * 0.25) * 4);
      const vlak = (kleur, ...p) => { ctx.fillStyle = kleur; ctx.beginPath(); p.forEach(([x, y]) => ctx.lineTo(m + x, z + y)); ctx.fill(); };
      vlak(ORANGE, [0, -40], [-24, 0], [0, 40], [-5, 14], [4, 2], [-4, -14]);
      vlak(LIGHT, [5, -38], [28, -2], [5, 38], [1, 16], [10, 2], [2, -14]);
      vlak('#B85C3E', [40, -30], [47, -20], [40, -8], [34, -20]);
      const groep = [[-190, 5, '#8E6BBF', 'hat'], [-118, 4, '#7FB069', 'leaf'], [62, 5, '#5B8DEF', 'scarf'], [136, 5, '#E6C34A', 'glasses']];
      groep.forEach(([x, s, kleur, acc], i) => {
        const y = g + 22 - 8 * s;
        Pix.draw(ctx, lijf(f + i * 3), m + x, y, s, kleur); Pix.acc(ctx, { acc }, m + x, y, s, f * 0.2);
      });
      Pix.draw(ctx, lijf(f), m - 50, g + 36 - 64, 8);
    },
  };

  // Icoontjes van de prestaties, per badge-id. o = oranje, w = crème, y = goud, g = groen, b = blauw, d = donker
  const KLEUR = { o: ORANGE, w: CREAM, y: '#F2D16B', g: '#7FB069', b: '#7FA7E8', d: '#4a4741' };
  const ICOON = {
    eerste: ['wwwwwwwww', 'wddddddow', 'wdddddddw', 'wdodddddw', 'wddoddddw', 'wdoddoodw', 'wdddddddw', 'wwwwwwwww'],
    vaste_klant: ['..w..w...', '...w..w..', '.........', 'ooooooo..', 'ooooooooo', 'ooooooo.o', 'ooooooooo', '.ooooo...', 'wwwwwwwww'],
    alleseter: ['..ooooo..', '.ooooooo.', 'ooodooo..', 'oooooo...', 'ooooo..y.', 'oooooo...', 'ooooooo..', '.ooooooo.', '..ooooo..'],
    sprinter: ['...ooo...', '...ooo...', 'w..oooo..', '...ooooo.', 'ww.oooooo', '...oooooo', 'w..wwwwww', '...w.w.w.'],
    regendans: ['...bbb...', '.bbbbbbb.', 'bbbbbbbbb', 'bbbbbbbbb', '.........', '.o..o..o.', '.........', 'o..o..o..', '..o..o..o'],
    pletter: ['.wwwwwww.', '.wdddddw.', '.wwwwwww.', '....o....', '....o....', '....o....', '.........', 'g.ggggg.g', '.gggggggg'],
    lang_verhaal: ['ooooooo..', 'ooooooo..', '.....oo..', 'ooooooo..', 'ooooooo..', 'oo.......', 'ooooooodo', 'ooooooooo'],
    hoogvlieger: ['....o....', '...ooo...', '..ooooo..', '.ooooooo.', '...ooo...', '...ooo...', '.........', 'wwwwwwwww', '.wwwwwww.'],
    uptime: ['ooooooooo', 'ooooooooo', 'ooooooowo', 'oooooowoo', 'owooowooo', 'oowowoooo', '.oowoooo.', '..ooooo..', '...ooo...'],
    datacenter: ['wwwwwwwww', 'wgdddddow', 'wwwwwwwww', 'wgdddddgw', 'wwwwwwwww', 'wodddddgw', 'wwwwwwwww', 'w.......w'],
    dagritme: ['....y....', '.y..y..y.', '...yyy...', '..yyyyy..', 'yyyyyyyyy', '..yyyyy..', '...yyy...', '.y..y..y.', '....y....'],
    gewoonte: ['.w.....w.', 'ooooooooo', 'ooooooooo', 'wwwwwwwww', 'wowowowow', 'wwwwwwwww', 'wowowowww', 'wwwwwwwww'],
    debugger: ['.......ww', '......www', '.....www.', '....www..', 'o..www...', 'oowww....', '.ooo.....', 'oo.oo....', 'o...o....'],
    held: ['y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yyyyyyyyy', 'yoyybyyoy', 'yyyyyyyyy', '.........', 'yyyyyyyyy'],
    alle_eindes: ['o...b...g', 'o...b...g', '.o..b..g.', '..o.b.g..', '...www...', '....w....', '....w....', '....w....'],
    behulpzaam: ['.oo...oo.', 'oooo.oooo', 'owooooooo', 'owooooooo', '.ooooooo.', '..ooooo..', '...ooo...', '....o....'],
    verzamelaar: ['oooo.oooo', 'owwwowwwo', 'owdwowdwo', 'owwwowwwo', 'owdwowdwo', 'owwwowwwo', 'oooo.oooo', '....o....'],
    opgeruimd: ['...www...', 'wwwwwwwww', '.........', '.wwwwwww.', '.wowowow.', '.wowowow.', '.wowowow.', '.wowowow.', '.wwwwwww.'],
    nog_een_keer: ['..oooo.o.', '.oo..ooo.', 'oo...ooo.', 'o........', 'o.......o', '........o', '.ooo...oo', '.ooo..oo.', '.o.oooo..'],
  };
  function icoon(id, gehaald) {
    const m = ICOON[id] || Pix.SPR.clawd, s = 4, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    cv.width = cv.height = 11 * s; cv.className = 'icoon'; cv.setAttribute('aria-hidden', 'true');
    const x0 = Math.floor((11 - m[0].length) / 2), y0 = Math.floor((11 - m.length) / 2);
    const grijs = { d: '#24221f', w: '#69655d', y: '#69655d' }; // nog op slot: alleen het silhouet in grijstinten
    m.forEach((rij, r) => [...rij].forEach((k, c) => {
      if (k === '.') return;
      ctx.fillStyle = gehaald ? KLEUR[k] || '#141413' : grijs[k] || '#4d4942';
      ctx.fillRect((x0 + c) * s, (y0 + r) * s, s, s);
    }));
    return cv;
  }

  // Maakt een canvas met het plaatje van een spel. stap(f) tekent het volgende beeld.
  window.Plaatjes = {
    icoon, ICOON,
    maak(id, b, h) {
      const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
      cv.width = b * 2; cv.height = h * 2; cv.className = 'plaatje';
      cv.setAttribute('aria-hidden', 'true');
      const stap = (f) => {
        ctx.setTransform(2, 0, 0, 2, 0, 0);
        ctx.fillStyle = '#0f0f0e'; ctx.fillRect(0, 0, b, h);
        if (TEKEN[id]) TEKEN[id](ctx, b, h, f);
        else Pix.draw(ctx, lijf(f), b / 2 - 44, h / 2 - 32, 8); // nieuw spel zonder eigen plaatje
      };
      return { cv, stap };
    },
  };
})();
