'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { demoEstimate } = require('../js/demo.js');
const sample = { retireYear:2026, retireMonth:9, age:55, income:4500000 };
test('2026年9月・55歳・450万円：手計算の年税額と4回払い、年金、小計', () => {
  const result = demoEstimate(sample);
  assert.equal(result.tax.total, 202600);
  assert.deepEqual(result.tax.installments, [50650,50650,50650,50650]);
  assert.equal(result.pension.total, 218370);
  assert.equal(result.pension.months, 12);
  assert.equal(result.total, 420970);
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
test('12月退職: 2027年3月/4月で保険料が変わる', () => {
  const { pension } = demoEstimate({...sample, retireMonth:12, age:47});
  assert.equal(pension.total, 218370);
  assert.deepEqual(pension.schedule.slice(2,4), [17920,18290]);
  assert.deepEqual(pension.bands.map(({fiscalYear,monthly,months,estimated})=>[Number(fiscalYear),monthly,months,estimated]), [[2026,17920,3,false],[2027,18290,9,false]]);
});
test('未公表年度には推計額を使う', () => {
  const { pension } = demoEstimate({...sample, retireYear:2027, retireMonth:12, age:47});
  assert.equal(pension.total, 219480);
  assert.deepEqual(pension.bands.map(({fiscalYear,months,estimated})=>[Number(fiscalYear),months,estimated]), [[2027,3,false],[2028,9,true]]);
});
test('退職年の社会保険料控除にも月別の料率を使う', () => {
  const result = demoEstimate({...sample, retireYear:2027, retireMonth:2, age:47});
  assert.equal(result.socialPaid, Math.floor(sample.income*0.15) + 17920 + 9*18290);
});
