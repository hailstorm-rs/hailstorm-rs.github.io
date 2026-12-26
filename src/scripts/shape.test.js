import assert from 'node:assert/strict';
import test from 'node:test';
import fixtures from './shape.fixtures.json' with { type: 'json' };
import { botsAt, niceScale, parseShape, plotShape } from './shape.js';

for (const { formula, values } of fixtures.cases) {
  test(`gives the same values as the Rust library: ${formula}`, () => {
    const shape = parseShape(formula);
    fixtures.seconds.forEach((t, i) => {
      const expected = values[i], actual = shape(t);
      assert.ok(Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)), `t=${t}: ${actual}, not ${expected}`);
    });
  });
}

test('explains what is wrong with a formula', () => {
  const messages = {
    '': 'The formula ends too early.',
    '900*foo(t)': 'Unknown function "foo".',
    'x + 1': 'Unknown name "x". Use t for the seconds since the start.',
    '3*(t+1': 'The formula ends too early: ")" is missing.',
    '2**3': 'Unexpected "*".',
    'trapz(t, 1)': 'trapz takes 3 arguments, not 2.',
    'sin(t, 1)': 'sin takes 1 argument, not 2.',
    '4 5': 'Unexpected "5".',
    'rect(t;1)': 'Expected ")" before ";".',
    '.5*t': 'Write a digit before the decimal point, as in 0.5.',
    'constructor(t)': 'Unknown function "constructor".',
  };
  for (const [formula, message] of Object.entries(messages)) {
    assert.throws(() => parseShape(formula), { message }, formula);
  }
});

test('counts bots like Hailstorm: rounded down, never negative', () => {
  assert.equal(botsAt(parseShape('2.9'), 0), 2);
  assert.equal(botsAt(parseShape('-5'), 0), 0);
  assert.equal(botsAt(parseShape('ln(t-10)'), 0), 0);
  assert.equal(botsAt(parseShape('1/t'), 0), 0);
});

test('plots a shape inside its box', () => {
  assert.deepEqual([900, 9000, 1, 0].map(niceScale), [1000, 10000, 1.2, 1]);
  const { line, area, peak, scale } = plotShape(parseShape('900*rect((t-150)/60)'), { width: 300, height: 100 });
  assert.equal(peak, 900);
  assert.equal(scale, 1000);
  assert.ok(line.startsWith('M0.0 100.0L') && area.endsWith('L300 100L0 100Z'));
  assert.ok(line.includes('150.0 10.0'));
});
