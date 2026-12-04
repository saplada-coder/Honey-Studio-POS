// วัดสีกลางชุดของแต่ละรูป → จัดโทนสี + ทำภาพรวม (contact sheet) ต่อโทนเพื่อให้ตรวจด้วยตา
const {createRequire}=require('node:module');const req=createRequire('D:/HONEY STUDIO WEB/honey-studio/package.json');
const sharp=req('sharp');const fs=require('node:fs');const path=require('node:path');
const folder='C:/Users/ASUS/Pictures/ชุด 412';const outDir=path.join(__dirname,'tone');fs.mkdirSync(outDir,{recursive:true});
const num=f=>Number(f.match(/_(\d+)\.jpe?g$/i)?.[1]);
function hsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0,s=0;if(d){s=d/(1-Math.abs(2*l-1));h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360;}return {h,s,l};}
function tone({r,g,b}){const {h,s,l}=hsl(r,g,b);
  if(l<0.12||(l<0.3&&s<0.15))return 'ดำ';if(l>0.8&&s<0.35)return 'ขาว/ครีม';if(s<0.12)return l>0.6?'ขาว/ครีม':'เทา/เงิน';
  if(h<15||h>=320)return l<0.4?'แดง/ไวน์':(l>0.6?'ชมพู':'แดง/ไวน์');
  if(h>=290)return l>0.55?'ชมพู':'ม่วง';if(h>=255)return 'ม่วง';if(h>=170)return l<0.38?'น้ำเงิน/กรม':'ฟ้า';if(h>=70)return 'เขียว';
  if(h>=45)return 'เหลือง/ทอง';if(s<0.35&&l>0.55)return 'นู้ด/เบจ';return l<0.45?'น้ำตาล':'ส้ม/น้ำตาลอ่อน';}
(async()=>{
  const files=fs.readdirSync(folder).filter(f=>num(f)).sort((a,b)=>num(a)-num(b));const rows=[];
  for(const f of files){const {data,info}=await sharp(path.join(folder,f)).resize(60,80,{fit:'fill'}).raw().toBuffer({resolveWithObject:true});
    const px=[];for(let y=28;y<56;y++)for(let x=25;x<35;x++){const i=(y*60+x)*info.channels;px.push([data[i],data[i+1],data[i+2]]);}
    const med=k=>px.map(p=>p[k]).sort((a,b)=>a-b)[px.length>>1];const c={r:med(0),g:med(1),b:med(2)};rows.push({no:num(f),file:f,...c,tone:tone(c)});}
  fs.writeFileSync(path.join(outDir,'tones.json'),JSON.stringify(rows,null,1));
  const groups={};for(const r of rows)(groups[r.tone]??=[]).push(r);
  for(const [t,list] of Object.entries(groups)){for(let p=0;p*48<list.length;p++){const part=list.slice(p*48,p*48+48);const W=8,tw=150,th=200;
    const comps=await Promise.all(part.map(async(r,i)=>({input:await sharp(path.join(folder,r.file)).resize(tw,th,{fit:'cover'}).composite([{input:Buffer.from(`<svg width="${tw}" height="${th}"><rect width="52" height="24" fill="yellow"/><text x="4" y="19" font-size="18" font-family="Arial" font-weight="bold">${r.no}</text></svg>`)}]).jpeg().toBuffer(),left:(i%W)*tw,top:Math.floor(i/W)*th})));
    await sharp({create:{width:W*tw,height:Math.ceil(part.length/W)*th,channels:3,background:'#fff'}}).composite(comps).jpeg({quality:70}).toFile(path.join(outDir,`${t.replace(/\//g,'-')}-${p+1}.jpg`));}}
  console.log(Object.fromEntries(Object.entries(groups).map(([t,l])=>[t,l.length])));
})().catch(e=>{console.error(e);process.exitCode=1;});
