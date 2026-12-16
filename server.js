// Clawd Arcade — kleine server zonder database.
// Serveert de statische bestanden en slaat highscores op in data/scores.json.
// Start: node server.js  →  http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const SCORES = path.join(ROOT, 'data', 'scores.json');
const GAMES = path.join(ROOT, 'data', 'games.json');
const MAX_PER_GAME = 10;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function writeJSON(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file); // atomisch vervangen, nooit een half bestand
}

function send(res, code, body, type = TYPES['.json']) {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function cleanName(name) {
  return String(name || '').replace(/[^\p{L}\p{N} _\-.!?]/gu, '').trim().slice(0, 14) || 'anoniem';
}

function handleScores(req, res) {
  if (req.method === 'GET') return send(res, 200, readJSON(SCORES, {}));
  if (req.method !== 'POST') return send(res, 405, { error: 'method not allowed' });

  let raw = '';
  req.on('data', (chunk) => {
    raw += chunk;
    if (raw.length > 10_000) req.destroy();
  });
  req.on('end', () => {
    let body;
    try { body = JSON.parse(raw); } catch { return send(res, 400, { error: 'ongeldige json' }); }

    const games = readJSON(GAMES, { games: [] }).games.map((g) => g.id);
    const score = Math.floor(Number(body.score));
    if (!games.includes(body.game)) return send(res, 400, { error: 'onbekend spel' });
    if (!Number.isFinite(score) || score < 0 || score > 10_000_000) return send(res, 400, { error: 'ongeldige score' });

    const all = readJSON(SCORES, {});
    const list = all[body.game] || [];
    const entry = { name: cleanName(body.name), score, date: new Date().toISOString() };
    list.push(entry);
    list.sort((a, b) => b.score - a.score || a.date.localeCompare(b.date));
    all[body.game] = list.slice(0, MAX_PER_GAME);
    writeJSON(SCORES, all);

    send(res, 200, { list: all[body.game], rank: all[body.game].indexOf(entry) });
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/scores') return handleScores(req, res);

  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep)) return send(res, 403, 'nee', 'text/plain');

  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'niet gevonden', 'text/plain; charset=utf-8');
    send(res, 200, data, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
  });
});

server.listen(PORT, () => {
  console.log(`\n  ✻ Clawd Arcade draait op http://localhost:${PORT}\n`);
});
