import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS, formatDate, getLang, setLang, t } from '../js/core/i18n.js';
import { periodKind, periodText, quarterClock } from '../js/core/format.js';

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
  assert.equal(t('live.start.quarter', { q: 2 }), 'Start Q2');
  assert.equal(t('no.such.key'), 'no.such.key');
  setLang('nl');
  assert.equal(t('live.start.quarter', { q: 2 }), 'Start K2');
  assert.equal(quarterClock({ quarterCount: 4, quarterMs: 15 * 60_000 }, 2, 72_000), 'K2 01:12');
  assert.equal(formatDate(Date.UTC(2026, 9, 17, 9), { month: 'long', timeZone: 'UTC' }), 'oktober');
  setLang('en');
  assert.equal(formatDate(Date.UTC(2026, 9, 17, 9), { month: 'long', timeZone: 'UTC' }), 'October');
});

test('match parts are halves for 2, quarters for 4 and periods otherwise', () => {
  assert.equal(periodKind(2), 'half');
  assert.equal(periodKind(4), 'quarter');
  for (const n of [1, 3, 5, 6, 7, 8]) assert.equal(periodKind(n), 'period', n);
});

test('period labels and exact clock marks in English and Dutch', () => {
  const halves = { quarterCount: 2, quarterMs: 45 * 60_000 };
  const quarters = { quarterCount: 4, quarterMs: 15 * 60_000 };
  const periods = { quarterCount: 3, quarterMs: 20 * 60_000 };
  try {
    setLang('en');
    assert.equal(periodText('live.start', halves, 2), 'Start 2nd half');
    assert.equal(periodText('live.end', halves, 1), 'End 1st half');
    assert.equal(periodText('live.period', halves, 1), '1st half');
    assert.equal(periodText('live.start', quarters, 2), 'Start Q2');
    assert.equal(periodText('live.period', quarters, 2), 'Q2/4');
    assert.equal(periodText('live.start', periods, 2), 'Start period 2');
    assert.equal(periodText('live.break', periods, 1, { time: '20:00' }), 'Break · period 1 played 20:00');
    assert.equal(quarterClock(halves, 2, 72_000), 'H2 01:12');
    assert.equal(quarterClock(halves, 1, 46 * 60_000 + 5_000), 'H1 45:00+1:05');
    assert.equal(quarterClock(quarters, 2, 72_000), 'Q2 01:12');
    assert.equal(quarterClock(periods, 3, 72_000), 'P3 01:12');
    setLang('nl');
    assert.equal(periodText('live.start', halves, 2), 'Start 2e helft');
    assert.equal(periodText('live.whistle', halves, 1), 'Beëindig de 1e helft bij het fluitsignaal van de scheidsrechter');
    assert.equal(periodText('live.end', quarters, 3), 'Einde K3');
    assert.equal(periodText('live.end', periods, 2), 'Einde periode 2');
    assert.equal(quarterClock(halves, 2, 72_000), 'H2 01:12');
    assert.equal(quarterClock(quarters, 2, 72_000), 'K2 01:12');
    assert.equal(quarterClock(periods, 3, 72_000), 'P3 01:12');
  } finally {
    setLang('en');
  }
});
