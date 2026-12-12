import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import a from '../lib.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const libSource = readFileSync(path.join(root, 'lib.js'), 'utf8');
const pageSource = readFileSync(path.join(root, 'index.html'), 'utf8');

const close = (got, want, tol) => Math.abs(got - want) <= tol;

test('a 50 kJ/mol reaction with A = 1e13 has k = 1.737e4 at 25 C', () => {
  const r = a.rateConstant({ A: 1e13, eaKj: 50, tempC: 25 });
  assert.ok(close(r.k, 1.7374e4, 0.5));
  assert.ok(close(r.lnK, 9.7627, 1e-3));
  assert.ok(close(r.tempK, 298.15, 1e-9));
});

test('celsius goes to kelvin with 273.15 added', () => {
  assert.ok(close(a.kelvin(0), 273.15, 1e-9));
  assert.ok(close(a.kelvin(25), 298.15, 1e-9));
  assert.ok(close(a.kelvin(-100), 173.15, 1e-9));
});

test('two readings of k give the activation energy back', () => {
  const r = a.fromTwoPoints({ k1: 1e-4, t1C: 25, k2: 2.5e-4, t2C: 35 });
  assert.ok(close(r.eaKj, 69.9907, 0.01));
  assert.ok(close(r.A, 1.8303e8, 1e3));
});

test('the two-point result reproduces both original rate constants', () => {
  const back = a.fromTwoPoints({ k1: 3.2e-3, t1C: 40, k2: 1.1e-2, t2C: 55 });
  const at1 = a.rateConstant({ A: back.A, eaKj: back.eaKj, tempC: 40 });
  const at2 = a.rateConstant({ A: back.A, eaKj: back.eaKj, tempC: 55 });
  assert.ok(close(at1.k, 3.2e-3, 1e-12));
  assert.ok(close(at2.k, 1.1e-2, 1e-11));
});

test('a ten degree rise speeds the reaction up more when the barrier is higher', () => {
  assert.ok(close(a.temperatureRatio(0, 25, 10), 1, 1e-12));
  const low = a.temperatureRatio(20, 25, 10);
  const mid = a.temperatureRatio(50, 25, 10);
  const high = a.temperatureRatio(100, 25, 10);
  assert.ok(close(mid, 1.9243, 1e-3));
  assert.ok(low < mid && mid < high);
});

test('the comparison table runs over the five barriers at 25 C', () => {
  const rows = a.ratioTable(25);
  assert.equal(rows.length, a.ratioEas.length);
  assert.equal(rows[0].eaKj, 20);
  assert.equal(rows[rows.length - 1].eaKj, 100);
  assert.ok(close(rows[0].ratio, 1.299, 1e-3));
  assert.ok(close(rows[rows.length - 1].ratio, 3.703, 1e-3));
});

test('every refusal carries its Arabic message', () => {
  assert.throws(() => a.rateConstant({ A: 0, eaKj: 50, tempC: 25 }), /معامل التردد A لازم يكون أكبر من صفر/);
  assert.throws(() => a.rateConstant({ A: 1e13, eaKj: -5, tempC: 25 }), /طاقة التنشيط لازم تكون صفر أو أكبر/);
  assert.throws(() => a.rateConstant({ A: 1e13, eaKj: 50, tempC: -273.15 }), /أكبر من الصفر المطلق/);
  assert.throws(() => a.fromTwoPoints({ k1: 1e-4, t1C: 25, k2: 2e-4, t2C: 25 }), /درجتا الحرارة لازم يختلفوا/);
  assert.throws(() => a.fromTwoPoints({ k1: 0, t1C: 25, k2: 2e-4, t2C: 35 }), /ثابت السرعة الأول لازم يكون أكبر من صفر/);
  assert.throws(() => a.temperatureRatio(50, 25, 0), /مقدار الارتفاع في الحرارة لازم يكون أكبر من صفر/);
});

test('a slower reaction at a higher temperature is refused, not hidden', () => {
  assert.throws(() => a.fromTwoPoints({ k1: 2e-4, t1C: 25, k2: 1e-4, t2C: 35 }), /طلعت بالسالب/);
});

test('the library works in a bare context with no module object', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(libSource, sandbox);
  assert.ok(sandbox.Arrhenius);
  assert.ok(close(sandbox.Arrhenius.kelvin(100), 373.15, 1e-9));
});

test('the page loads the same library the tests run', () => {
  const tags = pageSource.match(/<script src="lib\.js[^"]*"><\/script>/g) || [];
  assert.equal(tags.length, 1);
  assert.ok(pageSource.includes('Arrhenius.rateConstant'));
  assert.ok(pageSource.includes('Arrhenius.fromTwoPoints'));
  assert.ok(pageSource.includes('Arrhenius.temperatureRatio'));
  assert.ok(pageSource.includes('Arrhenius.ratioTable'));
  assert.ok(!/8\.314/.test(pageSource), 'the page must not carry its own copy of the gas constant');
  assert.ok(/[\u0600-\u06FF]/.test(libSource), 'the messages the page shows are Arabic');
});
