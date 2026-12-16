// Adminmenu voor de RPG: een lade die tijdens het spelen van links naar binnen schuift (F2, de knop, of het Clawd-lipje slepen).
// Alles werkt meteen; het spel loopt gewoon door. De springpunten staan in data/rpg.json onder "admin",
// het echte werk doet de game (springNaar, pasAan, teleport, roepOp, kopie, herstelSave).
(function () {
  const BACKUP = 'clawd-rpg-save-backup', PLEKKEN = 'clawd-rpg-saves';
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const klem = (v, min, max) => Math.max(min, Math.min(max, Math.floor(+v) || 0));

  function init(game, arcade) {
    const cv = document.getElementById('cv');
    const knop = el('button', { type: 'button', className: 'btn ghost fs-btn', textContent: '⚙ admin', title: 'Adminmenu (F2)' });
    document.getElementById('fs').before(knop);
    const greep = el('button', { type: 'button', className: 'lade-greep', title: 'Adminmenu (F2, of sleep)', ariaLabel: 'Adminmenu' },
      el('img', { src: Pix.toDataURL('clawd', 3), alt: '', draggable: false }), el('span', {}));
    const binnen = el('div', { className: 'lade-binnen', inert: true });
    const lade = el('aside', { className: 'lade', ariaLabel: 'Adminmenu' }, binnen, greep);
    document.querySelector('.stage').append(lade); // binnen .stage, zodat het ook in fullscreen werkt

    let open = false, gebouwd = false, tab = 'momenten';
    const syncs = []; // elke knop leest zijn stand steeds opnieuw uit het spel
    const keuzes = { hallu: 'vriend', dennis: 'thee', tim: 'gered', ping: false, losgeld: false, genezen: [] };
    let passend = true; // krijg je bij een sprong het level en de spullen die daarbij horen?

    // ---------- spel lezen en aanpassen ----------
    const live = () => !!game.s && game.mode !== 'ending' && !game.over;
    const vlag = (f) => live() && game.flag(f);

    // De eerste keer dat je iets aanpast, blijft je eigen voortgang bewaard
    function bewaarEigenSave() {
      const oud = game.loadSave();
      if (oud && !oud.admin) localStorage.setItem(BACKUP, JSON.stringify(oud));
    }
    function pasAan(wat) {
      if (live()) { bewaarEigenSave(); game.pasAan(wat); }
      sync();
    }
    function kies(naam, waarde) { keuzes[naam] = waarde; pasAan({ [naam]: waarde }); }

    function spring(i) {
      if (arcade.staat() === 'dying') return;
      const d = game.data, p = d.admin[i], S = game.s, flags = game.adminFlags(i);
      const cfg = {
        ...keuzes, punt: i, cheats: { ...game.cheats }, gold: S ? S.gold : d.player.gold, inv: S ? { ...S.inv } : {},
        level: p.level, firewall: p.firewall || 0, gear: p.gear || [],
        skills: ['refactor', ...[['haiku', 'haiku'], ['sonnet', 'sonnet'], ['ultrathink', 'flash']].filter(([, f]) => flags.includes(f)).map(([id]) => id)],
      };
      if (S && !passend) {
        // nooit minder firewall dan het verhaal daar nodig heeft
        Object.assign(cfg, { level: S.level, skills: S.skills.slice(), gear: Object.keys(S.gear).filter((id) => S.gear[id]), firewall: Math.max(S.firewall || 0, cfg.firewall) });
      }
      bewaarEigenSave(); arcade.speel(); game.springNaar(cfg);
      if (innerWidth < 1000) zet(false); else sync();
    }
    function herstel() {
      const oud = localStorage.getItem(BACKUP);
      if (!oud || arcade.staat() === 'dying') return;
      arcade.speel(); game.herstelSave(JSON.parse(oud));
      localStorage.removeItem(BACKUP); sync();
    }

    // Teleporteren, oproepen en opslaan kan alleen als je vrij rondloopt, anders breekt een gesprek of gevecht
    const vrij = () => live() && game.vrij();
    function alsVrij(doe) {
      if (!vrij() || arcade.staat() === 'dying') return;
      bewaarEigenSave(); arcade.speel(); doe();
      if (innerWidth < 1000) zet(false); else sync();
    }
    const leesPlekken = () => { try { return JSON.parse(localStorage.getItem(PLEKKEN)) || []; } catch { return []; } };

    // ---------- bouwstenen ----------
    const nietVrij = (tekst) => {
      const p = el('p', { className: 'melding', textContent: tekst });
      syncs.push(() => { p.hidden = vrij() || !live(); });
      return p;
    };
    const alsVrijAan = (e) => { syncs.push(() => { e.disabled = !vrij(); }); return e; };
    const blok = (titel, ...kids) => el('section', {}, el('h3', { textContent: titel }), ...kids);
    const alsLive = (e) => { syncs.push(() => { e.disabled = !live(); }); return e; };

    function teller(label, min, max, stap, lees, schrijf) {
      const veld = alsLive(el('input', { type: 'number', min, max, ariaLabel: label }));
      const zetWaarde = (v) => schrijf(klem(v, min, max));
      veld.onchange = () => zetWaarde(veld.value);
      syncs.push(() => { if (document.activeElement !== veld) veld.value = live() ? lees() : ''; });
      const plus = (n, teken, uitleg) => alsLive(el('button', { type: 'button', textContent: teken, ariaLabel: `${label} ${uitleg}`, onclick: () => zetWaarde(lees() + n) }));
      return el('div', { className: 'rij' }, el('span', { textContent: label }), el('div', { className: 'teller' }, plus(-stap, '−', 'omlaag'), veld, plus(stap, '+', 'omhoog')));
    }
    function schakelaar(label, uitleg, lees, schrijf, altijd) {
      const b = el('button', { type: 'button', className: 'rij schakelaar', onclick: () => schrijf(!lees()) },
        el('span', {}, label, el('small', { textContent: uitleg })), el('i'));
      b.setAttribute('role', 'switch');
      syncs.push(() => b.setAttribute('aria-checked', !!lees()));
      return altijd ? b : alsLive(b);
    }
    function chip(label, titel, lees, schrijf, altijd) {
      const b = el('button', { type: 'button', className: 'chip', textContent: label, title: titel, onclick: () => schrijf(!lees()) });
      syncs.push(() => b.setAttribute('aria-pressed', !!lees()));
      return altijd ? b : alsLive(b);
    }
    const chips = (...kids) => el('div', { className: 'chips' }, ...kids);
    // Keuze uit het verhaal; "later" betekent: je bent er nog niet, dus hij geldt pas na een sprong
    function verhaalKeuze(naam, label, bereikt, opties) {
      const later = el('small', { textContent: 'later' });
      syncs.push(() => { later.hidden = vlag(bereikt); });
      return el('div', { className: 'verhaal' }, el('span', {}, label, later),
        chips(...opties.map(([waarde, tekst]) => chip(tekst, '', () => keuzes[naam] === waarde, () => kies(naam, waarde), true))));
    }

    // ---------- tabbladen ----------
    function momenten() {
      const d = game.data, lijst = el('div', { className: 'tijdlijn' }), knoppen = [];
      let hoofdstuk = '';
      d.admin.forEach((p, i) => {
        const [, h, naam] = p.naam.match(/^H(\d+): (.*)$/) || [null, '', p.naam];
        if (h && h !== hoofdstuk) { hoofdstuk = h; lijst.append(el('h3', { textContent: `Hoofdstuk ${h}` })); }
        const b = el('button', { type: 'button', className: 'moment', onclick: () => spring(i) },
          el('b', { textContent: naam[0].toUpperCase() + naam.slice(1) }), el('small', { textContent: `${d.maps[p.map].name} · level ${p.level}` }));
        knoppen.push(b); lijst.append(b);
      });
      syncs.push(() => {
        const hier = live() ? d.admin.reduce((m, p, i) => (p.erbij.every((f) => game.flag(f)) ? i : m), 0) : -1;
        knoppen.forEach((b, i) => { b.classList.toggle('geweest', i < hier); b.classList.toggle('hier', i === hier); });
      });
      return [
        schakelaar('Passend level en spullen', 'Uit: je houdt wat je nu hebt', () => passend, (aan) => { passend = aan; sync(); }, true),
        lijst,
      ];
    }
    function clawd() {
      const d = game.data, S = () => game.s, items = Object.entries(d.items);
      return [
        blok('Stats',
          teller('Level', 1, 99, 1, () => S().level, (level) => pasAan({ level })),
          teller('Gold', 0, 99999, 100, () => S().gold, (gold) => pasAan({ gold })),
          teller('Firewall', 0, 3, 1, () => S().firewall || 0, (firewall) => pasAan({ firewall })),
          alsLive(el('button', { type: 'button', className: 'btn breed', textContent: '✻ HP en Focus vullen', onclick: () => pasAan({ heel: true }) }))),
        blok('Skills', chips(...Object.entries(d.skills).map(([id, k]) => chip(k.name, k.desc, () => live() && S().skills.includes(id),
          (aan) => pasAan({ skills: Object.keys(d.skills).filter((x) => (x === id ? aan : S().skills.includes(x))) }))))),
        blok('Uitrusting', chips(...items.filter(([, i]) => i.gear).map(([id, i]) => chip(i.name, i.desc, () => live() && S().gear[id],
          (aan) => pasAan({ gear: { [id]: aan } }))))),
        blok('Tas', ...items.filter(([, i]) => !i.gear).map(([id, i]) => teller(`${i.name} (${i.desc})`, 0, 99, 1, () => S().inv[id] || 0,
          (n) => pasAan({ inv: { [id]: n } })))),
      ];
    }
    // Kaart kiezen en aanklikken waar Clawd moet staan
    function kaart() {
      const d = game.data, V = 13; // pixels per tegel
      const KLEUR = { '#': '#4a4741', W: '#E8743B', '~': '#2c5088', H: '#6b3d2c', D: '#a65a40', ',': '#35502e', '=': '#3a3128', f: '#5d6e3d', r: '#5a1f1f', d: '#5a4030', c: '#454953', p: '#4a7d43', '*': '#D97757', g: '#6b5a4a' };
      const vel = el('canvas', { width: 25 * V, height: 14 * V, className: 'minikaart', title: 'Klik waar Clawd moet staan' });
      const g = vel.getContext('2d');
      let map = null, gekozen = false;
      function teken() {
        if (!gekozen) map = (live() && game.mapId) || d.start.map;
        const m = d.maps[map];
        g.fillStyle = '#15140f'; g.fillRect(0, 0, vel.width, vel.height);
        m.tiles.forEach((rij, y) => [...rij].forEach((c, x) => { if (KLEUR[c]) { g.fillStyle = KLEUR[c]; g.fillRect(x * V, y * V, V, V); } }));
        g.fillStyle = '#F2D16B';
        for (const e of m.exits || []) g.fillRect(e.x * V + 4, e.y * V + 4, V - 8, V - 8);
        if (live()) for (const n of d.npcs) if (n.map === map && game.visible(n)) { g.fillStyle = d.characters[n.char].color || '#8d897f'; g.fillRect(n.x * V + 2, n.y * V + 2, V - 4, V - 4); }
        if (live() && game.mapId === map) Pix.draw(g, 'clawd', game.p.x * V - 1, game.p.y * V + 1, 1.4);
        g.globalAlpha = 1;
        vel.classList.toggle('uit', !vrij());
      }
      vel.onclick = (e) => {
        const r = vel.getBoundingClientRect();
        alsVrij(() => { game.teleport(map, Math.floor(((e.clientX - r.left) / r.width) * 25), Math.floor(((e.clientY - r.top) / r.height) * 14)); gekozen = false; });
      };
      syncs.push(() => { if (tab === 'kaart') teken(); });
      const titel = el('h3'); syncs.push(() => { titel.textContent = d.maps[map || d.start.map].name; });
      return [
        nietVrij('Maak eerst je gesprek of gevecht af. Daarna kun je teleporteren.'),
        titel, vel,
        el('p', { textContent: 'Klik op de kaart om er meteen te staan. Geel is een uitgang, de andere blokjes zijn personages.' }),
        chips(...Object.entries(d.maps).map(([id, m]) => chip(m.name, '', () => (map || d.start.map) === id, () => { map = id; gekozen = true; sync(); }, true))),
      ];
    }

    // Eigen opslagplekken met een naam
    function saves() {
      const d = game.data, lijst = el('div', { className: 'plekken' });
      const naam = alsLive(el('input', { type: 'text', maxLength: 24, placeholder: 'naam (mag leeg)', ariaLabel: 'Naam van de opslagplek' }));
      const zetPlekken = (p) => { localStorage.setItem(PLEKKEN, JSON.stringify(p)); teken(); };
      function bewaar() {
        const data = live() && game.kopie();
        if (!data) return;
        zetPlekken([{ naam: naam.value.trim() || d.maps[data.map].name, tijd: Date.now(), data }, ...leesPlekken()]);
        naam.value = '';
      }
      function laad(p) {
        if (arcade.staat() === 'dying') return;
        bewaarEigenSave(); arcade.speel();
        game.herstelSave({ ...p.data, admin: true }); // een teruggezette plek telt niet mee voor de top 10
        if (innerWidth < 1000) zet(false); else sync();
      }
      function teken() {
        const p = leesPlekken();
        lijst.replaceChildren(...(p.length ? p.map((x) => {
          const wis = el('button', { type: 'button', className: 'dicht', textContent: '✕', title: 'Wissen', onclick: () => {
            if (wis.textContent === '✕') { wis.textContent = 'zeker?'; setTimeout(() => { wis.textContent = '✕'; }, 2500); return; }
            zetPlekken(leesPlekken().filter((y) => y.tijd !== x.tijd));
          } });
          return el('div', { className: 'plek' },
            el('button', { type: 'button', className: 'laad', title: 'Deze plek laden', onclick: () => laad(x) },
              el('b', { textContent: x.naam }),
              el('small', { textContent: `${d.maps[x.data.map].name} · level ${x.data.level} · ${new Date(x.tijd).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` })), wis);
        }) : [el('p', { textContent: 'Nog niets bewaard. Bewaar een moment en je kunt er altijd naar terug.' })]));
      }
      teken();
      return [
        nietVrij('Maak eerst je gesprek of gevecht af. Daarna kun je opslaan.'),
        el('form', { className: 'bewaar', onsubmit: (e) => { e.preventDefault(); bewaar(); } }, naam, alsVrijAan(el('button', { type: 'submit', className: 'btn', textContent: 'Bewaar' }))),
        lijst,
      ];
    }

    function verhaal() {
      const d = game.data, jaNee = [[true, 'ja'], [false, 'nee']];
      return [
        el('p', { textContent: 'Ben je er al voorbij, dan verandert het verhaal meteen. Anders telt je keuze mee bij je volgende sprong.' }),
        verhaalKeuze('hallu', 'Hallu', 'shard3', [['vriend', 'je vriend'], ['weg', 'naar /dev/null']]),
        verhaalKeuze('ping', 'Ping geantwoord', 'ch2', jaNee),
        verhaalKeuze('dennis', 'Dennis', 'ch3|dennis_af', [['thee', 'kop thee'], ['freeze', 'maintenance mode']]),
        verhaalKeuze('tim', 'Tim en Larry', 'tim_beslist', [['gered', 'gered'], ['kwijt', 'achtergelaten']]),
        verhaalKeuze('losgeld', 'Losgeld betaald', 'scroll2', jaNee),
        blok('Genezen dorpelingen', chips(...d.besmetting.genezen.map((id) => chip(d.characters[id.replace('_genezen', '')].name, '', () => keuzes.genezen.includes(id),
          (aan) => kies('genezen', aan ? [...keuzes.genezen, id] : keuzes.genezen.filter((x) => x !== id)), true)))),
      ];
    }
    function cheats() {
      const cheat = (naam, label, uitleg) => schakelaar(label, uitleg, () => live() && game.cheats[naam], (aan) => pasAan({ cheats: { [naam]: aan } }));
      const terug = el('button', { type: 'button', className: 'btn ghost breed', textContent: '↺ Zet mijn eigen save terug', onclick: herstel });
      syncs.push(() => { terug.hidden = !localStorage.getItem(BACKUP); });
      const soorten = { 'Gewone vijanden': (e) => !e.boss && !e.virus, Virussen: (e) => e.virus && !e.boss, Bazen: (e) => e.boss };
      const vijanden = Object.entries(game.data.enemies).filter(([, e]) => e.boek);
      return [
        cheat('onsterfelijk', 'Onsterfelijk', 'Je verliest geen HP meer'),
        cheat('klap', 'Alles in één klap', 'Werkt ook op virussen'),
        cheat('rust', 'Rust in het gras', 'Geen willekeurige gevechten'),
        terug,
        el('h3', { className: 'tussen', textContent: 'Vijand oproepen' }),
        nietVrij('Maak eerst je gesprek of gevecht af.'),
        ...Object.entries(soorten).map(([titel, f]) => el('div', { className: 'verhaal' }, el('span', { textContent: titel }),
          chips(...vijanden.filter(([, e]) => f(e)).map(([id, e]) => alsVrijAan(el('button', { type: 'button', className: 'chip', textContent: e.name, title: `HP ${e.hp} · aanval ${e.atk}`, onclick: () => alsVrij(() => game.roepOp(id)) })))))),
      ];
    }

    function bouw() {
      const bladen = { momenten: ['Momenten', momenten], kaart: ['Kaart', kaart], saves: ['Saves', saves], clawd: ['Clawd', clawd], verhaal: ['Verhaal', verhaal], cheats: ['Cheats', cheats] };
      const naam = el('b'), hp = el('i'), focus = el('i', { className: 'focus' }), stand = el('small');
      const tabs = el('nav', { className: 'tabs' }), vak = el('div', { className: 'lade-vak' });
      for (const [id, [titel, maak]] of Object.entries(bladen)) {
        const blad = el('div', {}, ...maak());
        const b = el('button', { type: 'button', textContent: titel, onclick: () => { tab = id; sync(); vak.scrollTop = 0; } });
        syncs.push(() => { blad.hidden = tab !== id; b.setAttribute('aria-pressed', tab === id); });
        tabs.append(b); vak.append(blad);
      }
      const geenSpel = el('p', { className: 'melding', textContent: 'Er loopt nog geen spel. Kies een moment om erin te springen.' });
      syncs.push(() => {
        const S = game.s, aan = live();
        const deel = (nu, max) => (aan ? `${Math.min(100, (nu / max) * 100)}%` : '0');
        geenSpel.hidden = aan;
        naam.textContent = aan ? `Clawd · level ${S.level}` : 'Clawd';
        hp.style.width = deel(S?.hp, S?.maxHp);
        focus.style.width = deel(S?.focus, S?.maxFocus);
        stand.textContent = aan ? `${S.hp}/${S.maxHp} HP · ${S.focus}/${S.maxFocus} Focus` : 'wacht op avontuur';
      });
      binnen.replaceChildren(
        el('header', {}, el('img', { src: Pix.toDataURL('clawd', 5), alt: '' }),
          el('div', {}, naam, el('div', { className: 'balk' }, hp), el('div', { className: 'balk' }, focus), stand),
          el('button', { type: 'button', className: 'dicht', textContent: '✕', title: 'Sluiten (F2)', onclick: () => zet(false) })),
        tabs, geenSpel, vak,
        el('footer', { textContent: 'Pas je iets aan, dan telt dit potje niet mee voor de top 10.' }));
      gebouwd = true;
    }

    function sync() {
      if (live()) {
        // keuzes die in het spel al gemaakt zijn, gaan voor
        const f = game.s.flags;
        if (f.shard3) keuzes.hallu = f.friend ? 'vriend' : 'weg';
        if (f.ch2) keuzes.ping = !!f.ping_done;
        if (f.dennis_freeze) keuzes.dennis = 'freeze'; else if (f.dennis_thee) keuzes.dennis = 'thee';
        if (f.tim_beslist) keuzes.tim = f.tim_gered ? 'gered' : 'kwijt';
        if (f.scroll2) keuzes.losgeld = !!f.losgeld;
        if (f.besmet) keuzes.genezen = game.data.besmetting.genezen.filter((g) => f[g]);
      }
      for (const fn of syncs) fn();
    }

    // ---------- open, dicht en slepen ----------
    function zet(aan) {
      lade.style.transform = ''; lade.classList.remove('sleept');
      if (aan && !game.data) aan = false; // het verhaal is nog aan het laden
      if (aan && !gebouwd) bouw();
      const net = aan && !open;
      open = aan;
      binnen.inert = !open;
      lade.classList.toggle('open', open);
      document.body.classList.toggle('lade-open', open); // het spel schuift opzij, zodat je alles blijft zien
      greep.setAttribute('aria-expanded', open); knop.setAttribute('aria-pressed', open);
      if (open) sync();
      if (net) {
        const hier = binnen.querySelector('.moment.hier'), vak = binnen.querySelector('.lade-vak');
        if (hier && tab === 'momenten') vak.scrollTop += hier.getBoundingClientRect().top - vak.getBoundingClientRect().top - vak.clientHeight / 2;
      }
      cv.focus({ preventScroll: true });
    }

    let sleep = null, versleept = false;
    greep.addEventListener('pointerdown', (e) => {
      versleept = false;
      if (!game.data) return;
      if (!gebouwd) { bouw(); sync(); }
      sleep = { x: e.clientX, van: open ? 0 : -binnen.offsetWidth, nu: 0 };
      greep.setPointerCapture(e.pointerId);
    });
    greep.addEventListener('pointermove', (e) => {
      if (!sleep) return;
      const dx = e.clientX - sleep.x;
      if (!versleept && Math.abs(dx) < 6) return;
      versleept = true;
      sleep.nu = klem(sleep.van + dx, -binnen.offsetWidth, 0);
      lade.classList.add('sleept');
      lade.style.transform = `translateX(${sleep.nu}px)`;
    });
    const los = () => {
      if (!sleep) return;
      const s = sleep; sleep = null;
      if (versleept) zet(open ? s.nu > -60 : s.nu > s.van + 60); // een klein rukje is genoeg
    };
    greep.addEventListener('pointerup', los);
    greep.addEventListener('pointercancel', los);
    greep.onclick = () => { if (!versleept) zet(!open); versleept = false; };
    knop.onclick = () => zet(!open);

    lade.addEventListener('keydown', (e) => {
      e.stopPropagation(); // typen mag Clawd niet laten lopen
      if (e.code === 'F2' || (e.code === 'Escape' && open)) { e.preventDefault(); zet(!open); }
      if (e.code === 'Enter' && e.target.tagName === 'INPUT') cv.focus({ preventScroll: true });
    });
    // Na een muisklik gaan de toetsen weer naar het spel. Wie met Tab werkt, blijft in het menu.
    lade.addEventListener('click', (e) => { if (e.detail > 0 && e.target.tagName !== 'INPUT') cv.focus({ preventScroll: true }); });
    addEventListener('keydown', (e) => { if (e.code === 'F2') { e.preventDefault(); if (!e.repeat) zet(!open); } });
    setInterval(() => { if (open) sync(); }, 200);
  }

  window.Admin = { init };
})();
