// Controleert data/rpg.json en laat een bot het hele verhaal uitspelen.
// Gebruik: node tests/rpg.js [tea|freeze] [0|1] [red|vlucht] [samen|pong|delete] [plus]
//   einde van hfst 2 · keuze bij Hallu (0 = vriend, 1 = /dev/null) · Tim en Larry · laatste einde
const { ctx, store, load, readJSON } = require('./_headless');
const ENDING = process.argv[2] || 'tea', CH1 = +(process.argv[3] || 0), TIM = process.argv[4] || 'red', SLOT = process.argv[5] || 'samen';
const data = readJSON('data/rpg.json');
const WALK = '.,=frg';
let bad = 0;
const err = (...a) => { console.log('✗', ...a); bad++; };

// --- 1. data en kaarten ---
for (const [id, m] of Object.entries(data.maps)) {
  if (m.tiles.length !== 14) err(id, 'heeft', m.tiles.length, 'rijen (moet 14)');
  m.tiles.forEach((r, i) => { if (r.length !== 25) err(id, 'rij', i, 'is', r.length, 'breed (moet 25)'); });
  for (const e of m.exits || []) {
    if (!WALK.includes(m.tiles[e.y][e.x])) err(id, 'uitgang niet beloopbaar', JSON.stringify(e));
    if (!data.maps[e.to]) { err('onbekende kaart', e.to); continue; }
    if (!WALK.includes(data.maps[e.to].tiles[e.ty][e.tx])) err(id, 'uitgang komt uit in muur', JSON.stringify(e));
  }
  for (const en of m.encounters?.enemies || []) if (!data.enemies[en]) err('onbekende vijand', en);
}
// vlaggen: alles wat gelezen wordt, moet ook ergens gezet worden
const gezet = new Set(['tip_virus', ...data.opdrachten.filter((o) => o.doel).map((o) => `q_${o.id}_af`)]), gelezen = new Map();
const lees = (f, where) => { for (const x of [].concat(f || [])) for (const y of x.split('|')) if (!gelezen.has(y)) gelezen.set(y, where); };
const walk = (steps, where) => {
  for (const s of steps || []) {
    if (s.set) gezet.add(s.set);
    if (s.opdracht) gezet.add('q_' + s.opdracht);
    if (s.klaar) gezet.add(`q_${s.klaar}_klaar`);
    for (const k of ['opdracht', 'klaar']) if (s[k] && !data.opdrachten.some((o) => o.id === s[k])) err(where, 'onbekende zijmissie', s[k]);
    if (s.gear && !data.items[s.gear]?.gear) err(where, 'onbekende uitrusting', s.gear);
    lees(s.if, where); lees(s.ifNot, where);
    if (s.text && s.text.length > (s.say ? 205 : 250)) err(where, `tekst past niet in het venster (${s.text.length} tekens):`, s.text.slice(0, 50));
    for (const k of ['ally', 'helper']) if (s[k] && !data.characters[s[k]]) err(where, 'onbekend maatje', s[k]);
    if (s.firewall && !data.firewall[s.firewall - 1]) err(where, 'onbekende firewall-techniek', s.firewall);
    if (s.goto && !WALK.includes(data.maps[s.goto.map]?.tiles[s.goto.y][s.goto.x] || '#')) err(where, 'goto komt uit in een muur');
    if (s.goto?.in && steps.indexOf(s) !== steps.length - 1) err(where, 'goto met "in" moet de laatste stap zijn');
    if (s.say && !data.characters[s.say]) err(where, 'onbekend personage', s.say);
    if (s.battle && !data.enemies[s.battle]) err(where, 'onbekende vijand', s.battle);
    if (s.give && !data.items[s.give]) err(where, 'onbekend item', s.give);
    if (s.learn && !data.skills[s.learn]) err(where, 'onbekende skill', s.learn);
    if (s.interlude && !data.interludes[s.interlude]) err(where, 'onbekende interlude', s.interlude);
    if (s.ending && !data.endings[s.ending]) err(where, 'onbekend einde', s.ending);
    if (s.include && !data.scripts[s.include]) err(where, 'onbekend script', s.include);
    (s.shop || []).forEach((i) => { if (!data.items[i]) err(where, 'onbekend winkelitem', i); });
    walk(s.then, where); walk(s.else, where);
    (s.options || []).forEach((o) => { lees(o.if, where); lees(o.ifNot, where); walk(o.then, where); if (o.label.length > 48) err(where, 'keuze te lang:', o.label); });
  }
};
for (const n of data.npcs) {
  if (!data.maps[n.map]) { err(n.id, 'onbekende kaart', n.map); continue; }
  if (!(WALK + '*W').includes(data.maps[n.map].tiles[n.y][n.x])) err('NPC staat in een muur:', n.id);
  if (!data.characters[n.char]) err(n.id, 'onbekend personage', n.char);
  lees(n.hideIf, n.id); lees(n.showIf, n.id);
  walk(n.script, n.id);
}
for (const [k, s] of Object.entries(data.scripts)) walk(s, 'scripts.' + k);
for (const [k, m] of Object.entries(data.maps)) if (m.enter) walk(m.enter.script, k + '.enter');
for (const e of Object.values(data.enemies)) if (e.char && !data.characters[e.char]) err('vijand verwijst naar onbekend personage', e.char);
for (const [id, e] of Object.entries(data.enemies)) {
  for (const x of [...(e.mods || []), ...(e.steun || [])]) { lees(x.if, id); lees(x.ifNot, id); }
  if (e.virus && !(e.smoezen || []).some((x) => x.ok)) err(id, 'virus zonder werkende smoes: je kunt hem niet afleiden');
  if (e.virus && (e.smoezen || []).some((x) => x.tekst.length > 56)) err(id, 'smoes is te lang voor het menu');
}
for (const m of Object.values(data.maps)) { if (m.enter) gezet.add(m.enter.once); for (const e of m.exits || []) lees(e.need, 'uitgang'); }
for (const x of [...Object.values(data.interludes), ...Object.values(data.endings)]) for (const l of [...x.lines, ...x.cast]) { lees(l.if, 'scene'); lees(l.ifNot, 'scene'); if (typeof l === 'string' ? x.cast.includes(l) && !data.characters[l] : l.id && !data.characters[l.id]) err('scene: onbekend personage', l.id || l); }
for (const c of Object.values(data.characters)) { if (c.van && !data.characters[c.van]) err('onbekend basispersonage', c.van); for (const l of c.praat || []) { lees(l.if, 'praat'); lees(l.ifNot, 'praat'); } }
for (const h of data.hoofdstukken) { walk(h.script, h.naam); h.flags.forEach((f) => lees(f, h.naam)); h.gear.forEach((i) => data.items[i] || err(h.naam, 'onbekend item', i)); }
for (const p of data.admin) {
  if (!WALK.includes(data.maps[p.map]?.tiles[p.y][p.x] || '#')) err('admin:', p.naam, 'komt uit in een muur');
  if (data.npcs.some((n) => n.map === p.map && n.x === p.x && n.y === p.y)) err('admin:', p.naam, 'staat op een NPC');
  if (p.script && !data.scripts[p.script]) err('admin:', p.naam, 'onbekend script', p.script);
  (p.gear || []).forEach((i) => data.items[i] || err('admin: onbekend item', i));
}
for (const e of data.besmetting.enemies) if (!data.enemies[e]) err('besmetting: onbekende vijand', e);
data.besmetting.genezen.forEach((f) => lees(f, 'besmetting'));
for (const o of data.opdrachten) {
  if (o.doel && !data.enemies[o.doel.vijand]) err('zijmissie: onbekende vijand', o.doel.vijand);
  if (!gezet.has('q_' + o.id) || !gezet.has(`q_${o.id}_klaar`)) err('zijmissie', o.id, 'begint of eindigt nergens');
}
for (const [f, w] of gelezen) if (!gezet.has(f)) err(w, 'leest een vlag die nergens gezet wordt:', f);
// bereikbaarheid (bazen tellen niet als blokkade, die verdwijnen na het gevecht)
for (const [id, m] of Object.entries(data.maps)) {
  const block = new Set(data.npcs.filter((n) => n.map === id && !n.hideIf && !n.showIf).map((n) => n.x + ',' + n.y));
  const starts = id === data.start.map ? [[data.start.x, data.start.y]] : Object.values(data.maps).flatMap((o) => (o.exits || []).filter((e) => e.to === id).map((e) => [e.tx, e.ty]));
  const seen = new Set(starts.map((s) => s + '')), q = [...starts];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (seen.has(k) || !m.tiles[ny] || !WALK.includes(m.tiles[ny][nx] || '#') || block.has(k)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  for (const n of data.npcs.filter((n) => n.map === id)) if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(n.x + dx + ',' + (n.y + dy)))) err('NPC onbereikbaar:', n.id);
  for (const e of m.exits || []) if (!seen.has(e.x + ',' + e.y)) err(id, 'uitgang onbereikbaar', JSON.stringify(e));
}
console.log(bad ? `✗ data: ${bad} problemen` : '✓ data en kaarten kloppen');
if (bad) process.exit(1);

