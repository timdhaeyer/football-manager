---
name: sideline-ux-review
description: Review changes to Football Manager screens, styles, localized copy, match controls, alerts, or guide screenshots for practical and accessible sideline use.
---

# Sideline UX review

1. Run `npm run serve` with fictional squad data. Walk the changed flow at 320×568, 375×667, and tablet
   widths. Check for clipped controls, horizontal scrolling, and content hidden by sheets or sticky bars.
2. Try the flow one-handed on a phone when available. Measure interactive hit areas (at least 44×44 CSS
   pixels), check spacing against accidental taps, and make sure the clock, score, and primary controls
   are legible at a glance in sunlight. If testing only in a browser, flag outdoor use as unverified.
3. Check light, dark, and system appearance, including contrast with custom team accents. Repeat in English
   and Dutch; look for wrapping, clipping, and natural Belgian Dutch wording. Check accessible names,
   visible keyboard focus, focus order and return from sheets, and that state isn't conveyed by color alone.
   If alerts change, verify the flash stays below the photosensitivity threshold (no more than three
   flashes in any one-second period).
4. For visible changes, follow the Guide screenshots section of `CONTRIBUTING.md`: run
   `node tools/guide-screenshots.mjs` with Microsoft Edge and the documented optional `playwright-core`
   setup. Review the affected images in `docs/guide-img/` and keep real player or club data out of them.
5. Report actionable findings with the screen, viewport, theme, and language, and distinguish checks run
   on a real device from emulated or untested conditions.
