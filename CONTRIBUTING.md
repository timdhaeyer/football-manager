# Contributing

Thanks for helping! Football Manager is a small, dependency-free web app, so getting started is quick.

## Ground rules

- **Never commit real children's names or real club data.** The repository and the hosted app are public. Use
  made-up names in tests, examples and screenshots (see `squad.example.json`). `squad.json` is gitignored for
  local use only.
- Every user-facing string needs **both English and Dutch** text in `js/core/i18n.js`. Static HTML text uses
  `data-i18n*` attributes.
- Keep it simple: no framework, no build step, no backend. The app must keep working offline.
- Design responsively: use fluid sizes (`clamp()`, `vw`/`dvh`), intrinsic grids and the existing short-screen and
  container queries rather than rules for specific devices. Check new screens at 320×568, 375×667 (iPhone SE)
  and a large phone, in English and Dutch (Dutch labels are longer).
- Update the guides (`docs/guide.md` and `docs/handleiding.md`) when behaviour that parents see changes.
- Be kind. This project follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Setup

You need [Node.js](https://nodejs.org/) 22 or newer (only for tests and the dev server).

```sh
git clone https://github.com/<your-user>/football-manager.git
cd football-manager
npm test        # unit tests (node:test, no dependencies to install)
npm run serve   # http://localhost:8080
```

Tips:

- **Debug speed**: _Settings → Debug → 60× faster_ runs a full match in about a minute (new matches only; debug
  matches show a `DEBUG` badge).
- The service worker is off on `localhost` so caching doesn't get in the way. Add `?sw=1` to test it.
- If a `squad.json` exists in the project root, it is loaded automatically on first start (local only).
- The version (commit SHA, or `dev` locally) is shown at the bottom of Settings.

### Testing on a phone over HTTPS (optional)

Service workers and wake lock need HTTPS on a non-localhost address. With [mkcert](https://github.com/FiloSottile/mkcert):

```sh
mkcert -install
mkdir certs
mkcert -cert-file certs/cert.pem -key-file certs/key.pem <your-computer-LAN-IP> localhost
npm run serve:https   # https://<LAN-IP>:8443
```

Install the mkcert root certificate (`mkcert -CAROOT`) on the phone and trust it, and allow port 8443 through your
firewall. An app installed from this address has its own storage, separate from the hosted app.

## Project layout

```
index.html, manifest.webmanifest, sw.js   app shell, PWA manifest, offline cache
css/app.css                               mobile-first styles (light/dark)
fonts/                                    Outfit, self-hosted (SIL OFL 1.1)
js/core/        pure logic, no DOM (unit-tested): clock, timer, match, squad, fixtures, i18n
js/platform/    browser adapters: IndexedDB store, alerts, wake lock, crests, Voetbal Vlaanderen API
js/ui/          screens and sheets
js/vendor/      idb (vendored, ISC)
test/           node:test unit tests
tools/          dev server, icon generator, guide screenshot generator
docs/           parents' guides (EN + NL) with screenshots, field-test protocol
```

Matches are stored as complete documents with an append-only event log, stable player ids and a
`schemaVersion`. Keep stored data backwards compatible: people have real history on their phones.

## Guide screenshots

After visible UI changes, regenerate the screenshots in `docs/guide-img/` (uses Microsoft Edge and a fake squad):

```sh
npm i --no-save playwright-core
node tools/guide-screenshots.mjs
```

`npm run icons` (Windows, PowerShell 7) regenerates the app icons.

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Make your change with focused commits. Add or update tests in `test/` for logic changes.
3. Run `npm test` and try the change in a phone-sized browser window (and on a real phone if you can).
4. Open a pull request and fill in the template. CI runs the tests. A maintainer reviews it, and merges it once it
   is approved and green.

`main` is protected: every change, including the maintainer's, goes through a pull request. Each merge to `main`
deploys the hosted app, so keep `main` releasable.

Found a bug or have an idea? Open an [issue](https://github.com/timdhaeyer/football-manager/issues/new/choose).
For security problems, see [SECURITY.md](SECURITY.md) instead.