// --- 2. bot speelt het hele spel ---
load('js/pixel.js'); load('js/sound.js'); load('js/games/rpg.js');
const g = Games.rpg;
(async () => {
  g.init({}); await new Promise((r) => setTimeout(r, 10));
  let beeld = 0; // niet elk beeld tekenen, dat scheelt veel tijd
  const tick = (o = {}) => { g.update(1 / 60, Object.assign({ keys: new Set(), presses: [], clicks: [], pointerHeld: false, pointerX: null, pointerY: null }, o)); if (beeld++ % 6 === 0) g.draw(ctx); };
  tick({ presses: ['Space'] });
  let battles = 0, verloren = 0, gevlucht = 0;
  const diep = {}; // laagste HP-percentage per baas
  const lose = g.loseBattle; g.loseBattle = function () { verloren++; console.log(`  (verloren van ${this.battle.e.name}, level ${this.s.level})`); lose.call(this); };
  // choice: één getal voor alle keuzes, of een lijst met een getal per keuze (de laatste geldt voor de rest)
  const settle = (choice = 0) => {
    const keuzes = [].concat(choice); let vorige = null;
    for (let i = 0; i < 40000 && (g.dialog || g.choice || g.mode === 'battle' || g.mode === 'interlude' || g.script); i++) {
      if (g.choice && g.choice !== vorige) { vorige = g.choice; g.choice.sel = Math.min(keuzes.length > 1 ? keuzes.shift() : keuzes[0], g.choice.options.length - 1); }
      if (g.mode === 'battle' && g.battle && g.battle.phase === 'menu') {
        const S = g.s, b = g.battle;
        if (!b.counted) { b.counted = 1; battles++; }
        if (b.e.boss) diep[b.id] = Math.min(diep[b.id] ?? 1, S.hp / S.maxHp);
        const heal = ['taart', 'koffie'].find((k) => S.inv[k] > 0);
        let pick = { kind: 'attack' };
        const fw = data.firewall[S.firewall - 1];
        if (S.hp < S.maxHp * 0.4 && heal) pick = { kind: 'item', id: heal };
        else if (g.immuun()) {
          if (fw && S.firewall >= (b.e.fwMin || 1)) pick = S.focus >= fw.cost ? { kind: 'firewall' } : { kind: 'attack' };
          else if (b.afgeleid) { pick = { kind: 'flee' }; gevlucht++; }
          else pick = { kind: 'smoes', smoes: b.smoezen.find((x) => x.ok) };
        }
        else if (S.skills.includes('ultrathink') && S.focus >= 6) pick = { kind: 'skill', id: 'ultrathink' };
        else if (S.skills.includes('sonnet') && S.focus >= 4) pick = { kind: 'skill', id: 'sonnet' };
        else if (S.focus >= 2) pick = { kind: 'skill', id: 'refactor' };
        g.choose(pick);
      }
      tick({ presses: i % 2 ? ['Space'] : [] });
      if (g.mode === 'ending' || g.over) return;
    }
  };
  const go = (map) => {
    if (g.mapId === map) return;
    const e = Object.values(data.maps).flatMap((o) => o.exits || []).find((e) => e.to === map);
    g.enterMap(map, e.tx, e.ty, false); settle();
  };
  const talk = (id, choice) => {
    const n = data.npcs.find((n) => n.id === id); go(n.map);
    for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
      if (WALK.includes(g.tile(n.x + dx, n.y + dy)) && !g.npcAt(n.x + dx, n.y + dy)) {
        Object.assign(g.p, { x: n.x + dx, y: n.y + dy, px: (n.x + dx) * 32, py: (n.y + dy) * 32, dir: [-dx, -dy] }); break;
      }
    }
    g.interact(n); settle(choice);
  };
  const grind = (map, n) => { go(map); const list = g.besmet() ? data.besmetting.enemies : data.maps[map].encounters.enemies; for (let i = 0; i < n; i++) { g.startBattle(list[i % list.length]); settle(); } };
  const need = (flag) => { if (!g.s.flags[flag]) { console.log('✗ vlag ontbreekt:', flag); process.exit(1); } };

  if (process.argv[6] === 'plus') {
    // Nieuw spel+: met de stats van iemand die het spel net heeft uitgespeeld
    g.s.admin = undefined; for (let i = 1; i < 21; i++) g.levelUp();
    Object.assign(g.s, { gold: 500, skills: ['refactor', 'haiku', 'sonnet', 'ultrathink'], inv: { taart: 4, koffie: 4 } });
    for (const id of ['toetsenbord', 'stoel', 'monitor', 'hoodie', 'pook', 'antivirus']) { g.s.gear[id] = true; g.s.atk += data.items[id].atk || 0; g.s.def += data.items[id].def || 0; }
    g.bewaarPlus(); g.reset(); g.titleSel = g.titleOpts().findIndex((o) => o.startsWith('Nieuw spel+')); tick({ presses: ['Space'] });
    if (g.s.ronde !== 2 || g.s.level !== 21) { console.log('✗ Nieuw spel+ neemt je spullen niet mee'); process.exit(1); }
  }
  const missie = (id) => { if (!g.s.flags[`q_${id}_klaar`]) { console.log('✗ zijmissie niet af:', id, JSON.stringify(g.s.tel)); process.exit(1); } };
  settle();
  talk('readme'); for (let i = 0; i < 4; i++) { g.startBattle('typo'); settle(); } talk('readme'); missie('typo');
  talk('opus'); g.s.gold += 100; talk('cache', 2); talk('cache', 3);
  talk('haiku'); talk('chest_bos'); grind('bos', 10); talk('stackoverflow'); need('shard1');
  talk('sonnet'); talk('chest_grot'); grind('grot', 10); talk('deadlock'); need('shard2');
  talk('backup'); talk('chest_ruine'); grind('ruine', 8); talk('hallu', CH1); need('ch2');
  console.log(`✓ hoofdstuk 1 uitgespeeld (maatje: ${g.s.ally}, level ${g.s.level})`);
  talk('lint'); talk('cache', 4); talk('cache', 5);
  talk('uptime'); talk('ping', 0); talk('spatie'); talk('chest_kust'); talk('sudo', 2); need('sudo_ok');
  grind('kust', 8); talk('lint'); need('lint_done');
  talk('notulist'); talk('chest_toren'); grind('toren', 8); talk('automaat_toren'); talk('tim'); need('badge');
  talk('cache', 6); talk('cache', 7);
  talk('flash'); talk('floppy'); talk('chest_vlakte'); grind('vlakte', 10);
  talk('foto'); talk('floppy'); missie('foto');
  talk('stagiair'); talk('printer'); talk('chest_kantoor'); grind('kantoor', 10); talk('automaat_kantoor'); talk('larry'); need('larry_done');
  talk('beker'); talk('notulist', 0); missie('yoghurt');
  talk('larry2'); talk('tim2'); talk('dennis', [ENDING === 'tea' ? 0 : 1, TIM === 'red' ? 0 : 1]); need('tim_beslist');
  console.log(`✓ hoofdstuk 2 uitgespeeld (${ENDING}, level ${g.s.level})`);

  // --- hoofdstuk 3 ---
  if (!!g.s.flags.tim_gered !== (TIM === 'red')) { console.log('✗ Tim-keuze klopt niet'); process.exit(1); }
  const n0 = gevlucht; grind('aspad', 3);
  if (g.s.ally !== 'hallu' && gevlucht === n0) { console.log('✗ afleiden en vluchten werkt niet'); process.exit(1); }
  talk('automaat_aspad'); talk('cron', 5); talk('cron', 6); talk('chest_aspad');
  if (TIM === 'red') talk('larry_muur', 1); else talk('vuurwachter', [0, 1]);
  need('scroll1'); talk('automaat_aspad'); talk('chest_muur'); grind('muur', 6);
  if (TIM !== 'red' && SLOT !== 'delete') { talk('vtimlarry'); need('tim_gered'); talk('automaat_aspad'); }
  for (let i = 0; i < 3; i++) { g.startBattle('worm'); settle(); } talk('cron', 9); missie('worm'); talk('automaat_aspad');
  talk('tarball'); talk('chest_archief'); talk('kast_f'); talk('automaat_archief'); grind('archief', 4); talk('automaat_archief');
  talk('kast_d', SLOT === 'delete' ? 1 : 0); need('scroll2'); talk('automaat_archief');
  const genees = SLOT === 'samen' ? ['lint', 'regex', 'cache', 'opus', 'haiku', 'sonnet'] : SLOT === 'pong' ? ['opus', 'cache'] : [];
  for (const id of genees) { talk('v' + id); need(id + '_genezen'); talk('automaat_aspad'); }
  if (SLOT === 'samen') need('alles_genezen');
  if (genees.includes('opus')) need('scroll3');
  talk('vdennis', 0); need('ch4');
  console.log(`✓ hoofdstuk 3 uitgespeeld (level ${g.s.level}, firewall ${g.s.firewall}, ${gevlucht}x afgeleid en gevlucht)`);

  // --- hoofdstuk 4 ---
  if (SLOT === 'samen') { // de superbaas: verliezen mag, maar binnen drie pogingen moet het lukken
    for (let i = 0; i < 3 && !g.s.flags.node_af; i++) { if (g.s.inv.taart < 6) g.s.inv.taart = 6; talk('kelder_thee'); talk('nodemodules', 0); }
    need('node_af'); if (!g.s.gear.lockfile) { console.log('✗ geen beloning van de superbaas'); process.exit(1); }
    talk('kelder_thee');
  }
  talk('dennis_g'); talk('portaal', 0);
  if (g.mapId !== 'leegte') { console.log('✗ portaal werkt niet'); process.exit(1); }
  talk('uptime2'); talk('chest_leegte'); grind('leegte', 6); talk('uptime2');
  if (!g.s.flags.friend) { talk('vhallu', SLOT === 'delete' ? 1 : 0); talk('uptime2'); }
  talk('ping_lief'); need('ping_klaar'); talk('ping_g');
  talk('nul', g.s.flags.alles_genezen ? ['samen', 'pong', 'delete'].indexOf(SLOT) : ['pong', 'delete'].indexOf(SLOT));
  if (g.mode !== 'ending') { console.log('✗ einde niet bereikt, mode =', g.mode); process.exit(1); }
  for (let i = 0; i < 100 && !g.over; i++) { for (let j = 0; j < 40; j++) tick(); tick({ presses: ['Space'] }); }
  if (!g.over || store['clawd-rpg-save-v1']) { console.log('✗ einde niet goed afgesloten'); process.exit(1); }
  console.log(`✓ hoofdstuk 4 uitgespeeld → einde "${SLOT}" (score ${g.score}, ${battles} gevechten, ${verloren}x verloren, level ${g.s.level})`);
  if (process.env.BALANS) console.log('  laagste HP bij bazen:', Object.entries(diep).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(', '));

  // --- boek openen, bladeren en sluiten ---
  {
    const boek = JSON.parse(store['clawd-rpg-boek']);
    if (!boek.typo || !boek.nul) { console.log('✗ bestiarium mist vijanden'); process.exit(1); }
    g.reset(); tick({ presses: ['KeyB'] });
    for (let i = 0; i < 120; i++) { g.updBoek([i % 50 === 49 ? 1 : 0, i % 50 === 49 ? 0 : 1], false, null); g.draw(ctx); }
    tick({ presses: ['KeyB'] }); if (g.boek) { console.log('✗ boek gaat niet dicht'); process.exit(1); }
    console.log(`✓ boek werkt (${Object.keys(boek).length} vijanden)`);
  }

  // --- beginnen bij een later hoofdstuk ---
  data.hoofdstukken.forEach((h, i) => {
    g.reset(); g.kiesHoofdstuk = true; g.titleSel = i; tick({ presses: ['Space'] }); settle(0);
    if (g.mode !== 'world' || !store['clawd-rpg-save-v1']) { console.log('✗ hoofdstuk kiezen werkt niet:', h.naam); process.exit(1); }
    const plat = (s) => JSON.stringify(Object.entries(s).sort());
    const voor = plat(g.s); g.reset(); g.titleSel = 0; tick({ presses: ['Space'] });
    if (plat(g.s) !== voor) { console.log('✗ opslaan en doorgaan verschilt bij', h.naam); process.exit(1); }
  });
  console.log('✓ hoofdstukkeuze en opslaan werken');

  // --- adminmenu: elk springpunt, met beide kanten van elke keuze ---
  for (const kant of [0, 1]) data.admin.forEach((p, i) => {
    const cfg = {
      punt: i, level: 30, gold: 500, firewall: p.firewall || 0, hallu: kant ? 'weg' : 'vriend', dennis: kant ? 'freeze' : 'thee', tim: kant ? 'kwijt' : 'gered',
      ping: !kant, losgeld: !!kant, genezen: kant ? [] : data.besmetting.genezen, gear: p.gear || [], skills: ['refactor'], inv: { koffie: 3 },
      cheats: { onsterfelijk: true, klap: true, rust: true },
    };
    g.reset(); g.springNaar(cfg); settle(0);
    const S = g.s, f = S.flags, fout = (w) => { console.log('✗ admin:', p.naam, w); process.exit(1); };
    if (g.mode !== 'world' || S.level !== 30 || S.maxHp !== data.player.hp + 29 * 8) fout('stats kloppen niet');
    if (!g.valsgespeeld) fout('score zou meetellen');
    if (f.ch2 && S.ally !== (kant ? 'backup' : 'hallu')) fout('verkeerd maatje');
    if (f.ch3 && !!f.dennis_freeze !== !!kant) fout('keuze Dennis klopt niet');
    if (p.naam === 'H4: voor de eindbaas') { talk('nul', 0); if (g.mode !== 'ending') fout('einde niet bereikt'); }
    if (p.naam === 'H2: voor Dennis') { talk('dennis', [0, 0]); if (!f.ch3) fout('hoofdstuk 3 begint niet'); }
  });
  // --- adminmenu: los aanpassen tijdens het spelen raakt de rest niet ---
  {
    const fout = (w) => { console.log('✗ admin aanpassen:', w); process.exit(1); };
    const stats = () => JSON.stringify([g.s.level, g.s.maxHp, g.s.atk, g.s.def, g.s.maxFocus, g.s.gold, g.s.inv, g.s.skills, g.s.gear, g.s.flags]);
    g.reset(); g.newGame(); settle(0);
    const voor = stats();
    g.pasAan({ level: 12 }); if (g.s.level !== 12 || g.s.maxHp !== data.player.hp + 88 || g.s.hp !== g.s.maxHp) fout('level');
    g.pasAan({ gear: { pook: true } }); g.pasAan({ gear: { pook: true } });
    if (g.s.atk !== data.player.atk + 22 + data.items.pook.atk) fout('uitrusting telt niet precies één keer');
    g.pasAan({ gear: { pook: false } }); g.pasAan({ level: 1 }); g.pasAan({ cheats: { rust: true } });
    if (stats() !== voor) fout('terugzetten geeft niet dezelfde stats');
    if (!g.valsgespeeld || !g.cheats.rust) fout('cheats');
    const alle = Object.keys(data.skills);
    g.pasAan({ skills: alle }); g.startBattle(Object.keys(data.enemies)[0]);
    Object.assign(g.battle, { phase: 'menu', sub: 'skills', sel: alle.length });
    g.pasAan({ skills: ['refactor'] }); if (!g.menuItems()[g.battle.sel]) fout('gevechtsmenu wijst naar niets');
    g.reset(); g.newGame(); settle(0);
    for (const m of Object.keys(data.maps)) { g.teleport(m, 12, 6); if (g.mapId !== m || !WALK.includes(g.tile(g.p.x, g.p.y)) || g.npcAt(g.p.x, g.p.y)) fout('teleport naar ' + m); }
    const k = g.kopie(); g.teleport('dorp', 2, 2); g.herstelSave(k); if (g.mapId !== k.map || g.p.x !== k.x) fout('opslagplek terugzetten');
    g.roepOp('worm'); if (g.mode !== 'battle' || g.kopie()) fout('vijand oproepen');
    console.log('✓ adminmenu: los aanpassen, teleporteren, oproepen en opslagplekken werken');
  }
  g.cheats = {};
  console.log('✓ adminmenu: alle springpunten werken');
})().catch((e) => { console.error('✗ CRASH', e); process.exit(1); });
