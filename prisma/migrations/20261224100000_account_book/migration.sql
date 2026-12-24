-- แยกบัญชีรับจ่ายเป็น 2 เล่ม: "" = Honey Studio (เดิมทั้งหมด) · "thai-aus" = สินค้าไทย-ออส
ALTER TABLE "Transaction" ADD COLUMN "book" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AdvanceRepayment" ADD COLUMN "book" TEXT NOT NULL DEFAULT '';
