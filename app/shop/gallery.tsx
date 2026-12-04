"use client";
import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight,X,MessageCircle} from 'lucide-react';
import all from '@/lib/gallery-412.json';

// โทนสี เรียงตามที่แสดงเป็นปุ่ม + สีจุดบนปุ่ม (โทนของแต่ละรูปจัดไว้ใน lib/gallery-412.json)
const tones:[string,string][]=[['ขาว/ครีม','#f4efe4'],['นู้ด/เบจ','#d9b9a0'],['ชมพู','#e7a3b5'],['แดง/ไวน์','#7d1f33'],['น้ำตาล/ส้ม','#a8673a'],['เหลือง/ทอง','#cfae4a'],['เขียว','#9cb98a'],['ฟ้า/มิ้นท์','#8fb7d3'],['น้ำเงิน/กรม','#26326b'],['เทา/เงิน','#b3b3ba'],['ลายพิมพ์','linear-gradient(135deg,#e7a3b5,#8fb7d3,#cfae4a)']];

// อัลบั้ม "ชุด412" — รูปชุดถ่ายหน้า-หลัง ให้ลูกค้าเลื่อนดู แยกตามโทนสี กดรูปเพื่อดูภาพใหญ่
export default function Gallery(){
  const [tone,setTone]=useState(''),[limit,setLimit]=useState(60),[open,setOpen]=useState<number|null>(null);
  const photos=tone?all.filter(p=>p.tone===tone):all;
  const pick=(t:string)=>{setTone(t);setLimit(60);setOpen(null);};
  const move=(step:number)=>setOpen(i=>i===null?null:(i+step+photos.length)%photos.length);
  useEffect(()=>{
    if(open===null)return;
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(null);if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);};
    window.addEventListener('keydown',key);document.body.style.overflow='hidden';
    return()=>{window.removeEventListener('keydown',key);document.body.style.overflow='';};
  },[open,tone]);
  return <>
    <h1 className="shop-title">อัลบั้มชุด</h1>
    <p className="text-stone-500 mb-6">รูปชุดจริงจากร้าน ถ่ายทั้งด้านหน้าและด้านหลัง {all.length} รูป · เลือกโทนสีที่ชอบ แล้วกดที่รูปเพื่อดูภาพใหญ่ สนใจชุดไหนส่งรูปสอบถามทาง LINE ได้เลย</p>
    <div role="group" aria-label="เลือกโทนสี" className="flex flex-wrap gap-2 mb-6">
      <button onClick={()=>pick('')} aria-pressed={!tone} className={'rounded-full border px-3 py-1.5 text-sm '+(!tone?'bg-[#342d28] text-white border-[#342d28]':'bg-white border-stone-300')}>ทั้งหมด ({all.length})</button>
      {tones.map(([t,c])=>{const n=all.filter(p=>p.tone===t).length;return n>0&&<button key={t} onClick={()=>pick(t)} aria-pressed={tone===t} className={'rounded-full border px-3 py-1.5 text-sm inline-flex items-center gap-2 '+(tone===t?'bg-[#342d28] text-white border-[#342d28]':'bg-white border-stone-300')}><span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{background:c}}/>{t} ({n})</button>;})}
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {photos.slice(0,limit).map((p,i)=><button key={p.no} onClick={()=>setOpen(i)} className="relative rounded-xl overflow-hidden bg-[#efe8df]">
        <img loading="lazy" src={p.url} alt={'อัลบั้มชุด รูปที่ '+p.no} className="aspect-[3/4] w-full object-cover"/>
        <span className="absolute bottom-2 left-2 bg-white/85 rounded-full px-2 py-0.5 text-xs">รูปที่ {p.no}</span>
      </button>)}
    </div>
    {limit<photos.length&&<div className="text-center mt-8"><button className="shop-button secondary" onClick={()=>setLimit(l=>l+60)}>ดูรูปเพิ่ม ({photos.length-limit} รูป)</button></div>}
    {open!==null&&<div role="dialog" aria-modal="true" aria-label="ดูรูปชุด" className="fixed inset-0 z-50 bg-black/90 flex flex-col" onClick={()=>setOpen(null)}>
      <div className="flex items-center justify-between p-4 text-white text-sm" onClick={e=>e.stopPropagation()}>
        <span>รูปที่ {photos[open].no} / {photos.length}</span>
        <button aria-label="ปิด" onClick={()=>setOpen(null)}><X/></button>
      </div>
      <div className="flex-1 flex items-center justify-center gap-2 px-2 min-h-0" onClick={e=>e.stopPropagation()}>
        <button aria-label="รูปก่อนหน้า" className="text-white p-2" onClick={()=>move(-1)}><ChevronLeft size={32}/></button>
        <img src={photos[open].url} alt={'อัลบั้มชุด รูปที่ '+photos[open].no} className="max-h-full max-w-[calc(100%-6rem)] object-contain rounded-lg"/>
        <button aria-label="รูปถัดไป" className="text-white p-2" onClick={()=>move(1)}><ChevronRight size={32}/></button>
      </div>
      <div className="p-4 text-center" onClick={e=>e.stopPropagation()}>
        <a target="_blank" rel="noreferrer" href="https://lin.ee/OfHxMgW" className="inline-flex items-center gap-2 bg-[#06c755] text-white rounded-full px-5 py-2 text-sm"><MessageCircle size={18}/>สอบถามชุดนี้ทาง LINE (แจ้ง "รูปที่ {photos[open].no}")</a>
      </div>
    </div>}
  </>;
}
