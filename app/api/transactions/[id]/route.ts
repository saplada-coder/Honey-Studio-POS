import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {rentalIncomePrefix} from '@/lib/rental-accounting';
import { syncCashEntryForTransaction } from '@/lib/cash-book-sync';

export const dynamic = "force-dynamic";

// แก้ไขรายการบัญชี (เดิมมีแต่ลบ ต้องลบแล้วสร้างใหม่)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if(id.startsWith(rentalIncomePrefix))return NextResponse.json({error:'รายการนี้เชื่อมจากการเช่า กรุณาแก้ไขที่รายการเช่า'},{status:409});
  const body = await req.json();
  // ไม่ให้แก้ id (เป็น primary key) และไม่ให้ฟอร์มตั้งป้าย AUTO เอง
  const { id: _ignoreId, auto: _ignoreAuto, createdAt: _c, ...clean } = body;
  const updated = await prisma.$transaction(async tx => {
    const transaction = await tx.transaction.update({ where: { id }, data: clean });
    await syncCashEntryForTransaction(tx, transaction);
    return transaction;
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if(id.startsWith(rentalIncomePrefix))return NextResponse.json({error:'รายการนี้เชื่อมจากการเช่า กรุณาแก้ไขที่รายการเช่า'},{status:409});
  await prisma.$transaction(async tx => {
    await tx.cashEntry.deleteMany({ where: { sourceTransactionId: id } });
    await tx.transaction.delete({ where: { id } });
  });
  return NextResponse.json({ ok: true });
}
