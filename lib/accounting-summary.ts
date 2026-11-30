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
