// The sample test shown on the landing page and in the docs. shopper.rn is the script shipped
// with the crate, copied from https://github.com/dghilardi/hailstorm/blob/main/examples/shopper.rn
import script from './shopper.rn?raw';

export const shopper = script.trim();
/** Two minutes: up to 30 bots in 30 seconds, one minute there, 30 seconds down. */
export const firstCurve = '30*costrapz((t-60)/120, 1, 0.5)';
/** Five minutes: up to 900 bots in 90 seconds, two minutes there, 90 seconds down. */
export const stormCurve = '900*costrapz((t-150)/300, 1, 0.4)';

/** The three parts of an .hsp file. */
export const projectParts = (curve) => ({
  open: 'script: |',
  script: shopper.replace(/^(?=.)/gm, '  '),
  close: `behaviour:\n  - model: Shopper\n    expression: ${curve}`,
});
export const projectFile = (curve) => Object.values(projectParts(curve)).join('\n');
