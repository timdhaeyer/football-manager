# Football Manager

A team-neutral, offline-first iPhone PWA for youth football: a configurable match timer with substitution
reminders, scores and scorers. No accounts, no backend: static files on
GitHub Pages, data in IndexedDB on the phone.

📖 **Guide for parents** (install and use, step by step): [English](docs/guide.md) · [Nederlands](docs/handleiding.md)

## Features (v1)

- **Match timer**: 4 quarters of 15:00 (configurable), start / pause / resume / end quarter (two-tap confirm) /
  start next quarter. The clock never stops by itself: after 15:00 it shows `+m:ss overtime`.
- **Substitution reminder** at 7:30 (configurable, `0` = off): one beep plus a full-screen flash for a few seconds.
  The same alert fires at the end of each quarter. If the phone was locked across the mark, the alert shows the
  moment you return ("missed by 1:40").
- **Score and scorers**: `+ Goal` → tap the scorer from this match's selection (or _Own goal (opponent)_ /
  _Unknown scorer_); `+ Opponent` for opponent goals; _Undo goal_ removes the last goal after confirmation.
- **Squad selection** per match from the imported squad file, plus opponent name and **Home / Away**
  (the scoreboard lists the home team first; a HOME/AWAY badge shows during the match).
- **Match summary for the parents** at full time, in the app language: a **result card image** (crests, big score,
  goals under each team) and a text version (score, goals with minute and running score, scorers). _Share image_
  sends only the card via the iOS share sheet, e.g. to WhatsApp; _Share text_ / _Copy text_ for the text.
- Recovers after the app is killed: the timer is derived from timestamps stored in IndexedDB on every change.
- Keeps the screen on (Screen Wake Lock), works offline (service worker), and follows system appearance unless
  you pick Light or Dark in Settings.
- **Crests**: the installed icon is always generic. Choose a device-local team crest in Settings and an optional
  opponent crest on the Match tab. Crests available at kickoff are saved with the match, and missing sides use initials.
  When you confirm a Voetbal Vlaanderen team, the app keeps that team's crest on the device (offline copy in the
  `team-crest` cache) and shows it in Settings and the Match header. Its image host does not allow browser export,
  so it can't be drawn into the _Share image_ PNG. The match summary shows these crests over the card on screen
  (so a screenshot includes them) wherever no uploaded crest was drawn; the PNG keeps initials. Imported fixtures also keep the opponent's crest
  link (no download at import); the image is cached once when that match starts and shown on the Match tab and in
  History. A team confirmed before crests were stored gets its own crest from the calendar on the next import.
- **Tabs** (hidden during a match): _Match_, _Calendar_, _History_, _Squad_. The ⚙︎ gear in each header (and on the
  live screen) opens _Settings_; _Back_ returns to where you came from.
- **Language**: English (default) or Dutch, under _Settings → Language_. It applies to the whole app, including
  the match summary and result card. Strings live in `js/core/i18n.js`; static HTML text uses `data-i18n*` attributes.
- **Calendar**: plan matches ahead (opponent, home/away, date + kick-off, selection). From 1 hour before kick-off a
  _Start_ button opens a manual fixture directly. Confirm a Voetbal Vlaanderen team link or ID in _Settings_ (this
  also sets the Squad team name, which you can still rename; players are not imported), then
  use _Import fixtures_ to add or refresh future fixtures without changing saved player selections. On match day,
  _Select players_ opens the Match tab before starting an imported fixture. Starting removes it from the calendar.
- **History**: all finished matches (also those played before this feature), newest first. Tap one to reopen the
  result card, share it again or delete it. Swipe a row left to reveal a _Delete_ button (like Mail).
- **Squad**: edit the team name, add / rename / renumber players or mark them inactive. Players are only deleted by
  _New season → Clear the squad_, and their ids never change; past goals keep the name the scorer had at the time.
- **New season**: _Settings → New season_ asks whether to keep the squad players or clear the squad, then (after a
  confirmation naming what is deleted, no undo) removes all matches, planned and imported fixtures (including
  "deleted import" markers), the confirmed Voetbal Vlaanderen team, the team name, uploaded crests, the cached
  Voetbal Vlaanderen crests, the last selection and debug speed. Language, appearance and match format stay. All
  IndexedDB changes are one transaction, which also records that the cached crest images must be deleted; the app
  then reloads to an empty Match tab and deletes those caches before anything else. "Ready for the new season" is
  only shown once they are gone; if deleting fails, the app says the reset is not complete and retries on every start.
  Not available while a match is live.

## Project layout

