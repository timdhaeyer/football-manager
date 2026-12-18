// Settings: language, match format, squad import, alert test, debug speed.
import { ACCENT_ROLES } from '../core/accents.js';
import { formatShort, parseMinSec } from '../core/format.js';
import { formatDate, getLang, t } from '../core/i18n.js';
import { sortPlayers } from '../core/squad.js';
import { log } from '../platform/log.js';
import { LiveMatchError } from '../platform/store.js';
import { prepareCrest, teamCrestKey } from '../platform/crest.js';
import { crestUrl, resolveTeam, VoetbalVlaanderenError } from '../platform/voetbal-vlaanderen.js';
import { VERSION } from '../version.js';
import { $, confirmDialog, playerLabel, toast, twoStep } from './dom.js';

const CREATED = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };

let app;
let candidate = null;
let teamBusy = false;
let teamStatus = null;
let crestBusy = false;
let crestError = null;
let accentSave = null;

export function initSettings(appRef) {
  app = appRef;
  $('set-back').addEventListener('click', () => app.closeSettings());
  $('set-lang-en').addEventListener('click', () => app.setLanguage('en'));
  $('set-lang-nl').addEventListener('click', () => app.setLanguage('nl'));
  $('set-appearance').addEventListener('change', async (event) => {
    const select = event.target;
    select.disabled = true;
    try {
      await app.setAppearance(select.value);
    } finally {
      select.disabled = false;
      select.value = app.state.settings.appearance;
    }
  });
  for (const role of ACCENT_ROLES) {
    const picker = $(`set-color-${role}`);
    const enabled = $(`set-use-${role}`);
    enabled.addEventListener('change', () => {
      picker.disabled = !enabled.checked;
      if (picker.disabled) picker.value = picker.defaultValue;
      saveAccents();
    });
    picker.addEventListener('change', saveAccents);
  }
  $('set-accents-reset').addEventListener('click', () => {
    const focused = document.activeElement === $('set-accents-reset');
    renderAccents({});
    if (focused) $('set-use-primary').focus();
    saveAccents();
  });
  $('set-save').addEventListener('click', save);
  $('set-manage-squad').addEventListener('click', () => app.show('squad'));
  $('set-squad-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await importSquad(await file.text());
  });
  $('set-squad-paste').addEventListener('click', () => importSquad($('set-squad-text').value));
  $('vv-team-form').addEventListener('submit', lookupTeam);
  $('vv-team-input').addEventListener('input', () => {
    candidate = teamStatus = null;
    renderTeamLookup();
  });
  $('vv-confirm').addEventListener('click', confirmTeam);
  $('vv-disconnect').addEventListener('click', () => saveConfirmedTeam(null));
  $('set-crest-file').addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) changeCrest(file);
  });
  $('set-crest-remove').addEventListener('click', () => changeCrest(null));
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
  for (const input of document.querySelectorAll('input[name="season-players"]')) {
    input.addEventListener('change', () => {
      seasonStatus = null;
      renderSeasonReset();
    });
  }
  $('set-season-reset').addEventListener('click', resetSeason);
}

export function renderSettings() {
  const { settings, match, players, team } = app.state;
  const lang = getLang();
  $('set-lang-en').setAttribute('aria-pressed', String(lang === 'en'));
  $('set-lang-nl').setAttribute('aria-pressed', String(lang === 'nl'));
  $('set-appearance').value = settings.appearance;
  if (!accentSave) renderAccents(settings.accents);

  $('set-quarters').value = settings.quarterCount;
  $('set-qmin').value = Math.round(settings.quarterMs / 60000);
  $('set-reminder').value = settings.reminderAtMs ? formatShort(settings.reminderAtMs) : '0';
  $('set-error').hidden = true;

  const active = sortPlayers(players.filter((p) => p.active));
  $('set-squad-summary').textContent = active.length
    ? `${team?.name ? `${team.name}: ` : ''}${t('set.squadSummary', { n: active.length, list: active.map(playerLabel).join(', ') })}`
    : t('set.noSquad');
  renderTeamLookup();
  renderCrest();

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
  renderSeasonReset();
  $('set-version').textContent = t('set.version', { version: VERSION });
}

function renderAccents(accents) {
  for (const role of ACCENT_ROLES) {
    const color = accents[role];
    $(`set-use-${role}`).checked = Boolean(color);
    const picker = $(`set-color-${role}`);
    picker.value = color ?? picker.defaultValue;
    picker.disabled = !color;
  }
  $('set-accents-reset').disabled = Object.keys(accents).length === 0;
}

async function saveAccents() {
  const accents = {};
  for (const role of ACCENT_ROLES) {
    if ($(`set-use-${role}`).checked) accents[role] = $(`set-color-${role}`).value;
  }
  $('set-accents-reset').disabled = Object.keys(accents).length === 0;
  // iOS can emit change while its picker is open. Leave the control alone during saves.
  const saving = (accentSave ?? Promise.resolve()).then(() => app.setAccents(accents));
  accentSave = saving;
  const saved = await saving;
  if (accentSave !== saving) return;
  accentSave = null;
  if (!saved) renderAccents(app.state.settings.accents);
}

let resettingSeason = false;
let seasonStatus = null;

