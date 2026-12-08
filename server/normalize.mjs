import ExcelJS from 'exceljs';
import { SHEETS, COLUMN_RULES } from './categories.mjs';

const BRANDS = [
  '64 Audio','Audio Technica','Bower Wilkins','Harman Kardon','Kiwi Ears','Melody Wings','Sound Rhyme','Harmonic Empire',
  'Effect Audio','Lyre Acoustics','Unique Structure','AV Pro','Tin HiFi','Van Jan Cook','Hollyland','Xenns','LetShuoer','CrinEar',
  'Moondrop','Soundcore','Soundpeats','Earfun','Sennheiser','Sony','Samsung','Huawei','Apple','Bose','JBL','Edifier','Tozo',
  'Nothing','Redmi','Xiaomi','Oppo','Realme','Baseus','Jabra','1More','Lypertek','QCY','Vyatta','Eggel','dBe','Aukey','Roseselsa',
  'Devialet','Shokz','Philips','FiiO','Hifiman','Aune','Audeze','Focal','AKG','Shure','Beyerdynamic','Koss','Takstar','Superlux',
  'Tascam','Samson','Pioneer','ISK','Snowsky','HyperX','Jcally','KZ','CCA','Truthear','Tangzu','Simgot','Juzear','Ziigaat','EPZ',
  'Dunu','Thieaudio','Hisenior','Yu9','Erand','Pula','Gizaudio','Tanchjim','Artti','OoopusX','Agasound','Inawaken','Cozoy','Aful',
  'TRN','GK','Lafitear','7Hz','Sivga','Cayin','Neumann','Rode','Lynx','Ugreen','KEF','Eversolo','Marshall','Rapatech','Ecle','Uneed',
  'Eletech','Senacoustic','Verus','Arisyn','Kbear','Tacables','Kinera','Xinhs','Tripowin','HiBy','Infitear','Laiv','Gustard','ZMF',
  'JLab','Lenovo','Fantech','Topping','Shanling','iBasso','Hidizs','Ddhifi','Tempotec','Questyle','Astell&Kern','Fosi','Smsl',
  'Creative','Logitech','Razer','SteelSeries','Maono','Fifine','Boya','Saramonic','DJI','Focusrite','Behringer','Motu','Zoom',
  'Yamaha','Audient','Universal Audio','Elgato','Shokz','Spinfit','Final','Azla','Dekoni','Divinus','Comply','Tri','Letshuoer',
  'Anker','Belkin','Vention','Moondrop','Hiby','Snowsky','Kinera','Celest','Kefine','Hexa','Ziigaat','Chord','Mojo','Ifi','iFi',
];
const BRAND_ALIASES = { huawe: 'Huawei', phillips: 'Philips', airpods: 'Apple', mangird: 'Xenns', tinhifi: 'Tin HiFi', 'tin hifi': 'Tin HiFi',
  uboom: 'Earfun', galaxybuds: 'Samsung', cmf: 'Nothing', 'b&w': 'Bower Wilkins', fiio: 'FiiO', ifi: 'iFi', hiby: 'HiBy', letshuoer: 'LetShuoer', 'jcally': 'Jcally', tanhcjim: 'Tanchjim', kiwiears: 'Kiwi Ears', 'kiwi ': 'Kiwi Ears', toppng: 'Topping', sgor: 'SGOR', 'tin ': 'Tin HiFi', earpods: 'Apple', salnotes: '7Hz' };
const BRAND_LIST = [...new Set(BRANDS)].sort((a, b) => b.length - a.length);

const normHeader = s => String(s || '').replace(/[\r\n]+/g, ' ').replace(/[?]/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
  .replace(/\s*\/\s*$/, '').replace(/ \/ /g, ' ').replace(/\s+/g, ' ').trim();

function cellText(v) {
  if (v == null) return '';
  if (typeof v === 'object') {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if (v.richText) return v.richText.map(r => r.text).join('');
    if (v.text != null) return typeof v.text === 'object' ? cellText(v.text) : String(v.text);
    if (v.result != null) return typeof v.result === 'object' ? '' : String(v.result);
    return '';
  }
  return String(v);
}
function cellLink(cell) {
  const v = cell.value;
  if (v && typeof v === 'object' && v.hyperlink) return v.hyperlink;
  if (cell.hyperlink) return cell.hyperlink;
  return null;
}
const clean = s => s.replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean);
const oneLine = s => clean(s).join(' · ');

