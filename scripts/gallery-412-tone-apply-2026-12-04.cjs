// รวมผลวัดสีอัตโนมัติ + แก้ด้วยตา → ใส่ tone ลง lib/gallery-412.json
const fs=require('node:fs');const path=require('node:path');
const tones=JSON.parse(fs.readFileSync(path.join(__dirname,'tone','tones.json'),'utf8'));
const galleryFile='D:/HONEY STUDIO WEB/honey-studio/lib/gallery-412.json';const gallery=JSON.parse(fs.readFileSync(galleryFile,'utf8'));
const rename={'ดำ':'น้ำเงิน/กรม','น้ำตาล':'น้ำตาล/ส้ม','ส้ม/น้ำตาลอ่อน':'น้ำตาล/ส้ม','ฟ้า':'ฟ้า/มิ้นท์','ม่วง':'ชมพู'};
const fix={
  'เขียว':[369,370,371,372,305,306,319,320,333,334,351,352,357,363],
  'แดง/ไวน์':[377,390],
  'ฟ้า/มิ้นท์':[94,102,421,422,439,440,464,465],
  'น้ำเงิน/กรม':[93],
  'เทา/เงิน':[109,110,111,112,113,114],
  'นู้ด/เบจ':[48,115,116,120,121,122,125,126,232,54,117,243,244,172,154,155],
  'ชมพู':[201,202,205,211,212,239,249,250,255,256,176,181,182,138,240,251,252,229,230,179,180,197,198,215,216,261,299,300,301,302,303,304,238],
  'เหลือง/ทอง':[45,46,50,57],
  'ขาว/ครีม':[56,119,127,156,158],
  'ลายพิมพ์':[59,60,164,165,166,167,169,170,171],
};
const byNo=new Map();for(const t of tones)byNo.set(t.no,rename[t.tone]||t.tone);
for(const [tone,nos] of Object.entries(fix))for(const n of nos){if(!byNo.has(n))throw Error('no '+n);byNo.set(n,tone);}
const out=gallery.map(g=>({no:g.no,url:g.url,tone:byNo.get(g.no)}));if(out.some(g=>!g.tone))throw Error('missing tone');
fs.writeFileSync(galleryFile,JSON.stringify(out,null,1));
const count={};for(const g of out)count[g.tone]=(count[g.tone]||0)+1;console.log(count,out.length);
