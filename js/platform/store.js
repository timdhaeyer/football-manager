// IndexedDB persistence. Stores: players, matches, fixtures (keyPath id), meta (key → value).
import { openDB } from '../vendor/idb.js';
import { canStart, reconcileImportedFixtures } from '../core/fixture.js';
import { teamCrestKey } from './crest.js';
import { crestUrl } from './voetbal-vlaanderen.js';

const DB_NAME = 'football-manager';
const DB_VERSION = 2;

let dbPromise;

function db() {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(d, oldVersion) {
      if (oldVersion < 1) {
        d.createObjectStore('players', { keyPath: 'id' });
        const matches = d.createObjectStore('matches', { keyPath: 'id' });
        matches.createIndex('createdAt', 'createdAt');
        matches.createIndex('status', 'status');
        d.createObjectStore('meta');
      }
      if (oldVersion < 2) {
        d.createObjectStore('fixtures', { keyPath: 'id' }).createIndex('kickoffAt', 'kickoffAt');
      }
    },
  });
  return dbPromise;
}

export async function getMeta(key, fallback = undefined) {
  const v = await (await db()).get('meta', key);
  return v === undefined ? fallback : v;
}

export async function setMeta(key, value) {
  await (await db()).put('meta', value, key);
}

export async function getPlayers() {
  return (await db()).getAll('players');
}

// Replaces the squad: imported players become active, players missing from the
// import are kept but marked inactive (their ids may be referenced by match history).
export async function importSquad({ team, players }) {
  const d = await db();
  const tx = d.transaction(['players', 'meta'], 'readwrite');
  const store = tx.objectStore('players');
  const incoming = new Set(players.map((p) => p.id));
  for (const existing of await store.getAll()) {
    if (!incoming.has(existing.id) && existing.active) await store.put({ ...existing, active: false });
  }
  for (const p of players) await store.put({ ...p, active: true });
  if (team) await tx.objectStore('meta').put({ name: team }, 'team');
  await tx.done;
}

export async function savePlayer(player) {
  await (await db()).put('players', player);
}

export async function saveTeam(name) {
  await (await db()).put('meta', { name }, 'team');
}

// Teams confirmed before crests were stored get their crest link from the calendar on import.
// Only the logo changes, and only if the same team is still confirmed. Returns the current record.
export async function updateConfirmedTeamLogo(teamId, logo) {
  return write(['meta'], async (tx) => {
    const team = await tx.store.get('voetbalVlaanderenTeam');
    if (team?.id !== teamId) return null;
    if (team.logo === logo) return team;
    const updated = { ...team, logo };
    await tx.store.put(updated, 'voetbalVlaanderenTeam');
    return updated;
  });
}

// Confirming a Voetbal Vlaanderen team also names the local squad; both writes commit or neither does.
export async function saveVoetbalVlaanderenTeam(team) {
  await write(['meta'], async (tx) => {
    if (!team) return tx.store.delete('voetbalVlaanderenTeam');
    const confirmed = tx.store.put(team, 'voetbalVlaanderenTeam');
    confirmed.catch(() => {}); // Rejected when the transaction aborts; write() reports that failure.
    await tx.store.put({ name: `${team.club} ${team.name}` }, 'team');
    await confirmed;
  });
}

export async function listMatches() {
  return (await db()).getAllFromIndex('matches', 'createdAt');
}

export async function getMatch(id) {
  return (await db()).get('matches', id);
}

export async function saveMatch(match) {
  await (await db()).put('matches', match);
}

export async function deleteMatch(id) {
  await (await db()).delete('matches', id);
}

export async function getFixtures() {
  return (await db()).getAll('fixtures');
}

export async function saveFixture(fixture, previous) {
  if (!fixture.voetbalVlaanderenId) {
    await (await db()).put('fixtures', fixture);
    return fixture;
  }
  return write(['fixtures'], async (tx) => {
    const current = await tx.store.get(fixture.id);
    if (!current) throw new Error('Imported fixture no longer exists');
    const saved = { ...current, ...fixture };
    // Keep source updates received while the editor was open unless the user changed that field.
    for (const field of ['opponent', 'venue', 'kickoffAt']) {
      if (fixture[field] === previous[field]) saved[field] = current[field];
    }
    await tx.store.put(saved);
    return saved;
  });
}

const removedKey = (id) => `vvRemoved:${id}`;

async function write(stores, operation) {
  const tx = (await db()).transaction(stores, 'readwrite');
  const work = operation(tx).catch((error) => {
    try { tx.abort(); }
    catch (e) { if (e.name !== 'InvalidStateError') throw e; }
    throw error;
  });
  const [result] = await Promise.all([work, tx.done]);
  return result;
}