export const GRADE_BASE = { F: 0, E: 1, D: 2, C: 4, B: 6, A: 8, S: 10, SS: 11, SSS: 12 };
export function gradeScore(raw) {
  if (!raw) return null;
  const m = String(raw).trim().toUpperCase().match(/^(S{1,3}|[A-F])\s*([+\-]*)/);
  if (!m) return null;
  const base = GRADE_BASE[m[1]];
  if (base == null) return null;
  const mod = [...m[2]].reduce((a, c) => a + (c === '+' ? 0.34 : -0.34), 0);
  return Math.round((base + Math.max(-1, Math.min(2, mod))) * 100) / 100;
}
const isGrade = s => /^(S{1,3}|[A-F])\s*[+\-]*$/i.test(String(s).trim());
function num(s) {
  const t = String(s).trim().replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}
function parsePrice(s) {
  const m = String(s).match(/(\d{1,3}(?:[.,]\d{3})+|\d{4,})/);
  if (!m) return null;
  const n = Number(m[1].replace(/[.,]/g, ''));
  return n >= 10000 && n < 1e9 ? n : null;
}
function classifyLink(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '');
    if (h === 'vt.tokopedia.com') return 'tiktok';
    if (h.includes('tokopedia')) return 'tokopedia';
    if (h.includes('shopee')) return 'shopee';
    if (h.includes('tiktok')) return 'tiktok';
    if (h.includes('youtube') || h === 'youtu.be') return 'video';
    if (h.includes('instagram')) return 'instagram';
    if (h.includes('google')) return 'doc';
    return 'web';
  } catch { return null; }
}
const CODEC_RE = [['LDAC', /ldac/i], ['aptX Lossless', /aptx\s*lossless/i], ['aptX Adaptive', /aptx\s*adaptive/i], ['aptX HD', /aptx\s*hd/i],
  ['aptX', /aptx(?!\s*(hd|adaptive|lossless))/i], ['LHDC', /lhdc/i], ['L2HC', /l2hc/i], ['SSC', /\bssc\b/i], ['LC3', /\blc3\b/i], ['AAC', /\baac\b/i], ['SBC', /\bsbc\b/i]];
function parseCodecs(s) { return CODEC_RE.filter(([, re]) => re.test(s)).map(([n]) => n); }
function parseBattery(s) {
  const t = String(s).toLowerCase();
  const hrs = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:jam|hours?|hrs?|h\b)/g)].map(m => Number(m[1].replace(',', '.')));
  if (!hrs.length) return null;
  const caseM = t.match(/(\d+(?:[.,]\d+)?)\s*(?:jam|hours?|h\b)[^\d]*(?:case|\+ ?case|with case)/) || t.match(/(?:case)[^\d]*(\d+)/);
  return { single: Math.min(...hrs.slice(0, 2)), max: Math.max(...hrs), withCase: caseM ? Number(caseM[1]) : null };
}
const NEG = /^(no|nope|tidak|gak|ga|enggak|nggak|-|n\/a|x|none|nothing)$/i;
function parseFeature(s) {
  const lines = clean(s);
  if (!lines.length) return null;
  const first = lines[0];
  let has = null, grade = null;
  if (NEG.test(first) || /^no\b/i.test(first)) has = false;
  else if (/^(yes|ya|ada|bisa)\b/i.test(first)) has = true;
  else if (isGrade(first.replace(/^rank:\s*/i, ''))) { has = true; grade = first.replace(/^rank:\s*/i, '').trim(); }
  else if (num(first) != null) { has = true; grade = first; }
  else if (/hanya|only|tertentu/i.test(first)) has = 'partial';
  else has = true;
  const detail = lines.filter(l => !/my eq|eq here|klik|click|link|tonton/i.test(l)).join(' · ').slice(0, 90);
  return { has, grade, detail: detail && detail !== first ? detail : (grade ? null : (detail || null)) };
}
const SIG_RULES = [
  ['v-shape', /v[\s-]*sha/i], ['u-shape', /u[\s-]*shape/i], ['neutral', /neutral|netral|flat/i], ['balanced', /balan/i],
  ['warm', /warm|hangat/i], ['bright', /bright|airy|sharp|piercing|sibil/i], ['bass-heavy', /bass|boomy|punchy bass/i],
  ['muddy', /muddy|muffled|mendem|boxy|butek/i], ['mid-forward', /mid boost|lower mid focus|shouty|vocal/i], ['punchy', /punchy|fast/i],
  ['analog', /analog|tube|r2r/i], ['spacious', /wide|spacious|lebar|open|room/i], ['detailed', /detail/i],
];
function parseTuning(s) {
  const text = oneLine(s);
  if (!text) return null;
  const tags = SIG_RULES.filter(([, re]) => re.test(text)).map(([k]) => k);
  return { text: text.slice(0, 80), tags };
}
const DRIVER_TYPES = [['est', /\best\b|electrostatic/i], ['planar', /planar|\bpl\b|micro planar/i], ['bone', /bone conduction|\bbc\b/i],
  ['piezo', /piezo|pzt/i], ['ba', /\bba\b|balanced armature|knowles|sonion/i], ['radiator', /passive radiator/i], ['dynamic', /\bdd\b|dynamic|\bpu\b|lcp|\bpet\b|dd\b/i]];
