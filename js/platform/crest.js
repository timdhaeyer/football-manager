import { crestUrl } from './voetbal-vlaanderen.js';

const TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export async function decodeCrest(blob) {
  if (!(blob instanceof Blob) || !TYPES.has(blob.type)) return null;
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function prepareCrest(file) {
  if (!file.size || file.size > 5 * 1024 * 1024) throw new Error('Invalid crest file size');
  const img = await decodeCrest(file);
  if (!img?.naturalWidth || !img.naturalHeight) throw new Error('Invalid crest image');
  const size = 256;
  const scale = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not encode crest image');
  return blob;
}

export function teamCrestKey(team, confirmedTeam) {
  return confirmedTeam ? `vv:${confirmedTeam.id}` : team?.name ? `squad:${team.name}` : null;
}

// Offline copy of the confirmed team's Voetbal Vlaanderen crest. The image host sends no CORS headers, so
// the browser stores an opaque response: it can be displayed (and served offline by sw.js) but never read
// or drawn onto the shareable result card. The cache name must not start with "fm-" (sw.js clears those).
export const SOURCE_CREST_CACHE = 'team-crest';

export async function storeSourceCrest(url) {
  const safeUrl = crestUrl(url);
  if (url && !safeUrl) return false;
  if (!('caches' in self)) return false;
  await caches.delete(SOURCE_CREST_CACHE);
  if (!safeUrl) return false;
  const response = await fetch(safeUrl, {
    mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
  });
  if (response.type !== 'opaque' && !response.ok) return false;
  await (await caches.open(SOURCE_CREST_CACHE)).put(safeUrl, response);
  return true;
}

// Downloads the own crest only when the cache doesn't already hold this exact image.
export async function ensureSourceCrest(url) {
  const safeUrl = crestUrl(url);
  if (!safeUrl || !('caches' in self)) return false;
  if (await caches.match(safeUrl, { cacheName: SOURCE_CREST_CACHE })) return true;
  return storeSourceCrest(safeUrl);
}

// Opponent crests from imported fixtures, kept for every played match that references them.
// Downloaded once per crest when a match starts, not for every imported fixture.
export const OPPONENT_CREST_CACHE = 'opponent-crests';

export async function storeOpponentCrest(url) {
  const safeUrl = crestUrl(url);
  if (!safeUrl || !('caches' in self)) return false;
  const cache = await caches.open(OPPONENT_CREST_CACHE);
  if (await cache.match(safeUrl)) return true;
  const response = await fetch(safeUrl, {
    mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
  });
  if (response.type !== 'opaque' && !response.ok) return false;
  await cache.put(safeUrl, response);
  return true;
}

// New season: drops the offline copies of all Voetbal Vlaanderen crests.
export async function clearCachedCrests() {
  if (!('caches' in self)) return;
  await Promise.all([caches.delete(SOURCE_CREST_CACHE), caches.delete(OPPONENT_CREST_CACHE)]);
}
