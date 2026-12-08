import express from 'express';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeWorkbook } from './normalize.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 3000);
const SHEET_ID = process.env.SHEET_ID || '1KXDCrMErS1ZjjJhxjTYqNax1bjWWl4peXv0eaLMlxVc';
const SYNC_HOURS = Number(process.env.SYNC_INTERVAL_HOURS || 6);
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const CACHE_FILE = path.join(DATA_DIR, 'catalog.json');
const SNAPSHOT = path.join(__dirname, 'snapshot.json');
const DIST = path.join(ROOT, 'dist');

let catalog = null;
let etag = '';
let lastSync = { ok: null, at: null, error: null, source: null };

function setCatalog(data, source) {
  catalog = { ...data, source: { sheetId: SHEET_ID, sheetUrl: `https://docs.google.com/spreadsheets/d/${SHEET_ID}`, loadedFrom: source } };
  etag = `"${Buffer.from(catalog.generatedAt + catalog.products.length).toString('base64url')}"`;
}

function loadLocal() {
  for (const f of [CACHE_FILE, SNAPSHOT]) {
    try {
      if (fs.existsSync(f)) { setCatalog(JSON.parse(fs.readFileSync(f, 'utf8')), f === SNAPSHOT ? 'snapshot' : 'cache'); return true; }
    } catch (e) { console.error('[data] failed to read', f, e.message); }
  }
  return false;
}

let syncing = false;
async function sync() {
  if (syncing) return;
  syncing = true;
  try {
    const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=xlsx`;
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const { products, categories } = await normalizeWorkbook(buf);
    if (products.length < 100) throw new Error(`only ${products.length} products parsed, keeping previous data`);
    const data = { generatedAt: new Date().toISOString(), products, categories };
    setCatalog(data, 'live');
    try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(CACHE_FILE, JSON.stringify(data)); } catch (e) { console.warn('[data] cache write failed', e.message); }
    lastSync = { ok: true, at: new Date().toISOString(), error: null, source: 'live' };
    console.log(`[data] synced ${products.length} products`);
  } catch (e) {
    lastSync = { ok: false, at: new Date().toISOString(), error: e.message, source: catalog?.source?.loadedFrom || null };
    console.error('[data] sync failed:', e.message);
  } finally { syncing = false; }
}

const app = express();
app.disable('x-powered-by');
app.use(compression());

app.get('/api/health', (_req, res) => res.json({ ok: !!catalog, products: catalog?.products.length || 0, lastSync }));
app.get('/api/catalog', (req, res) => {
  if (!catalog) return res.status(503).json({ error: 'Data sedang dimuat, coba lagi sebentar.' });
  res.set('ETag', etag);
  res.set('Cache-Control', 'no-cache');
  if (req.headers['if-none-match'] === etag) return res.status(304).end();
  res.json(catalog);
});

app.use('/assets', express.static(path.join(DIST, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
app.use(express.static(DIST, { index: false, maxAge: '1h' }));
app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(DIST, 'index.html')));

loadLocal();
sync();
setInterval(sync, SYNC_HOURS * 3600_000).unref();
app.listen(PORT, () => console.log(`[server] listening on :${PORT}`));
