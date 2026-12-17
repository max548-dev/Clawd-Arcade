// Spel-engine: canvas, invoer, game loop, start/pauze/game-over schermen, scorebord.
(async function () {
  const $ = (id) => document.getElementById(id);
  const NAME_KEY = 'clawd-arcade-name';

  const cfg = await Store.config();
  const wanted = new URLSearchParams(location.search).get('g');
  const meta = cfg.games.find((g) => g.id === wanted) || cfg.games[0];
  const game = window.Games[meta.id];
  if (window.Profiel) await Profiel.laad();
  game.init(meta.settings || {});

  document.title = `${meta.title} · ${cfg.site.title}`;
  $('title').textContent = meta.title;
  // Besturing: "A / B = doen · C = iets" wordt een rij toetsblokjes. Op een touchscreen tonen we de aanraakversie.
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const uitleg = touch ? meta.touch || '' : meta.controls + ' · F = fullscreen' + (game.geluid ? ' · M = geluid' : '') + (game.stemmen ? ' · V = stem' : '');
  $('controls').replaceChildren(...uitleg.split(' · ').filter(Boolean).map((stuk) => {
    const li = document.createElement('li'), [toetsen, doet] = stuk.split(' = ');
    if (doet) for (const t of touch ? [toetsen] : toetsen.split(/\s*\/\s*/)) { const k = document.createElement('kbd'); k.textContent = t; li.append(k); }
    li.append(doet || stuk);
    return li;
  }));

  // --- canvas ---
  const cv = $('cv'), ctx = cv.getContext('2d');
  // Canvas-resolutie volgt de getoonde grootte, zodat het ook in fullscreen scherp blijft.
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Altijd een heel getal (de browser verkleint netjes): bij bijv. 1,03 krijg je naden tussen pixels en tegels
    const scale = Math.min(4, Math.max(2, Math.ceil(((cv.clientWidth || game.W) * dpr) / game.W)));
    cv.width = Math.round(game.W * scale); cv.height = Math.round(game.H * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  resize();
  // Meteen opnieuw tekenen: van grootte wisselen maakt het canvas leeg
  if (window.ResizeObserver) new ResizeObserver(() => { resize(); game.draw(ctx); }).observe(cv);
  else window.addEventListener('resize', resize);

  // --- fullscreen ---
  const stage = document.querySelector('.stage');
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const canFs = !!(stage.requestFullscreen || stage.webkitRequestFullscreen);
  function toggleFullscreen() {
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage).catch?.(() => {});
  }
  function onFsChange() {
    const on = !!fsEl();
    $('fs').textContent = on ? '⤡' : '⤢';
    $('fs').setAttribute('aria-pressed', on);
    cv.focus();
  }
  if (canFs) {
    $('fs').hidden = false;
    $('fs').onclick = toggleFullscreen;
    $('fs-exit').onclick = toggleFullscreen;
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
  }

  // --- telefoonstand --- het spel vult het hele scherm, ook op iPhones waar fullscreen niet bestaat.
  // Staat de telefoon rechtop, dan draaien we het spel een kwartslag (werkt dus ook met schermrotatie op slot).
  const RECHTOP = 'clawd-arcade-rechtop';
  let groot = false, gedraaid = false, echtFs = false;
  let rechtop = (() => { try { return localStorage.getItem(RECHTOP) === '1'; } catch { return false; } })();
  function legUit() {
    if (!groot) return;
    const b = innerWidth, h = innerHeight, typt = document.activeElement?.tagName === 'INPUT'; // typen doe je rechtop
    const staand = h > b;
    gedraaid = staand && !rechtop && !typt;
    const L = gedraaid ? h : b, K = gedraaid ? b : h, onder = staand && !gedraaid; // onder: knoppen onder het spel in plaats van ernaast
    stage.classList.toggle('onder', onder);
    Object.assign(stage.style, { width: L + 'px', height: K + 'px', transform: gedraaid ? `translateX(${b}px) rotate(90deg)` : 'none' });
    cv.style.width = Math.floor(onder ? Math.min(L, ((K - 64) * game.W) / game.H) : Math.min(L - 56, (K * game.W) / game.H)) + 'px';
    $('tel-draai').hidden = !staand && !fsEl();
  }
  const opSlot = () => { try { screen.orientation.lock(rechtop ? 'portrait' : 'landscape').catch(() => {}); } catch { /* kan niet op iPhone */ } };
  function zetGroot(aan) {
    if (aan === groot) return;
    groot = aan;
    stage.classList.toggle('groot', aan); document.documentElement.classList.toggle('groot-open', aan);
    const root = document.documentElement;
    if (aan) {
      legUit();
      if (root.requestFullscreen) root.requestFullscreen({ navigationUI: 'hide' }).then(() => { echtFs = true; opSlot(); legUit(); }).catch(() => {});
    } else {
      gedraaid = echtFs = false;
      stage.style.width = stage.style.height = stage.style.transform = cv.style.width = '';
      if (fsEl()) document.exitFullscreen().catch(() => {});
    }
  }
  if (touch) {
    stage.classList.toggle('geen-score', !!game.stemmen); // de RPG heeft bovenin zijn eigen balk
    $('fs').hidden = false;
    $('fs').onclick = () => zetGroot(true);
    $('tel-uit').onclick = () => { if (state === 'play') togglePause(); zetGroot(false); };
    $('tel-pauze').onclick = () => togglePause();
    $('tel-draai').onclick = () => {
      rechtop = !rechtop;
      try { localStorage.setItem(RECHTOP, rechtop ? '1' : '0'); } catch { /* ok */ }
      if (echtFs) opSlot();
      legUit();
    };
    addEventListener('resize', legUit);
    document.addEventListener('focusin', legUit);
    document.addEventListener('focusout', () => setTimeout(legUit));
    // terugknop van Android sluit fullscreen: dan ook uit de telefoonstand
    document.addEventListener('fullscreenchange', () => { if (echtFs && !fsEl()) { if (state === 'play') togglePause(); zetGroot(false); } });
  }

  // --- geluid --- (alleen voor spellen met "geluid: true")
  const snd = game.geluid ? window.Sound : null;
  // Bovenaan klein (alleen een teken, met uitleg als je eroverheen gaat), in het pauzescherm voluit
  function geluidKnoppen(el) {
    const klein = el.id === 'snd', teken = { muziek: '♪', effecten: '✻', stem: 'stem' };
    const label = {
      muziek: () => `♪ muziek ${snd.opt.muziek ? 'aan' : 'uit'}`,
      effecten: () => `✻ effecten ${snd.opt.effecten ? 'aan' : 'uit'}`,
      stem: () => `stem: ${snd.opt.stem === 'voorlezen' && !snd.heeftStem ? 'piepjes' : snd.opt.stem}`,
    };
    el.replaceChildren(...Object.keys(label).filter((wat) => wat !== 'stem' || game.stemmen).map((wat) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn ghost';
      b.textContent = klein ? teken[wat] : label[wat]();
      if (klein) { b.title = label[wat]().replace(/^[♪✻] /, ''); b.setAttribute('aria-label', b.title); }
      b.setAttribute('aria-pressed', wat === 'stem' ? snd.opt.stem !== 'uit' : snd.opt[wat]);
      b.onclick = () => wisselGeluid(wat);
      return b;
    }));
  }
  function tekenGeluid() { document.querySelectorAll('.snd').forEach(geluidKnoppen); }
  function wisselGeluid(wat) { snd.wissel(wat); tekenGeluid(); cv.focus(); }
  if (snd) { $('snd').hidden = false; tekenGeluid(); window.speechSynthesis?.addEventListener?.('voiceschanged', tekenGeluid); }

  // --- invoer ---
  // presses = toetsen die deze frame zijn ingedrukt, clicks = klik/tik-posities in spelcoördinaten
  const input = { keys: new Set(), action: false, held: false, pointerHeld: false, pointerX: null, pointerY: null, presses: [], clicks: [] };
  const clearFrame = () => { input.action = false; input.presses.length = 0; input.clicks.length = 0; };
  let state = 'start'; // start | play | pause | over

  const ACTION = ['Space', 'ArrowUp', 'KeyW'];
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (ACTION.includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.code === 'KeyF' && canFs && !e.repeat) return toggleFullscreen();
    if (snd && !e.repeat && e.code === 'KeyM') return wisselGeluid('alles');
    if (game.stemmen && !e.repeat && e.code === 'KeyV') return wisselGeluid('stem');
    if (e.code === 'KeyP' || e.code === 'Escape') return togglePause();
    if (state === 'play' && !e.repeat) input.presses.push(e.code);
    if (ACTION.includes(e.code)) {
      if (state === 'play') { if (!input.held) input.action = true; input.held = true; }
      else if (state === 'start' || (state === 'over' && !e.repeat)) start();
      else if (state === 'pause') togglePause();
    }
    input.keys.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'KeyA' || e.code === 'KeyD') input.pointerX = null;
  });
  addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    if (ACTION.includes(e.code)) input.held = false;
  });
  addEventListener('blur', () => { input.keys.clear(); input.held = false; if (state === 'play') togglePause(); });

  const toGame = (e) => {
    const r = cv.getBoundingClientRect();
    if (gedraaid) return { x: ((e.clientY - r.top) / r.height) * game.W, y: ((r.right - e.clientX) / r.width) * game.H };
    return { x: ((e.clientX - r.left) / r.width) * game.W, y: ((e.clientY - r.top) / r.height) * game.H };
  };
  let swipe = null;
  // Hoeveel is de vinger verschoven, gezien vanuit het (misschien gedraaide) spel?
  const schuif = (e) => { const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; return gedraaid ? [dy, -dx] : [dx, dy]; };
  const veeg = ([dx, dy]) => input.presses.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (dy > 0 ? 'ArrowDown' : 'ArrowUp'));
  // In de telefoonstand telt ook de rand naast het spel mee, zodat je vinger niet in de weg zit
  stage.addEventListener('pointerdown', (e) => {
    if (e.target !== cv && !(groot && e.target === stage)) return;
    const g = toGame(e);
    input.pointerX = g.x; input.pointerY = g.y;
    swipe = { x: e.clientX, y: e.clientY };
    input.pointerHeld = true;
    if (state === 'play') { input.action = true; input.held = true; if (g.x >= 0 && g.y >= 0 && g.x <= game.W && g.y <= game.H) input.clicks.push(g); }
    else if (state === 'start') start();
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.target !== cv && !(groot && e.target === stage)) return;
    // Snake: meteen sturen tijdens het vegen, niet pas als je loslaat
    if (game.vegen && swipe && state === 'play' && e.pointerType === 'touch') {
      const d = schuif(e);
      if (Math.max(Math.abs(d[0]), Math.abs(d[1])) > 22) { veeg(d); swipe = { x: e.clientX, y: e.clientY, klaar: true }; }
    }
    if (e.pointerType !== 'touch' || e.buttons) { const g = toGame(e); input.pointerX = g.x; input.pointerY = g.y; }
  });
  addEventListener('pointerup', (e) => {
    input.held = false;
    input.pointerHeld = false;
    // veeg op touchscreens = pijltjestoets (voor Snake)
    if (swipe && state === 'play') {
      const d = schuif(e);
      if (!swipe.klaar && Math.max(Math.abs(d[0]), Math.abs(d[1])) > 30) veeg(d);
    }
    swipe = null;
  });

  addEventListener('pointercancel', () => { input.held = input.pointerHeld = false; swipe = null; });

  // --- schermen ---
  const overlay = $('overlay');
  function show(html) { overlay.innerHTML = html; overlay.hidden = false; }
  function hide() { overlay.hidden = true; }

  function showStart() {
    show(`
      <img class="ov-clawd" src="${Pix.toDataURL('clawd', 8)}" alt="">
      <h2>${meta.title}</h2>
      <p></p>
      <button class="btn" id="go">Start <kbd>spatie</kbd></button>`);
    overlay.querySelector('p').textContent = meta.description;
    if (touch) {
      const tip = document.createElement('p');
      tip.className = 'tip'; tip.textContent = rechtop ? 'Het spel vult straks je scherm.' : 'Hou je telefoon dwars: het spel vult je hele scherm.';
      $('go').before(tip);
    }
    $('go').onclick = start;
  }

  function start() {
    if (snd) snd.unlock();
    if (touch) zetGroot(true);
    game.reset();
    clearFrame(); input.held = false;
    state = 'play';
    hide();
    cv.focus();
  }

  function togglePause() {
    if (state === 'play') {
      state = 'pause';
      show(`<h2>Pauze</h2><p>Even koffie halen?</p><button class="btn" id="go">Verder <kbd>spatie</kbd></button>${snd ? '<div class="snd"></div>' : ''}`);
      if (snd) { snd.pauzeer(true); tekenGeluid(); }
      $('go').onclick = togglePause;
    } else if (state === 'pause') {
      state = 'play'; hide(); last = performance.now();
      if (snd) snd.pauzeer(false);
    }
  }

  function gameOver() {
    state = 'over';
    const score = game.score;
    if (window.Profiel && !game.valsgespeeld) { Profiel.einde(meta.id, { score, ...game.feiten }); tekenDag(); }
    const name = (() => { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } })();
    show(`
      <img class="ov-clawd" src="${Pix.toDataURL(game.overSprite || 'clawdDead', 8)}" alt="">
      <h2>${game.overTitle || 'Game over'}</h2>
      <p class="big">${score}</p>
      ${game.valsgespeeld ? '<p>Gespeeld met het adminmenu: deze score telt niet mee.</p>' : ''}
      ${score > 0 && !game.valsgespeeld ? `
      <form id="save" class="save">
        <input id="name" maxlength="14" placeholder="jouw naam" autocomplete="off">
        <button class="btn" type="submit">Opslaan</button>
      </form>` : ''}
      <button class="btn ghost" id="again">Opnieuw <kbd>spatie</kbd></button>`);
    $('again').onclick = start;
    const form = $('save');
    if (form) {
      const field = $('name');
      field.value = name;
      if (!touch) setTimeout(() => field.focus(), 50); // op een telefoon springt anders meteen het toetsenbord open
      form.onsubmit = async (e) => {
        e.preventDefault();
        const n = field.value.trim() || 'anoniem';
        try { localStorage.setItem(NAME_KEY, n); } catch { /* ok */ }
        form.querySelector('button').disabled = true;
        const res = await Store.add(meta.id, n, score);
        renderBoard(res.list, res.rank);
        form.outerHTML = res.rank >= 0
          ? `<p class="saved">✻ Opgeslagen — plek #${res.rank + 1}</p>`
          : `<p class="saved">Opgeslagen, maar net niet in de top 10.</p>`;
        $('again').focus();
      };
    }
  }

  // --- uitdaging van de dag ---
  function tekenDag() {
    const u = window.Profiel && Profiel.uitdaging(), el = $('dag');
    el.hidden = !u || u.spel !== meta.id;
    if (!el.hidden) el.textContent = u.klaar ? '✻ Uitdaging van vandaag gehaald!' : `✻ Uitdaging van vandaag: ${u.tekst}`;
  }
  tekenDag();

  // --- scorebord ---
  let best = 0;
  function renderBoard(list = [], mark = -1) {
    const ol = $('board');
    ol.innerHTML = '';
    if (!list.length) {
      ol.innerHTML = '<li class="empty">Nog geen scores. Wees de eerste!</li>';
    }
    list.forEach((s, i) => {
      const li = document.createElement('li');
      if (i === mark) li.className = 'me';
      const n = document.createElement('span'); n.textContent = s.name;
      const v = document.createElement('b'); v.textContent = s.score;
      li.append(n, v);
      ol.append(li);
    });
    best = Math.max(best, list[0] ? list[0].score : 0);
    $('best').textContent = best;
    $('fs-best').textContent = best;
    $('mode').textContent = Store.mode === 'server' ? 'opslag: data/scores.json' : 'opslag: lokaal (start server.js voor JSON)';
  }
  Store.scores().then((all) => renderBoard(all[meta.id] || []));

  // --- loop ---
  let last = performance.now(), shown = -1;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state === 'play' || state === 'over') {
      if (snd && game.muziek && state === 'play') snd.muziek(game.muziek); // de RPG kiest zelf zijn muziek
      game.update(dt, input);
      clearFrame();
      if (snd && game.muziek && state === 'play' && game.over) snd.sfx(game.overGeluid || 'verlies');
      if (state === 'play' && game.over) setTimeout(gameOver, 450);
      if (state === 'play' && game.over) state = 'dying';
    } else if (state === 'dying') {
      game.update(dt, input);
    }
    game.draw(ctx);
    if (game.score !== shown) { shown = game.score; $('score').textContent = shown; $('fs-score').textContent = shown; }
    requestAnimationFrame(frame);
  }
  if (game.springNaar && window.Admin) {
    Admin.init(game, {
      staat: () => state,
      pauze: togglePause,
      speel: () => { if (state === 'pause') togglePause(); else if (state !== 'play') start(); clearFrame(); cv.focus(); },
    });
  }
  showStart();
  requestAnimationFrame(frame);
})();
