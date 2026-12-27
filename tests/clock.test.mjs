import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../src/clock.js';
import '../data/data.js';
import { buildPage } from '../scripts/build-page.mjs';
const K = globalThis.ChaiClock, { countries: C } = globalThis.CHAI_DATA;
const hand = JSON.parse(readFileSync(new URL('../data/prices.json', import.meta.url), 'utf8'));

test('minutes of work is price divided by hourly pay', () => {
  assert.equal(K.minutes(10, 20), 30);
  assert.equal(K.minutes(20, 20), 60);
  assert.equal(K.minutes(0, 20), null);
  assert.equal(K.minutes(10, undefined), null);
});
test('India, cleaner, cup of tea: worked out by hand', () => {
  assert.ok(Math.abs(K.minutesFor(C.IND, 9, 'tea') - 15 / 50.806 * 60) < 1e-9); // 17.7 minutes
  assert.equal(K.duration(K.minutesFor(C.IND, 9, 'tea')), '18 min');
});
test('times read naturally', () => {
  const cases = [[0.5, '30 sec'], [5.48, '5.5 min'], [9.97, '10 min'], [17.7, '18 min'], [59.7, '1 h'], [60, '1 h'], [82, '1 h 22 min'], [959, '15 h 59 min'], [960, '2 working days'], [36473, '76 working days'], [null, '']];
  for (const [m, s] of cases) assert.equal(K.duration(m), s);
});
test('compare finds the faster worker', () => {
  assert.deepEqual(K.compare(10, 40), { slow: 40, fast: 10, ratio: 4, faster: 'a' });
  assert.equal(K.compare(10, 10).faster, null);
  assert.equal(K.compare(null, 10), null);
});
test('ranking is sorted and only holds countries with data', () => {
  for (const item of ['tea', 'bigmac', 'food', 'iphone']) {
    const r = K.ranking(C, 2, item);
    assert.ok(r.length >= 5, item);
    r.forEach((x, i) => { assert.ok(x.min > 0); if (i) assert.ok(x.min >= r[i - 1].min); });
  }
});
test('every country has sane, dated data', () => {
  assert.ok(Object.keys(C).length > 90);
  for (const [id, c] of Object.entries(C)) {
    assert.match(id, /^[A-Z]{3}$/); assert.match(c.cur, /^[A-Z]{3}$/, id); assert.ok(c.year >= 2018 && c.survey, id);
    for (const p of Object.values(c.pay)) assert.ok(p > 0, id);
    for (const [k, i] of Object.entries(c.items)) {
      assert.ok(i.price > 0 && Math.abs(+i.date.slice(0, 4) - c.year) <= 1, `${id} ${k}: price and pay must be within a year`);
    }
    const food = K.minutesFor(c, 9, 'food'); // a wrong currency unit shows up here
    if (food) assert.ok(food > 1 && food < 600, `${id} food ${food}`);
  }
});
test('every tea price names a source with a link', () => {
  for (const [id, p] of Object.entries(hand.tea.prices)) assert.ok(p.source && /^https:\/\//.test(p.url) && p.note && p.date, id);
});
test('index.html is one complete file and matches the source files', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(page, buildPage(), 'run: node scripts/build-page.mjs');
});
