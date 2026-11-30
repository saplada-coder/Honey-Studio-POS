// สูตรสรุปยอดบัญชีชุดเดียว ใช้ร่วมกันทั้ง "หน้าเว็บ" และ "PDF" — ยอดจะได้ตรงกันเสมอ
// (ไฟล์นี้ห้าม import pdfkit/node เพราะหน้าเว็บฝั่ง browser ใช้ด้วย)

export type AccountingSummaryEntry = {
  desc?: string | null;
  type: string;
  amt: number | string;
};

// รายการที่มีคำว่า "มัดจำ" หรือ "ประกัน" = เงินมัดจำ แยกจากรายรับ/รายจ่ายของร้าน
export const isDepositEntry = (entry: { desc?: string | null }) => /มัดจำ|ประกัน/.test(String(entry.desc || ''));

export function accountingSummary<T extends AccountingSummaryEntry>(entries: T[]) {
  const sum = (predicate: (entry: T) => boolean) =>
    entries.filter(predicate).reduce((total, entry) => total + (Number(entry.amt) || 0), 0);
  const income = sum(entry => entry.type === 'in');
  const expense = sum(entry => entry.type === 'out');
  const depositReceived = sum(entry => entry.type === 'in' && isDepositEntry(entry));
  const depositRefunded = sum(entry => entry.type === 'out' && isDepositEntry(entry));
  return {
    income: income - depositReceived,          // ① รายรับของร้าน (ไม่รวมมัดจำ)
    depositReceived,                           // ② รับเงินมัดจำ
    totalReceived: income,                     // ①+② รวมเงินรับทั้งหมด
    expense: expense - depositRefunded,        // รายจ่ายของร้าน (ไม่รวมคืนมัดจำ)
    depositRefunded,                           // คืนเงินมัดจำ
    totalPaid: expense,                        // รวมเงินจ่ายทั้งหมด
    depositHeld: depositReceived - depositRefunded, // มัดจำคงเหลือที่ต้องคืนลูกค้า
    shopNet: (income - depositReceived) - (expense - depositRefunded), // กำไร/คงเหลือของร้าน
    net: income - expense,                     // คงเหลือสุทธิ (เงินจริงทั้งหมด)
  };
}

export type AccountingSummary = ReturnType<typeof accountingSummary>;

// รายละเอียดค่าใช้จ่ายของร้าน แยกตามหมวด (ไม่นับคืนมัดจำ) เรียงหมวดที่จ่ายมากสุดก่อน
export type ExpenseItem = { date: string; desc: string; amt: number };
export type ExpenseGroup = { cat: string; total: number; percent: number; items: ExpenseItem[] };
export function expenseBreakdown(entries: (AccountingSummaryEntry & { cat?: string | null; date?: string | null })[]): ExpenseGroup[] {
  const groups = new Map<string, ExpenseItem[]>();
  for (const e of entries) {
    if (e.type !== 'out' || isDepositEntry(e)) continue;
    const cat = String(e.cat || '').trim() || 'ไม่ระบุหมวด';
    groups.set(cat, [...(groups.get(cat) || []), { date: String(e.date || ''), desc: String(e.desc || ''), amt: Number(e.amt) || 0 }]);
  }
  const all = [...groups.values()].flat().reduce((s, i) => s + i.amt, 0);
  return [...groups.entries()]
    .map(([cat, items]) => {
      const total = items.reduce((s, i) => s + i.amt, 0);
      return { cat, total, percent: all ? Math.round((total / all) * 1000) / 10 : 0, items: [...items].sort((a, b) => b.amt - a.amt) };
    })
    .sort((a, b) => b.total - a.total);
}

// ข้อความอธิบายยอดมัดจำ (ใช้ทั้งเว็บและ PDF)
// ติดลบได้ เมื่อเดือนนี้คืนมัดจำของลูกค้าที่จ่ายมัดจำไว้ตั้งแต่เดือนก่อน
export function depositSummaryText(s: Pick<AccountingSummary, 'depositHeld'>) {
  const amount = Math.abs(s.depositHeld).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (s.depositHeld > 0) return { title: `ยังต้องคืนลูกค้า ${amount} บาท`, note: 'เก็บไว้คืนลูกค้าเมื่อคืนชุด' };
  if (s.depositHeld < 0) return { title: `คืนมากกว่ารับ ${amount} บาท`, note: 'เพราะคืนมัดจำที่รับไว้ตั้งแต่เดือนก่อน' };
  return { title: 'รับและคืนเท่ากัน', note: 'ไม่มีมัดจำค้างในช่วงนี้' };
}
