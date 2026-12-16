// Speelt elk arcadespel 3 minuten met willekeurige invoer en controleert dat er niets crasht.
const { ctx, load, readJSON } = require('./_headless');
load('js/pixel.js'); load('js/sound.js');
const ids = readJSON('data/games.json').games.map((g) => g.id).filter((id) => id !== 'rpg');
for (const id of ids) load(`js/games/${id}.js`);

const codes = ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
let fail = 0;
for (const id of ids) {
  const g = Games[id];
  g.init({});
  let rounds = 0, best = 0;
  for (let i = 0; i < 60 * 180; i++) {
    const inp = {
      keys: new Set(Math.random() < 0.5 ? [codes[1 + ((i >> 6) % 2)]] : []),
      action: Math.random() < 0.03, held: Math.random() < 0.5, pointerHeld: false,
      pointerX: Math.random() < 0.3 ? Math.random() * 800 : null, pointerY: Math.random() * 450,
      presses: Math.random() < 0.05 ? [codes[1 + Math.floor(Math.random() * 4)]] : [],
      clicks: Math.random() < 0.1 ? [{ x: Math.random() * 800, y: Math.random() * 450 }] : [],
    };
    g.update(1 / 60, inp); g.draw(ctx);
    if (!Number.isFinite(g.score)) { console.log(`✗ ${id}: score is geen getal`); fail++; break; }
    best = Math.max(best, g.score);
    if (g.over) { rounds++; g.reset(); }
  }
  console.log(`✓ ${id.padEnd(7)} rondes ${rounds}, hoogste score ${best}`);
}
process.exit(fail ? 1 : 0);
