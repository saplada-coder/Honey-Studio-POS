import {test} from 'node:test';
import assert from 'node:assert/strict';
import {groupRentalCards} from './rental-groups';
const row={id:'R-1',loyaltyGroup:'R-1',cust:'ลูกค้า',start:'2026-11-27',end:'2026-11-29',status:'จองแล้ว'};
test('main and free item share one card regardless of input order',()=>{
  const cards=groupRentalCards([{...row,id:'R-1-2'},row]);
  assert.equal(cards.length,1);assert.equal(cards[0].id,'R-1');assert.equal(cards[0].extraItems[0].id,'R-1-2');assert.equal(cards[0].groupMembers.length,2);
});
test('separate customers, dates, statuses and ungrouped rentals stay separate',()=>{
  const rows=[row,{...row,id:'other',cust:'อีกคน'},{...row,id:'date',start:'2026-12-01'},{...row,id:'status',status:'คืนแล้ว'},{...row,id:'single',loyaltyGroup:''},{...row,id:'single2',loyaltyGroup:''}];
  assert.equal(groupRentalCards(rows).length,6);
});
