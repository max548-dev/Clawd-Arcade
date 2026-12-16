// Draait alle tests: node tests/run.js
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const runs = [['arcade.js'], ['rpg.js', 'tea', '0', 'red', 'samen'], ['rpg.js', 'freeze', '1', 'vlucht', 'delete'], ['rpg.js', 'freeze', '1', 'vlucht', 'pong'], ['rpg.js', 'tea', '0', 'vlucht', 'pong'],
  ['rpg.js', 'tea', '0', 'red', 'samen', 'plus'], ['profiel.js']];
let failed = false;

console.log('— syntax');
const files = ['server.js', ...fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f),
  ...fs.readdirSync(path.join(root, 'js/games')).map((f) => 'js/games/' + f)];
for (const f of files) {
  try { execFileSync(process.execPath, ['--check', path.join(root, f)], { stdio: 'pipe' }); }
  catch (e) { console.log('✗', f, String(e.stderr)); failed = true; }
}
for (const f of fs.readdirSync(path.join(root, 'data'))) {
  try { JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8')); } catch (e) { console.log('✗ data/' + f, e.message); failed = true; }
}
if (!failed) console.log('✓ alle JS en JSON is geldig');

for (const [file, ...args] of runs) {
  console.log(`— ${file} ${args.join(' ')}`);
  try { process.stdout.write(execFileSync(process.execPath, [path.join(__dirname, file), ...args], { encoding: 'utf8' })); }
  catch (e) { process.stdout.write(e.stdout || ''); console.log('✗ mislukt'); failed = true; }
}
console.log(failed ? '\n✗ ER GING IETS MIS' : '\n✓ alles groen');
process.exit(failed ? 1 : 0);
