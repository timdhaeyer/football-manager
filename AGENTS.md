# Football Manager project rules

Follow [CONTRIBUTING.md](CONTRIBUTING.md) and report vulnerabilities privately as described in
[SECURITY.md](SECURITY.md).

- Keep the app a static, offline-capable JavaScript PWA: no framework, build step, backend, or tracking. Keep
  squad, match, settings, and uploaded image data on-device unless the user explicitly shares or exports it.
  Use only fictional player and club data in code, fixtures, logs, and screenshots.
- Keep pure logic in `js/core/`, browser adapters in `js/platform/`, and DOM code in `js/ui/`. Preserve stable
  player IDs, match history, and compatibility with existing stored data when changing schemas.
- Keep the offline cache in sync: add new runtime scripts, styles, and assets to the precache allowlist in
  `sw.js`. Never activate an update or force a reload during a live match.
- Put user-facing strings in `js/core/i18n.js` in both English and natural Belgian Dutch; use `data-i18n*` for
  static HTML. Keep screens usable at 320px and in light, dark, and system appearance. When user-visible
  behavior changes, update both parent guides and refresh affected screenshots.
- Run `npm test` with Node.js 22 or newer and add focused tests for logic changes. For UI changes, use
  `npm run serve` and check the affected flows in a phone-sized browser. For storage or service-worker
  changes, verify existing data survives and a locally installed update (`?sw=1` on localhost) waits until
  the match is over.
- Keep the existing required CI job ID `test` stable and leave test runs available to fork pull requests
  without secrets or write access.
