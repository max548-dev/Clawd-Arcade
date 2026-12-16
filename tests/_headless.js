// Gedeelde nep-browser voor de tests: canvas, localStorage, Image en fetch zonder echte browser.
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');

const store = {};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: (k) => delete store[k] };
const ctx = new Proxy({}, {
  get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: s.length * 8 }) : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}),
  set: (t, k, v) => ((t[k] = v), true),
});
global.window = global;
global.document = { createElement: () => ({ getContext: () => ctx, toDataURL: () => '' }) };
global.Image = class { constructor() { this.complete = true; this.naturalWidth = 100; this.naturalHeight = 100; } };
global.fetch = async (url) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(ROOT, url), 'utf8')) });

const load = (rel) => require(path.join(ROOT, rel));
const readJSON = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
module.exports = { ROOT, ctx, store, load, readJSON };
