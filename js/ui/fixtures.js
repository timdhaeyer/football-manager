// Calendar tab: plan matches ahead (opponent, venue, kick-off, selection) and start one on match day.
import { canStart, createFixture, kickoffFromInputs, kickoffToInputs, splitFixtures, validateFixture } from '../core/fixture.js';
import { formatDate, t } from '../core/i18n.js';
import { sortPlayers } from '../core/squad.js';
import { log } from '../platform/log.js';
import { VoetbalVlaanderenError } from '../platform/voetbal-vlaanderen.js';
import { $, el, playerButton, toast, twoStep } from './dom.js';

const WHEN = { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };

let app;
let editing = null;
let deleteButton;
let importing = false;
let importStatus = null;

export function initFixtures(appRef) {
  app = appRef;
  $('fix-add').addEventListener('click', () => openEditor(null));
  $('fix-import').addEventListener('click', importFixtures);
  $('fx-home').addEventListener('click', () => setVenue('home'));
  $('fx-away').addEventListener('click', () => setVenue('away'));
  $('fx-all').addEventListener('click', () => {
    editing.selected = new Set(activePlayers().map((p) => p.id));
    renderPlayers();
  });
  $('fx-none').addEventListener('click', () => {
    editing.selected.clear();
    renderPlayers();
  });
  $('fx-save').addEventListener('click', save);
  $('fx-cancel').addEventListener('click', close);
  $('fixture-sheet').addEventListener('click', (e) => { if (e.target.id === 'fixture-sheet') close(); });
  // Re-render so the Start button appears once the start window opens.
  setInterval(() => { if (app.state.view === 'fixtures' && !editing) renderFixtures(); }, 30_000);
  deleteButton = twoStep($('fx-delete'), {
    confirmLabel: () => t('common.tapAgainDelete'),
    onConfirm: async () => {
      try {
        await app.deleteFixture(editing.id);
      } catch (e) {
        showEditError(e);
        return;
      }
      close();
      toast(t('toast.fixtureDeleted'));
      renderFixtures();
    },
  });
}

function activePlayers() {
  return sortPlayers(app.state.players.filter((p) => p.active));
}

export function renderFixtures() {
  renderImportStatus();
  const now = Date.now();
  const { upcoming, past } = splitFixtures(app.state.fixtures, now);
  $('fix-empty').hidden = upcoming.length > 0;
  $('fix-list').replaceChildren(...upcoming.map((f) => row(f, false, canStart(f, now))));
  $('fix-past-title').hidden = past.length === 0;
  $('fix-past').replaceChildren(...past.map((f) => row(f, true, false)));
}

function renderImportStatus() {
  const teamId = app.state.voetbalVlaanderenTeam?.id;
  const button = $('fix-import');
  button.hidden = !teamId;
  button.disabled = importing;
  const status = $('fix-import-status');
  status.hidden = !importStatus || importStatus.teamId !== teamId;
  status.className = importStatus?.error ? 'error' : 'muted';
  status.textContent = status.hidden ? '' : t(importStatus.key, importStatus.values);
}

async function importFixtures() {
  const teamId = app.state.voetbalVlaanderenTeam?.id;
  if (importing || !teamId) return;
  importing = true;
  importStatus = { teamId, key: 'vv.importing' };
  renderImportStatus();
  try {
    const values = await app.importTeamFixtures();
    importStatus = { teamId, key: 'vv.imported', values };
  } catch (e) {
    log('fixture import failed', e.cause?.message ?? e.message);
    importStatus = { teamId, key: e instanceof VoetbalVlaanderenError ? e.key : 'vv.importFailed', error: true };
  } finally {
    importing = false;
    renderImportStatus();
  }
}

