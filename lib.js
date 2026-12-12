/*
 * Arrhenius equation: rate constant, activation energy and the temperature coefficient.
 * Every number on the page comes from this file, and the tests run this file.
 * Amer Karim - MIT
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Arrhenius = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var R = 8.314; // J / (mol K)
  var ABSOLUTE_ZERO_C = -273.15;

  function fail(message) {
    throw new Error(message);
  }

  function kelvin(celsius) {
    var c = Number(celsius);
    if (!isFinite(c)) fail('درجة الحرارة لازم تكون رقم');
    if (c <= ABSOLUTE_ZERO_C) fail('درجة الحرارة لازم تكون أكبر من الصفر المطلق');
    return c + 273.15;
  }

  function positive(value, message) {
    var v = Number(value);
    if (!isFinite(v) || v <= 0) fail(message);
    return v;
  }

  // k = A exp(-Ea / RT). Activation energy arrives in kJ/mol.
  function rateConstant(options) {
    var A = positive(options.A, 'معامل التردد A لازم يكون أكبر من صفر');
    var ea = Number(options.eaKj);
    if (!isFinite(ea) || ea < 0) fail('طاقة التنشيط لازم تكون صفر أو أكبر');
    var t = kelvin(options.tempC);
    var exponent = -(ea * 1000) / (R * t);
    var k = A * Math.exp(exponent);
    return { k: k, lnK: Math.log(k), tempK: t, exponent: exponent };
  }

  // Two readings of k at two temperatures give Ea and A back.
  function fromTwoPoints(options) {
    var k1 = positive(options.k1, 'ثابت السرعة الأول لازم يكون أكبر من صفر');
    var k2 = positive(options.k2, 'ثابت السرعة التاني لازم يكون أكبر من صفر');
    var t1 = kelvin(options.t1C);
    var t2 = kelvin(options.t2C);
    if (Math.abs(t1 - t2) < 1e-9) fail('درجتا الحرارة لازم يختلفوا');
    var eaJ = (R * Math.log(k2 / k1)) / ((1 / t1) - (1 / t2));
    if (eaJ < 0) fail('طاقة التنشيط طلعت بالسالب، راجع القراءتين');
    var A = k1 / Math.exp(-eaJ / (R * t1));
    return { eaJ: eaJ, eaKj: eaJ / 1000, A: A, t1K: t1, t2K: t2 };
  }

  // How much faster a reaction goes for a rise of `riseC` degrees.
  function temperatureRatio(eaKj, tempC, riseC) {
    var ea = Number(eaKj);
    if (!isFinite(ea) || ea < 0) fail('طاقة التنشيط لازم تكون صفر أو أكبر');
    var rise = riseC === undefined ? 10 : Number(riseC);
    if (!isFinite(rise) || rise <= 0) fail('مقدار الارتفاع في الحرارة لازم يكون أكبر من صفر');
    var t1 = kelvin(tempC);
    var t2 = t1 + rise;
    return Math.exp((ea * 1000 / R) * ((1 / t1) - (1 / t2)));
  }

  var RATIO_EAS = [20, 40, 60, 80, 100];

  // The same temperature rise against a range of activation energies.
  function ratioTable(tempC, riseC) {
    return RATIO_EAS.map(function (ea) {
      return { eaKj: ea, ratio: temperatureRatio(ea, tempC, riseC) };
    });
  }

  return {
    R: R,
    ABSOLUTE_ZERO_C: ABSOLUTE_ZERO_C,
    ratioEas: RATIO_EAS,
    kelvin: kelvin,
    rateConstant: rateConstant,
    fromTwoPoints: fromTwoPoints,
    temperatureRatio: temperatureRatio,
    ratioTable: ratioTable
  };
});
