// สูตรสรุปยอดบัญชีชุดเดียว ใช้ร่วมกันทั้ง "หน้าเว็บ" และ "PDF" — ยอดจะได้ตรงกันเสมอ
// (ไฟล์นี้ห้าม import pdfkit/node เพราะหน้าเว็บฝั่ง browser ใช้ด้วย)

export type AccountingSummaryEntry = {
  desc?: string | null;
  type: string;
  amt: number | string;
};

// เงินมัดจำ "ของลูกค้า" แยกจากรายรับ/รายจ่ายของร้าน
// นับเฉพาะ "รับ/คืน (เงิน/ค่า) มัดจำ|ประกัน" หรือมีคำว่ามัดจำพร้อมรหัสการเช่า R-...
// (เช่น "มัดจำทำป้ายร้าน" = ร้านจ่ายมัดจำให้ร้านป้าย → เป็นค่าใช้จ่ายของร้าน ไม่ใช่มัดจำลูกค้า)
export const isDepositEntry = (entry: { desc?: string | null }) => {
  const d = String(entry.desc || '');
  return /(รับ|คืน)\s*(เงิน)?\s*(ค่า)?\s*(มัดจำ|ประกัน)/.test(d) || (/มัดจำ|ประกัน/.test(d) && /R-[A-Za-z0-9-]+/.test(d));
};

// ยอดแต่ละเดือนไม่ปนกัน: "คืนมัดจำ" นับเข้าเดือนเดียวกับที่ "รับมัดจำ" ของรายการเช่านั้น
// (เช่น รับมัดจำ 26 ต.ค. คืน 2 พ.ย. → นับอยู่ใน ต.ค.) · periodDate = วันที่ใช้จัดเข้าเดือน, date = วันที่จริงคงเดิม
export function withDepositPeriod<T extends AccountingSummaryEntry & { date?: string | null }>(entries: T[]): (T & { periodDate: string })[] {
  const receiptDate = new Map<string, string>();
  for (const e of entries) {
    if (e.type === 'in' && isDepositEntry(e)) {
      const k = depositKey(String(e.desc || ''));
      if (!receiptDate.has(k)) receiptDate.set(k, String(e.date || ''));
    }
  }
  return entries.map(e => {
    const own = String(e.date || '');
    if (e.type !== 'out' || !isDepositEntry(e)) return { ...e, periodDate: own };
    return { ...e, periodDate: receiptDate.get(depositKey(String(e.desc || ''))) || own };
  });
}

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

// ===== จับคู่ "รับมัดจำ" กับ "คืนมัดจำ" ของรายการเช่าเดียวกัน =====
// ลูกค้าทุกคนจ่ายมัดจำ แล้วได้คืนเมื่อคืนชุด → แยกให้เห็นว่า
//   - มัดจำที่รับในช่วงนี้: คืนแล้วเท่าไหร่ / ยังไม่คืนของใคร
//   - คืนมัดจำของรายการที่รับไว้ก่อนช่วงนี้ (เช่น รับ ต.ค. คืน พ.ย.) แยกบรรทัด ไม่ปนกัน
function depositKey(desc: string) { return depositKeyOf(desc); }
const depositKeyOf = (desc: string) =>
  /R-[A-Za-z0-9-]+/.exec(desc)?.[0] || desc.replace(/รับ|คืน|เงิน|ค่า|มัดจำ|ประกัน|\s/g, '');
const depositName = (desc: string) => desc.split('·')[1]?.trim() || desc.replace(/^(รับ|คืน)?(เงิน)?(ค่า)?(มัดจำ|ประกัน)\s*/, '').trim() || desc;
export function depositDetail<T extends AccountingSummaryEntry>(entries: T[]) {
  const amt = (e: AccountingSummaryEntry) => Number(e.amt) || 0;
  const deps = entries.filter(isDepositEntry);
  const received = deps.filter(e => e.type === 'in');
  const refunds = deps.filter(e => e.type === 'out');
  const open = new Map<string, T[]>();
  for (const e of received) {
    const k = depositKey(String(e.desc || ''));
    open.set(k, [...(open.get(k) || []), e]);
  }
  let refundedThis = 0, refundedThisCount = 0, prevRefund = 0;
  const prevNames: string[] = [];
  for (const e of refunds) {
    const k = depositKey(String(e.desc || ''));
    const list = open.get(k);
    if (list && list.length) { list.shift(); refundedThis += amt(e); refundedThisCount++; }
    else { prevRefund += amt(e); prevNames.push(depositName(String(e.desc || ''))); }
  }
  const stillOpen = [...open.values()].flat();
  return {
    receivedCount: received.length,
    refundedThis, refundedThisCount,
    held: stillOpen.reduce((s, e) => s + amt(e), 0),           // มัดจำที่รับในช่วงนี้ ยังไม่ได้คืน
    heldNames: stillOpen.map(e => depositName(String(e.desc || ''))),
    heldEntries: stillOpen,
    prevRefund, prevNames,                                      // คืนมัดจำที่รับไว้ก่อนช่วงนี้
  };
}
export type DepositDetail = ReturnType<typeof depositDetail>;

// ข้อความอธิบายยอดมัดจำ (ใช้ทั้งเว็บและ PDF)
export function depositSummaryText(s: Pick<AccountingSummary, 'depositReceived'>, d: DepositDetail) {
  const m = (n: number) => n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const names = (list: string[]) => list.length > 4 ? `${list.slice(0, 4).join(', ')} และอีก ${list.length - 4} คน` : list.join(', ');
  return {
    line: `รับมัดจำ ${m(s.depositReceived)} (${d.receivedCount} รายการ) · คืนแล้ว ${m(d.refundedThis)} (${d.refundedThisCount} รายการ)`,
    title: d.held > 0 ? `ยังไม่คืน ${m(d.held)} บาท` : 'คืนครบแล้ว',
    note: d.held > 0 ? names(d.heldNames) : 'ไม่มีมัดจำค้าง',
    prev: d.prevRefund > 0 ? `และคืนมัดจำที่รับไว้ก่อนช่วงนี้อีก ${m(d.prevRefund)} บาท: ${names(d.prevNames)}` : '',
  };
}