function row(f, past, startable) {
  const active = new Set(activePlayers().map((p) => p.id));
  const count = f.selection.filter((id) => active.has(id)).length;
  return el(
    'li',
    {},
    el(
      'button',
      { class: `btn row-main${past ? ' past' : ''}`, type: 'button', on: { click: () => openEditor(f) } },
      el('span', { class: 'row-text' },
        el('span', { class: 'title', textContent: t('common.vs', { opponent: f.opponent }) }),
        el('span', {
          class: 'sub',
          textContent: t('fix.row', { when: formatDate(f.kickoffAt, WHEN), venue: t(f.venue === 'away' ? 'common.awayBadge' : 'common.homeBadge'), n: count }),
        }),
      ),
    ),
    startable
      ? el('button', { class: 'btn btn-small btn-primary', type: 'button', textContent: t(f.voetbalVlaanderenId ? 'fix.prepare' : 'common.start'), on: { click: () => start(f) } })
      : null,
  );
}

async function start(f) {
  if (f.voetbalVlaanderenId) {
    app.prepareFixture(f);
    return;
  }
  const active = new Set(activePlayers().map((p) => p.id));
  if (await app.startMatch({ opponent: f.opponent, venue: f.venue, selection: f.selection.filter((id) => active.has(id)), fixtureId: f.id })) {
    toast(app.state.match.debug ? t('toast.debugMatch', { speed: app.state.match.debug.speed }) : t('toast.matchReady'));
  }
}

function openEditor(f) {
  const active = new Set(activePlayers().map((p) => p.id));
  const { date, time } = kickoffToInputs(f?.kickoffAt);
  editing = {
    previous: f,
    id: f?.id ?? null,
    createdAt: f?.createdAt,
    voetbalVlaanderenId: f?.voetbalVlaanderenId,
    kickoffAt: f?.kickoffAt,
    date,
    time,
    venue: f?.venue ?? 'home',
    selected: new Set((f?.selection ?? []).filter((id) => active.has(id))),
  };
  $('fx-title').textContent = t(f ? 'fx.edit' : 'fx.plan');
  $('fx-opponent').value = f?.opponent ?? '';
  $('fx-date').value = date;
  $('fx-time').value = time;
  $('fx-error').hidden = true;
  deleteButton.disarm();
  $('fx-delete').hidden = !f;
  setVenue(editing.venue);
  renderPlayers();
  $('fixture-sheet').hidden = false;
}

function close() {
  $('fixture-sheet').hidden = true;
  editing = null;
}

function setVenue(v) {
  editing.venue = v;
  $('fx-home').setAttribute('aria-pressed', String(v === 'home'));
  $('fx-away').setAttribute('aria-pressed', String(v === 'away'));
}

function renderPlayers() {
  const players = activePlayers();
  $('fx-count').textContent = players.length ? t('common.selected', { n: editing.selected.size, total: players.length }) : t('fx.noSquad');
  $('fx-players').replaceChildren(
    ...players.map((p) =>
      el('li', {}, playerButton(p, {
        pressed: editing.selected.has(p.id),
        onClick: () => {
          if (editing.selected.has(p.id)) editing.selected.delete(p.id);
          else editing.selected.add(p.id);
          renderPlayers();
        },
      })),
    ),
  );
}

function showEditError(e) {
  log('fixture change failed', e.message);
  $('fx-error').textContent = t('fix.changeFailed');
  $('fx-error').hidden = false;
}

async function save() {
  const err = $('fx-error');
  const date = $('fx-date').value;
  const time = $('fx-time').value;
  const fixture = createFixture({
    id: editing.id ?? undefined,
    createdAt: editing.createdAt ?? Date.now(),
    opponent: $('fx-opponent').value,
    venue: editing.venue,
    voetbalVlaanderenId: editing.voetbalVlaanderenId,
    kickoffAt: editing.id && date === editing.date && time === editing.time ? editing.kickoffAt : kickoffFromInputs(date, time),
    selection: activePlayers().map((p) => p.id).filter((id) => editing.selected.has(id)),
  });
  try {
    validateFixture(fixture);
  } catch (e) {
    err.textContent = e.message;
    err.hidden = false;
    return;
  }
  try {
    await app.saveFixture(fixture, editing.previous);
  } catch (e) {
    showEditError(e);
    return;
  }
  close();
  toast(t('toast.matchPlanned'));
  renderFixtures();
}
