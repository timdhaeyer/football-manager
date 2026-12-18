export const ACCENT_ROLES = ['primary', 'highlight', 'detail'];

export function normalizeAccents(value) {
  const accents = {};
  for (const role of ACCENT_ROLES) {
    const color = value?.[role];
    if (typeof color === 'string' && /^#[\da-f]{6}$/i.test(color)) accents[role] = color.toLowerCase();
  }
  return accents;
}

function channels(hex) {
  if (hex.length === 4) return [...hex.slice(1)].map((digit) => parseInt(digit + digit, 16));
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((byte) => {
    const s = byte / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function accentForeground(color) {
  const l = luminance(channels(color));
  return contrast(l, 0) >= contrast(l, 1) ? '#000' : '#fff';
}

export function readableAccent(color, foreground, backgrounds) {
  const rgb = channels(color);
  const neutral = channels(foreground);
  const surfaces = backgrounds.map((background) => luminance(channels(background)));
  // Keep the chosen hue when possible; blend toward neutral text only as much as needed.
  for (let step = 0; step < 20; step++) {
    const mixed = rgb.map((byte, i) => Math.round(byte + (neutral[i] - byte) * step / 20));
    if (surfaces.every((surface) => contrast(luminance(mixed), surface) >= 4.5)) {
      return `#${mixed.map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
    }
  }
  return foreground;
}
