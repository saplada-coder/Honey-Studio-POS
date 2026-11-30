import PDFDocument from 'pdfkit';
import path from 'node:path';
import { accountingSummary, depositDetail, depositSummaryText, expenseBreakdown, isDepositEntry } from './accounting-summary';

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
  // สรุปแบบอ่านง่าย: (1) ร้านได้เงินจริง ตัวใหญ่  (2) เงินมัดจำ แยกไว้ ไม่ใช่เงินร้าน  (3) เงินเข้า-ออกรวม เป็นบรรทัดเล็ก
  // (1) ร้านได้เงินจริง เขียนแบบงบสั้นๆ: รายรับ − ค่าใช้จ่ายแต่ละหมวด = ร้านได้เงินจริง
  const groups = expenseBreakdown(entries);
  const lineH = 18;
  const box1Height = 34 + lineH + lineH + Math.max(1, groups.length) * lineH + 44;
  const summaryHeight = 26 + box1Height + 10 + 74 + 30;
  if (doc.y + summaryHeight > bottom()) {
    doc.addPage();
    doc.y = 36;
  } else {
    doc.y += 18;
  }
  const top = doc.y;
  doc.font('ThaiBold').fontSize(14).fillColor(COLOR.text).text('สรุปยอด', left, top);
  const text = depositSummaryText(summary, depositDetail(entries));

  const box1 = top + 26;
  const amountX = left + tableWidth - 200;
  const amountW = 186;
  doc.lineWidth(1.5).rect(left, box1, tableWidth, box1Height).fillAndStroke(COLOR.incomeBg, COLOR.income);
  doc.lineWidth(1);
  doc.font('ThaiBold').fontSize(14).fillColor(COLOR.income).text('ร้านได้เงินจริง (กำไรของร้าน)', left + 14, box1 + 9, { lineBreak: false });
  doc.font('Thai').fontSize(9).fillColor(COLOR.muted).text('ไม่นับเงินมัดจำ', left + 230, box1 + 13, { lineBreak: false });
  let ly = box1 + 34;
  doc.font('ThaiBold').fontSize(11).fillColor(COLOR.text).text('รายรับของร้าน', left + 14, ly, { lineBreak: false });
  doc.font('ThaiBold').fontSize(11).fillColor(COLOR.income).text(money(summary.income), amountX, ly, { width: amountW, align: 'right', lineBreak: false });
  ly += lineH;
  doc.font('ThaiBold').fontSize(11).fillColor(COLOR.text).text('หัก ค่าใช้จ่ายของร้าน', left + 14, ly, { lineBreak: false });
  doc.font('ThaiBold').fontSize(11).fillColor(COLOR.expense).text(`− ${money(summary.expense)}`, amountX, ly, { width: amountW, align: 'right', lineBreak: false });
  ly += lineH;
  if (!groups.length) {
    doc.font('Thai').fontSize(10).fillColor(COLOR.muted).text('•  ไม่มีค่าใช้จ่ายในช่วงนี้', left + 34, ly, { lineBreak: false });
    ly += lineH;
  }
  groups.forEach(group => {
    doc.font('Thai').fontSize(10).fillColor(COLOR.text).text(`•  ${group.cat}`, left + 34, ly, { width: 330, lineBreak: false });
    doc.font('Thai').fontSize(9).fillColor(COLOR.muted).text(`${group.items.length} รายการ · ${group.percent}%`, left + 370, ly + 1, { width: 160, lineBreak: false });
    doc.font('Thai').fontSize(10).fillColor(COLOR.expense).text(money(group.total), amountX - 110, ly, { width: amountW, align: 'right', lineBreak: false });
    ly += lineH;
  });
  doc.moveTo(left + 14, ly + 4).lineTo(left + tableWidth - 14, ly + 4).strokeColor(COLOR.income).stroke();
  doc.font('ThaiBold').fontSize(13).fillColor(COLOR.income).text('= ร้านได้เงินจริง', left + 14, ly + 14, { lineBreak: false });
  doc.font('ThaiBold').fontSize(20).fillColor(summary.shopNet >= 0 ? COLOR.income : COLOR.expense)
    .text(`${money(summary.shopNet)} บาท`, left + 300, ly + 10, { width: tableWidth - 314, align: 'right', lineBreak: false });

  // (2) เงินมัดจำ
  const box2 = box1 + box1Height + 10;
  const box2Height = text.prev ? 74 : 56;
  doc.rect(left, box2, tableWidth, box2Height).fillAndStroke(COLOR.depositBg, COLOR.depositLine);
  doc.rect(left, box2, 5, box2Height).fill(COLOR.deposit);
  doc.font('ThaiBold').fontSize(12).fillColor(COLOR.deposit).text('เงินมัดจำลูกค้า (ไม่ใช่เงินของร้าน)', left + 14, box2 + 8, { lineBreak: false });
  doc.font('Thai').fontSize(10).fillColor(COLOR.text).text(text.line, left + 14, box2 + 30, { width: 470, lineBreak: false });
  doc.font('ThaiBold').fontSize(12).fillColor(COLOR.deposit)
    .text(text.title, left + 490, box2 + 10, { width: tableWidth - 504, align: 'right', lineBreak: false });
  doc.font('Thai').fontSize(9).fillColor(COLOR.muted)
    .text(text.note, left + 490, box2 + 32, { width: tableWidth - 504, align: 'right', lineBreak: false });
  if (text.prev) {
    doc.font('Thai').fontSize(9).fillColor(COLOR.deposit).text(text.prev, left + 14, box2 + 52, { width: tableWidth - 28, lineBreak: false });
  }

  // (3) เงินเข้า-ออกทั้งหมด
  doc.font('Thai').fontSize(9).fillColor(COLOR.muted)
    .text(`เงินเข้า-ออกจริงทั้งหมด (รวมมัดจำ): รับ ${money(summary.totalReceived)} − จ่าย ${money(summary.totalPaid)} = ${money(summary.net)} บาท`,
      left, box2 + box2Height + 10, { width: tableWidth });
  doc.end();
  return done;
}
