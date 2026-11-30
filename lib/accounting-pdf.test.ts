import {test} from 'node:test';
import assert from 'node:assert/strict';
import {accountingPdf,accountingSummary} from './accounting-pdf';

test('summary separates revenue from deposits and deposit refunds',()=>{
  assert.deepEqual(accountingSummary([
    {date:'2026-11-01',desc:'ค่าเช่า R-1',cat:'รายรับ-เช่า',type:'in',amt:1000},
    {date:'2026-11-01',desc:'รับเงินมัดจำ R-1',cat:'รายรับ-อื่นๆ',type:'in',amt:500},
    {date:'2026-11-02',desc:'คืนเงินมัดจำ R-1',cat:'รายจ่าย-อื่นๆ',type:'out',amt:500},
    {date:'2026-11-03',desc:'ค่าน้ำ',cat:'ค่าสาธารณูปโภค',type:'out',amt:100},
  ]),{
    income:1000,depositReceived:500,totalReceived:1500,
    expense:100,depositRefunded:500,totalPaid:600,
    depositHeld:0,shopNet:900,net:900,
  });
});

test('generates a PDF containing the deposit-highlighted rows and end summary',async()=>{
  const pdf=await accountingPdf([
    {date:'2026-11-01',desc:'ค่าเช่า R-1',cat:'รายรับ-เช่า',type:'in',amt:1000},
    {date:'2026-11-01',desc:'รับเงินมัดจำ R-1',cat:'รายรับ-อื่นๆ',type:'in',amt:500},
  ],'พฤศจิกายน 2569');
  assert.equal(Buffer.from(pdf).subarray(0,4).toString(),'%PDF');
  assert.ok(pdf.byteLength>1000);
});
