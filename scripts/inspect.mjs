import ExcelJS from 'exceljs';
const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(process.argv[2]);
const txt = v => {
  if (v == null) return '';
  if (typeof v === 'object') {
    if (v.richText) return v.richText.map(r => r.text).join('');
    if (v.text != null) return (typeof v.text === 'object' ? txt(v.text) : v.text) + (v.hyperlink ? ' <' + v.hyperlink.slice(0,50) + '>' : '');
    if (v.result != null) return String(v.result);
    if (v instanceof Date) return v.toISOString().slice(0,10);
    return JSON.stringify(v).slice(0,80);
  }
  return String(v);
};
for (const ws of wb.worksheets) {
  let nonEmpty = 0;
  ws.eachRow(() => nonEmpty++);
  console.log(`\n===== ${ws.name}  rows=${nonEmpty}`);
  const max = Number(process.argv[3] || 4);
  for (let r = 1; r <= Math.min(ws.rowCount, max); r++) {
    const row = ws.getRow(r);
    const cells = [];
    row.eachCell({ includeEmpty: false }, (c, col) => cells.push(`${col}:${txt(c.value).replace(/\n/g,' / ').slice(0, 90)}`));
    if (cells.length) console.log(`R${r} | ` + cells.join(' | '));
  }
}
