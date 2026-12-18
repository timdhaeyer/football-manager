// Pre-match screen: choose which players are in the squad for this match.
import { todayFixture } from '../core/fixture.js';
import { formatDate, t } from '../core/i18n.js';
import { sortPlayers } from '../core/squad.js';
import { prepareCrest } from '../platform/crest.js';
import { log } from '../platform/log.js';
import { crestUrl } from '../platform/voetbal-vlaanderen.js';
import { $, confirmDialog, el, playerButton, toast } from './dom.js';

const TIME = { hour: '2-digit', minute: '2-digit' };
const DATE_TIME = { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };

let app;
let selected = new Set();
let venue = 'home';
let fixtureId = null;
let loadedOpponent = null;
let opponentCrest = null;
let crestStatus = '';
let crestBusy = false;
let crestRevision = 0;
const GENERIC_MARK = 'icons/icon-192.png';
let headerCrest;
let headerUrl;
let headerLogo;

export function initSelection(appRef) {
  app = appRef;
  $('sel-home').addEventListener('click', () => setVenue('home'));
  $('sel-away').addEventListener('click', () => setVenue('away'));
  $('sel-logo').addEventListener('error', () => {
    if ($('sel-logo').getAttribute('src') !== GENERIC_MARK) $('sel-logo').src = GENERIC_MARK;
  });
  $('sel-opp-logo').addEventListener('error', () => { $('sel-opp-logo').hidden = true; });
  $('sel-opponent').addEventListener('input', refreshOpponentCrest);
  $('sel-crest-file').addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) changeOpponentCrest(file);
  });
  $('sel-crest-remove').addEventListener('click', () => changeOpponentCrest(null));
  $('sel-plan-btn').addEventListener('click', () => {
    const today = todayFixture(app.state.fixtures, Date.now());
    if (today) loadFixture(today);
    renderSelection();
  });
  $('sel-all').addEventListener('click', () => {
    selected = new Set(activePlayers().map((p) => p.id));
    renderSelection();
  });
  $('sel-none').addEventListener('click', () => {
    selected.clear();
    renderSelection();
  });
  $('sel-start').addEventListener('click', start);
}

function activePlayers() {
  return sortPlayers(app.state.players.filter((p) => p.active));
}

export function resetSelection(ids) {
  const active = new Set(activePlayers().map((p) => p.id));
  selected = new Set((ids ?? []).filter((id) => active.has(id)));
  venue = 'home';
  fixtureId = null;
  loadedOpponent = null;
  crestRevision++;
  opponentCrest = null;
  crestStatus = '';
}

export function loadFixture(f) {
  resetSelection(f.selection);
  venue = f.venue;
  fixtureId = f.id;
  $('sel-opponent').value = f.opponent;
  loadedOpponent = { name: f.opponent, id: f.sourceTeams?.them, logo: crestUrl(f.sourceTeams?.themLogo) };
  refreshOpponentCrest();
}

function setVenue(v) {
  venue = v;
  renderSelection();
}

export function renderSelection() {
  const players = activePlayers();
  $('sel-home').setAttribute('aria-pressed', String(venue === 'home'));
  $('sel-away').setAttribute('aria-pressed', String(venue === 'away'));
  const { team, voetbalVlaanderenTeam, teamCrest } = app.state;
  $('sel-team').textContent = team?.name || (voetbalVlaanderenTeam ? `${voetbalVlaanderenTeam.club} ${voetbalVlaanderenTeam.name}` : '');
  const sourceLogo = crestUrl(voetbalVlaanderenTeam?.logo);
  if (headerCrest !== teamCrest || headerLogo !== sourceLogo) {
    if (headerCrest !== teamCrest) {
      if (headerUrl) URL.revokeObjectURL(headerUrl);
      headerCrest = teamCrest;
      headerUrl = teamCrest instanceof Blob ? URL.createObjectURL(teamCrest) : null;
    }
    headerLogo = sourceLogo;
    $('sel-logo').src = headerUrl ?? sourceLogo ?? GENERIC_MARK;
  }
  renderCrestStatus();
  renderPlanBanner();
  $('sel-empty').hidden = players.length > 0;
  $('sel-count').textContent = players.length ? t('common.selected', { n: selected.size, total: players.length }) : '';
  const list = $('sel-players');
  list.replaceChildren(
    ...players.map((p) =>
      el('li', {}, playerButton(p, {
        pressed: selected.has(p.id),
        onClick: () => {
          if (selected.has(p.id)) selected.delete(p.id);
          else selected.add(p.id);
          renderSelection();
        },
      })),
    ),
  );
}

