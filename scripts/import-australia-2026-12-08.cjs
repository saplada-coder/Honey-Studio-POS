// เพิ่มสินค้านำเข้าจากออสเตรเลีย (สินค้าขาย) จากโฟลเดอร์ Pictures/นำเข้าจากออส
// รายการอ่านจากรูป: scripts/au-import-items-2026-12-08.json · รูปตัดแล้วอยู่ที่ CROP_DIR (ตั้งชื่อ <เลขรูป>.jpg)
// ราคาทุน/ราคาขาย = 0 ตามที่ผู้ใช้สั่ง (แก้ทีหลังในเว็บ) · ถ้ารหัส AU- ซ้ำของเดิมจะหยุดทั้งหมด
const fs=require('node:fs');const path=require('node:path');const {Client}=require('pg');const {put}=require('@vercel/blob');
require('dotenv').config({path:'.env.local',quiet:true});
const CROP_DIR=process.argv[2];if(!CROP_DIR)throw Error('usage: node import-australia-2026-12-08.cjs <crop dir>');
const items=JSON.parse(fs.readFileSync(path.join(__dirname,'au-import-items-2026-12-08.json'),'utf8'));
const rows=items.map((it,i)=>({...it,id:'AU-'+String(i+1).padStart(3,'0')}));
(async()=>{
  const c=new Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:10000});await c.connect();
  try{
    const clash=await c.query('SELECT id FROM "Product" WHERE id=ANY($1::text[])',[rows.map(r=>r.id)]);
    if(clash.rows.length)throw Error('รหัสซ้ำของเดิม: '+clash.rows.map(r=>r.id).join(','));
    for(const r of rows)if(!fs.existsSync(path.join(CROP_DIR,r.img+'.jpg')))throw Error('ไม่มีรูป '+r.img);
    let i=0;async function worker(){while(i<rows.length){const r=rows[i++];
      r.image=(await put('products/'+r.id+'-front.jpg',fs.readFileSync(path.join(CROP_DIR,r.img+'.jpg')),{access:'public',contentType:'image/jpeg',addRandomSuffix:true})).url;}}
    await Promise.all(Array.from({length:6},worker));
    fs.mkdirSync('recovery',{recursive:true});fs.writeFileSync('recovery/australia-import-uploads-2026-12-08.json',JSON.stringify(rows,null,1));
    await c.query('BEGIN');
    for(const r of rows){
      const note=['จากรูปที่ '+r.img+' (โฟลเดอร์ นำเข้าจากออส)',r.note||'','ราคายังไม่ได้ใส่'].filter(Boolean).join(' · ');
      await c.query(`INSERT INTO "Product"(id,name,cat,type,"importedAustralia",cost,sell,"stockSell","stockRent",unit,"packageSize",status,image,acquired,note,"updatedAt")
        VALUES($1,$2,$3,'ขาย',true,0,0,$4,0,$5,$6,'ว่าง',$7,'2026-12-08',$8,NOW())`,[r.id,r.name,r.cat,r.qty,r.unit,r.size||'',r.image,note]);
    }
    await c.query('COMMIT');
    const check=await c.query('SELECT count(*)::int n,sum("stockSell")::int units FROM "Product" WHERE "importedAustralia" AND id=ANY($1::text[])',[rows.map(r=>r.id)]);
    for(const r of [rows[0],rows[rows.length-1]])if(!(await fetch(r.image,{method:'HEAD'})).ok)throw Error('รูปเปิดไม่ได้ '+r.id);
    console.log(JSON.stringify({added:check.rows[0].n,units:check.rows[0].units,first:rows[0].id,last:rows[rows.length-1].id}));
  }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{await c.end();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
