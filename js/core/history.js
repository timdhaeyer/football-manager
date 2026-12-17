// Match history list (pure): finished matches only, newest first.
import { isAway, score } from './match.js';
import { formatDate, t } from './i18n.js';

const DATE = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };

export function historyRows(matches) {
  return matches
    .filter((m) => m.status === 'finished')
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((m) => {
      const { us, them } = score(m);
      return {
        id: m.id,
        createdAt: m.createdAt,
        date: formatDate(m.createdAt, DATE),
        opponent: m.opponent || t('common.opponent'),
        opponentLogo: m.sourceTeams?.themLogo ?? null,
        venue: isAway(m) ? 'away' : 'home',
        us,
        them,
        result: us > them ? 'W' : us < them ? 'L' : 'D',
        debug: Boolean(m.debug),
      };
    });
}