function seasonPlayersChoice() {
  return document.querySelector('input[name="season-players"]:checked')?.value ?? null;
}

// The squad question has no default: the user picks keep or clear before the reset button unlocks.
function renderSeasonReset() {
  const live = app.state.match?.status === 'live';
  for (const input of document.querySelectorAll('input[name="season-players"]')) input.disabled = live || resettingSeason;
  $('set-season-reset').disabled = live || resettingSeason || !seasonPlayersChoice();
  const status = $('set-season-status');
  const key = live ? 'season.liveMatch' : seasonStatus?.key;
  status.hidden = !key;
  status.className = seasonStatus?.error && !live ? 'error' : 'muted';
  status.textContent = key ? t(key) : '';
}

async function resetSeason() {
  const choice = seasonPlayersChoice();
  if (!choice || resettingSeason) return;
  const keepPlayers = choice === 'keep';
  const ok = await confirmDialog({
    title: t('season.confirmTitle'),
    message: t(keepPlayers ? 'season.confirmKeep' : 'season.confirmClear'),
    ok: t('season.confirmOk'),
  });
  if (!ok) return;
  resettingSeason = true;
  seasonStatus = null;
  renderSeasonReset();
  try {
    await app.resetSeason({ keepPlayers });
  } catch (e) {
    log('season reset failed', e.message);
    seasonStatus = { key: e instanceof LiveMatchError ? 'season.liveMatch' : 'season.failed', error: true };
    resettingSeason = false;
    renderSeasonReset();
  }
}

function renderTeamLookup() {
  const team = app.state.voetbalVlaanderenTeam;
  $('vv-team').hidden = !team;
  $('vv-team').textContent = team ? t('vv.connected', team) : '';
  const logo = $('vv-team-logo');
  const teamLogo = crestUrl(team?.logo);
  if (logo.getAttribute('src') !== teamLogo) {
    if (teamLogo) logo.src = teamLogo;
    else logo.removeAttribute('src');
  }
  logo.hidden = !teamLogo;
  logo.onerror = () => { logo.hidden = true; };
  $('vv-team-input').disabled = teamBusy;
  $('vv-lookup').disabled = teamBusy;
  $('vv-confirm').disabled = teamBusy;
  $('vv-confirm').hidden = !candidate;
  $('vv-disconnect').hidden = !team;
  $('vv-disconnect').disabled = teamBusy;
  const status = $('vv-team-status');
  status.hidden = !teamStatus && !candidate;
  status.className = teamStatus?.error ? 'error' : 'muted';
  status.textContent = teamStatus ? t(teamStatus.key) : candidate ? t('vv.found', candidate) : '';
}

async function lookupTeam(event) {
  event.preventDefault();
  if (teamBusy) return;
  candidate = null;
  teamBusy = true;
  teamStatus = { key: 'vv.looking' };
  renderTeamLookup();
  try {
    candidate = await resolveTeam($('vv-team-input').value);
    teamStatus = null;
  } catch (e) {
    log('team lookup failed', e.cause?.message ?? e.message);
    teamStatus = { key: e instanceof VoetbalVlaanderenError ? e.key : 'vv.unavailable', error: true };
  } finally {
    teamBusy = false;
    renderTeamLookup();
  }
}

function confirmTeam() {
  if (candidate) return saveConfirmedTeam(candidate);
}

async function saveConfirmedTeam(team) {
  if (teamBusy) return;
  teamBusy = true;
  renderTeamLookup();
  try {
    await app.saveVoetbalVlaanderenTeam(team);
    candidate = teamStatus = null;
    $('vv-team-input').value = '';
    renderSettings();
  } catch (e) {
    log('team save failed', e.message);
    teamStatus = { key: 'vv.saveFailed', error: true };
  } finally {
    teamBusy = false;
    renderTeamLookup();
    crestError = null;
    renderCrest();
  }
}

function renderCrest() {
  const { team, voetbalVlaanderenTeam, teamCrest } = app.state;
  const configured = Boolean(teamCrestKey(team, voetbalVlaanderenTeam));
  const status = $('set-crest-status');
  status.className = crestError ? 'error' : 'muted';
  status.textContent = t(crestError ?? (!configured ? 'crest.configure' : teamCrest ? 'crest.saved' : voetbalVlaanderenTeam?.logo ? 'crest.sourceOnly' : 'crest.none'));
  $('set-crest-actions').hidden = !configured;
  $('set-crest-file').disabled = crestBusy;
  $('set-crest-remove').hidden = !teamCrest;
  $('set-crest-remove').disabled = crestBusy;
}

async function changeCrest(file) {
  if (crestBusy) return;
  const key = teamCrestKey(app.state.team, app.state.voetbalVlaanderenTeam);
  crestError = null;
  crestBusy = true;
  renderCrest();
  try {
    const blob = file ? await prepareCrest(file) : null;
    try {
      await app.saveTeamCrest(key, blob);
    } catch (e) {
      log('team crest save failed', e.message);
      crestError = 'crest.saveFailed';
    }
  } catch (e) {
    log('team crest image rejected', e.message);
    crestError = 'crest.invalid';
  } finally {
    crestBusy = false;
    renderCrest();
  }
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
