require('dotenv').config({ path: '.env.local', quiet: true });
const { Client } = require('pg');
const S='28 ก.ย. 69', O8='8 ต.ค. 69', O='31 ต.ค. 69', N='30 พ.ย. 69', D='10 ธ.ค. 69';
const rows = [
 [50,S,'เก้าอี้เคาเตอร์ 2 ตัว (Shopee)','อุปกรณ์ร้าน',1509],
 [51,S,'ดอกไม้ปลอม (Shopee)','อุปกรณ์ร้าน',150],
 [52,S,'ค่าป้ายหน้าร้าน 50% จบงาน','อุปกรณ์ร้าน',11832.5],
 [53,S,'เทปกาวสองหน้า (Shopee)','อุปกรณ์ร้าน',138],
 [54,S,'พรมสีชมพู (Shopee)','อุปกรณ์ร้าน',260],
 [64,O8,'ค่าถ้วยวันทำบุญ','รายจ่าย-อื่นๆ',200],
 [65,O8,'ค่าขนมวันทำบุญ','รายจ่าย-อื่นๆ',235],
 [66,O8,'ค่าสติ้กเกอร์บาร์โค้ด','ของใช้สำนักงาน',264],
 [67,O8,'อาหารและเครื่องดื่มวันทำบุญ','รายจ่าย-อื่นๆ',1640],
 [68,O,'ค่าอุปกรณ์ใส่ของลูกค้า','อุปกรณ์ร้าน',1550],
 [69,O,'ค่ารีดผ้า 126 ตัว','ค่าดูแลสินค้า',1400],
 [70,O,'ค่าข้าวทีมคอนเท็น','รายจ่าย-อื่นๆ',828],
 [73,O,'ค่าชุดใหม่ 3 ชุด','ต้นทุนสินค้า',1724.25],
 [75,O,'ค่ารีดผ้า 150 ตัว','ค่าดูแลสินค้า',1500],
 [76,O,'ค่าไม้แขวน','อุปกรณ์ร้าน',900],
 [77,O,'ค่าต้นไม้ส้ม 2 ต้น','อุปกรณ์ร้าน',368],
 [78,O,'กระจก','อุปกรณ์ร้าน',810],
 [79,O,'ราวเสื้อผ้า 2 ราว ขนาด 150','อุปกรณ์ร้าน',3281],
 [80,O,'ค่าน้ำ เดือนตุลาคม 69','ค่าน้ำ-ไฟ-เน็ต',325.28],
 [81,O,'เงินเดือนมุก เดือนตุลาคม','ค่าจ้าง',10000],
 [82,O,'ค่าถ่ายคอนเท็น (ต.ค.)','ค่าจ้าง',3000],
 [83,O,'ค่า ads facebook (ต.ค.)','รายจ่าย-อื่นๆ',2000],
 [85,N,'เงินเดือนมุก เดือนพฤศจิกายน','ค่าจ้าง',10000],
 [86,N,'ค่าถ่ายคอนเท็น (พ.ย.)','ค่าจ้าง',3000],
 [87,N,'ค่า ads facebook (พ.ย.)','รายจ่าย-อื่นๆ',2000],
 [88,N,'ค่าเช่าร้าน เดือนพฤศจิกายน 2569','ค่าเช่าที่',15000],
 [89,N,'ค่าไฟ เดือนพฤศจิกายน 69','ค่าน้ำ-ไฟ-เน็ต',3011.1],
 [90,N,'ค่าเนต เดือนพฤศจิกายน 69','ค่าน้ำ-ไฟ-เน็ต',533.93],
 [91,D,'ค่าของตกแต่งร้านคริสต์มาส','อุปกรณ์ร้าน',1331],
];
const dry = process.argv[2] !== 'go';
(async()=>{const db=new Client({connectionString:process.env.DATABASE_URL});await db.connect();
try{
 await db.query('BEGIN'); await db.query('LOCK TABLE "Transaction" IN SHARE ROW EXCLUSIVE MODE');
 const created=[], skipped=[];
 for(const [n,date,desc,cat,amt] of rows){
  const id=`T-SHEET-20261221-${n}`;
  const m=(await db.query(`SELECT id,"desc",amt FROM "Transaction" WHERE id=$1 OR (type='out' AND abs(amt-$2)<0.005 AND "desc"=$3)`,[id,amt,desc])).rows;
  if(m.length){skipped.push([n,m.map(x=>x.id)]);continue;}
  await db.query(`INSERT INTO "Transaction" (id,date,"desc",cat,type,amt,payer,sender,advance,transferred,"cashAtShop",auto) VALUES ($1,$2,$3,$4,'out',$5,'อิ๊บ','อิ๊บ',true,false,false,false)`,[id,date,desc,cat,amt]);
  created.push(id);
 }
 const tot=Math.round(rows.reduce((s,r)=>s+r[4],0)*100)/100;
 const v=(await db.query(`SELECT count(*)::int c, round(sum(amt)::numeric,2) s FROM "Transaction" WHERE id LIKE 'T-SHEET-20261221-%'`)).rows[0];
 console.log({dry,rows:rows.length,created:created.length,skipped,expectedTotal:tot,inDb:v});
 await db.query(dry?'ROLLBACK':'COMMIT');
}catch(e){await db.query('ROLLBACK');throw e}finally{await db.end();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
