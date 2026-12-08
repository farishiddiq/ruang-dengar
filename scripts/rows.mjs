import ExcelJS from 'exceljs';
const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(process.argv[2]);
const only = process.argv[3];
const cols = (process.argv[4]||'1,2,3,4').split(',').map(Number);
const txt = v => { if (v==null) return ''; if (typeof v==='object'){ if (v.richText) return v.richText.map(r=>r.text).join(''); if (v.text!=null) return typeof v.text==='object'?txt(v.text):String(v.text); if (v.result!=null) return String(v.result); if (v.formula) return '=f'; return '';} return String(v); };
for (const ws of wb.worksheets) {
  if (only && ws.name !== only) continue;
  console.log(`===== ${ws.name}`);
  ws.eachRow((row, r) => {
    const out = cols.map(c => txt(row.getCell(c).value).replace(/\s*\n\s*/g,' / ').slice(0,60));
    if (out.some(Boolean)) console.log(r, '|', out.join(' | '));
  });
}
