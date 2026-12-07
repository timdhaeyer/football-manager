// Pre-match screen: choose which players are in the squad for this match.
import { todayFixture } from '../core/fixture.js';
import { formatDate, t } from '../core/i18n.js';
import { sortPlayers } from '../core/squad.js';
import { $, confirmDialog, el, playerButton, toast } from './dom.js';

const TIME = { hour: '2-digit', minute: '2-digit' };
const DATE_TIME = { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };

let app;
let selected = new Set();
let venue = 'home';
let fixtureId = null;

export function initSelection(appRef) {
  app = appRef;
  $('sel-home').addEventListener('click', () => setVenue('home'));
  $('sel-away').addEventListener('click', () => setVenue('away'));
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
}

export function loadFixture(f) {
  resetSelection(f.selection);
  venue = f.venue;
  fixtureId = f.id;
  $('sel-opponent').value = f.opponent;
}

function setVenue(v) {
  venue = v;
  renderSelection();
}

export function renderSelection() {
  const players = activePlayers();
  $('sel-home').setAttribute('aria-pressed', String(venue === 'home'));
  $('sel-away').setAttribute('aria-pressed', String(venue === 'away'));
  $('sel-team').textContent = app.state.team?.name || '';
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
  await app.startMatch({ opponent, venue, selection: order, fixtureId });
  toast(app.state.match.debug ? t('toast.debugMatch', { speed: app.state.match.debug.speed }) : t('toast.matchReady'));
}
