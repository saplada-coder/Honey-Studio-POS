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

test('deposit text explains held, over-refunded and balanced deposits',async()=>{
  const {depositSummaryText}=await import('./accounting-summary');
  assert.match(depositSummaryText({depositHeld:250}).title,/ยังต้องคืนลูกค้า/);
  assert.match(depositSummaryText({depositHeld:-250}).title,/คืนมากกว่ารับ 250\.00/);
  assert.match(depositSummaryText({depositHeld:-250}).note,/เดือนก่อน/);
  assert.match(depositSummaryText({depositHeld:0}).title,/เท่ากัน/);
});

test('expense breakdown groups shop expenses by category and skips deposit refunds',async()=>{
  const {expenseBreakdown}=await import('./accounting-summary');
  const g=expenseBreakdown([
    {date:'2026-11-01',desc:'ค่าน้ำ',cat:'ค่าสาธารณูปโภค',type:'out',amt:100},
    {date:'2026-11-02',desc:'ค่าไฟ',cat:'ค่าสาธารณูปโภค',type:'out',amt:300},
    {date:'2026-11-03',desc:'ซักผ้า',cat:'ค่าซัก',type:'out',amt:100},
    {date:'2026-11-04',desc:'คืนเงินมัดจำ R-1',cat:'รายจ่าย-อื่นๆ',type:'out',amt:500},
    {date:'2026-11-05',desc:'ค่าเช่า R-1',cat:'รายรับ-เช่า',type:'in',amt:900},
    {date:'2026-11-06',desc:'อื่น',cat:'',type:'out',amt:0},
  ]);
  assert.deepEqual(g.map(x=>[x.cat,x.total,x.items.length]),[['ค่าสาธารณูปโภค',400,2],['ค่าซัก',100,1],['ไม่ระบุหมวด',0,1]]);
  assert.equal(g[0].percent,80);assert.equal(g[0].items[0].desc,'ค่าไฟ');
});

test('generates a PDF containing the deposit-highlighted rows and end summary',async()=>{
  const pdf=await accountingPdf([
    {date:'2026-11-01',desc:'ค่าเช่า R-1',cat:'รายรับ-เช่า',type:'in',amt:1000},
    {date:'2026-11-01',desc:'รับเงินมัดจำ R-1',cat:'รายรับ-อื่นๆ',type:'in',amt:500},
  ],'พฤศจิกายน 2569');
  assert.equal(Buffer.from(pdf).subarray(0,4).toString(),'%PDF');
  assert.ok(pdf.byteLength>1000);
});
