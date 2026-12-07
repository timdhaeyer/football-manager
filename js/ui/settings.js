// Settings: language, match format, squad import, alert test, debug speed.
import { formatShort, parseMinSec } from '../core/format.js';
import { formatDate, getLang, t } from '../core/i18n.js';
import { sortPlayers } from '../core/squad.js';
import { VERSION } from '../version.js';
import { $, playerLabel, toast, twoStep } from './dom.js';

const CREATED = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };

let app;

export function initSettings(appRef) {
  app = appRef;
  $('set-back').addEventListener('click', () => app.closeSettings());
  $('set-lang-en').addEventListener('click', () => app.setLanguage('en'));
  $('set-lang-nl').addEventListener('click', () => app.setLanguage('nl'));
  $('set-save').addEventListener('click', save);
  $('set-manage-squad').addEventListener('click', () => app.show('squad'));
  $('set-squad-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await importSquad(await file.text());
  });
  $('set-squad-paste').addEventListener('click', () => importSquad($('set-squad-text').value));
  $('set-test-alert').addEventListener('click', () => app.testAlert());
  $('set-debug').addEventListener('change', async (e) => {
    const ok = await app.setDebugSpeed(Number(e.target.value));
    if (!ok) e.target.value = String(app.state.settings.debugSpeed);
    renderSettings();
  });
  twoStep($('set-abandon'), {
    confirmLabel: () => t('set.abandonConfirm'),
    onConfirm: () => app.abandonMatch(),
  });
}

export function renderSettings() {
  const { settings, match, players, team } = app.state;
  const lang = getLang();
  $('set-lang-en').setAttribute('aria-pressed', String(lang === 'en'));
  $('set-lang-nl').setAttribute('aria-pressed', String(lang === 'nl'));

  $('set-quarters').value = settings.quarterCount;
  $('set-qmin').value = Math.round(settings.quarterMs / 60000);
  $('set-reminder').value = settings.reminderAtMs ? formatShort(settings.reminderAtMs) : '0';
  $('set-error').hidden = true;

  const active = sortPlayers(players.filter((p) => p.active));
  $('set-squad-summary').textContent = active.length
    ? `${team?.name ? `${team.name}: ` : ''}${t('set.squadSummary', { n: active.length, list: active.map(playerLabel).join(', ') })}`
    : t('set.noSquad');

  const live = match?.status === 'live';
  $('set-match-info').textContent = match
    ? t('set.matchInfo', {
      state: t(live ? 'set.matchLive' : 'set.matchFinished'),
      venue: t(match.venue === 'away' ? 'set.matchAway' : 'set.matchHome'),
      vs: match.opponent ? t('set.matchVs', { opponent: match.opponent }) : '',
      when: formatDate(match.createdAt, CREATED),
    })
    : t('set.noMatch');
  $('set-abandon').disabled = !match;
  $('set-manage-squad').hidden = Boolean(match);

  const debug = $('set-debug');
  for (const option of debug.options) {
    if (option.value !== '1') option.textContent = t('set.debugFaster', { n: option.value });
  }
  debug.value = String(settings.debugSpeed);
  debug.disabled = live;
  $('set-version').textContent = t('set.version', { version: VERSION });
}

async function importSquad(text) {
  const err = $('set-squad-error');
  err.hidden = true;
  try {
    const { players } = await app.importSquadText(text);
    $('set-squad-text').value = '';
    toast(t('toast.imported', { n: players.length }));
    renderSettings();
  } catch (e) {
    err.textContent = e.message;
    err.hidden = false;
  }
}

async function save() {
  const err = $('set-error');
  const quarterCount = Number($('set-quarters').value);
  const qMin = Number($('set-qmin').value);
  const reminderAtMs = parseMinSec($('set-reminder').value);
  const problems = [];
  if (!Number.isInteger(quarterCount) || quarterCount < 1 || quarterCount > 8) problems.push(t('set.errQuarters'));
  if (!Number.isInteger(qMin) || qMin < 1 || qMin > 60) problems.push(t('set.errQmin'));
  if (reminderAtMs == null) problems.push(t('set.errReminderFormat'));
  else if (reminderAtMs !== 0 && reminderAtMs >= qMin * 60000) problems.push(t('set.errReminderBefore'));
  if (problems.length) {
    err.textContent = problems.join('\n');
    err.hidden = false;
    return;
  }
  err.hidden = true;
  await app.saveSettings({ quarterCount, quarterMs: qMin * 60000, reminderAtMs });
  toast(t('toast.settingsSaved'));
}
