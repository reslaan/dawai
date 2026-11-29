// Unit tests for the pure logic. Run: npm test   (builds first, then node --test)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../../build/engine.mjs';

const med = o => Object.assign({id: 'm1', name: 'A', pid: '', amount: 1, times: ['08:00'], freq: {type: 'daily', days: [0,1,2,3,4,5,6], every: 2},
  start: '2026-01-01', end: null, off: [], stock: null, refillAt: 0}, o);
const state = (meds, log = {}) => ({meds, log, ramadan: {suhoor: '03:30', iftar: '18:00', night: '22:30', periods: []}});

test('dates', () => {
  assert.equal(E.addDays('2026-02-28', 1), '2026-03-01');
  assert.equal(E.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(E.diffDays('2026-01-01', '2026-12-31'), 364);
  assert.equal(E.hhmm(1500), '01:00');
  assert.equal(E.hhmm(-30), '23:30');
});

test('frequencies', () => {
  const wk = med({freq: {type: 'weekdays', days: [5], every: 2}});
  assert.equal(E.occurs(wk, '2026-11-27'), true);   // Friday
  assert.equal(E.occurs(wk, '2026-11-28'), false);
  const iv = med({freq: {type: 'interval', days: [], every: 3}, start: '2026-11-01'});
  assert.deepEqual(['2026-11-01','2026-11-02','2026-11-04'].map(d => E.occurs(iv, d)), [true, false, true]);
  const pk = med({freq: {type: 'cycle', days: [], every: 2, len: 28, on: 21}, start: '2026-11-01'});
  assert.equal(E.occurs(pk, '2026-11-21'), true);   // day 21 of the pack
  assert.equal(E.occurs(pk, '2026-11-22'), false);  // the 7 days off
  assert.equal(E.occurs(pk, '2026-11-29'), true);   // new pack
  const paused = med({off: [['2026-11-10', '2026-11-12']]});
  assert.equal(E.occurs(paused, '2026-11-11'), false);
  assert.equal(E.occurs(paused, '2026-11-13'), true);
  assert.equal(E.occurs(med({end: '2026-11-05'}), '2026-11-06'), false);
});

test('changing a time keeps earlier days on the old time (review 3.1)', () => {
  const old = med({times: ['08:00'], start: '2026-11-20'});
  const m = med({times: ['09:00'], start: '2026-11-20', tHist: E.histAfterEdit(old, ['09:00'], '2026-11-27')});
  const log = {'2026-11-27|m1|08:00': {s: 'taken', at: 1}};
  const s = state([m], log);
  const past = E.dosesFor(s, '2026-11-27');
  assert.deepEqual(past.map(d => d.t), ['08:00']);          // not a missed 09:00
  assert.equal(past[0].key, '2026-11-27|m1|08:00');
  assert.deepEqual(E.dosesFor(s, '2026-11-28').map(d => d.t), ['09:00']);
  // editing twice on the same day does not stack another entry
  assert.equal(E.histAfterEdit(m, ['10:00'], '2026-11-27').length, 1);
  // a medicine that starts today has nothing to keep
  assert.equal(E.histAfterEdit(med({start: '2026-11-28'}), ['09:00'], '2026-11-27').length, 0);
});

test('a dose logged at a time the medicine no longer has still shows', () => {
  E.invalidateLog();
  const s = state([med({times: ['09:00']})], {'2026-11-28|m1|08:00': {s: 'taken', at: 1}});
  assert.deepEqual(E.dosesFor(s, '2026-11-28').map(d => d.t), ['08:00', '09:00']);
});

test('ramadan moves only medicines confirmed for it', () => {
  const s = state([med({times: ['08:00', '20:00'], rmd: 'move'})]);
  s.ramadan.periods = [['2027-02-08', null]];
  E.invalidateLog();
  assert.deepEqual(E.dosesFor(s, '2027-02-09').map(d => d.t), ['03:30', '18:00']);
  assert.deepEqual(E.dosesFor(s, '2027-02-07').map(d => d.t), ['08:00', '20:00']);
  for (const v of ['keep', 'ask', undefined]) {
    s.meds[0].rmd = v;
    assert.deepEqual(E.dosesFor(s, '2027-02-09').map(d => d.t), ['08:00', '20:00']);
  }
  assert.deepEqual(E.rmdTimes(s.ramadan, 4), ['18:00', '21:10', '00:20', '03:30']);
});

test('stock: take two with one left, then undo, gives back one (review 3.3)', () => {
  const m = med({amount: 2, stock: 1}), log = {}, k = '2026-11-28|m1|08:00';
  const snap = {key: k, log: null, id: 'm1'};
  E.takeLog(log, m, k, 1);
  assert.equal(m.stock, 0);
  assert.equal(log[k].dq, 1);
  E.untakeLog(log, m, k); delete log[k];
  assert.equal(m.stock, 1);
  E.takeLog(log, m, k, 1);
  E.restoreOne(log, m, snap);
  assert.equal(m.stock, 1);
  assert.equal(log[k], undefined);
});

test('stock: undo does not wipe later changes', () => {
  const m = med({amount: 1, stock: 10}), log = {}, k = 'd|m1|08:00';
  E.takeLog(log, m, k, 1);                  // 9
  const snap = {key: k, log: JSON.parse(JSON.stringify(log[k])), id: 'm1'};
  E.applyStock(m, 30);                      // a refill: 39
  E.untakeLog(log, m, k); log[k] = {s: 'skipped', at: 2};   // 40
  E.restoreOne(log, m, snap);               // back to taken: 39, the refill stays
  assert.equal(m.stock, 39);
  assert.equal(log[k].s, 'taken');
});

test('stock: taking again keeps the first amount; untracked stock is left alone', () => {
  const m = med({amount: 2, stock: 5}), log = {}, k = 'd|m1|08:00';
  E.takeLog(log, m, k, 1); E.takeLog(log, m, k, 2);
  assert.equal(m.stock, 3);
  assert.equal(log[k].at, 2);
  const n = med({stock: null}), l2 = {};
  E.takeLog(l2, n, k, 1);
  assert.equal(n.stock, null);
  assert.equal(l2[k].dq, 0);
  // entries from before 2.45 have no dq: give back one dose
  const o = med({amount: 1, stock: 4}), l3 = {[k]: {s: 'taken', at: 1}};
  E.untakeLog(l3, o, k);
  assert.equal(o.stock, 5);
});
