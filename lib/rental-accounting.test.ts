import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rentalAccountingEntries} from './rental-accounting';
const paid={id:'R-paid',cust:'Customer',item:'Dress',fee:300,fine:0,damage:0,paymentStatus:'ชำระแล้ว',paymentSlip:'',createdAt:'2026-10-15T18:30:00Z',updatedAt:'2026-10-16T18:30:00Z',deposit:250,status:'กำลังใช้งาน'};
test('paid rent and deposit appear as separate income entries',()=>{
  const entries=rentalAccountingEntries([paid]);
  assert.equal(entries.length,2);
  assert.equal(entries[0].amt,300);assert.equal(entries[0].date,'2026-10-16');assert.equal(entries[0].type,'in');assert.equal(entries[0].sourceRentalId,paid.id);
  assert.equal(entries[1].amt,250);assert.equal(entries[1].type,'in');assert.match(entries[1].desc,/มัดจำ/);
});
test('unpaid, zero and invalid charges do not appear as income',()=>{
  assert.deepEqual(rentalAccountingEntries([{...paid,paymentStatus:'รอชำระ'},{...paid,fee:0,deposit:0},{...paid,fee:NaN,deposit:0}]),[]);
});
test('repeated reads and charge edits reflect one current source receipt',()=>{
  assert.deepEqual(rentalAccountingEntries([paid]),rentalAccountingEntries([paid]));assert.equal(rentalAccountingEntries([{...paid,fee:350,fine:50}])[0].amt,400);
});
test('existing receipts explicitly referencing the same rental are not counted twice',()=>{
  const entries=rentalAccountingEntries([paid],[{id:'manual',desc:'ค่าเช่า R-paid · Customer',type:'in'}]);
  assert.equal(entries.length,1);assert.match(entries[0].desc,/มัดจำ/);
  assert.equal(rentalAccountingEntries([paid],[{id:'other',desc:'ค่าเช่า R-paid-other',type:'in'}]).length,2);
});
test('returned rental records a deposit refund as an expense',()=>{
  const [refund]=rentalAccountingEntries([{...paid,status:'คืนแล้ว'}]).filter(t=>t.type==='out');
  assert.equal(refund.amt,250);assert.equal(refund.date,'2026-10-17');assert.match(refund.desc,/คืนเงินมัดจำ/);
});
test('manually recorded deposit receipts and refunds are not duplicated',()=>{
  const returned={...paid,status:'คืนแล้ว'};
  const entries=rentalAccountingEntries(returned?[returned]:[],[
    {id:'deposit-in',desc:'รับเงินมัดจำ R-paid',type:'in'},
    {id:'deposit-out',desc:'คืนเงินมัดจำ R-paid',type:'out'},
  ]);
  assert.equal(entries.length,1);assert.match(entries[0].desc,/ค่าเช่า/);
});
