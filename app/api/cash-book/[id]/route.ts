import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = await prisma.cashEntry.findUnique({ where: { id }, select: { sourceTransactionId: true } });
  if (entry?.sourceTransactionId) {
    return NextResponse.json({ error: 'รายการนี้เชื่อมจากบัญชีรายรับ–รายจ่าย กรุณาแก้ไขรายการต้นทาง' }, { status: 409 });
  }
  await prisma.cashEntry.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
