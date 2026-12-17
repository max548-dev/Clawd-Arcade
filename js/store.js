// Opslag: praat met server.js (data/*.json). Zonder server (index.html los geopend)
// valt hij terug op dezelfde JSON-structuur in localStorage.
(function () {
  const LS = 'clawd-arcade-scores';

  // Kopie van data/games.json voor als fetch niet werkt (file://)
  const FALLBACK = {
    site: { title: 'Clawd Arcade', tagline: 'Verveling? Niet meer. Zeven spelletjes met Clawd, het Claude Code poppetje.' },
    games: [
      { id: 'run', title: 'Clawd Run', kort: "Spring over bugs en pak tokens. Het gaat steeds sneller.", touch: "Tik = springen · nog een tik in de lucht = dubbele sprong", description: 'Ren door de terminal, spring over bugs en pak de ✻ tokens. Vliegende bugs? Blijf laag. Het gaat steeds sneller.', controls: 'Spatie / ↑ / klik = springen (2× is dubbel) · P = pauze', settings: {} },
      { id: 'catch', title: 'Token Regen', kort: "Vang de ✻, bouw combo's op en ontwijk de bugs.", touch: "Sleep met je vinger = bewegen", description: "Het regent tokens! Vang de oranje ✻ voor punten en combo's, ontwijk de bugs. Je hebt drie levens.", controls: '← → / A D / muis = bewegen · P = pauze', settings: {} },
      { id: 'squash', title: 'Bug Squash', kort: "Sla bugs plat in je editor. Maar sla Clawd niet!", touch: "Tik op de bugs = pletten", description: 'Bugs duiken op in je editor-vensters. Klik ze plat voordat ze wegkruipen! Oranje bugs zijn snel en geven meer punten. Sla Clawd niet, dat kost punten.', controls: 'Klik = bug pletten · 45 seconden · P = pauze', settings: {} },
      { id: 'snake', title: 'Context Snake', kort: "Eet tokens en word langer. Raak niets aan.", touch: "Vegen = sturen", description: 'Clawd eet tokens en zijn context window groeit. Botst hij tegen de rand, zichzelf of een bug, dan is het game over. Gouden ✻ verdwijnt snel, maar is 50 punten waard.', controls: 'Pijltjes / WASD = sturen · P = pauze', settings: {} },
      { id: 'hop', title: 'Clawd Hop', kort: "Stuiter zo hoog mogelijk, tot voorbij de wolken.", touch: "Sleep met je vinger = bewegen", description: 'Stuiter zo hoog mogelijk omhoog. Gestippelde crème platforms breken onder je voeten, lichtoranje platforms bewegen. Val je naar beneden, dan ben je af.', controls: '← → / A D / muis = bewegen · door de rand kom je er aan de andere kant weer in · P = pauze', settings: {} },
      { id: 'toren', title: 'Server Verdediging', kort: "Zet Clawds langs het pad en bescherm je server.", touch: "Tik op een Clawd = kiezen · tik op het veld = neerzetten · tik op een geplaatste Clawd = beter maken of verkopen", description: 'Golven bugs kruipen richting je server. Zet Clawds langs het pad, maak ze sterker en hou het zo lang mogelijk vol. Elke vijfde golf komt er een baas mee.', controls: '1-4 = Clawd kiezen · klik = neerzetten of aanklikken · U = beter · X = verkopen · spatie = volgende golf · P = pauze', settings: {} },
      { id: 'rpg', uitgelicht: true, title: 'Clawd en het Gebroken Kristal', kort: "Het Context Kristal is gebroken, Evil Boss Dennis wil eeuwig vergaderen en een virus vult de stilte. Een RPG in vier hoofdstukken, met maatjes, muziek, stemmen en drie eindes.", touch: "Tik = lopen, praten en kiezen", description: 'Een RPG-avontuur! (Dit spel heeft server.js nodig voor data/rpg.json.)', controls: "Pijltjes/WASD = lopen · Spatie/E = praten en kiezen · X = terug in menu's · P = pauze", settings: {} },
    ],
  };

  const readLocal = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
  const writeLocal = (d) => { try { localStorage.setItem(LS, JSON.stringify(d)); } catch { /* privémodus */ } };

  const Store = {
    mode: 'server',

    async config() {
      try {
        const r = await fetch('data/games.json', { cache: 'no-store' });
        if (!r.ok) throw new Error();
        return await r.json();
      } catch { return FALLBACK; }
    },

    async scores() {
      try {
        const r = await fetch('api/scores', { cache: 'no-store' });
        if (!r.ok) throw new Error();
        this.mode = 'server';
        return await r.json();
      } catch {
        this.mode = 'local';
        return readLocal();
      }
    },

    async add(game, name, score) {
      const entry = { name: String(name || '').trim().slice(0, 14) || 'anoniem', score: Math.floor(score), date: new Date().toISOString() };
      try {
        const r = await fetch('api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ game, ...entry }),
        });
        if (!r.ok) throw new Error();
        this.mode = 'server';
        return await r.json();
      } catch {
        this.mode = 'local';
        const d = readLocal();
        const list = d[game] || [];
        list.push(entry);
        list.sort((a, b) => b.score - a.score || a.date.localeCompare(b.date));
        d[game] = list.slice(0, 10);
        writeLocal(d);
        return { list: d[game], rank: d[game].indexOf(entry) };
      }
    },
  };

  window.Store = Store;
})();
