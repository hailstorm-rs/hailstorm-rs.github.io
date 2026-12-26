// The grammar comes from the Rune repository. This fails if a newer copy loses what was changed here.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHighlighter } from 'shiki';
import theme from './code-theme.json' with { type: 'json' };
import rune from './rune.tmLanguage.json' with { type: 'json' };

const highlighter = await createHighlighter({ langs: [rune], themes: [theme] });
const keyword = '#FF8F7D', string = '#9CCFA0', number = '#E0A8CB';
/** The parts of a script that have one color. */
const parts = (script, color) => highlighter.codeToTokensBase(script, { lang: 'rune', theme: 'storm' })
  .flat().filter((token) => token.color === color).map((token) => token.content.trim());

test('a template is a string up to its end, with code inside', () => {
  assert.deepEqual(parts('get(`http://host/${self.id}/cart`).await', string), ['http://host/', '/cart']);
  assert.deepEqual(parts('get(`http://host/${self.id}/cart`).await', keyword), ['await']);
});
test('is and not are keywords', () => assert.deepEqual(parts('if cart is not String { }', keyword), ['if', 'is', 'not']));
test('exponents are numbers', () => assert.deepEqual(parts('1.5e-3 + 2e6', number), ['1', '5', '3', '2', '6']));
