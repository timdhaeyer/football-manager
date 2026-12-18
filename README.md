# Football Manager

A free sideline app for youth football coaches and parents. It runs the match clock, reminds you when to
substitute, keeps the score and scorers, and makes a result card to share with the other parents.

It is a web app (PWA) that you install from the browser on **iPhone or Android**. It has no accounts and no
server. Everything stays on your phone and it works offline.

**Open the app:** <https://timdhaeyer.github.io/football-manager/>

📖 **Guide for parents** (install and use, step by step): [English](docs/guide.md) · [Nederlands](docs/handleiding.md)

## Features

- **Match timer**: halves, quarters or periods of configurable length (default 4 × 15:00) with pause/resume and overtime
  display.
- **Substitution reminder**: a beep and a full-screen flash at a time you choose (default 7:30 into each period).
- **Score and scorers**: tap a player from this match's selection, or record an own goal, an unknown scorer or an
  opponent goal. Undo the last goal if needed.
- **Match summary** at full time: a result card image and a text version, ready to share (for example in WhatsApp).
- **Calendar and history**: plan matches ahead, then reopen, re-share or delete finished matches.
- **Squad**: type players in or import a file. Players can be renumbered, renamed or marked inactive.
- **Voetbal Vlaanderen** (optional, Belgian clubs): confirm your team to import its fixtures, team name and crests.
- **Crests**: upload your own team and opponent crests for the result card.
- **New season**: clear history, fixtures and team details in one step, keeping or clearing the players.
- English and Dutch; light, dark or system appearance with up to three optional team accent colors under **Settings → Team colors**. Preferences stay on the device and can be reset to the neutral defaults.
- Keeps the screen on during a match and recovers if the app is closed mid-match.

## Install

- **iPhone**: open the link in **Safari** → Share → **Add to Home Screen**. Always open the app from the home
  screen icon: on iPhone, the home screen app and Safari keep separate data.
- **Android**: open the link in **Chrome** → **⋮** → **Install app** (or **Add to home screen**).

The [guide](docs/guide.md) covers setup, a match-day checklist and every screen.

## Privacy

- There is no backend. Squad, matches and settings are stored in your browser's storage on your device only.
- The app contacts only its own site, plus the public Voetbal Vlaanderen website and its crest image host if you
  use that feature.
- Images you upload stay on your device until you share a result yourself.
- Clearing the app's site data, or uninstalling it, removes everything.

## Voetbal Vlaanderen integration

The fixture import uses the public data behind the Voetbal Vlaanderen website. It is **unofficial**, not endorsed
by Voetbal Vlaanderen or the RBFA, and may stop working if they change their site. Everything else in the app keeps
working without it. Club crests from that source are shown on screen, but their image host doesn't allow them
to be included in the shared result image. Upload your own crest for that.

## Host your own copy

You can run your own copy for free on GitHub Pages:

1. Fork this repository (it must stay public for free GitHub Pages).
2. In your fork, open **Actions** and enable workflows.
3. Under **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
4. Push a commit to `main` (or run the workflow manually). Your app is published at
   `https://<your-user>.github.io/football-manager/`.

Every push to `main` runs the tests and deploys. Installed apps show an **Update available** banner between
matches, never during one.

## Contributing

Bug reports, ideas and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get started, and
please follow the [Code of Conduct](CODE_OF_CONDUCT.md). To report a security issue, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © Tim D'haeyer. The bundled Outfit font is licensed under the [SIL Open Font License 1.1](fonts/OFL.txt).
The vendored [idb](https://github.com/jakearchibald/idb) library (`js/vendor/`) is ISC-licensed.
