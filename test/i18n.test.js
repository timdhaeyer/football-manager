import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS, formatDate, getLang, setLang, t } from '../js/core/i18n.js';
import { quarterClock } from '../js/core/format.js';

const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test('English and Dutch have the same keys and placeholders', () => {
  assert.deepEqual(Object.keys(STRINGS.nl).sort(), Object.keys(STRINGS.en).sort());
  for (const key of Object.keys(STRINGS.en)) {
    assert.deepEqual(placeholders(STRINGS.nl[key]), placeholders(STRINGS.en[key]), key);
  }
});

test('every data-i18n key in index.html exists', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const keys = [...html.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(keys.length > 50);
  for (const key of keys) assert.ok(key in STRINGS.en, key);
});

test('interpolation, fallback and language switching', () => {
  setLang('xx');
  assert.equal(getLang(), 'en');
  assert.equal(t('live.startQ', { q: 2 }), 'Start Q2');
  assert.equal(t('no.such.key'), 'no.such.key');
  setLang('nl');
  assert.equal(t('live.startQ', { q: 2 }), 'Start K2');
  assert.equal(quarterClock({ quarterMs: 15 * 60_000 }, 2, 72_000), 'K2 01:12');
  assert.equal(formatDate(Date.UTC(2026, 9, 17, 9), { month: 'long', timeZone: 'UTC' }), 'oktober');
  setLang('en');
  assert.equal(formatDate(Date.UTC(2026, 9, 17, 9), { month: 'long', timeZone: 'UTC' }), 'October');
});