```
index.html, manifest.webmanifest, sw.js   app shell, PWA manifest, offline cache
css/app.css                               mobile-first, high-contrast neutral light/dark styles
fonts/                                    Outfit, self-hosted, SIL OFL 1.1
js/core/        pure logic, no DOM: clock, timer state machine, match, squad, format, i18n (unit-tested)
js/platform/    browser adapters: IndexedDB store, alerts (beep/flash), wake lock, lifecycle, log
js/ui/          views: selection, live, goal picker, settings
js/vendor/      idb 8.0.4 (vendored, ISC)
test/           node:test unit tests
tools/          dev server, icon generator, guide screenshot generator
docs/           parents' guide (EN + NL, screenshots in docs/guide-img/), field-test protocol
```

No framework and no build step. Node 22+ is only needed for tests and the dev server.

## Develop

```powershell
npm test            # unit tests (timer, clock, match, squad, i18n, PWA checks)
npm run serve       # http://localhost:8080 (localhost is a secure context)
```

- **Debug speed**: _Settings → Debug → 60× faster_ runs a full match in about a minute. It applies to new matches only
  and debug matches carry a purple `DEBUG` badge.
- The service worker is disabled on `localhost` so caching doesn't get in the way; add `?sw=1` to test it.
- If a `squad.json` exists in the project root it is loaded automatically on first start (local dev only).
- The version (commit SHA, or `dev` locally) is shown at the bottom of _Settings_.
- **Guide screenshots** (`docs/guide-img/`) after UI changes: `npm i --no-save playwright-core`, then
  `node tools/guide-screenshots.mjs` (uses Microsoft Edge and a fake squad; the real `squad.json` is blocked).

## Squad file

The real squad is **not** committed: the repo and the site are public and the squad contains children's names.
`squad.json` is gitignored; `squad.example.json` shows the format:

```json
{
  "team": "My Club U11",
  "players": [{ "id": "p01", "name": "Jamie Brook", "number": 1 }]
}
```

`id` must stay stable forever (future match history refers to it); `number` is optional. Plain text with one
player per line (`7 Lars`) can also be pasted.

**On the iPhone** (inside the _installed_ app, not in Safari, because home-screen apps have their own storage):
AirDrop or save `squad.json` to Files → _Settings → Import squad file…_. Re-importing updates names; players
missing from a new file are kept as inactive.

## Deploy to GitHub Pages

1. Create a **public** GitHub repo (free Pages needs public) and push this folder to `main`.
2. Repo _Settings → Pages → Build and deployment → Source: GitHub Actions_.
3. Every push to `main` runs the tests and, if green, deploys an allowlist of files
   (`.github/workflows/pages.yml`). The short commit SHA is stamped into `js/version.js` and `sw.js`, so each
   deploy is a new service worker version (shown at the bottom of _Settings_).
4. Updates are never applied during a live match: an _Update available_ banner appears between matches.

Use branches for experiments: the Pages site is also your match-day app.

## Install on the iPhone

Open `https://<user>.github.io/<repo>/` in **Safari** → Share → _Add to Home Screen_. The label is "Football".
Open it from the home screen and import the squad there.

## Testing on the iPhone over LAN HTTPS (optional, faster iteration)

Service workers and wake lock need HTTPS on a non-localhost address:

```powershell
winget install FiloSottile.mkcert
mkcert -install
mkdir certs; mkcert -cert-file certs/cert.pem -key-file certs/key.pem <your-PC-LAN-IP> localhost
npm run serve:https  # https://<LAN-IP>:8443
```

Send `"$(mkcert -CAROOT)\rootCA.pem"` to the iPhone (AirDrop/mail), install the profile, then enable it under
_Settings → General → About → Certificate Trust Settings_. Allow port 8443 in Windows Firewall.
An app installed from this origin is separate from the Pages one (separate storage).

## Match-day checklist

- iPhone _Auto-Lock → Never_ (safety net in case the wake lock fails; watch for the "⚠ Screen may sleep" badge).
- Volume up; _Settings → Test beep + flash_ once (this also unlocks audio).
- Charged phone or a power bank (screen on for about 75 minutes).
- Background alerts are impossible for web apps: if the screen is locked at 7:30, the alert shows on unlock.

## Icons

`npm run icons` (Windows, PowerShell 7) draws the generic football mark and generates the opaque PNGs.
New installs use the generic icon; an existing Home Screen shortcut may keep its old icon until reinstalled.
An app update never removes your device's saved squad, matches or fixtures. To start a new season, use
_Settings → New season_. To remove absolutely everything (including preferences), clear the app's site data.

## Later (designed for, not built yet)

Season top scorers, per-player playing time, JSON export/import. Matches are stored as complete documents with an append-only event log,
stable player ids and a `schemaVersion`, so these can be added without migrations of existing data.
