# Amer Karim · Arrhenius and Activation Energy

The Arrhenius equation on one page: the rate constant, the activation energy worked back out of two readings, and how much a temperature rise actually speeds a reaction up. In Arabic.

**Live:** https://amerkarim2.github.io/Amer-Karim-Arrhenius-Activation-Energy/

## What it does

1. **Rate constant.** Enter the frequency factor `A`, the activation energy in kJ/mol and the temperature in °C, and it gives `k = A·e^(−Ea/RT)`, the temperature in kelvin, `ln k`, and the exponent itself.
2. **Activation energy from two readings.** Two measured rate constants at two temperatures give `Ea = R·ln(k2/k1) / (1/T1 − 1/T2)` and the frequency factor back. If the second reading is slower than the first at a higher temperature, the page refuses instead of printing a negative barrier.
3. **Ten degrees make how much difference?** The ratio `k(T+ΔT)/k(T)` for any barrier and any starting temperature, with the temperature rise adjustable.
4. **The same rise across barriers.** The ratio at 20, 40, 60, 80 and 100 kJ/mol, which is why a high-barrier reaction is the one that responds most to heating.

Temperatures are converted to kelvin inside the library, and anything at or below absolute zero is refused rather than computed.

## The library

`lib.js` is a UMD module: the page loads it with a `<script>` tag and the tests import the same file.

```js
Arrhenius.rateConstant({ A: 1e13, eaKj: 50, tempC: 25 })   // k = 1.7374e4
Arrhenius.fromTwoPoints({ k1: 1e-4, t1C: 25, k2: 2.5e-4, t2C: 35 })
// { eaKj: 69.99, A: 1.8303e8 }
Arrhenius.temperatureRatio(50, 25, 10)                     // 1.9243
Arrhenius.ratioTable(25, 10)                               // five barriers, five ratios
```

Every refusal throws with an Arabic message the page shows as it is: a frequency factor of zero, a negative activation energy, a temperature at or below absolute zero, two identical temperatures, a non-positive rate constant, and a rise of zero degrees.

## Tests

```bash
npm test
```

Ten tests with the built-in `node:test` runner: the rate constant and `ln k` for a 50 kJ/mol reaction, the Celsius to kelvin conversion, the activation energy from two readings, the two-point result reproducing both original rate constants, the ratio growing with the barrier, the comparison table's ends, six refusals with their Arabic messages, a slower reaction at a higher temperature being refused, the library in a bare `vm` context, and the page loading that same library without a second copy of the gas constant.

CI runs the suite on Node 18, 20 and 22 on every push.

## Notes

`R` is 8.314 J/(mol·K) and the activation energy is carried in kJ/mol on the page, so the conversion is in the library rather than in the reader's head. `A` is treated as temperature-independent, which is the approximation the syllabus uses.

MIT © Amer Karim
