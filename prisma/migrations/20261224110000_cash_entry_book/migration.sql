-- สมุดเงินสดแยกตามบัญชี: "" = Honey Studio (เดิมทั้งหมด) · "thai-aus" = สินค้าไทย-ออส
ALTER TABLE "CashEntry" ADD COLUMN "book" TEXT NOT NULL DEFAULT '';
