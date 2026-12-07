// Regenerates the screenshots for the parents' guide (docs/guide.md, docs/handleiding.md).
//   npm i --no-save playwright-core
//   node tools/guide-screenshots.mjs
// Needs Microsoft Edge (Windows default). Uses a fake squad and blocks squad.json, so real names never appear.
// Playwright's fake clock fast-forwards the match at real speed, so no DEBUG badge is shown.
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const PORT = 8099;
const MIN = 60_000;

const TEXT = {
  en: { team: 'FC Example U11', opponent: 'FC Rivals', locale: 'en-GB' },
  nl: { team: 'FC Voorbeeld U11', opponent: 'KFC Rivalen', locale: 'nl-BE' },
};
const PLAYERS = [
  ['Thibaut Courtois', 1], ['Virgil van Dijk', 2], ['Rúben Dias', 3], ['William Saliba', 4], ['Joshua Kimmich', 5],
  ['Rodri', 6], ['Lamine Yamal', 7], ['Pedri', 8], ['Erling Haaland', 9], ['Florian Wirtz', 10], ['Kylian Mbappé', 11],
];
const NEW_PLAYER = ['Jude Bellingham', 12];

function startServer() {
  const server = spawn(process.execPath, ['tools/serve.mjs'], { cwd: root, env: { ...process.env, PORT: String(PORT) } });
  return new Promise((resolve, reject) => {
    server.stdout.on('data', (d) => d.toString().includes('dev server') && resolve(server));
    server.on('error', reject);
  });
}

async function shoot(lang, browser) {
  const { team, opponent, locale } = TEXT[lang];
  const dir = `${root}docs/guide-img/${lang}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale,
    timezoneId: 'Europe/Brussels',
  });
  // Pretend the screen wake lock works (headless browsers refuse it, which shows a warning badge).
  await context.addInitScript(() => {
    const sentinel = { released: false, addEventListener() {}, release: async () => {} };
    Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => sentinel } });
  });
  await context.route('**/squad.json', (route) => route.fulfill({ status: 404, body: '' }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Saturday 17 October 2026, 09:00 local time.
  await page.clock.install({ time: new Date('2026-10-17T09:00:00+02:00') });

  const snap = async (name, { toast = false } = {}) => {
    if (!toast) await page.evaluate(() => { document.getElementById('toast').hidden = true; });
    await page.screenshot({ path: `${dir}/${name}.jpg`, type: 'jpeg', quality: 82 });
  };
  const wait = (ms) => page.clock.runFor(ms);
  const clearToast = () => wait(2500);
  const clickPlayer = (scope, name) => page.locator(`${scope} .player-btn`, { hasText: name }).click();

  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('#view-selection:not([hidden])');

  // Settings: language
  await page.click('#sel-settings');
  await page.click(`#set-lang-${lang}`);
  await snap('02-settings');
  await page.click('#set-back');

  // Squad
  await page.click('#tabbar [data-view="squad"]');
  await page.fill('#squad-team', team);
  await page.press('#squad-team', 'Tab');
  await clearToast();
  for (const [name, number] of PLAYERS) {
    await page.click('#squad-add');
    await page.fill('#pl-name', name);
    await page.fill('#pl-number', String(number));
    await page.click('#pl-save');
  }
  await page.click('#squad-add');
  await page.fill('#pl-name', NEW_PLAYER[0]);
  await page.fill('#pl-number', String(NEW_PLAYER[1]));
  await snap('03-add-player');
  await page.click('#pl-save');
  await clearToast();
  await snap('04-squad');

  // Calendar: plan today's match at 10:00
  await page.click('#tabbar [data-view="fixtures"]');
  await page.click('#fix-add');
  await page.fill('#fx-opponent', opponent);
  await page.click('#fx-away');
  await page.fill('#fx-date', '2026-10-17');
  await page.fill('#fx-time', '10:00');
  await page.click('#fx-all');
  await clickPlayer('#fx-players', 'Rodri');
  await snap('05-plan-match');
  await page.click('#fx-save');
  await clearToast();
  await snap('06-calendar');

  // Match tab: load today's planned match
  await page.click('#tabbar [data-view="selection"]');
  await snap('07-today-banner');
  await page.click('#sel-plan-btn');
  await page.evaluate(() => document.querySelector('#view-selection .scroll').scrollTo(0, 0));
  await snap('08-match-loaded');

  // Live match. playTo() advances the fake clock to a quarter time; toasts and taps also take time.
  let quarterStart = 0;
  const now = () => page.evaluate(() => Date.now());
  const playTo = async (ms) => wait(Math.max(0, quarterStart + ms - (await now())));
  await page.click('#sel-start');
  await page.waitForSelector('#view-live:not([hidden])');
  await clearToast();
  await snap('09-ready');
  await page.click('#btn-main');
  quarterStart = await now();
  await playTo(3 * MIN + 12_000);
  await page.click('#btn-goal');
  await snap('10-goal-picker');
  await clickPlayer('#picker-players', 'Haaland');
  await snap('11-goal-toast', { toast: true });
  await clearToast();
  await playTo(6 * MIN + 40_000);
  await page.click('#btn-opp-goal');
  await clearToast();
  await playTo(7.5 * MIN + 600);
  await snap('12-substitution');
  await wait(5000);
  await playTo(10 * MIN + 5000);
  await page.click('#btn-goal');
  await clickPlayer('#picker-players', 'Pedri');
  await clearToast();
  await snap('13-running');
  await playTo(15 * MIN + 35_000);
  await page.click('#btn-end');
  await snap('14-overtime-end');
  await page.click('#btn-end');
  await wait(1000);
  await snap('15-break');

  // Quarters 2-4, one own goal by the opponent in Q4
  for (let q = 2; q <= 4; q++) {
    await wait(2 * MIN);
    await page.click('#btn-main');
    quarterStart = await now();
    if (q === 4) {
      await playTo(9 * MIN);
      await page.click('#btn-goal');
      await page.click('#picker-own');
    }
    await playTo(15 * MIN + 20_000);
    await page.click('#btn-end');
    await page.click('#btn-end');
  }
  await page.waitForSelector('#share-card:not([hidden])');
  await snap('16-summary');
  await page.click('#share-close');
  await page.click('#btn-main');
  await page.click('#dialog-ok');

  // History
  await page.click('#tabbar [data-view="history"]');
  await page.waitForSelector('#hist-list li');
  await snap('17-history');

  await context.close();
  if (errors.length) throw new Error(`${lang}: ${errors.join('; ')}`);
  console.log(`${lang}: screenshots in docs/guide-img/${lang}/`);
}

const server = await startServer();
const browser = await chromium.launch({ channel: 'msedge' });
try {
  for (const lang of Object.keys(TEXT)) await shoot(lang, browser);
} finally {
  await browser.close();
  server.kill();
}
