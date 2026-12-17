// Live match screen: clock, score, goals, controls. Rendering only reads derived state.
import { PHASE } from '../core/timer.js';
import { formatMs, formatShort, periodText } from '../core/format.js';
import { goalList, isAway, lastGoal, scoreboard } from '../core/match.js';
import { t } from '../core/i18n.js';
import { wakeLockStatus } from '../platform/wakelock.js';
import { $, el, twoStep } from './dom.js';

let app;
let endButton;
let renderedEvents = null;

export function initLive(appRef) {
  app = appRef;
  $('btn-main').addEventListener('click', () => app.mainAction());
  $('btn-goal').addEventListener('click', () => app.openGoal());
  $('btn-opp-goal').addEventListener('click', () => app.recordGoal({ team: 'them' }, app.captureTime()));
  $('btn-undo').addEventListener('click', () => app.undoGoal());
  endButton = twoStep($('btn-end'), {
    confirmLabel: () => t('live.tapAgain'),
    onConfirm: () => app.timerAction('endQuarter'),
  });
}

const MAIN_LABEL = {
  [PHASE.IDLE]: (config) => periodText('live.start', config, 1),
  [PHASE.RUNNING]: () => t('live.pause'),
  [PHASE.PAUSED]: () => t('live.resume'),
  [PHASE.BREAK]: (config, q) => periodText('live.start', config, q + 1),
  [PHASE.FINISHED]: () => t('live.newMatch'),
};

function setText(id, text) {
  const node = $(id);
  if (node.textContent !== text) node.textContent = text;
}

function badge(text, cls = '') {
  return el('span', { class: `badge ${cls}`.trim(), textContent: text });
}

export function renderLive(d) {
  const { match, team } = app.state;
  if (!match) return;
  const { config, timer } = match;
  const q = Math.max(1, timer.quarter);
  const inPlay = d.phase === PHASE.RUNNING || d.phase === PHASE.PAUSED;

  setText('live-quarter', periodText('live.period', config, q));

  // Clock: capped at the period length, overtime shown separately as "+m:ss".
  const clock = $('live-clock');
  setText('live-clock', formatMs(Math.min(d.elapsedMs, config.quarterMs)));
  clock.classList.toggle('paused', d.phase !== PHASE.RUNNING);
  clock.classList.toggle('overtime-on', d.isOvertime);
  const ot = $('live-overtime');
  ot.hidden = !(d.overtimeMs > 0 && d.phase !== PHASE.IDLE);
  if (!ot.hidden) setText('live-overtime', t('live.overtime', { time: formatShort(d.overtimeMs) }));

  const status = $('live-status');
  let statusText = '';
  if (d.phase === PHASE.IDLE) statusText = t('live.ready', { n: config.quarterCount, length: formatMs(config.quarterMs) });
  else if (d.phase === PHASE.PAUSED) statusText = t('live.paused');
  else if (d.phase === PHASE.BREAK) statusText = periodText('live.break', config, q, { time: formatMs(timer.quarterDurationsMs.at(-1) ?? 0) });
  else if (d.phase === PHASE.FINISHED) statusText = t('live.fullTime');
  else if (d.isOvertime) statusText = periodText('live.whistle', config, q);
  setText('live-status', statusText);
  status.classList.toggle('paused', d.phase === PHASE.PAUSED);

  // Badges
  const badges = [badge(t(isAway(match) ? 'common.awayBadge' : 'common.homeBadge'))];
  if (match.debug) badges.push(badge(t('live.badgeDebug', { speed: match.debug.speed }), 'debug'));
  if (inPlay && d.reminderEnabled) {
    const time = formatShort(config.reminderAtMs);
    badges.push(timer.reminderFired
      ? badge(t('live.badgeSubDone', { time }), 'ok')
      : badge(t('live.badgeSubAt', { time })));
  }
  if (d.phase === PHASE.FINISHED) badges.push(badge(t('live.badgeFullTime'), 'ok'));
  const wl = wakeLockStatus();
  if (match.status === 'live' && wl !== 'on' && wl !== 'off') badges.push(badge(t('live.badgeSleep'), 'bad'));
  const badgeKey = badges.map((b) => b.className + b.textContent).join('|');
  const box = $('live-badges');
  if (box.dataset.key !== badgeKey) {
    box.dataset.key = badgeKey;
    box.replaceChildren(...badges);
  }

  // Controls
  const main = $('btn-main');
  setText('btn-main', MAIN_LABEL[d.phase](config, q));
  main.classList.toggle('pause', d.phase === PHASE.RUNNING);
  const end = $('btn-end');
  const finished = d.phase === PHASE.FINISHED;
  end.hidden = finished;
  $('btn-share').hidden = !finished;
  end.classList.toggle('btn-end-hidden', !inPlay);
  end.disabled = !inPlay;
  if (!endButton.isArmed()) setText('btn-end', d.isLastQuarter ? t('live.endMatch') : periodText('live.end', config, q));
  const canGoal = d.phase !== PHASE.IDLE;
  $('btn-goal').disabled = !canGoal;
  $('btn-opp-goal').disabled = !canGoal;
  $('btn-undo').disabled = !lastGoal(match);

  // Score + goal list only when the events changed.
  if (renderedEvents !== match.events) {
    renderedEvents = match.events;
    const [left, right] = scoreboard(match, match.teamName ?? team?.name);
    setText('score-left', String(left.goals));
    setText('score-right', String(right.goals));
    setText('score-left-name', left.name);
    setText('score-right-name', right.name);
    $('score-left-side').classList.toggle('mine', left.side === 'us');
    $('score-right-side').classList.toggle('mine', right.side === 'us');
    const goals = goalList(match).reverse();
    $('goal-list').replaceChildren(
      ...goals.map((g) =>
        el('li', { class: g.team === 'them' ? 'them' : '' },
          el('span', { class: 'min', textContent: g.minute }),
          el('span', { class: 'who', textContent: g.team === 'them' ? `${match.opponent || t('common.opponent')}` : `⚽ ${g.label}` }),
          el('span', { class: 'at', textContent: g.clock }),
        ),
      ),
    );
  }
}

export function invalidateLive() {
  renderedEvents = null;
}
