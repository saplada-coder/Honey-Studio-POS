import type { Prisma, Transaction } from '@/app/generated/prisma/client';

type CashBookTransaction = Pick<Transaction, 'id' | 'date' | 'desc' | 'type' | 'amt' | 'cashAtShop'>;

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
    update: data,
  });
}
