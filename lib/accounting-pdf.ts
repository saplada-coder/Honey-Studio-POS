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
  const summaryHeight = 310;
  if (doc.y + summaryHeight > bottom()) {
    doc.addPage();
    doc.y = 36;
  } else {
    doc.y += 18;
  }
  const top = doc.y;
  doc.font('ThaiBold').fontSize(14).fillColor(COLOR.text).text('สรุปยอดท้ายรายงาน', left, top);
  doc.font('Thai').fontSize(9).fillColor(COLOR.muted)
    .text('เงินมัดจำเป็นเงินของลูกค้าที่ฝากไว้ ต้องคืนเมื่อคืนชุด จึงแยกออกจากรายรับของร้าน', left, top + 20);

  // การ์ด 3 ใบ: รายรับร้าน / มัดจำ / รวมเงินรับทั้งหมด
  const cardTop = top + 40;
  const gap = 12;
  const cardWidth = (tableWidth - gap * 2) / 3;
  const cardHeight = 92;
  const drawCard = (
    index: number,
    title: string,
    amount: number,
    lines: [string, number][],
    fg: string,
    bg: string,
  ) => {
    const x = left + index * (cardWidth + gap);
    doc.lineWidth(1.5).rect(x, cardTop, cardWidth, cardHeight).fillAndStroke(bg, fg);
    doc.lineWidth(1);
    doc.rect(x, cardTop, cardWidth, 5).fill(fg);
    doc.font('ThaiBold').fontSize(10).fillColor(fg).text(title, x + 10, cardTop + 12, { width: cardWidth - 20, lineBreak: false });
    doc.font('ThaiBold').fontSize(18).fillColor(fg).text(`${money(amount)} บาท`, x + 10, cardTop + 28, { width: cardWidth - 20, lineBreak: false });
    lines.forEach(([lineTitle, value], lineIndex) => {
      const ly = cardTop + 56 + lineIndex * 14;
      doc.font('Thai').fontSize(8.5).fillColor(COLOR.muted).text(lineTitle, x + 10, ly, { width: cardWidth - 120, lineBreak: false });
      doc.font('Thai').fontSize(8.5).fillColor(COLOR.text).text(`${money(value)} บาท`, x + cardWidth - 120, ly, { width: 110, align: 'right', lineBreak: false });
    });
  };
  drawCard(0, '① รายรับของร้าน (ไม่รวมมัดจำ)', summary.income, [
    ['รายจ่ายของร้าน (ไม่รวมคืนมัดจำ)', summary.expense],
    ['กำไร/คงเหลือของร้าน', summary.shopNet],
  ], COLOR.income, COLOR.incomeBg);
  drawCard(1, '② เงินมัดจำที่รับ', summary.depositReceived, [
    ['คืนมัดจำให้ลูกค้าแล้ว', summary.depositRefunded],
    ['มัดจำคงเหลือ (ยังต้องคืนลูกค้า)', summary.depositHeld],
  ], COLOR.deposit, COLOR.depositBg);
  drawCard(2, '①+② รวมเงินรับทั้งหมด', summary.totalReceived, [
    ['รวมเงินจ่ายทั้งหมด (รวมคืนมัดจำ)', summary.totalPaid],
    ['เงินคงเหลือจริงทั้งหมด', summary.net],
  ], COLOR.total, COLOR.headBg);

  // ตารางสรุปละเอียด
  const summaryRows: { title: string; amount: number; color: string; bg: string; bold?: boolean }[] = [
    { title: 'รายรับของร้าน (ไม่รวมมัดจำ)', amount: summary.income, color: COLOR.income, bg: '#fff' },
    { title: 'รับเงินมัดจำ / เงินประกัน', amount: summary.depositReceived, color: COLOR.deposit, bg: COLOR.depositBg },
    { title: 'รวมเงินรับทั้งหมด (รายรับ + มัดจำ)', amount: summary.totalReceived, color: COLOR.text, bg: COLOR.headBg, bold: true },
    { title: 'รายจ่ายของร้าน (ไม่รวมคืนมัดจำ)', amount: summary.expense, color: COLOR.expense, bg: '#fff' },
    { title: 'คืนเงินมัดจำ / เงินประกัน', amount: summary.depositRefunded, color: COLOR.deposit, bg: COLOR.depositBg },
    { title: 'รวมเงินจ่ายทั้งหมด (รายจ่าย + คืนมัดจำ)', amount: summary.totalPaid, color: COLOR.text, bg: COLOR.headBg, bold: true },
    { title: 'มัดจำคงเหลือที่ต้องคืนลูกค้า (รับมัดจำ − คืนมัดจำ)', amount: summary.depositHeld, color: COLOR.deposit, bg: COLOR.depositBg, bold: true },
    { title: 'คงเหลือสุทธิ (รับทั้งหมด − จ่ายทั้งหมด)', amount: summary.net, color: COLOR.text, bg: COLOR.headBg, bold: true },
  ];
  doc.y = cardTop + cardHeight + 12;
  summaryRows.forEach(row => {
    if (doc.y + 20 > bottom()) {
      doc.addPage();
      doc.y = 36;
    }
    const y = doc.y;
    doc.rect(left, y, tableWidth, 20).fillAndStroke(row.bg, '#d8dfe8');
    doc.font(row.bold ? 'ThaiBold' : 'Thai').fontSize(9.5).fillColor(row.color)
      .text(row.title, left + 8, y + 5, { width: 500, lineBreak: false });
    doc.font(row.bold ? 'ThaiBold' : 'Thai').fontSize(9.5).fillColor(row.color)
      .text(`${money(row.amount)} บาท`, left + 500, y + 5, { width: tableWidth - 508, align: 'right', lineBreak: false });
    doc.y = y + 20;
  });
  doc.end();
  return done;
}
