// Controleert data/arcade.json en de prestaties, kleding en dagelijkse uitdaging.
const { ctx, store, load, readJSON } = require('./_headless');
const data = readJSON('data/arcade.json'), spellen = readJSON('data/games.json').games.map((g) => g.id);
const fout = (...a) => { console.log('✗', ...a); process.exit(1); };
load('js/pixel.js'); load('js/sound.js'); load('js/profiel.js');
for (const id of spellen) load(`js/games/${id}.js`);

const badges = new Set(data.badges.map((b) => b.id));
if (badges.size !== data.badges.length) fout('dubbele badge');
load('js/plaatjes.js');
for (const id of badges) {
  const m = Plaatjes.ICOON[id];
  if (!m || m.some((r) => r.length !== m[0].length || /[^.owygbd]/.test(r))) fout('icoontje ontbreekt of klopt niet:', id);
}
for (const k of Object.values(data.kleding).flat()) if (k.badge && !badges.has(k.badge)) fout('kleding met onbekende badge:', k.id, k.badge);
if (data.badges.find((b) => b.id === 'alleseter').doel !== spellen.length) fout('"alleseter" hoort bij', spellen.length, 'spellen');
const missies = readJSON('data/rpg.json').opdrachten.length;
if (data.badges.find((b) => b.id === 'behulpzaam').doel !== missies) fout('"behulpzaam" hoort bij', missies, 'zijmissies');
for (const u of data.uitdagingen) {
  if (!spellen.includes(u.spel)) fout('uitdaging voor onbekend spel', u.spel);
  const g = Games[u.spel]; g.init({});
  if (u.feit !== 'score' && !Number.isFinite(g.feiten[u.feit])) fout(u.spel, 'houdt niet bij:', u.feit);
}

(async () => {
  await Profiel.laad();
  if (Profiel.draag('hoofd', 'kroon')) fout('de kroon hoort op slot te zitten');
  Profiel.tel('superbaas');
  if (!Profiel.heeft('opgeruimd') || !Profiel.draag('hoofd', 'kroon') || Pix.outfit.accs[0].acc !== 'kroon') fout('vrijspelen werkt niet');
  for (const k of data.kleding.hoofd.concat(data.kleding.gezicht)) Pix.acc(ctx, k, 0, 0, 4, 1);
  Pix.draw(ctx, 'clawd', 0, 0, 4);

  const u = Profiel.uitdaging();
  Profiel.einde(u.spel, { score: 0, [u.feit]: u.doel - 1 });
  if (Profiel.uitdaging().klaar) fout('uitdaging te vroeg gehaald');
  Profiel.einde(u.spel, { score: 0, [u.feit]: u.doel });
  Profiel.einde(u.spel, { score: 0, [u.feit]: u.doel });
  if (!Profiel.uitdaging().klaar || Profiel.reeks !== 1 || Profiel.stats.dagen !== 1) fout('uitdaging telt niet precies één keer');
  if (!JSON.parse(store['clawd-arcade-profiel']).badges.eerste) fout('profiel wordt niet bewaard');
  console.log('✓ prestaties, kleding en uitdaging werken');
})();
