import type { Prisma, Transaction } from '@/app/generated/prisma/client';

type CashBookTransaction = Pick<Transaction, 'id' | 'date' | 'desc' | 'type' | 'amt' | 'cashAtShop'> & { book?: string | null };

// สมุดเงินสดแยกตามบัญชี: "thai-aus" = สินค้าไทย-ออส · อย่างอื่น = Honey Studio (เก็บเป็น "")
export const cashBookOf = (book?: string | null) => (book === 'thai-aus' ? 'thai-aus' : '');

export function cashEntryFromTransaction(transaction: CashBookTransaction) {
  const amount = Math.round(transaction.amt * 100) / 100;
  if (!transaction.cashAtShop || !['in', 'out'].includes(transaction.type) || !Number.isFinite(amount) || amount <= 0) {
    return null;
  }
  return {
    sourceTransactionId: transaction.id,
    date: transaction.date,
    desc: transaction.desc,
    type: transaction.type,
    amt: amount,
    book: cashBookOf(transaction.book),
  };
}

export async function syncCashEntryForTransaction(client: Prisma.TransactionClient, transaction: CashBookTransaction) {
  const entry = cashEntryFromTransaction(transaction);
  if (!entry) {
    await client.cashEntry.deleteMany({ where: { sourceTransactionId: transaction.id } });
    return;
  }

  const { sourceTransactionId, ...data } = entry;
  await client.cashEntry.upsert({
    where: { sourceTransactionId },
    create: entry,
    update: data, // ย้ายรายการไปอีกบัญชี → เงินสดย้ายสมุดตามไปด้วย
  });
}
