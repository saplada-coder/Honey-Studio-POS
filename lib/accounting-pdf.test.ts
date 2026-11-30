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

test('deposits are matched per rental: refunded, not yet refunded, and refunds of earlier deposits',async()=>{
  const {depositDetail,depositSummaryText}=await import('./accounting-summary');
  const rows=[
    {desc:'รับเงินมัดจำ R-1 · เมย์ · ชุด',type:'in',amt:350},
    {desc:'คืนเงินมัดจำ R-1 · เมย์ · ชุด',type:'out',amt:350},
    {desc:'รับเงินมัดจำ R-9143 · k.คิว · ชุด',type:'in',amt:250},
    {desc:'คืนเงินมัดจำ R-OLD1 · k.หนึ่ง · ชุด',type:'out',amt:250},
    {desc:'คืนเงินมัดจำ R-OLD2 · K.เนย · ชุด',type:'out',amt:250},
    {desc:'ค่าเช่า R-1',type:'in',amt:500},
  ];
  const d=depositDetail(rows);
  assert.equal(d.receivedCount,2);assert.equal(d.refundedThis,350);assert.equal(d.held,250);
  assert.deepEqual(d.heldNames,['k.คิว']);assert.equal(d.prevRefund,500);assert.deepEqual(d.prevNames,['k.หนึ่ง','K.เนย']);
  const t=depositSummaryText({depositReceived:600},d);
  assert.match(t.title,/ยังไม่คืน 250\.00/);assert.equal(t.note,'k.คิว');assert.match(t.prev,/ก่อนช่วงนี้อีก 500\.00 บาท: k\.หนึ่ง, K\.เนย/);
  assert.equal(depositSummaryText({depositReceived:350},depositDetail(rows.slice(0,2))).title,'คืนครบแล้ว');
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

test('shop deposits (e.g. sign maker) are expenses; customer refunds count in the month the deposit was received',async()=>{
  const {isDepositEntry,withDepositPeriod}=await import('./accounting-summary');
  assert.equal(isDepositEntry({desc:'มัดจำทำป้ายร้าน'}),false);
  assert.equal(isDepositEntry({desc:'คืนค่ามัดจำ คุณมด'}),true);
  assert.equal(isDepositEntry({desc:'รับเงินมัดจำ R-1 · เมย์'}),true);
  assert.equal(isDepositEntry({desc:'เงินประกัน R-2'}),true);
  const rows=withDepositPeriod([
    {date:'2026-10-26',desc:'รับเงินมัดจำ R-A · k.หนึ่ง',type:'in',amt:250},
    {date:'2026-11-02',desc:'คืนเงินมัดจำ R-A · k.หนึ่ง',type:'out',amt:250},
    {date:'2026-11-03',desc:'คืนเงินมัดจำ R-X · ไม่มีคู่',type:'out',amt:100},
    {date:'2026-11-04',desc:'ค่าน้ำ',type:'out',amt:50},
  ]);
  assert.deepEqual(rows.map(r=>r.periodDate),['2026-10-26','2026-10-26','2026-11-03','2026-11-04']);
  assert.deepEqual(rows.map(r=>r.date),['2026-10-26','2026-11-02','2026-11-03','2026-11-04']);
});
