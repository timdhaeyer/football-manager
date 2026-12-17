// Match summary for the parents (pure), in the app language. One model drives both the WhatsApp
// text and the shareable result card image, so they can never disagree.
import { matchMinute } from './format.js';
import { formatDate, t } from './i18n.js';
import { isAway, score } from './match.js';

const LONG_DATE = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };

export function initials(name) {
  const words = String(name).trim().split(/\s+/).filter((w) => (w.match(/\p{L}/gu) ?? []).length > 1);
  const letters = words.slice(0, 2).map((w) => w.match(/\p{L}/u)[0].toUpperCase());
  return letters.join('') || '?';
}

export function summaryModel(match, teamName = '') {
  const usName = (match.teamName ?? teamName) || t('common.us');
  const themName = match.opponent || t('common.opponent');
  const away = isAway(match);
  const s = score(match);
  const us = { name: usName, score: s.us, mine: true, goals: [], crest: match.crests?.us };
  const them = { name: themName, score: s.them, mine: false, goals: [], crest: match.crests?.them };
  const [home, awaySide] = away ? [them, us] : [us, them];
  const toHomeAway = (u, th) => (away ? { home: th, away: u } : { home: u, away: th });

  const timeline = [];
  let u = 0;
  let th = 0;
  for (const g of match.events) {
    if (g.type !== 'goal') continue;
    if (g.team === 'us') u++;
    else th++;
    const item = {
      minute: matchMinute(match.config, g.quarter, g.elapsedMs),
      team: g.team,
      kind: g.team === 'us' ? g.kind : 'opponent',
      playerName: g.playerName ?? null,
      ...toHomeAway(u, th),
    };
    timeline.push(item);
    (g.team === 'us' ? us : them).goals.push(item);
  }

  const tally = new Map();
  for (const g of match.events) {
    if (g.type === 'goal' && g.team === 'us' && g.kind === 'player') tally.set(g.playerName, (tally.get(g.playerName) ?? 0) + 1);
  }
  const scorers = [...tally].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));

  const finished = match.status === 'finished' || match.timer.phase === 'finished';
  return {
    finished,
    away,
    status: t(finished ? 'sum.final' : 'sum.interim'),
    venue: t(away ? 'sum.awayMatch' : 'sum.homeMatch'),
    date: formatDate(match.createdAt, LONG_DATE),
    home,
    away_: awaySide,
    us,
    them,
    timeline,
    scorers,
  };
}

// Label for a goal line in the text summary.
function textLabel(item, m) {
  if (item.team === 'them') return m.them.name;
  if (item.kind === 'ownGoal') return t('sum.ownGoal');
  if (item.kind === 'unknown') return t('sum.unknownText', { team: m.us.name });
  return item.playerName;
}

export function matchSummary(match, teamName = '') {
  const m = summaryModel(match, teamName);
  const lines = [
    `⚽ ${m.home.name} ${m.home.score}-${m.away_.score} ${m.away_.name}`,
    `${m.status} · ${m.venue} · ${m.date}`,
    '',
  ];
  if (m.timeline.length === 0) {
    lines.push(`${t('sum.noGoals')}.`);
  } else {
    lines.push(t('sum.goals'));
    for (const item of m.timeline) lines.push(`${item.minute} ${textLabel(item, m)} (${item.home}-${item.away})`);
  }
  if (m.scorers.length) {
    lines.push('', t('sum.scorers', { list: m.scorers.map((s) => `${s.name} ${s.count}`).join(', ') }));
  }
  return lines.join('\n');
}
