import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/session';
import { accountingPdf, type AccountingPdfEntry } from '@/lib/accounting-pdf';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user || !['เจ้าของ', 'ผู้ดูแลระบบ', 'พนักงานขาย'].includes(user.role)) {
    return NextResponse.json({ error: 'ไม่มีสิทธิ์ส่งออกบัญชี' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'ข้อมูลสำหรับส่งออกไม่ถูกต้อง' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'ข้อมูลสำหรับส่งออกไม่ถูกต้อง' }, { status: 400 });
  }
  const payload = body as Record<string, unknown>;
  const rawEntries = payload.entries;
  const label = payload.label;
  if (
    !Array.isArray(rawEntries) ||
    rawEntries.length > 5000 ||
    typeof label !== 'string' ||
    label.length > 100 ||
    rawEntries.some((entry: unknown) => {
      if (!entry || typeof entry !== 'object') return true;
      const row = entry as Record<string, unknown>;
      return typeof row.date !== 'string' || row.date.length > 100 ||
        typeof row.desc !== 'string' || row.desc.length > 1000 ||
        typeof row.cat !== 'string' || row.cat.length > 200 ||
        (row.type !== 'in' && row.type !== 'out') ||
        typeof row.amt !== 'number' || !Number.isFinite(row.amt) || row.amt < 0;
    })
  ) {
    return NextResponse.json({ error: 'ข้อมูลสำหรับส่งออกไม่ถูกต้อง' }, { status: 400 });
  }

  const entries = rawEntries as AccountingPdfEntry[];
  try {
    const pdf = await accountingPdf(entries, label);
    return new Response(pdf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="honey-studio-accounting.pdf"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('สร้าง PDF บัญชีไม่สำเร็จ', error);
    return NextResponse.json({ error: 'สร้าง PDF ไม่สำเร็จ กรุณาลองอีกครั้ง' }, { status: 500 });
  }
}
