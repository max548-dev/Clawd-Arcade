// Startpagina: spellen + top 3 uit de JSON-bestanden.
(async function () {
  const $ = (id) => document.getElementById(id);
  const clawd = $('hero-clawd');
  let frames, blink, f = 0;
  function kleedAan() { frames = ['clawd', 'clawd2'].map((n) => Pix.toDataURL(n, 10)); blink = Pix.toDataURL('clawdBlink', 10); clawd.src = frames[0]; }
  kleedAan();
  const pop = $('paspop').getContext('2d');
  setInterval(() => {
    f++; clawd.src = f % 14 === 0 ? blink : frames[f % 2];
    pop.clearRect(0, 0, 220, 220);
    Pix.draw(pop, f % 14 === 0 ? 'clawdBlink' : f % 2 ? 'clawd2' : 'clawd', 22, 66, 16);
  }, 220);

  const [cfg, scores] = await Promise.all([Store.config(), Store.scores(), Profiel.laad()]);
  $('site-title').textContent = cfg.site.title;
  $('tagline').textContent = cfg.site.tagline;
  $('mode').textContent = Store.mode === 'server'
    ? '✻ Verbonden met server.js — scores worden in data/scores.json bewaard.'
    : 'Geen server gevonden — scores blijven nu lokaal in je browser. Start `node server.js` voor JSON-opslag.';

  const cards = $('cards');
  const stil = matchMedia('(prefers-reduced-motion: reduce)').matches, plaatjes = [];
  // Het uitgelichte spel krijgt de brede kaart bovenaan, de rest houdt de volgorde uit games.json
  const spellen = [...cfg.games].sort((a, b) => !!b.uitgelicht - !!a.uitgelicht);
  let nr = 0;
  spellen.forEach((g) => {
    const a = document.createElement('a');
    a.className = 'card' + (g.uitgelicht ? ' groot' : '');
    a.href = `game.html?g=${encodeURIComponent(g.id)}`;

    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = g.uitgelicht ? '✻ Het grote avontuur' : String(++nr).padStart(2, '0');
    const h = document.createElement('h2'); h.textContent = g.title;
    const p = document.createElement('p'); p.textContent = g.kort || g.description;

    const top = document.createElement('ol');
    top.className = 'mini-board';
    const list = (scores[g.id] || []).slice(0, 3);
    if (!list.length) top.innerHTML = '<li class="empty">Zet jij de eerste score?</li>';
    list.forEach((s) => {
      const li = document.createElement('li');
      const n = document.createElement('span'); n.textContent = s.name;
      const v = document.createElement('b'); v.textContent = s.score;
      li.append(n, v);
      top.append(li);
    });

    const play = document.createElement('span');
    play.className = 'play';
    play.textContent = 'Spelen →';

    const plaatje = g.uitgelicht ? Plaatjes.maak(g.id, 560, 320) : Plaatjes.maak(g.id, 360, 170);
    plaatje.stap(1); plaatjes.push(plaatje);
    const tekst = document.createElement('div');
    tekst.className = 'card-tekst';
    tekst.append(num, h, p, top, play);
    a.append(plaatje.cv, tekst);
    cards.append(a);
  });
  let beeld = 1;
  if (!stil) setInterval(() => { if (!document.hidden) { beeld++; plaatjes.forEach((p) => p.stap(beeld)); } }, 180);

  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  // --- uitdaging van de dag ---
  const u = Profiel.uitdaging();
  if (u) {
    const kaart = $('dagkaart'), reeks = Profiel.reeks;
    kaart.hidden = false; kaart.href = `game.html?g=${encodeURIComponent(u.spel)}`;
    kaart.classList.toggle('klaar', u.klaar);
    kaart.append(
      el('span', {}, el('small', { textContent: 'Uitdaging van vandaag' }), el('b', { textContent: u.tekst })),
      el('span', { className: 'reeks', textContent: `${u.klaar ? '✻ gehaald!' : 'Spelen →'}${reeks ? ` · ${reeks} ${reeks === 1 ? 'dag' : 'dagen'} op rij` : ''}` }));
  }

  // --- kleedkamer en prestaties ---
  const { badges, kleding } = Profiel.data;
  if (!badges.length) return;
  const namen = { kleur: 'Kleur', hoofd: 'Op zijn hoofd', gezicht: 'Gezicht en nek' };
  function tekenKasten() {
    $('kasten').replaceChildren(...Object.entries(kleding).map(([soort, stukken]) => el('fieldset', {}, el('legend', { textContent: namen[soort] }),
      ...stukken.map((k) => {
        const mag = Profiel.mag(k), b = el('button', { type: 'button', className: 'stuk' + (mag ? '' : ' dicht'), textContent: k.naam });
        if (soort === 'kleur') b.prepend(el('i', { style: `background:${k.kleur || '#D97757'}` }));
        b.setAttribute('aria-pressed', Profiel.outfit[soort] === k.id);
        b.onclick = () => {
          if (!mag) { const w = badges.find((x) => x.id === k.badge); $('kledinghint').textContent = `${k.naam} zit nog op slot. ${w.tekst}`; return; }
          Profiel.draag(soort, k.id); kleedAan(); tekenKasten(); plaatjes.forEach((p) => p.stap(beeld));
          $('kasten').querySelectorAll('fieldset')[Object.keys(kleding).indexOf(soort)].querySelector('[aria-pressed="true"]').focus();
          $('kledinghint').textContent = 'Staat hem goed!';
        };
        return b;
      }))));
  }
  tekenKasten();
  $('badgetel').textContent = `${badges.filter((b) => Profiel.heeft(b.id)).length} van ${badges.length}`;
  $('badges').append(...badges.map((b) => {
    const nu = Math.min(b.doel, Profiel.stats[b.stat] || 0), af = Profiel.heeft(b.id);
    return el('li', { className: af ? 'af' : '' }, Plaatjes.icoon(b.id, af), el('b', { textContent: (af ? '✻ ' : '') + b.naam }), el('span', { textContent: b.tekst }),
      ...(af ? [] : [el('div', { className: 'meter' }, el('i', { style: `width:${(nu / b.doel) * 100}%` })), el('small', { textContent: `${nu} / ${b.doel}` })]));
  }));
  $('snel').hidden = $('kleedkamer').hidden = $('prestaties').hidden = false;
})();
