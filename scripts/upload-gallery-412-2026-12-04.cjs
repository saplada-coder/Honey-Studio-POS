// อัปโหลดรูปอัลบั้ม "ชุด412" (โฟลเดอร์ Pictures/ชุด 412) ขึ้น Vercel Blob แล้วเขียนรายการ URL ลง lib/gallery-412.json
// รันซ้ำได้: รูปที่อัปแล้ว (มีใน json) จะข้าม
const fs=require('node:fs');const path=require('node:path');const {put}=require('@vercel/blob');require('dotenv').config({path:'.env.local',quiet:true});
const folder='C:/Users/ASUS/Pictures/ชุด 412';const out=path.join(__dirname,'..','lib','gallery-412.json');
const num=f=>Number(f.match(/_(\d+)\.jpe?g$/i)?.[1]);
(async()=>{
  const files=fs.readdirSync(folder).filter(f=>/\.jpe?g$/i.test(f)&&num(f)).sort((a,b)=>num(a)-num(b));
  const done=fs.existsSync(out)?JSON.parse(fs.readFileSync(out,'utf8')):[];const byNo=new Map(done.map(d=>[d.no,d.url]));
  const todo=files.filter(f=>!byNo.has(num(f)));let i=0;
  async function worker(){while(i<todo.length){const f=todo[i++];const no=num(f);
    const blob=await put('gallery/set412/'+String(no).padStart(3,'0')+'.jpg',fs.readFileSync(path.join(folder,f)),{access:'public',contentType:'image/jpeg',addRandomSuffix:true});
    byNo.set(no,blob.url);if(byNo.size%50===0)console.log('uploaded',byNo.size);}}
  try{await Promise.all(Array.from({length:6},worker));}
  finally{const list=[...byNo].sort((a,b)=>a[0]-b[0]).map(([no,url])=>({no,url}));fs.writeFileSync(out,JSON.stringify(list,null,1));console.log(JSON.stringify({files:files.length,saved:list.length}));}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