function currentOpponentId() {
  return loadedOpponent?.name === $('sel-opponent').value.trim() ? loadedOpponent.id : null;
}

function renderCrestStatus() {
  const status = $('sel-crest-status');
  status.hidden = !crestStatus && !opponentCrest;
  status.className = crestStatus ? 'error' : 'muted';
  status.textContent = crestStatus ? t(crestStatus) : opponentCrest ? t('crest.saved') : '';
  $('sel-crest-remove').hidden = !opponentCrest;
  $('sel-crest-remove').disabled = crestBusy;
  $('sel-crest-file').disabled = crestBusy;
  $('sel-start').disabled = crestBusy;
  // Voetbal Vlaanderen crest of an imported opponent, shown for reference (it can't go on the result card).
  const logo = currentOpponentId() && !opponentCrest ? loadedOpponent.logo ?? null : null;
  const img = $('sel-opp-logo');
  if (logo && img.getAttribute('src') !== logo) img.src = logo;
  img.hidden = !logo;
}

async function refreshOpponentCrest() {
  const revision = ++crestRevision;
  const id = currentOpponentId();
  opponentCrest = null;
  crestStatus = '';
  renderCrestStatus();
  if (!id) return;
  try {
    const crest = await app.getOpponentCrest(id);
    if (revision === crestRevision) opponentCrest = crest;
  } catch (e) {
    log('opponent crest lookup failed', e.message);
    if (revision === crestRevision) crestStatus = 'crest.saveFailed';
  }
  if (revision === crestRevision) renderCrestStatus();
}

async function changeOpponentCrest(file) {
  if (crestBusy) return;
  const id = currentOpponentId();
  const revision = ++crestRevision;
  crestStatus = '';
  crestBusy = true;
  renderCrestStatus();
  try {
    const crest = file ? await prepareCrest(file) : null;
    if (revision !== crestRevision) return;
    if (id) {
      try {
        await app.saveOpponentCrest(id, crest);
      } catch (e) {
        log('opponent crest save failed', e.message);
        if (revision === crestRevision) crestStatus = 'crest.saveFailed';
        return;
      }
    }
    if (revision === crestRevision) opponentCrest = crest;
  } catch (e) {
    log('opponent crest image rejected', e.message);
    if (revision === crestRevision) crestStatus = 'crest.invalid';
  } finally {
    crestBusy = false;
    renderCrestStatus();
  }
}

function renderPlanBanner() {
  const loaded = fixtureId && app.state.fixtures.find((f) => f.id === fixtureId);
  const today = loaded ? null : todayFixture(app.state.fixtures, Date.now());
  const f = loaded || today;
  $('sel-plan').hidden = !f;
  if (!f) return;
  $('sel-plan-text').textContent = loaded
    ? t('sel.planned', { opponent: f.opponent, when: formatDate(f.kickoffAt, DATE_TIME) })
    : t('sel.today', { opponent: f.opponent, when: formatDate(f.kickoffAt, TIME) });
  $('sel-plan-btn').hidden = Boolean(loaded);
}

async function start() {
  if (crestBusy) return;
  if (selected.size === 0) {
    const ok = await confirmDialog({
      title: t('sel.noPlayersTitle'),
      message: t('sel.noPlayersMessage'),
      ok: t('common.start'),
    });
    if (!ok) return;
  }
  const opponent = $('sel-opponent').value;
  const order = activePlayers().map((p) => p.id).filter((id) => selected.has(id));
  const opponentTeamId = currentOpponentId();
  if (await app.startMatch({
    opponent, venue, selection: order, fixtureId, opponentTeamId,
    manualOpponentCrest: opponentTeamId ? null : opponentCrest,
  })) {
    toast(app.state.match.debug ? t('toast.debugMatch', { speed: app.state.match.debug.speed }) : t('toast.matchReady'));
  }
}
