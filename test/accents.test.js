import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accentForeground, normalizeAccents, readableAccent } from '../js/core/accents.js';

const blue = '#306ab5';
const yellow = '#f6db2d';

test('unset roles stay empty and only valid native-picker colors are kept', () => {
  assert.deepEqual(normalizeAccents(), {});
  assert.deepEqual(normalizeAccents(null), {});
  assert.deepEqual(normalizeAccents({ primary: blue.toUpperCase(), highlight: yellow, detail: '#fff', spare: '#123456' }),
    { primary: blue, highlight: yellow });
  assert.deepEqual(normalizeAccents({ detail: '#000000', highlight: 'red' }), { detail: '#000000' });
});

test('colored surfaces choose the higher-contrast black or white foreground', () => {
  assert.equal(accentForeground(blue), '#fff');
  assert.equal(accentForeground(yellow), '#000');
  assert.equal(accentForeground('#757575'), '#fff');
  assert.equal(accentForeground('#767676'), '#000');
});

test('text accents keep the chosen color when readable and adapt to the actual neutral surfaces', () => {
  assert.equal(readableAccent(yellow, '#f7f7f7', ['#101010', '#1d1d1d']), yellow);
  assert.equal(readableAccent(blue, '#171717', ['#f6f6f6', '#fff']), blue);
  const [r, g, b] = readableAccent(yellow, '#171717', ['#f6f6f6', '#fff'])
    .slice(1).match(/../g).map((hex) => parseInt(hex, 16));
  assert.ok(r < 130 && r > g && g > b, 'light mode darkens the yellow while retaining its hue');
});