function parseDriver(s) {
  const text = oneLine(s);
  if (!text) return null;
  const types = DRIVER_TYPES.filter(([, re]) => re.test(text)).map(([k]) => k);
  if (/coaxial/i.test(text) && !types.includes('dynamic')) types.push('dynamic');
  return { text: text.slice(0, 90), types };
}
function parseImpedance(s) {
  const t = oneLine(s);
  if (!t || t.length > 40) return t ? { text: null } : null;
  const ohm = t.match(/(\d+(?:\.\d+)?)\s*ohm/i); const db = t.match(/(\d+(?:\.\d+)?)\s*db/i);
  return { ohm: ohm ? Number(ohm[1]) : null, db: db ? Number(db[1]) : null, text: t };
}
function brandOf(name) {
  const low = name.toLowerCase();
  for (const [a, b] of Object.entries(BRAND_ALIASES)) if (low.startsWith(a)) return b;
  for (const b of BRAND_LIST) if (low.startsWith(b.toLowerCase())) return b;
  const w = name.split(/\s+/)[0];
  return w.charAt(0).toUpperCase() + w.slice(1);
}
const slug = s => s.toLowerCase().replace(/\+/g, ' plus ').normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);

function pickName(raw) {
  const lines = clean(raw).map(l => l.replace(/\s*\/\s*$/, '').trim()).filter(Boolean);
  if (!lines.length) return null;
  let name = lines[0];
  let used = 1;
  const isBrandOnly = BRAND_LIST.some(b => b.toLowerCase() === name.toLowerCase()) || /^(bower wilkins|audio technica)$/i.test(name);
  if ((isBrandOnly || name.split(/\s+/).length === 1) && lines[1] && !/^(new|best|king|the|god|superb|good|great)/i.test(lines[1]) && lines[1].length < 30) {
    name = `${name} ${lines[1]}`; used = 2;
  }
  name = name.replace(/\s+NEW$/i, '').replace(/\s+/g, ' ').trim();
  const isNew = lines.some(l => /\bnew\b/i.test(l));
  return { name, isNew };
}

