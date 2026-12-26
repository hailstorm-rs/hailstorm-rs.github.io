// Load shapes in JavaScript, with the syntax and functions of hailstorm's `parse_shape_fun`.
// shape.test.js checks them against values computed by the Rust library.

const functions = {
  rect: (x) => (Math.abs(x) > 0.5 ? 0 : Math.abs(x) === 0.5 ? 0.5 : 1),
  tri: (x) => (Math.abs(x) < 1 ? 1 - Math.abs(x) : 0),
  step: (x) => (x < 0 ? 0 : x === 0 ? 0.5 : 1),
  trapz: (x, base, top) => {
    const d = Math.abs(x);
    if (d > base / 2) return 0;
    return d < top / 2 ? 1 : (d * 2 - base) / (top - base);
  },
  costrapz: (x, base, top) => {
    const d = Math.abs(x);
    if (d > base / 2) return 0;
    return d < top / 2 ? 1 : Math.cos((d - top / 2) * (Math.PI / (base - top))) ** 2;
  },
  // Rust skips impossible values here, while Math.min and Math.max return them
  min: (...xs) => Math.min(Infinity, ...xs.filter((x) => !Number.isNaN(x))),
  max: (...xs) => Math.max(-Infinity, ...xs.filter((x) => !Number.isNaN(x))),
  ln: Math.log,
  signum: (x) => (Number.isNaN(x) ? x : x < 0 || Object.is(x, -0) ? -1 : 1),
  round: (x) => Math.sign(x) * Math.round(Math.abs(x)), // Rust rounds halves away from zero
};
for (const name of [
  'sqrt', 'exp', 'abs', 'floor', 'ceil', 'atan2',
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
  'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
]) functions[name] = Math[name];

/** Smallest and largest number of arguments, when it is not exactly one. */
const argumentCount = { trapz: [3, 3], costrapz: [3, 3], atan2: [2, 2], min: [1, 99], max: [1, 99] };
const constants = { pi: Math.PI, e: Math.E };
const token = /\s*(\d+\.?\d*(?:[eE][+-]?\d+)?|[A-Za-z_]\w*|\S)/g;
/** 1 to any power is 1 in Rust, even when the power is an impossible value. */
const raise = (base, exponent) => (base === 1 || (base === -1 && Math.abs(exponent) === Infinity) ? 1 : base ** exponent);

/**
 * Turns a formula into a function of `t`, or throws an Error a person can act on.
 * @param {string} formula
 * @returns {(t: number) => number}
 */
export function parseShape(formula) {
  const tokens = [...formula.matchAll(token)].map((match) => match[1]);
  let next = 0;

  const fail = (message) => { throw new Error(message); };
  const expect = (symbol) => {
    if (tokens[next] === undefined) fail(`The formula ends too early: "${symbol}" is missing.`);
    if (tokens[next] !== symbol) fail(`Expected "${symbol}" before "${tokens[next]}".`);
    next++;
  };

  function sum() {
    let left = product();
    while (tokens[next] === '+' || tokens[next] === '-') {
      const [a, plus] = [left, tokens[next++] === '+'], b = product();
      left = plus ? (t) => a(t) + b(t) : (t) => a(t) - b(t);
    }
    return left;
  }
  function product() {
    let left = signed();
    while (['*', '/', '%'].includes(tokens[next])) {
      const [a, operator] = [left, tokens[next++]], b = signed();
      if (operator === '*') left = (t) => a(t) * b(t);
      else if (operator === '/') left = (t) => a(t) / b(t);
      else left = (t) => a(t) % b(t);
    }
    return left;
  }
  function signed() {
    if (tokens[next] === '+') { next++; return signed(); }
    if (tokens[next] !== '-') return power();
    next++;
    const a = signed();
    return (t) => -a(t);
  }
  function power() {
    const base = value();
    if (tokens[next] !== '^') return base;
    next++;
    const exponent = signed();
    return (t) => raise(base(t), exponent(t));
  }
  function value() {
    const word = tokens[next++];
    if (word === undefined) fail('The formula ends too early.');
    if (word === '(') {
      const inner = sum();
      expect(')');
      return inner;
    }
    if (/^\d/.test(word)) {
      const number = Number(word);
      return () => number;
    }
    if (word === '.') fail('Write a digit before the decimal point, as in 0.5.');
    if (!/^[A-Za-z_]/.test(word)) fail(`Unexpected "${word}".`);
    if (tokens[next] === '(') return call(word);
    if (word === 't') return (t) => t;
    if (Object.hasOwn(constants, word)) return () => constants[word];
    return fail(`Unknown name "${word}". Use t for the seconds since the start.`);
  }
  function call(name) {
    const run = Object.hasOwn(functions, name) ? functions[name] : fail(`Unknown function "${name}".`);
    next++;
    const args = [sum()];
    while (tokens[next] === ',') { next++; args.push(sum()); }
    expect(')');
    const [least, most] = argumentCount[name] ?? [1, 1];
    if (args.length < least || args.length > most) {
      fail(`${name} takes ${least} ${least === 1 ? 'argument' : 'arguments'}, not ${args.length}.`);
    }
    return (t) => run(...args.map((arg) => arg(t)));
  }

  const shape = sum();
  if (next < tokens.length) fail(`Unexpected "${tokens[next]}".`);
  return shape;
}

/** Bots alive at second `t`: Hailstorm rounds down, and reads anything that is not a positive number as zero. */
export function botsAt(shape, t) {
  const bots = Math.floor(shape(t));
  return bots > 0 && Number.isFinite(bots) ? bots : 0;
}

/** A round number a little above `peak`, for the top of a chart. */
export function niceScale(peak) {
  if (peak <= 0) return 1;
  const unit = 10 ** Math.floor(Math.log10(peak));
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8].find((step) => step * unit >= peak * 1.04) * unit || 10 * unit;
}

/** SVG paths of a shape between two values of `t`, drawn in a box of the given size. */
export function plotShape(shape, { from = 0, to = 300, width = 760, height = 160, scale, value = botsAt } = {}) {
  const steps = Math.min(600, Math.round(width));
  const values = Array.from({ length: steps + 1 }, (_, i) => value(shape, from + ((to - from) * i) / steps));
  const top = scale ?? niceScale(Math.max(...values));
  const points = values.map((v, i) => `${((i / steps) * width).toFixed(1)} ${(height - (v / top) * height).toFixed(1)}`);
  const line = `M${points.join('L')}`;
  return { line, area: `${line}L${width} ${height}L0 ${height}Z`, scale: top, peak: Math.max(...values) };
}
