import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cashEntryFromTransaction} from './cash-book-sync';

const transaction = {
  id: 'T-120',
  date: '24 พ.ย. 69',
  desc: 'เบิกเงินสด',
  type: 'out',
  amt: 120,
  cashAtShop: true,
};

test('cash transactions become one rounded cash-book entry', () => {
  assert.deepEqual(cashEntryFromTransaction(transaction), {
    sourceTransactionId: 'T-120',
    date: '24 พ.ย. 69',
    desc: 'เบิกเงินสด',
    type: 'out',
    amt: 120,
    book: '',
  });
  assert.equal(cashEntryFromTransaction({ ...transaction, amt: 120.129 })?.amt, 120.13);
});

test('cash entries follow the transaction book (Honey Studio vs Thai-Aus)', () => {
  assert.equal(cashEntryFromTransaction({ ...transaction, book: 'thai-aus' })?.book, 'thai-aus');
  assert.equal(cashEntryFromTransaction({ ...transaction, book: 'honey' })?.book, '');
  assert.equal(cashEntryFromTransaction({ ...transaction, book: '' })?.book, '');
});

test('non-cash and zero-value transactions do not change the cash book', () => {
  assert.equal(cashEntryFromTransaction({ ...transaction, cashAtShop: false }), null);
  assert.equal(cashEntryFromTransaction({ ...transaction, amt: 0 }), null);
});
