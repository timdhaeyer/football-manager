const ENDPOINT = 'https://www.voetbalvlaanderen.be/graphql';
const CREST_HOST = 'belgianfootball.s3.eu-central-1.amazonaws.com';
const TEAM_QUERY = `query GetTeam ($teamId: ID!, $language: Language!) {
  team(teamId: $teamId, language: $language) { id name clubName logo }
}`;
const CALENDAR_QUERY = `query GetTeamCalendar ($teamId: ID!, $language: Language!) {
  teamCalendar(teamId: $teamId, language: $language) {
    id startTime state
    homeTeam { id name logo }
    awayTeam { id name logo }
    outcome { status }
  }
}`;
const brussels = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

export class VoetbalVlaanderenError extends Error {
  constructor(key, options) {
    super(key, options);
    this.key = key;
  }
}

export function parseTeamId(input) {
  const value = input.trim();
  if (/^[1-9]\d*$/.test(value)) return value;
  let url;
  try { url = new URL(value); }
  catch { throw new VoetbalVlaanderenError('vv.invalidTeam'); }
  const id = url.pathname.match(/^\/(?:(?:nl|fr|en)\/)?club\/\d+\/(?:ploeg|equipe|team)\/([1-9]\d*)(?:\/[\w-]+)?\/?$/)?.[1];
  if (id && ['https:', 'http:'].includes(url.protocol) && !url.port && !url.username && !url.password
    && ['www.voetbalvlaanderen.be', 'voetbalvlaanderen.be'].includes(url.hostname)) return id;
  throw new VoetbalVlaanderenError('vv.invalidTeam');
}

function wallTimeAt(ms) {
  const p = Object.fromEntries(brussels.formatToParts(ms).map(({ type, value }) => [type, value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}

export function parseBrusselsKickoff(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value)) return null;
  const wall = Date.parse(`${value}Z`);
  if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0, 19) !== value) return null;
  // Sample both sides of any DST change, then require exactly one matching instant.
  const day = 86_400_000;
  const offsets = new Set([wall - day, wall + day].map((ms) => Date.parse(`${wallTimeAt(ms)}Z`) - ms).filter(Number.isFinite));
  const candidates = [...offsets].map((offset) => wall - offset).filter((ms) => wallTimeAt(ms) === value);
  return candidates.length === 1 ? candidates[0] : null;
}

async function query(source, teamId) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: source, variables: { teamId, language: 'nl' } }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    if (!payload?.data || payload.errors?.length) throw new Error('Invalid GraphQL response');
    return payload.data;
  } catch (cause) {
    throw new VoetbalVlaanderenError('vv.unavailable', { cause });
  } finally {
    clearTimeout(timeout);
  }
}

export async function resolveTeam(input) {
  const id = parseTeamId(input);
  const { team } = await query(TEAM_QUERY, id);
  if (team === null) throw new VoetbalVlaanderenError('vv.teamNotFound');
  if (team?.id !== id || typeof team.name !== 'string' || !team.name.trim()
    || typeof team.clubName !== 'string' || !team.clubName.trim()) {
    throw new VoetbalVlaanderenError('vv.unavailable');
  }
  const logo = crestUrl(team.logo);
  return { id, name: team.name.trim(), club: team.clubName.trim(), ...(logo ? { logo } : {}) };
}

// Crest URLs come from an external API; allow only its verified public image host.
export function crestUrl(value) {
  if (typeof value !== 'string') return null;
  let url;
  try { url = new URL(value); } catch { return null; }
  return url.protocol === 'https:' && url.hostname === CREST_HOST && !url.port && !url.username && !url.password
    ? url.href
    : null;
}

export function normalizeCalendar(rows, teamId, now) {
  if (!Array.isArray(rows)) throw new VoetbalVlaanderenError('vv.unavailable');
  const fixtures = new Map();
  const ids = new Set();
  for (const match of rows) {
    const id = match?.id;
    if (typeof id !== 'string' || !id.trim()) continue;
    if (ids.has(id)) {
      fixtures.delete(id);
      continue;
    }
    ids.add(id);
    if (match.state !== 'planned' || match.outcome?.status !== 'planned') continue;
    const home = match.homeTeam?.id === teamId;
    const away = match.awayTeam?.id === teamId;
    if (home === away) continue;
    const otherTeam = home ? match.awayTeam : match.homeTeam;
    const opponent = typeof otherTeam?.name === 'string' ? otherTeam.name.trim() : '';
    const kickoffAt = parseBrusselsKickoff(match.startTime);
    if (typeof otherTeam?.id !== 'string' || !otherTeam.id.trim() || !opponent || kickoffAt === null || kickoffAt <= now) continue;
    const themLogo = crestUrl(otherTeam.logo);
    fixtures.set(id, {
      voetbalVlaanderenId: id,
      sourceTeams: { us: teamId, them: otherTeam.id, ...(themLogo ? { themLogo } : {}) },
      opponent, venue: home ? 'home' : 'away', kickoffAt,
    });
  }
  return [...fixtures.values()];
}

export async function fetchTeamCalendar(teamId) {
  const { teamCalendar } = await query(CALENDAR_QUERY, teamId);
  const fixtures = normalizeCalendar(teamCalendar, teamId, Date.now());
  return { fixtures, teamLogo: teamCalendarCrest(teamCalendar, teamId) };
}

// The confirmed team's own crest, as listed on its calendar (lets teams confirmed earlier get a crest on import).
export function teamCalendarCrest(rows, teamId) {
  for (const match of Array.isArray(rows) ? rows : []) {
    const own = match?.homeTeam?.id === teamId ? match.homeTeam : match?.awayTeam?.id === teamId ? match.awayTeam : null;
    const logo = crestUrl(own?.logo);
    if (logo) return logo;
  }
  return null;
}
