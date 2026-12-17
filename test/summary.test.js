import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setLang } from '../js/core/i18n.js';
import { addGoal, applyTimerAction, createMatch } from '../js/core/match.js';
import { initials, matchSummary, summaryModel } from '../js/core/summary.js';

const MIN = 60_000;
const taylor = { id: 'p09', name: 'Taylor Moss' };
const jules = { id: 'p08', name: 'Jules Rivers' };
const CREATED = Date.UTC(2026, 9, 17, 9, 0); // Saturday 17 October 2026

function playedMatch(venue) {
  let m = createMatch({ createdAt: CREATED, opponent: 'KSV Test', venue });
  let t = 0;
  m = applyTimerAction(m, { type: 'start' }, t);
  m = addGoal(m, { team: 'us', player: taylor }, { quarter: 1, elapsedMs: 2 * MIN + 21_000, at: 1 });
  m = addGoal(m, { team: 'them' }, { quarter: 1, elapsedMs: 16 * MIN, at: 2 });
  for (let q = 1; q <= 4; q++) {
    t += 16 * MIN;
    m = applyTimerAction(m, { type: 'endQuarter' }, t);
    if (q === 2) m = addGoal(m, { team: 'us', player: jules }, { quarter: 2, elapsedMs: 7 * MIN, at: 3 });
    if (q < 4) m = applyTimerAction(m, { type: 'startNext' }, t);
  }
  m = addGoal(m, { team: 'us', kind: 'ownGoal' }, { quarter: 4, elapsedMs: 10 * MIN, at: 4 });
  m = addGoal(m, { team: 'us', player: taylor }, { quarter: 4, elapsedMs: 14 * MIN, at: 5 });
  return m;
}

test('home match summary in Dutch, home team first', () => {
  setLang('nl');
  const text = matchSummary(playedMatch('home'), 'FC Example');
  assert.equal(text, [
    '⚽ FC Example 4-1 KSV Test',
    'Eindstand · thuiswedstrijd · zaterdag 17 oktober 2026',
    '',
    'Doelpunten:',
    '3′ Taylor Moss (1-0)',
    '15+2′ KSV Test (1-1)',
    '23′ Jules Rivers (2-1)',
    '56′ Eigen doelpunt (3-1)',
    '60′ Taylor Moss (4-1)',
    '',
    'Doelpuntenmakers: Taylor Moss 2, Jules Rivers 1',
  ].join('\n'));
});

test('summary in English when the app language is English', () => {
  setLang('en');
  const text = matchSummary(playedMatch('home'), 'FC Example');
  assert.equal(text, [
    '⚽ FC Example 4-1 KSV Test',
    'Final score · home match · Saturday, 17 October 2026',
    '',
    'Goals:',
    '3′ Taylor Moss (1-0)',
    '15+2′ KSV Test (1-1)',
    '23′ Jules Rivers (2-1)',
    '56′ Own goal (3-1)',
    '60′ Taylor Moss (4-1)',
    '',
    'Scorers: Taylor Moss 2, Jules Rivers 1',
  ].join('\n'));
  assert.match(matchSummary(createMatch({ createdAt: CREATED })), /^⚽ Us 0-0 Opponent\nScore so far[\s\S]*No goals\.$/);
});

test('away match lists the opponent first everywhere', () => {
  setLang('nl');
  const text = matchSummary(playedMatch('away'), 'FC Example');
  assert.match(text, /^⚽ KSV Test 1-4 FC Example\n/);
  assert.match(text, /uitwedstrijd/);
  assert.match(text, /3′ Taylor Moss \(0-1\)/);
  assert.doesNotMatch(text, /kwart/);
});

test('card model puts goals in home/away columns with running score', () => {
  setLang('nl');
  const m = summaryModel(playedMatch('away'), 'FC Example');
  assert.equal(m.home.name, 'KSV Test');
  assert.equal(m.away_.name, 'FC Example');
  assert.equal(m.away_.mine, true);
  assert.deepEqual([m.home.score, m.away_.score], [1, 4]);
  assert.deepEqual(m.home.goals.map((g) => g.minute), ['15+2′']);
  assert.deepEqual(m.away_.goals.map((g) => [g.minute, g.kind, g.playerName]), [
    ['3′', 'player', 'Taylor Moss'],
    ['23′', 'player', 'Jules Rivers'],
    ['56′', 'ownGoal', null],
    ['60′', 'player', 'Taylor Moss'],
  ]);
  assert.deepEqual(m.timeline.at(-1), { minute: '60′', team: 'us', kind: 'player', playerName: 'Taylor Moss', home: 1, away: 4 });
  assert.equal(m.status, 'Eindstand');
});

test('opponent initials for the card', () => {
  assert.equal(initials('Oak Brook B'), 'OB');
  assert.equal(initials('KSV Test'), 'KT');
  assert.equal(initials('Everbrook'), 'E');
  assert.equal(initials('K. Oak Brook'), 'OB');
  assert.equal(initials(''), '?');
});

test('result cards use only their saved team identity and place either crest independently', () => {
  const us = new Blob(['our crest'], { type: 'image/png' });
  const them = new Blob(['opponent crest'], { type: 'image/png' });
  const home = summaryModel({ ...playedMatch('home'), teamName: 'Original FC', crests: { us } }, 'Replacement FC');
  assert.equal(home.home.name, 'Original FC');
  assert.equal(home.home.crest, us);
  assert.equal(home.away_.crest, undefined);
  const away = summaryModel({ ...playedMatch('away'), teamName: 'Original FC', crests: { us, them } }, 'Replacement FC');
  assert.equal(away.home.crest, them);
  assert.equal(away.away_.crest, us);
  assert.equal(away.away_.name, 'Original FC');
  assert.equal(summaryModel(playedMatch('home')).home.crest, undefined);
});

test('unfinished match without goals or names', () => {
  setLang('nl');
  let m = createMatch({ createdAt: CREATED });
  m = applyTimerAction(m, { type: 'start' }, 0);
  m = addGoal(m, { team: 'us', kind: 'unknown' }, { quarter: 1, elapsedMs: MIN, at: 1 });
  const text = matchSummary(m);
  assert.match(text, /^⚽ Wij 1-0 Tegenstander\nTussenstand/);
  assert.match(text, /2′ Wij \(doelpuntenmaker onbekend\) \(1-0\)/);
  assert.doesNotMatch(text, /Stand na elk kwart|Doelpuntenmakers/);
  const empty = matchSummary(createMatch({ createdAt: CREATED, opponent: 'X' }), 'Y');
  assert.match(empty, /Geen doelpunten\./);
});
