# Football Manager: guide for parents

🇳🇱 [Nederlandse versie](handleiding.md)

Football Manager is a small app for the sideline of a youth match (4 quarters of 15 minutes). It runs the match
clock, reminds you when it is time to substitute, keeps the score and the scorers, and makes a result card you can
share in the parents' WhatsApp group.

- **No account, no sign-up.** Everything is stored on your own phone only.
- **Works without internet** once installed.
- **Free**, and the app never sends your data anywhere.

**App link: <https://timdhaeyer.github.io/football-manager/>**

---

## Contents

1. [Install the app](#1-install-the-app)
2. [First-time setup](#2-first-time-setup)
3. [Plan matches in the Calendar](#3-plan-matches-in-the-calendar)
4. [Match-day checklist](#4-match-day-checklist)
5. [Start a match](#5-start-a-match)
6. [During the match](#6-during-the-match)
7. [After the match: share the result](#7-after-the-match-share-the-result)
8. [History](#8-history)
9. [Good to know](#9-good-to-know)

---

## 1. Install the app

Install the app on your home screen. It then opens full screen like a normal app and works offline.

**iPhone**

1. Open the [app link](https://timdhaeyer.github.io/football-manager/) in **Safari** (not Chrome, not the WhatsApp preview).
2. Tap the **Share** button (square with an arrow) → **Add to Home Screen** → **Add**.
3. Close Safari and open **Football** from your home screen.

> ⚠️ On iPhone, the home-screen app and Safari each keep **their own data**. Always use the home-screen icon,
> otherwise your squad and matches seem to be "gone".

**Android**

1. Open the [app link](https://timdhaeyer.github.io/football-manager/) in **Chrome**.
2. Tap **⋮** (top right) → **Install app** or **Add to home screen**.
3. Open **Football** from your home screen.

---

## 2. First-time setup

You only do this once. The first screen asks you to import a squad file: you can ignore that and type the
players in yourself, as described below.

### Language

Tap the **⚙︎** gear (top right, on every tab) → **Language** → **English** or **Nederlands**.
The whole app switches, including the match summary for WhatsApp. Tap **‹ Back** to go back.

<img src="guide-img/en/02-settings.jpg" width="260" alt="Settings with language and match format">

### Match format

Also in Settings, under **Match format**. The defaults are:

- **Number of periods**: 4
- **Period length**: 15 minutes
- **Substitution reminder at**: 7:30 (halfway through each period; `0` switches the reminder off)

Change them only if needed and tap **Save**. Changes apply from the next match.

The match screen names the parts after the number you choose: 2 are **halves** (_Start 1st half_, clock **H1**),
4 are **quarters** (_Start Q1_, clock **Q1**), and any other number are **periods** (_Start period 1_, clock **P1**).
A match that has already started keeps its own names, even if you change the settings during it.

### Sound check

Scroll down in Settings and tap **Test beep + flash** once. You should hear a beep and see a high-contrast full-screen
flash. This also "unlocks" the sound on iPhone. Turn the volume up.

### Your squad

Go to the **Squad** tab (bottom right).

1. Type the **Team name** at the top (for example "U11 A"). It appears on the scoreboard and the result card.
2. Tap **+ Add player**, type the **Name** and, if you like, the **Shirt number**, and tap **Save**.
   Repeat for every player.
3. Tap a player to change the name or number later.

<img src="guide-img/en/03-add-player.jpg" width="260" alt="Add player"> <img src="guide-img/en/04-squad.jpg" width="260" alt="Squad tab with players">

Players are never deleted. If a child leaves the team, open the player and choose **Inactive**: they no longer show
up when you pick a team, but their goals stay in the history. You can make them **Active** again at any time.

---

## 3. Plan matches in the Calendar

You can prepare matches in advance so that on match day you only need one tap.

1. Go to the **Calendar** tab → **+ Plan match**.
2. Fill in the **Opponent**, **Home** or **Away**, the **Date** and the **Kick-off** time.
3. Tap the players who will play (highlighted = selected). **All** and **None** help.
4. Tap **Save**.

<img src="guide-img/en/05-plan-match.jpg" width="260" alt="Plan match"> <img src="guide-img/en/06-calendar.jpg" width="260" alt="Calendar with a planned match">

- Tap a planned match to edit or **Delete** it (tap Delete twice to confirm).
- From **1 hour before kick-off**, a **Start** button appears next to a manually planned match. It opens the match immediately.
- Planned matches from earlier days that were never started appear under _Past, never started_.

### Import Voetbal Vlaanderen fixtures

1. In **Settings → Voetbal Vlaanderen fixtures**, paste your team page link or enter the numeric team ID. Tap **Find team**, check the club and team, then tap **Confirm team**. The app remembers your team on this device and uses its club and team name as the **Team name** in the Squad tab. You can still rename it there; importing fixtures later won't overwrite your change. Players are not imported.
2. In **Calendar**, tap **Import fixtures** to add all future scheduled matches. New fixtures have no players selected. From one hour before kick-off, **Select players** opens the Match tab so you can pick your players before starting.

Tap **Import fixtures** again to refresh opponents, home/away and kick-off times without changing saved player selections or manual matches. The import does not delete fixtures missing from the source or restore fixtures you deleted or started. Check the official calendar for cancellations. Importing needs an internet connection; the saved calendar and manual planning still work offline.

### Appearance and team crests

**Settings → Appearance** follows your phone in **System** mode. Choose **Light** or **Dark** to override it. The shared result image keeps the same colors in all three modes.

Under **Settings → Team colors**, enable any of the three roles and use its color picker. **Primary** colors main actions; **Highlight** marks selections, your team's score and goal feedback; **Detail** adds a small accent to the tab bar. The choices apply across all appearance modes and stay on this device. Turn off a role to clear it, or tap **Reset team colors** to return to the neutral look. These colors don't change the shared result image.

When you confirm a Voetbal Vlaanderen team, the app saves that team's crest on your device. If you confirmed your team before crests were supported, tap **Import fixtures** once to add your team's crest and your opponents' crests. It shows in Settings and in the Match tab header, also offline. That crest can't be put on the shared result image, so choose your own image for that. Imported matches also show the opponent's crest on the Match tab before kick-off. The app saves it when the match starts, so it stays next to that match in History, also offline.

After confirming a team or naming your squad, use **Settings → Team crest** to give your Match tab header and new result cards an image. Before starting from the **Match** tab, open **Opponent crest (optional)** to choose the other side's image. The fixture service's crests aren't available for sharing, so choose a PNG, JPEG or WebP (up to 5 MB) that you have permission to share. Images stay on your device until you share a result. The card uses initials for any missing crest and keeps the images saved at the start of the match. For a Voetbal Vlaanderen team, the match summary shows the fixture service's crests on top of the card on screen, so a screenshot includes them; **Share image** still sends the card with initials (or your uploaded crests).

The Home Screen icon stays generic. An old shortcut may still show its previous icon. Updating does not clear your squad or history. For a new season, use **Settings → New season** (see Good to know). To remove everything from this device, including preferences, clear the app's site data.

---

## 4. Match-day checklist

- 🔋 Charged phone, or a power bank: the screen stays on for about 75 minutes.
- 🔊 Volume up. On iPhone the beep also plays with the silent switch on (iOS 16.4 or newer). On Android the beep
  follows the media volume, so turn that up too.
- 📱 The app keeps the screen on by itself during a match. As a safety net, switch off automatic screen lock:
  - iPhone: **Settings → Display & Brightness → Auto-Lock → Never** (turn it back on after the match).
  - Android: **Settings → Display → Screen timeout** → the longest option.
- If the badge **⚠ Screen may sleep** appears during a match, the phone did not allow the screen to stay on:
  then the screen-lock setting above really matters.

---

## 5. Start a match

**From the Calendar:** tap **Start** next to today's manually planned match, or **Select players** for an imported fixture and start from the Match tab.

**From the Match tab:** if a match is planned for today, a banner shows it. Tap **Load** to fill in the opponent,
home/away and the selection. You can still change anything.

<img src="guide-img/en/07-today-banner.jpg" width="260" alt="Today banner on the Match tab"> <img src="guide-img/en/08-match-loaded.jpg" width="260" alt="Planned match loaded">

Without a planned match, just fill in the **Opponent** (optional), choose **Home** or **Away**, tap the players
who play today, and tap **Start match**.

> Only the players you select can be chosen as scorer, so select everyone who might play.

The scoreboard always shows the home team first (left). A **HOME** / **AWAY** badge shows at the top.

---

## 6. During the match

<img src="guide-img/en/09-ready.jpg" width="260" alt="Ready to start"> <img src="guide-img/en/13-running.jpg" width="260" alt="Match running with goals">

### Clock

- Tap **Start Q1** at the referee's whistle. The big clock counts up from 00:00.
- **Pause** / **Resume** if the match is interrupted.
- Top left you see the quarter (**Q1/4**).

### Goals

- **+ Goal** when your team scores → tap the scorer.
  - **Own goal (opponent)**: an opponent put the ball in their own net (the goal counts for us).
  - **Unknown scorer**: if you did not see who scored.
  - The match time is taken at the moment you tap **+ Goal**, so you can take your time choosing the scorer.
- **+ Opponent** when the other team scores.
- **Undo** removes the last goal (it asks for confirmation first).

<img src="guide-img/en/10-goal-picker.jpg" width="260" alt="Choose the scorer"> <img src="guide-img/en/11-goal-toast.jpg" width="260" alt="Goal recorded">

### Substitution reminder

At **7:30** in each quarter, the phone beeps and the screen flashes: **SUBSTITUTION**. Tap the screen to
close it, or wait a few seconds. The badge at the top changes from _Sub at 7:30_ to _Sub ✓ 7:30_.

<img src="guide-img/en/12-substitution.jpg" width="260" alt="Substitution alert">

### End of a quarter

At 15:00 there is another beep and flash, but **the clock keeps running**: the referee decides when the quarter
ends. The extra time shows in orange (**+0:35 overtime**).

When the referee blows the whistle, tap **End Q1** and then **tap again** (_Tap again_) within 3 seconds. The
double tap prevents ending a quarter by accident.

<img src="guide-img/en/14-overtime-end.jpg" width="260" alt="Overtime, end quarter with a double tap"> <img src="guide-img/en/15-break.jpg" width="260" alt="Break between quarters">

During the break, tap **Start Q2** when play resumes. You can still add goals during the break.
In the last quarter the button says **End match**.

### Locked screen, phone call, app closed?

No problem. The clock is based on the real time, not on the app running:

- If the screen locks or you take a call, the clock is still correct when you come back.
- If the app was closed completely, open it again: the match is still there with the right time and score.
- The phone cannot beep while it is locked. If a reminder was missed, it shows as soon as you unlock
  (for example _missed by 1:40_).

### Settings during the match

The **⚙︎** gear also works during a match. Under **Current match** you can **Abandon match** (tap twice) if a
match was started by mistake. An abandoned match does not appear in the History.

---

## 7. After the match: share the result

After **End match**, the **Match summary** opens automatically. It shows a result card with both teams, the score
and the scorers, plus the same information as text.

<img src="guide-img/en/16-summary.jpg" width="260" alt="Match summary with result card">

- **Share image** sends the card through your phone's share menu, for example to the WhatsApp group.
- **Share text** (if your phone supports it) or **Copy text** (then paste it in WhatsApp) for the text version.
- The summary is in the app language. Switch the language in Settings before sharing if you want the other one.

Closed the summary too soon? Tap **Share result** on the match screen. When you are done, tap **New match**: the
match is saved and you return to the Match tab.

---

## 8. History

The **History** tab lists all finished matches, newest first, with the score.

<img src="guide-img/en/17-history.jpg" width="260" alt="History">

- Tap a match to see the result card again and share it again.
- Swipe a match to the left to reveal **Delete**, or open it and tap **Delete match** twice.

---

## 9. Good to know

- **Your data stays on your phone.** Nothing is synchronised between phones and there is no backup. If you delete
  the app or switch phones, the squad and the history are gone. Each parent sets up their own squad.
- **Updates** come by themselves. When a new version is ready, an **Update available** banner appears: tap
  **Reload**. This never happens during a live match.
- **No sound?** Check the volume, and do _Settings → Test beep + flash_ once after opening the app.
- **Debug** in Settings is for testing only: leave it on _Off (real time)_.
- **New season?** At the bottom of Settings, under **New season**, choose **Keep the players** or **Clear the
  squad**, tap **Reset for new season** and confirm with **Delete and reset**. This deletes all match history,
  planned and imported matches, the Voetbal Vlaanderen team, the team name and all crests; there is no undo.
  Language, appearance and match format stay. You can then confirm the new team and import its fixtures. During a
  live match the button is disabled: finish or abandon the match first.
- The tabs at the bottom are hidden during a match, so you cannot leave the match screen by accident.
