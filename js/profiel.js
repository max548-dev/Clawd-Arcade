// Profiel van de speler: tellers, prestaties (badges), kleding voor Clawd en de uitdaging van de dag.
// Wat er te halen valt staat in data/arcade.json; de voortgang staat in localStorage.
(function () {
  const KEY = 'clawd-arcade-profiel';
  const p = { stats: {}, badges: {}, outfit: { kleur: 'oranje', hoofd: 'geen', gezicht: 'geen' }, look: null, dag: { datum: '', reeks: 0 } };
  try { Object.assign(p, JSON.parse(localStorage.getItem(KEY))); } catch { /* nieuw profiel */ }
  const bewaar = () => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* privémodus */ } };

  // look = het uitgewerkte uiterlijk, zodat Clawd meteen goed staat (ook voordat arcade.json binnen is)
  if (p.look) Pix.outfit = p.look;

  const datum = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const vandaag = () => datum(new Date());
  const gisteren = () => { const d = new Date(); d.setDate(d.getDate() - 1); return datum(d); };

  function toast(titel, tekst) {
    if (!document.body) return; // in de tests is er geen pagina
    let vak = document.querySelector('.toasts');
    if (!vak) {
      vak = document.createElement('div'); vak.className = 'toasts'; vak.setAttribute('role', 'status');
      (document.querySelector('.stage') || document.body).append(vak); // binnen .stage, zodat het ook in fullscreen zichtbaar is
    }
    const t = document.createElement('div'); t.className = 'toast';
    const b = document.createElement('b'), s = document.createElement('span');
    b.textContent = titel; s.textContent = tekst;
    t.append(b, s); vak.append(t);
    setTimeout(() => t.remove(), 5000);
  }

  const Profiel = {
    data: null,
    get stats() { return p.stats; },
    get outfit() { return p.outfit; },

    async laad() {
      if (this.data) return this.data;
      try {
        const r = await fetch('data/arcade.json', { cache: 'no-store' });
        if (!r.ok) throw new Error();
        this.data = await r.json();
        this.kijk();
      } catch { this.data = { badges: [], kleding: {}, uitdagingen: [] }; } // file://: dan zonder extra's
      return this.data;
    },

    // ---------- tellers ----------
    tel(stat, n = 1) { p.stats[stat] = (p.stats[stat] || 0) + n; this.kijk(); bewaar(); },
    max(stat, v) { if (v > (p.stats[stat] || 0)) { p.stats[stat] = v; this.kijk(); bewaar(); } },
    // Telt elke sleutel maar één keer mee, bijvoorbeeld "hoeveel verschillende spellen"
    eens(stat, sleutel) { const k = `${stat}:${sleutel}`; if (!p.stats[k]) { p.stats[k] = 1; this.tel(stat); } },

    // ---------- prestaties ----------
    heeft(id) { return !!p.badges[id]; },
    kijk() {
      if (!this.data) return;
      for (const b of this.data.badges) {
        if (p.badges[b.id] || (p.stats[b.stat] || 0) < b.doel) continue;
        p.badges[b.id] = vandaag();
        const nieuw = Object.values(this.data.kleding).flat().filter((k) => k.badge === b.id).map((k) => k.naam);
        toast(`✻ Prestatie: ${b.naam}`, nieuw.length ? `${b.tekst} Vrijgespeeld: ${nieuw.join(', ')}.` : b.tekst);
        window.Sound?.sfx('level');
      }
      bewaar();
    },

    // ---------- kleding ----------
    mag(k) { return !k.badge || this.heeft(k.badge); },
    draag(soort, id) {
      const k = this.data.kleding[soort].find((x) => x.id === id);
      if (!k || !this.mag(k)) return false;
      p.outfit[soort] = id;
      const stuk = (s) => this.data.kleding[s].find((x) => x.id === p.outfit[s]) || {};
      p.look = { kleur: stuk('kleur').kleur || null, accs: ['gezicht', 'hoofd'].map(stuk).filter((x) => x.acc).map(({ acc, accColor }) => ({ acc, accColor })) };
      Pix.outfit = p.look;
      bewaar();
      return true;
    },

    // ---------- uitdaging van de dag ----------
    uitdaging() {
      const lijst = this.data ? this.data.uitdagingen : [];
      if (!lijst.length) return null;
      const d = new Date(), nr = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
      return { ...lijst[nr % lijst.length], klaar: p.dag.datum === vandaag() };
    },
    get reeks() { return [vandaag(), gisteren()].includes(p.dag.datum) ? p.dag.reeks : 0; },

    // Aan het eind van elk potje. feiten: { score, en wat het spel verder bijhoudt }
    einde(id, feiten) {
      this.tel('potjes');
      this.eens('spellen', id);
      for (const [k, v] of Object.entries(feiten)) this.max(`${k}_${id}`, v);
      const u = this.uitdaging();
      if (!u || u.klaar || u.spel !== id || (feiten[u.feit] || 0) < u.doel) return;
      p.dag = { reeks: this.reeks + 1, datum: vandaag() };
      toast('✻ Uitdaging van vandaag gehaald!', p.dag.reeks > 1 ? `Al ${p.dag.reeks} dagen op rij.` : 'Morgen staat er een nieuwe klaar.');
      window.Sound?.sfx('win');
      this.tel('dagen'); this.max('reeks', p.dag.reeks);
    },
  };

  window.Profiel = Profiel;
})();
