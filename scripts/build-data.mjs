import fs from 'node:fs';
import { normalizeWorkbook } from '../server/normalize.mjs';
const buf = fs.readFileSync(process.argv[2]);
const { products, categories, report } = await normalizeWorkbook(buf);
fs.writeFileSync(process.argv[3], JSON.stringify({ generatedAt: new Date().toISOString(), products, categories }, null, 0));
if (process.argv[4] === '--report') for (const r of report) console.log(JSON.stringify(r));
console.log('products', products.length);
console.log(categories.map(c => `${c.key}:${c.count}`).join(' '));
