'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { demoEstimate } = require('../js/demo.js');
const sample = { retireYear:2026, retireMonth:9, age:55, income:4500000 };
test('2026年9月・55歳・450万円：手計算の年税額と4回払い、年金、小計', () => {
  const result = demoEstimate(sample);
  assert.equal(result.tax.total, 202600);
  assert.deepEqual(result.tax.installments, [50650,50650,50650,50650]);
  assert.equal(result.pension.total, 215040);
  assert.equal(result.pension.months, 12);
  assert.equal(result.total, 417640);
  assert.equal(result.socialPaid, 728760);
});
test('61歳の国民年金は0円', () => {
  const result = demoEstimate({...sample, age:61});
  assert.equal(result.pension.total, 0);
  assert.equal(result.pension.months, 0);
});
test('0円の給与と年齢・年月の境界でも計算できる', () => {
  for (const retireYear of [2026,2028]) for (const retireMonth of [1,12]) for (const age of [18,75]) {
    const result = demoEstimate({retireYear,retireMonth,age,income:0});
    assert.equal(result.tax.total, 0);
    assert.ok(Number.isFinite(result.total));
  }
});
test('空欄・非数値・小数・範囲外を受け付けない', () => {
  for (const [key,values] of Object.entries({retireYear:[2025,2029],retireMonth:[0,13],age:[17,76,55.5],income:['',null,NaN,Infinity,-1,1.5,'4500000',Number.MAX_SAFE_INTEGER+1]})) {
    for (const value of values) assert.throws(() => demoEstimate({...sample,[key]:value}), RangeError);
  }
});