export async function normalizeWorkbook(buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const products = [];
  const categories = [];
  const ids = new Set();
  const report = [];
  for (const cfg of SHEETS) {
    const ws = wb.getWorksheet(cfg.sheet);
    if (!ws) { report.push({ sheet: cfg.sheet, error: 'missing' }); continue; }
    // header row: last row in first 4 whose cells contain the name header
    let headerRow = null, nameCol = null;
    for (let r = 1; r <= 4; r++) {
      ws.getRow(r).eachCell({ includeEmpty: false }, (c, col) => {
        if (cfg.nameHeader.test(normHeader(cellText(c.value)))) { headerRow = r; nameCol = col; }
      });
    }
    if (!headerRow) { report.push({ sheet: cfg.sheet, error: 'no header' }); continue; }
    const cols = [];
    const usedKeys = new Set();
    ws.getRow(headerRow).eachCell({ includeEmpty: false }, (c, col) => {
      if (col === nameCol) return;
      const h = normHeader(cellText(c.value));
      if (!h) return;
      const label = clean(cellText(c.value)).join(' ').replace(/\s*\/\s*$/, '');
      const rule = COLUMN_RULES.find(r => r.re.test(h) && !(r.not && r.not.test(h)) && !(usedKeys.has(r.key) && !['notes', 'review'].includes(r.key)));
      if (rule) usedKeys.add(rule.key);
      cols.push({ col, h, label, rule });
    });
    report.push({ sheet: cfg.sheet, headerRow, mapped: cols.filter(c => c.rule).map(c => `${c.label}→${c.rule.key}`), unmapped: cols.filter(c => !c.rule).map(c => c.label) });

    let count = 0;
    for (let r = headerRow + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const nameCell = row.getCell(nameCol);
      const nm = pickName(cellText(nameCell.value));
      if (!nm || nm.name.length < 2 || /^(note|-+)$/i.test(nm.name)) continue;
      const filled = cols.filter(c => cellText(row.getCell(c.col).value).trim()).length;
      if (filled < 1) continue;
      const p = {
        id: '', cat: cfg.key, name: nm.name, brand: brandOf(nm.name), isNew: nm.isNew, order: count,
        price: null, priceNote: null, links: {}, resources: [], grades: {}, gradeScores: {}, scores: {}, features: {},
        codecs: [], battery: null, driver: null, impedance: null, signature: null, specs: [],
      };
      const nameLink = cellLink(nameCell);
      const addLink = (url, label, allowShop = false) => {
        const kind = classifyLink(url); if (!kind) return;
        if (['tokopedia', 'shopee', 'tiktok'].includes(kind) && allowShop) { if (!p.links[kind]) p.links[kind] = url; }
        else if (kind === 'video' && !p.links.video) p.links.video = url;
        else if (!p.resources.some(x => x.url === url)) p.resources.push({ label, url, kind });
      };
      if (nameLink) addLink(nameLink, 'Info produk', true);
      let priceFallbackText = '';
      for (const c of cols) {
        const cell = row.getCell(c.col);
        const raw = cellText(cell.value).trim();
        const link = cellLink(cell);
        const k = c.rule?.key, kind = c.rule?.kind;
        if (link) addLink(link, kind === 'prose' ? 'Review' : c.label, ['price', 'link'].includes(kind));
        if (!raw) continue;
        if (!c.rule) {
          const t = oneLine(raw);
          if (t.length <= 70 && !/^=|dummyfunction/i.test(t)) p.specs.push({ label: c.label, value: t });
          continue;
        }
        switch (kind) {
          case 'prose': case 'linkOnly': break;
          case 'link': priceFallbackText += ' ' + raw; break;
          case 'price': {
            const v = parsePrice(raw);
            if (v) p.price = v; else priceFallbackText = raw + ' ' + priceFallbackText;
            const note = raw.match(/\((habis|diskon[^)]*)\)/i); if (note) p.priceNote = note[1];
            break;
          }
          case 'grade': {
            const g = clean(raw)[0].replace(/\s+/g, '');
            if (isGrade(g)) { p.grades[k] = g.toUpperCase(); p.gradeScores[k] = gradeScore(g); }
            break;
          }
          case 'gradeOrNum': {
            const g = clean(raw)[0].trim();
            if (isGrade(g)) p.features[k] = { has: true, grade: g.toUpperCase() };
            else if (num(g) != null) p.features[k] = { has: true, grade: g };
            else if (NEG.test(g)) p.features[k] = { has: false };
            break;
          }
          case 'score': { const v = num(clean(raw)[0]); if (v != null && v >= 0 && v <= 12) p.scores[k] = Math.round(v * 100) / 100; break; }
          case 'ratio': { const v = num(raw); if (v != null && v >= 0 && v <= 1) p.scores[k] = v; break; }
          case 'stars': { const n = (raw.match(/⭐/g) || []).length; if (n) p.scores[k] = n; break; }
          case 'codecs': { const cs = parseCodecs(raw); if (cs.length) { if (k === 'codecs') p.codecs = cs; else p.specs.push({ key: k, label: c.label, value: cs.join(', ') }); } break; }
          case 'battery': { const b = parseBattery(raw); p.battery = { text: oneLine(raw).slice(0, 80), ...(b || {}) }; break; }
          case 'feature': { const f = parseFeature(raw); if (f) p.features[k] = f; break; }
          case 'tuning': p.signature = parseTuning(raw); break;
          case 'driver': {
            if (num(clean(raw)[0]) != null) { p.scores.driverQuality = num(clean(raw)[0]); break; }
            p.driver = parseDriver(raw); break;
          }
          case 'impedance': p.impedance = parseImpedance(raw); break;
          case 'textOrScore': {
            const v = num(clean(raw)[0]);
            if (v != null) p.scores.fit = v; else if (oneLine(raw).length <= 70) p.specs.push({ key: k, label: c.label, value: oneLine(raw) });
            break;
          }
          case 'list': {
            const items = clean(raw).map(l => l.replace(/^[-•]\s*/, '').trim()).filter(l => l && l.length <= 60 && !/^modular:?$/i.test(l));
            if (items.length) p.specs.push({ key: k, label: c.label, value: items.join(', '), list: items });
            break;
          }
          default: {
            const t = oneLine(raw);
            if (t.length <= 70) p.specs.push({ key: k, label: c.label, value: t });
          }
        }
      }
      if (p.price == null && priceFallbackText) p.price = parsePrice(priceFallbackText);
      if (p.price == null && /habis/i.test(priceFallbackText)) p.priceNote = 'habis';
      // build / form factor helpers
      const spec = key => p.specs.find(s => s.key === key)?.value || '';
      if (cfg.key === 'headphone-wired') {
        const b = spec('build').toLowerCase();
        p.back = /semi/.test(b) ? 'semi-open' : /open/.test(b) ? 'open' : /closed/.test(b) ? 'closed' : null;
        p.wear = /on ear/.test(b) ? 'on-ear' : 'over-ear';
      }
      if (cfg.key === 'gaming') {
        const b = spec('build').toLowerCase();
        p.conn = { wireless: /wireless/.test(b), wired: /kabel|iem/.test(b) };
      } else if (cfg.conn === 'wireless') p.conn = { wireless: true, wired: cfg.key === 'headphone-wireless' && !!spec('cableMode') && !/^-$/.test(spec('cableMode')) };
      else if (cfg.conn === 'wired') p.conn = { wireless: false, wired: true };
      else if (cfg.conn === 'mixed') p.conn = { wireless: !!(p.codecs.length || /bluetooth|wifi|wireless/i.test(p.specs.map(s => s.value).join(' '))), wired: true };
      if (cfg.key === 'ows') {
        const f = spec('formFactor').toLowerCase();
        p.wear = /anting|clip/.test(f) ? 'clip' : /kalung/.test(f) ? 'neckband' : /over ear|hook/.test(f) ? 'earhook' : /buds/.test(f) ? 'buds' : null;
      }
      const plug = spec('plug');
      if (plug) p.plugs = [...new Set((plug.match(/4\.4|3\.5|2\.5|type ?c|lightning|modular/gi) || []).map(x => x.toLowerCase().replace(/\s/, ' ')))];
      let id = slug(`${cfg.key}-${p.name}`);
      if (ids.has(id)) { let n = 2; while (ids.has(`${id}-${n}`)) n++; id = `${id}-${n}`; }
      ids.add(id); p.id = id;
      products.push(p); count++;
    }
    categories.push({ key: cfg.key, label: cfg.label, group: cfg.group, conn: cfg.conn, sheet: cfg.sheet, count });
  }
  return { products, categories, report };
}
