import PDFDocument from 'pdfkit';
import path from 'node:path';
import { accountingSummary, isDepositEntry } from './accounting-summary';

export type AccountingPdfEntry = {
  date: string;
  desc: string;
  cat: string;
  type: 'in' | 'out';
  amt: number;
};

// สูตรสรุปยอดอยู่ใน accounting-summary.ts (ใช้ร่วมกับหน้าเว็บ ยอดจึงตรงกัน)
export { accountingSummary, isDepositEntry };

const money = (amount: number) => amount.toLocaleString('th-TH', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// สีประจำแต่ละประเภท — มัดจำใช้ "ม่วง" ไม่ซ้ำกับ เขียว(รายรับ) / แดง(รายจ่าย) / ทอง(หัวตาราง/ยอดรวม)
const COLOR = {
  text: '#333',
  muted: '#666',
  line: '#e5dfd4',
  headBg: '#f3e9cc',
  headLine: '#d8c99e',
  income: '#2f7a43',
  incomeBg: '#eaf6ee',
  expense: '#b03a3a',
  expenseBg: '#fbeaea',
  deposit: '#6a3fa0',
  depositBg: '#efe6fa',
  depositLine: '#c9b3e6',
  total: '#8a6d1f',
};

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

  const summary = accountingSummary(entries);
  const columns = [
    { title: 'ลำดับ', width: 36 },
    { title: 'วันที่', width: 72 },
    { title: 'รายละเอียด', width: 212 },
    { title: 'หมวด', width: 110 },
    { title: 'ประเภท', width: 66 },
    { title: 'รายรับ (บาท)', width: 88 },
    { title: 'รายจ่าย (บาท)', width: 88 },
    { title: 'มัดจำ (บาท)', width: 98 },
  ];
  const left = 36;
  const tableWidth = columns.reduce((total, column) => total + column.width, 0);
  const bottom = () => doc.page.height - 36;
  const rowFontSize = 9;
  const drawTableHeader = () => {
    let x = left;
    const y = doc.y;
    doc.font('ThaiBold').fontSize(rowFontSize);
    columns.forEach((column, columnIndex) => {
      const isDepositColumn = columnIndex === 7;
      doc.rect(x, y, column.width, 24).fillAndStroke(isDepositColumn ? COLOR.depositBg : COLOR.headBg, isDepositColumn ? COLOR.depositLine : COLOR.headLine);
      doc.fillColor(isDepositColumn ? COLOR.deposit : COLOR.text)
        .text(column.title, x + 4, y + 6, { width: column.width - 8, lineBreak: false, align: columnIndex >= 5 ? 'right' : 'left' });
      x += column.width;
    });
    doc.y = y + 24;
  };

  // ── หัวรายงาน ──
  doc.font('ThaiBold').fontSize(18).fillColor(COLOR.text).text('บัญชีรายรับ–รายจ่าย', left, 36);
  doc.font('Thai').fontSize(11).fillColor(COLOR.muted).text(`ช่วงเวลา: ${label}     ${entries.length} รายการ`, left, 62);

  // คำอธิบายสี
  const legend: [string, string, string][] = [
    ['รายรับของร้าน', COLOR.incomeBg, COLOR.income],
    ['รายจ่ายของร้าน', COLOR.expenseBg, COLOR.expense],
    ['เงินมัดจำ / เงินประกัน (แยกจากรายรับ)', COLOR.depositBg, COLOR.deposit],
  ];
  let legendX = left;
  legend.forEach(([text, bg, fg]) => {
    doc.rect(legendX, 84, 12, 12).fillAndStroke(bg, fg);
    doc.font('Thai').fontSize(9).fillColor(fg).text(text, legendX + 16, 84, { lineBreak: false });
    legendX += 16 + doc.widthOfString(text) + 22;
  });
  doc.y = 106;
  drawTableHeader();

  // ── ตารางรายการ ──
  entries.forEach((entry, index) => {
    const isDeposit = isDepositEntry(entry);
    const values = [
      String(index + 1),
      entry.date,
      entry.desc,
      entry.cat,
      isDeposit ? (entry.type === 'in' ? 'รับมัดจำ' : 'คืนมัดจำ') : entry.type === 'in' ? 'รายรับ' : 'รายจ่าย',
      !isDeposit && entry.type === 'in' ? money(entry.amt) : '—',
      !isDeposit && entry.type === 'out' ? money(entry.amt) : '—',
      isDeposit ? `${entry.type === 'in' ? '+' : '-'}${money(entry.amt)}` : '—',
    ];
    const rowHeight = Math.max(22, ...values.map((value, columnIndex) => (
      doc.font('Thai').fontSize(rowFontSize).heightOfString(value, { width: columns[columnIndex].width - 8 }) + 10
    )));
    if (doc.y + rowHeight > bottom()) {
      doc.addPage();
      doc.y = 36;
      drawTableHeader();
    }

    let x = left;
    const y = doc.y;
    if (isDeposit) {
      doc.rect(left, y, tableWidth, rowHeight).fill(COLOR.depositBg);
    }
    columns.forEach((column, columnIndex) => {
      doc.rect(x, y, column.width, rowHeight).strokeColor(isDeposit ? COLOR.depositLine : COLOR.line).stroke();
      const color = isDeposit
        ? COLOR.deposit
        : columnIndex === 5 && entry.type === 'in' ? COLOR.income
        : columnIndex === 6 && entry.type === 'out' ? COLOR.expense
        : COLOR.text;
      doc.font(isDeposit && (columnIndex === 4 || columnIndex === 7) ? 'ThaiBold' : 'Thai').fontSize(rowFontSize)
        .fillColor(color)
        .text(values[columnIndex], x + 4, y + 5, {
          width: column.width - 8,
          height: rowHeight - 8,
          align: columnIndex >= 5 ? 'right' : 'left',
        });
      x += column.width;
    });
    // แถบสีม่วงด้านซ้ายของแถวมัดจำ
    if (isDeposit) doc.rect(left, y, 4, rowHeight).fill(COLOR.deposit);
    doc.y = y + rowHeight;
  });

  if (!entries.length) {
    doc.font('Thai').fontSize(11).fillColor(COLOR.muted).text('ไม่มีรายการในช่วงเวลานี้', left, doc.y + 12);
  }

  // ── สรุปยอดท้ายรายงาน ──
  // ตาราง 3x3 อ่านง่าย: แถว = ของร้าน / มัดจำ / รวม · คอลัมน์ = รับเข้า / จ่ายออก / คงเหลือ
  const summaryHeight = 190;
  if (doc.y + summaryHeight > bottom()) {
    doc.addPage();
    doc.y = 36;
  } else {
    doc.y += 18;
  }
  const top = doc.y;
  doc.font('ThaiBold').fontSize(14).fillColor(COLOR.text).text('สรุปยอด', left, top);

  const labelWidth = 220;
  const valueWidth = (tableWidth - labelWidth) / 3;
  const headHeight = 26;
  const rowH = 32;
  const gridTop = top + 26;
  const grid: { title: string; note: string; values: number[]; fg: string; bg: string; bold?: boolean }[] = [
    { title: 'ของร้าน', note: 'ไม่รวมมัดจำ', values: [summary.income, summary.expense, summary.shopNet], fg: COLOR.income, bg: '#fff' },
    { title: 'เงินมัดจำลูกค้า', note: 'คงเหลือ = ยังต้องคืนลูกค้า', values: [summary.depositReceived, summary.depositRefunded, summary.depositHeld], fg: COLOR.deposit, bg: COLOR.depositBg },
    { title: 'รวมทั้งหมด', note: 'ร้าน + มัดจำ', values: [summary.totalReceived, summary.totalPaid, summary.net], fg: COLOR.text, bg: COLOR.headBg, bold: true },
  ];

  // หัวตาราง
  let hx = left;
  ['', 'รับเข้า', 'จ่ายออก', 'คงเหลือ'].forEach((title, index) => {
    const width = index === 0 ? labelWidth : valueWidth;
    doc.rect(hx, gridTop, width, headHeight).fillAndStroke(COLOR.headBg, COLOR.headLine);
    doc.font('ThaiBold').fontSize(11).fillColor(COLOR.text)
      .text(title, hx + 10, gridTop + 7, { width: width - 20, align: index === 0 ? 'left' : 'right', lineBreak: false });
    hx += width;
  });

  grid.forEach((row, rowIndex) => {
    const y = gridTop + headHeight + rowIndex * rowH;
    doc.rect(left, y, tableWidth, rowH).fillAndStroke(row.bg, COLOR.headLine);
    if (row.fg === COLOR.deposit) doc.rect(left, y, 5, rowH).fill(COLOR.deposit);
    doc.font('ThaiBold').fontSize(12).fillColor(row.fg).text(row.title, left + 12, y + 4, { width: labelWidth - 20, lineBreak: false });
    doc.font('Thai').fontSize(8).fillColor(COLOR.muted).text(row.note, left + 12, y + 19, { width: labelWidth - 20, lineBreak: false });
    row.values.forEach((value, index) => {
      const x = left + labelWidth + index * valueWidth;
      doc.moveTo(x, y).lineTo(x, y + rowH).strokeColor(COLOR.headLine).stroke();
      const isBalance = index === 2;
      doc.font(row.bold || isBalance ? 'ThaiBold' : 'Thai').fontSize(isBalance ? 13 : 12)
        .fillColor(row.fg === COLOR.income ? (index === 1 ? COLOR.expense : COLOR.income) : row.fg)
        .text(money(value), x + 10, y + 9, { width: valueWidth - 20, align: 'right', lineBreak: false });
    });
  });
  doc.font('Thai').fontSize(9).fillColor(COLOR.muted)
    .text('หน่วย: บาท · เงินมัดจำเป็นเงินของลูกค้าที่ฝากไว้ ต้องคืนเมื่อคืนชุด จึงแยกออกจากรายรับของร้าน',
      left, gridTop + headHeight + grid.length * rowH + 8, { width: tableWidth });
  doc.end();
  return done;
}
