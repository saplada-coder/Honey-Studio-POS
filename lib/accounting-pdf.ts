import PDFDocument from 'pdfkit';
import path from 'node:path';

export type AccountingPdfEntry = {
  date: string;
  desc: string;
  cat: string;
  type: 'in' | 'out';
  amt: number;
};

const money = (amount: number) => amount.toLocaleString('th-TH', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export async function accountingPdf(entries: AccountingPdfEntry[], label: string): Promise<Uint8Array<ArrayBuffer>> {
  const regular = path.join(process.cwd(), 'public/fonts/Sarabun-Regular.ttf');
  const bold = path.join(process.cwd(), 'public/fonts/Sarabun-Bold.ttf');
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36, info: { Title: `บัญชีรายรับ-รายจ่าย ${label}` } });
  const chunks: Buffer[] = [];
  const done = new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => resolve(new Uint8Array(Buffer.concat(chunks))));
    doc.on('error', reject);
  });
  doc.registerFont('Thai', regular);
  doc.registerFont('ThaiBold', bold);

  const income = entries.filter(entry => entry.type === 'in').reduce((total, entry) => total + entry.amt, 0);
  const expense = entries.filter(entry => entry.type === 'out').reduce((total, entry) => total + entry.amt, 0);
  const columns = [
    { title: 'ลำดับ', width: 38 },
    { title: 'วันที่', width: 76 },
    { title: 'รายละเอียด', width: 258 },
    { title: 'หมวด', width: 125 },
    { title: 'ประเภท', width: 65 },
    { title: 'รายรับ (บาท)', width: 91 },
    { title: 'รายจ่าย (บาท)', width: 91 },
  ];
  const left = 36;
  const rowFontSize = 9;
  const drawTableHeader = () => {
    let x = left;
    const y = doc.y;
    doc.font('ThaiBold').fontSize(rowFontSize).fillColor('#333');
    columns.forEach(column => {
      doc.rect(x, y, column.width, 24).fillAndStroke('#f3e9cc', '#d8c99e');
      doc.fillColor('#333').text(column.title, x + 4, y + 6, { width: column.width - 8, lineBreak: false });
      x += column.width;
    });
    doc.y = y + 24;
  };

  doc.font('ThaiBold').fontSize(18).fillColor('#333').text('บัญชีรายรับ–รายจ่าย', left, 36);
  doc.font('Thai').fontSize(11).fillColor('#666').text(`ช่วงเวลา: ${label}`, left, 62);
  doc.font('ThaiBold').fontSize(11).fillColor('#333')
    .text(`รายรับรวม ${money(income)} บาท     รายจ่ายรวม ${money(expense)} บาท     คงเหลือ ${money(income - expense)} บาท     ${entries.length} รายการ`, left, 84);
  doc.y = 112;
  drawTableHeader();

  entries.forEach((entry, index) => {
    const values = [
      String(index + 1),
      entry.date,
      entry.desc,
      entry.cat,
      entry.type === 'in' ? 'รายรับ' : 'รายจ่าย',
      entry.type === 'in' ? money(entry.amt) : '—',
      entry.type === 'out' ? money(entry.amt) : '—',
    ];
    const rowHeight = Math.max(24, ...values.map((value, columnIndex) => (
      doc.font('Thai').fontSize(rowFontSize).heightOfString(value, { width: columns[columnIndex].width - 8 }) + 10
    )));
    if (doc.y + rowHeight > doc.page.height - 36) {
      doc.addPage();
      doc.y = 36;
      drawTableHeader();
    }

    let x = left;
    const y = doc.y;
    columns.forEach((column, columnIndex) => {
      doc.rect(x, y, column.width, rowHeight).strokeColor('#e5dfd4').stroke();
      doc.font('Thai').fontSize(rowFontSize)
        .fillColor(columnIndex === 5 && entry.type === 'in' ? '#397849' : columnIndex === 6 && entry.type === 'out' ? '#a64c4c' : '#333')
        .text(values[columnIndex], x + 4, y + 5, {
          width: column.width - 8,
          height: rowHeight - 8,
          align: columnIndex >= 5 ? 'right' : 'left',
        });
      x += column.width;
    });
    doc.y = y + rowHeight;
  });

  if (!entries.length) {
    doc.font('Thai').fontSize(11).fillColor('#666').text('ไม่มีรายการในช่วงเวลานี้', left, doc.y + 12);
  }
  doc.end();
  return done;
}
