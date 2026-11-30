const months=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
export function dashboardDate(value: string, today: string): string {
  const text=String(value||'').trim();
  if(/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(text))return text.slice(0,10);
  const match=text.match(/^(\d{1,2})\s+([^\s]+)(?:\s+(\d{2,4}))?$/);
  if(!match)return '';
  const month=months.indexOf(match[2]);if(month<0)return '';
  let year=match[3]?Number(match[3]):Number(today.slice(0,4));
  if(match[3]?.length===2)year+=2500;
  if(year>2400)year-=543;
  const iso=`${year}-${String(month+1).padStart(2,'0')}-${match[1].padStart(2,'0')}`;
  return Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString().slice(0,10)===iso?iso:'';
}
type Rental={id:string;cust?:string;item?:string;start:string;end:string;fee:number;deposit:number;fine?:number;damage?:number;status:string;paymentStatus:string;stockReturned?:boolean;createdAt?:string|Date};
type Order={type:string;date:string;total:number;status:string};
// วันที่บันทึกรายการ (เวลาไทย) — ใช้เกณฑ์เดียวกับรายการค่าเช่าอัตโนมัติในหน้าบัญชี (lib/rental-accounting.ts)
// ถ้าไม่มี createdAt (ข้อมูลเก่า/ทดสอบ) ใช้วันรับชุดแทน
export function rentalRecordDate(r:Pick<Rental,'start'|'createdAt'>,today:string){
  if(r.createdAt){const ms=new Date(r.createdAt).getTime();if(Number.isFinite(ms))return new Date(ms+7*3600000).toISOString().slice(0,10);}
  return dashboardDate(r.start,today);
}
export function rentalPeriodTotals(rentals:Rental[],today:string,period:string){
  const valid=/^\d{4}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?)?$/.test(period);
  const rows=rentals.filter(r=>{if(!valid||r.status==='ยกเลิก')return false;const d=rentalRecordDate(r,today);return !!d&&d.startsWith(period);});
  const sum=(list:Rental[],key:'fee'|'deposit'|'fine'|'damage')=>list.reduce((total,r)=>total+(Number(r[key])||0),0);
  const paid=rows.filter(r=>r.paymentStatus==='ชำระแล้ว');
  const fee=sum(rows,'fee'),deposit=sum(rows,'deposit');
  const paidFee=sum(paid,'fee'),paidFine=sum(paid,'fine'),paidDamage=sum(paid,'damage');
  // รายการที่มีค่าปรับ/ค่าเสียหาย — ให้เห็นว่ามาจากใคร
  const extraRows=rows.filter(r=>(Number(r.fine)||0)+(Number(r.damage)||0)>0)
    .map(r=>({id:r.id,cust:r.cust||'',fine:Number(r.fine)||0,damage:Number(r.damage)||0,paid:r.paymentStatus==='ชำระแล้ว'}));
  // ยอดรายรับค่าเช่า (ชำระแล้ว) = ค่าเช่า + ค่าปรับ + ค่าเสียหาย → ตรงกับ "รายรับ-เช่า" ในหน้าบัญชี
  const paidIncome=paidFee+paidFine+paidDamage;
  const pendingIncome=fee+sum(rows,'fine')+sum(rows,'damage')-paidIncome;
  return {count:rows.length,paidCount:paid.length,fee,deposit,total:fee+deposit,paidFee,paidDeposit:sum(paid,'deposit'),
    paidFine,paidDamage,paidIncome,pendingIncome,extraRows};
}
export function dashboardTotals(rentals:Rental[],orders:Order[],today:string){
  const active=(r:Rental)=>!['คืนแล้ว','ยกเลิก'].includes(r.status)&&!r.stockReturned;
  const rentOn=(day:string)=>rentals.filter(r=>r.status!=='ยกเลิก'&&r.paymentStatus==='ชำระแล้ว'&&rentalRecordDate(r,today)===day);
  const salesOn=(day:string)=>orders.filter(o=>o.type==='ขาย'&&o.status!=='ยกเลิก'&&dashboardDate(o.date,today)===day);
  const sum=(rows:object[],field:string)=>rows.reduce((s,r)=>s+(Number((r as Record<string,unknown>)[field])||0),0);
  const held=rentals.filter(r=>active(r)&&r.paymentStatus==='ชำระแล้ว'&&r.deposit>0);
  const due=held.filter(r=>{const date=dashboardDate(r.end,today);return !!date&&date<=today;}).sort((a,b)=>dashboardDate(a.end,today).localeCompare(dashboardDate(b.end,today)));
  const rentToday=rentOn(today),sellToday=salesOn(today);
  const rentTotal=sum(rentToday,'fee'),sellTotal=sum(sellToday,'total');
  const monthRentals=rentals.filter(r=>r.status!=='ยกเลิก'&&dashboardDate(r.start,today).slice(0,7)===today.slice(0,7));
  const monthPaid=monthRentals.filter(r=>r.paymentStatus==='ชำระแล้ว');
  const monthFee=sum(monthRentals,'fee'),monthDeposit=sum(monthRentals,'deposit');
  const monthPaidFee=sum(monthPaid,'fee'),monthPaidDeposit=sum(monthPaid,'deposit');
  return {monthRentals,monthFee,monthDeposit,monthTotal:monthFee+monthDeposit,monthPaidFee,monthPaidDeposit,rentToday,sellToday,rentTotal,sellTotal,total:rentTotal+sellTotal,held,due,depositTotal:sum(held,'deposit'),depositDue:sum(due,'deposit'),
    revenue:Array.from({length:7},(_,i)=>{const date=new Date(today+'T00:00:00Z');date.setUTCDate(date.getUTCDate()-(6-i));const day=date.toISOString().slice(0,10);return {d:['อา','จ','อ','พ','พฤ','ศ','ส'][date.getUTCDay()],เช่า:sum(rentOn(day),'fee'),ขาย:sum(salesOn(day),'total')};})};
}
