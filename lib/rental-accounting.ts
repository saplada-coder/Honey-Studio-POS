type PaidRental={id:string;cust:string;item:string;fee:number;fine:number;damage:number;deposit:number;status:string;paymentStatus:string;paymentSlip:string;createdAt:Date|string;updatedAt:Date|string};
type ExistingTransaction={id:string;desc:string;type?:string};
type AccountingEntry={id:string;date:string;desc:string;cat:string;type:'in'|'out';amt:number;createdAt:string;auto:boolean;sourceRentalId:string;payer:string;sender:string;payee:string;account:string;advance:boolean;transferred:boolean;slipsAdvance:string;slipsTransfer:string;slips:string};
export const rentalIncomePrefix='AUTO-RENTAL:';
export const rentalDepositPrefix='AUTO-DEPOSIT:';
export function isRentalAccountingId(id:string){return id.startsWith(rentalIncomePrefix)||id.startsWith(rentalDepositPrefix);}
export function rentalAccountingEntries(rentals:PaidRental[],existing:ExistingTransaction[]=[]){
  return rentals.filter(r=>r.paymentStatus==='ชำระแล้ว').flatMap(r=>{
    const referenced=(t:ExistingTransaction)=>String(t.desc||'').split(/[\s·,;()]+/).includes(r.id);
    const isDepositRecord=(t:ExistingTransaction)=>/มัดจำ|ประกัน/.test(String(t.desc||''));
    const hasManual=(type:string,deposit:boolean)=>existing.some(t=>t.type===type&&referenced(t)&&isDepositRecord(t)===deposit);
    const createdAt=new Date(r.createdAt);
    const dateFor=(value:Date|string)=>new Date(new Date(value).getTime()+7*3600000).toISOString().slice(0,10);
    const common={auto:true,sourceRentalId:r.id,payer:'',sender:'',payee:'',account:'',advance:false,transferred:false,slipsAdvance:'',slipsTransfer:'',slips:r.paymentSlip?JSON.stringify([r.paymentSlip]):''};
    const entries:AccountingEntry[]=[];
    const rentAmount=r.fee+r.fine+r.damage;
    if(Number.isSafeInteger(rentAmount)&&rentAmount>0&&!existing.some(t=>t.id===rentalIncomePrefix+r.id||t.type==='in'&&referenced(t)&&(!isDepositRecord(t)||String(t.desc||'').includes('ค่าเช่า')))){
      entries.push({...common,id:rentalIncomePrefix+r.id,date:dateFor(createdAt),desc:`ค่าเช่า ${r.id} · ${r.cust} · ${r.item}`,cat:'รายรับ-เช่า',type:'in',amt:rentAmount,createdAt:createdAt.toISOString()});
    }
    if(Number.isSafeInteger(r.deposit)&&r.deposit>0){
      if(!hasManual('in',true)){
        entries.push({...common,id:rentalDepositPrefix+`IN:${r.id}`,date:dateFor(createdAt),desc:`รับเงินมัดจำ ${r.id} · ${r.cust} · ${r.item}`,cat:'รายรับ-อื่นๆ',type:'in',amt:r.deposit,createdAt:createdAt.toISOString()});
      }
      if(r.status==='คืนแล้ว'&&!hasManual('out',true)){
        const returnedAt=new Date(r.updatedAt);
        entries.push({...common,id:rentalDepositPrefix+`OUT:${r.id}`,date:dateFor(returnedAt),desc:`คืนเงินมัดจำ ${r.id} · ${r.cust} · ${r.item}`,cat:'รายจ่าย-อื่นๆ',type:'out',amt:r.deposit,createdAt:returnedAt.toISOString()});
      }
    }
    return entries;
  });
}
