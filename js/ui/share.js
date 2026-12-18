// Share sheet: result card image + text summary for the parents (e.g. WhatsApp group), in the app language.
import { t } from '../core/i18n.js';
import { matchSummary, summaryModel } from '../core/summary.js';
import { log } from '../platform/log.js';
import { crestUrl } from '../platform/voetbal-vlaanderen.js';
import { $, toast, twoStep } from './dom.js';
import { canvasToBlob, renderResultCard } from './result-card.js';

let app;
let cardFile = null;
let cardUrl = null;
let renderSeq = 0;
let onDelete = null;
let deleteButton;

export function initShare(appRef) {
  app = appRef;
  $('btn-share').addEventListener('click', () => openShare());
  $('share-close').addEventListener('click', close);
  $('share').addEventListener('click', (e) => { if (e.target.id === 'share') close(); });
  $('share-copy').addEventListener('click', copy);
  $('share-native').addEventListener('click', shareText);
  $('share-image').addEventListener('click', shareImage);
  deleteButton = twoStep($('share-delete'), {
    confirmLabel: () => t('common.tapAgainDelete'),
    onConfirm: () => {
      const fn = onDelete;
      close();
      fn?.();
    },
  });
}

// From history: pass the stored match and an onDelete handler.
export function openShare(match = app.state.match, options = {}) {
  if (!match) return;
  onDelete = options.onDelete ?? null;
  deleteButton.disarm();
  $('share-delete').hidden = !onDelete;
  $('share-text').value = matchSummary(match);
  $('share-native').hidden = typeof navigator.share !== 'function';
  $('toast').hidden = true;
  $('share').hidden = false;
  renderCard(match);
}

async function renderCard(match) {
  const seq = ++renderSeq;
  const img = $('share-card');
  const button = $('share-image');
  button.disabled = true;
  img.hidden = true;
  showSourceCrests([], {});
  try {
    const canvas = await renderResultCard(summaryModel(match));
    const blob = await canvasToBlob(canvas);
    if (seq !== renderSeq) return;
    if (!blob) throw new Error('Could not encode result card');
    if (cardUrl) URL.revokeObjectURL(cardUrl);
    cardUrl = URL.createObjectURL(blob);
    const day = new Date(match.createdAt).toISOString().slice(0, 10);
    cardFile = new File([blob], `${t('share.filename')}-${day}.png`, { type: 'image/png' });
    img.src = cardUrl;
    img.hidden = false;
    button.disabled = false;
    showSourceCrests(canvas.tiles, sourceCrestUrls(match));
  } catch (e) {
    if (seq !== renderSeq) return;
    log('card render failed', e.message);
    toast(t('toast.imageFailed'));
  }
}

function close() {
  $('share').hidden = true;
}

// Voetbal Vlaanderen crests for a match. Saved with the match at kick-off; older matches only match by team ID.
function sourceCrestUrls(match) {
  const source = match.sourceTeams;
  const confirmed = app.state.voetbalVlaanderenTeam;
  const us = match.crestUrls?.us ?? (source?.us && source.us === confirmed?.id ? confirmed.logo : null);
  const them = match.crestUrls?.them ?? source?.themLogo
    ?? (source?.them ? app.state.fixtures.find((f) => f.sourceTeams?.them === source.them && f.sourceTeams.themLogo)?.sourceTeams.themLogo : null);
  return { us: crestUrl(us), them: crestUrl(them) };
}

// Shown over the card on screen only: the image host doesn't allow drawing these into the shared PNG.
function showSourceCrests(tiles, urls) {
  [0, 1].forEach((i) => {
    const crest = $(`share-crest-${i}`);
    const tile = tiles[i];
    const url = tile && !tile.drawn ? urls[tile.mine ? 'us' : 'them'] : null;
    crest.onerror = () => { crest.hidden = true; };
    if (!url) {
      crest.hidden = true;
      crest.removeAttribute('src');
      return;
    }
    const inner = (f) => `calc(2px + (100% - 4px) * ${f})`;
    Object.assign(crest.style, {
      left: inner(tile.x), top: inner(tile.y),
      width: `calc((100% - 4px) * ${tile.size})`, aspectRatio: '1', padding: `calc((100% - 4px) * ${tile.pad})`,
    });
    crest.src = url;
    crest.hidden = false;
  });
}

async function copy() {
  const text = $('share-text').value;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Fallback for browsers without async clipboard access.
    const area = $('share-text');
    area.focus();
    area.select();
    if (!document.execCommand('copy')) return toast(t('toast.copyManual'));
  }
  toast(t('toast.copied'));
}

async function shareText() {
  await share({ text: $('share-text').value });
}

async function shareImage() {
  if (!cardFile) return;
  const data = { files: [cardFile] };
  if (navigator.canShare?.(data)) return share(data);
  // No file sharing (e.g. desktop browser): download the image instead.
  const a = document.createElement('a');
  a.href = cardUrl;
  a.download = cardFile.name;
  a.click();
  toast(t('toast.imageSaved'));
}

async function share(data) {
  try {
    await navigator.share(data);
  } catch (e) {
    if (e.name !== 'AbortError') {
      log('share failed', e.message);
      toast(t('toast.shareFailed'));
    }
  }
}
