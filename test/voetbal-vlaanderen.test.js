import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  crestUrl, fetchTeamCalendar, teamCalendarCrest, normalizeCalendar, parseBrusselsKickoff, parseTeamId, resolveTeam,
} from '../js/platform/voetbal-vlaanderen.js';

test('accepts team IDs and official localized team links, not club links or lookalike domains', () => {
  assert.equal(parseTeamId(' 900000001 '), '900000001');
  assert.equal(parseTeamId('https://www.voetbalvlaanderen.be/nl/club/900000002/ploeg/900000001/kalender?tab=list'), '900000001');
  assert.equal(parseTeamId('https://voetbalvlaanderen.be/fr/club/900000002/equipe/900000001/apercu'), '900000001');
  assert.equal(parseTeamId('https://www.voetbalvlaanderen.be/en/club/900000002/team/900000001/calendar'), '900000001');
  for (const input of ['123x', 'https://www.voetbalvlaanderen.be/nl/club/900000002', 'https://voetbalvlaanderen.be.test/nl/club/900000002/ploeg/900000001']) {
    assert.throws(() => parseTeamId(input), { key: 'vv.invalidTeam' });
  }
});

test('converts Brussels summer and winter kick-offs and rejects DST gaps and overlaps', () => {
  assert.equal(parseBrusselsKickoff('2027-01-09T09:30:00'), Date.parse('2027-01-09T08:30:00Z'));
  assert.equal(parseBrusselsKickoff('2027-04-03T10:30:00'), Date.parse('2027-04-03T08:30:00Z'));
  for (const value of ['2027-03-28T02:30:00', '2027-10-31T02:30:00', '2027-02-29T10:00:00', '2027-01-09T09:30:00Z']) {
    assert.equal(parseBrusselsKickoff(value), null);
  }
});

const us = { id: '900000001', name: 'Test team' };
const them = { id: '2', name: ' Visitors ' };
const match = (id, patch = {}) => ({
  id, homeTeam: us, awayTeam: them, startTime: '2027-01-09T09:30:00',
  state: 'planned', outcome: { status: 'planned' }, ...patch,
});

test('only normalizes future planned matches with a unique ID and a clear opponent', () => {
  const rows = [
    match('home'), match('away', { homeTeam: them, awayTeam: us }),
    match('past', { startTime: '2027-01-08T09:30:00' }), match('other', { homeTeam: them }),
    match('self', { awayTeam: us }), match('tbd', { awayTeam: { name: 'TBD' } }),
    match('cancelled', { outcome: { status: 'cancelled' } }), match('unknown', { state: null }),
    match('duplicate'), match('duplicate', { startTime: '2027-01-10T09:30:00' }),
  ];
  assert.deepEqual(normalizeCalendar(rows, us.id, Date.parse('2027-01-08T08:30:00Z')), [
    { voetbalVlaanderenId: 'home', sourceTeams: { us: us.id, them: them.id }, opponent: 'Visitors', venue: 'home', kickoffAt: Date.parse('2027-01-09T08:30:00Z') },
    { voetbalVlaanderenId: 'away', sourceTeams: { us: us.id, them: them.id }, opponent: 'Visitors', venue: 'away', kickoffAt: Date.parse('2027-01-09T08:30:00Z') },
  ]);
});

test('uses the official query endpoint, resolves teams without fixtures, and reports API failures', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async (_url, request) => {
    const { query } = JSON.parse(request.body);
    if (query.includes('GetTeamCalendar')) return Response.json({ data: { teamCalendar: [] }, errors: [{ message: 'partial' }] });
    return Response.json({ data: { team: { id: us.id, name: 'U11 A', clubName: 'Test FC', logo: 'https://img.example.test/crest.jpg' } } });
  });
  assert.deepEqual(await resolveTeam(us.id), { id: us.id, name: 'U11 A', club: 'Test FC', logo: 'https://img.example.test/crest.jpg' });
  await assert.rejects(fetchTeamCalendar(us.id), { key: 'vv.unavailable' });
  for (const { arguments: [url, options] } of fetch.mock.calls) {
    assert.equal(url, 'https://www.voetbalvlaanderen.be/graphql');
    assert.equal(options.method, 'POST');
    assert.equal(options.credentials, 'omit');
    assert.deepEqual(JSON.parse(options.body).variables, { teamId: us.id, language: 'nl' });
  }
});

test('keeps only plain https crest links', () => {
  assert.equal(crestUrl('https://img.example.test/a.jpg'), 'https://img.example.test/a.jpg');
  for (const value of [null, '', 'http://img.example.test/a.jpg', 'javascript:alert(1)', 'https://u:p@img.example.test/a.jpg', 'not a url']) {
    assert.equal(crestUrl(value), null);
  }
});
test('keeps the opponent crest link from the calendar, without downloading it', () => {
  const rows = [match('m', { awayTeam: { ...them, logo: 'https://img.example.test/rovers.jpg' } }), match('n', { awayTeam: { ...them, logo: 'http://img.example.test/x.jpg' } })];
  const [withLogo, insecure] = normalizeCalendar(rows, us.id, Date.parse('2027-01-08T08:30:00Z'));
  assert.deepEqual(withLogo.sourceTeams, { us: us.id, them: '2', themLogo: 'https://img.example.test/rovers.jpg' });
  assert.deepEqual(insecure.sourceTeams, { us: us.id, them: '2' });
});

test('finds the confirmed team\'s own crest on its calendar, home or away', () => {
  const ours = { ...us, logo: 'https://img.example.test/us.jpg' };
  assert.equal(teamCalendarCrest([match('a', { awayTeam: { ...them, logo: 'https://img.example.test/them.jpg' } }), match('b', { homeTeam: them, awayTeam: ours })], us.id), 'https://img.example.test/us.jpg');
  assert.equal(teamCalendarCrest([match('a')], us.id), null);
  assert.equal(teamCalendarCrest(null, us.id), null);
});