export async function importFixtures(teamId, incoming) {
  return write(['fixtures', 'meta'], async (tx) => {
    const fixtures = tx.objectStore('fixtures');
    const meta = tx.objectStore('meta');
    const team = await meta.get('voetbalVlaanderenTeam');
    if (team?.id !== teamId) throw new Error('The confirmed team changed during import');
    const existing = await fixtures.getAll();
    const removed = new Set((await Promise.all(incoming.map(async ({ voetbalVlaanderenId }) =>
      await meta.get(removedKey(voetbalVlaanderenId)) ? voetbalVlaanderenId : null,
    ))).filter(Boolean));
    const { writes, added, updated } = reconcileImportedFixtures(existing, incoming, removed, Date.now());
    await Promise.all(writes.map((fixture) => fixtures.put(fixture)));
    return { fixtures: await fixtures.getAll(), added, updated };
  });
}

async function removeFixture(tx, fixture) {
  if (fixture.voetbalVlaanderenId) {
    await tx.objectStore('meta').put(true, removedKey(fixture.voetbalVlaanderenId));
  }
  await tx.objectStore('fixtures').delete(fixture.id);
}

export async function deleteFixture(id) {
  await write(['fixtures', 'meta'], async (tx) => {
    const fixture = await tx.objectStore('fixtures').get(id);
    if (fixture) await removeFixture(tx, fixture);
  });
}

export async function startMatch(match, selection, fixtureId, { team, confirmedTeam, manualOpponentCrest, opponentTeamId }) {
  return write(['matches', 'fixtures', 'meta'], async (tx) => {
    const meta = tx.objectStore('meta');
    let fixture;
    if (fixtureId) {
      fixture = await tx.objectStore('fixtures').get(fixtureId);
      if (!fixture || (fixture.voetbalVlaanderenId && !canStart(fixture, Date.now()))) return false;
      Object.assign(match, { fixtureId, kickoffAt: fixture.kickoffAt });
      await removeFixture(tx, fixture);
    }
    const source = fixture?.sourceTeams;
    const imported = Boolean(fixture?.voetbalVlaanderenId);
    const ownKey = imported ? (source?.us ? `vv:${source.us}` : null) : teamCrestKey(team, confirmedTeam);
    const sameOpponent = source?.them && opponentTeamId === source.them;
    const [own, opponent] = await Promise.all([
      ownKey ? meta.get(`crest:${ownKey}`) : null,
      sameOpponent ? meta.get(`opponentCrest:vv:${source.them}`) : manualOpponentCrest,
    ]);
    match.teamName = imported
      ? (source?.us && source.us === confirmedTeam?.id ? team?.name || `${confirmedTeam.club} ${confirmedTeam.name}` : '')
      : team?.name || (confirmedTeam ? `${confirmedTeam.club} ${confirmedTeam.name}` : '');
    if (source) match.sourceTeams = sameOpponent ? source : { us: source.us };
    const ownSource = confirmedTeam?.logo && (imported ? source?.us === confirmedTeam.id : true);
    const crestUrls = {
      us: ownSource ? crestUrl(confirmedTeam.logo) : null,
      them: sameOpponent ? crestUrl(source.themLogo) : null,
    };
    if (crestUrls.us || crestUrls.them) match.crestUrls = crestUrls;
    if (own || opponent) match.crests = { us: own ?? null, them: opponent ?? null };
    await Promise.all([
      tx.objectStore('matches').add(match),
      meta.put(match.id, 'activeMatchId'),
      meta.put(selection, 'lastSelection'),
    ]);
    return true;
  });
}

export class LiveMatchError extends Error {}

// Meta records that survive a new-season reset: app preferences and the debug log.
const SEASON_KEPT_META = ['settings', 'log'];

// New season: deletes history, fixtures (and import tombstones), the confirmed team, team name, crests,
// last selection and the active-match pointer in one transaction. Players are only cleared on request.
// Preferences are kept, except that debug time speed goes back to normal.
export async function resetSeason({ keepPlayers }) {
  await write(['players', 'matches', 'fixtures', 'meta'], async (tx) => {
    const meta = tx.objectStore('meta');
    const activeId = await meta.get('activeMatchId');
    const active = activeId ? await tx.objectStore('matches').get(activeId) : null;
    if (active?.status === 'live') throw new LiveMatchError('A match is in progress');
    const settings = await meta.get('settings');
    const keys = (await meta.getAllKeys()).filter((key) => !SEASON_KEPT_META.includes(key));
    await Promise.all([
      tx.objectStore('matches').clear(),
      tx.objectStore('fixtures').clear(),
      keepPlayers ? null : tx.objectStore('players').clear(),
      ...keys.map((key) => meta.delete(key)),
      settings ? meta.put({ ...settings, debugSpeed: 1, debugEpochWall: null }, 'settings') : null,
      // Cleared only once the cached crest images are confirmed deleted (see app.js finishCrestCleanup).
      meta.put(true, CREST_CLEANUP_PENDING),
    ]);
  });
}

export const CREST_CLEANUP_PENDING = 'crestCleanupPending';

export async function requestPersistence() {
  if (!navigator.storage?.persist) return 'unsupported';
  try {
    if (await navigator.storage.persisted()) return 'granted';
    return (await navigator.storage.persist()) ? 'granted' : 'denied';
  } catch {
    return 'error';
  }
}
