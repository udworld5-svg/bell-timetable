// Captures Bell's README screenshots from the built site (dist/) with Playwright.
// Usage: npm run build && npm run screenshots
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { DEMO_DATE, DEMO_TIME, demoBackupJson } from './demo-data.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const outDir = `${root}screenshots/`;
await mkdir(outDir, { recursive: true });

const PORT = Number(process.env.BELL_SHOT_PORT || 4180);
const BASE = `http://127.0.0.1:${PORT}/bell-timetable/`;
const server = spawn(process.execPath, ['scripts/serve-subpath.mjs', String(PORT)], { cwd: root, stdio: 'ignore' });
await new Promise((resolve) => setTimeout(resolve, 900));

const FROZEN = new Date(DEMO_TIME.getTime() + 20_000); // 10:02:20 on 23 Dec 2026

async function prepare(page) {
  await page.clock.install({ time: DEMO_TIME });
  await page.goto(BASE);
  await page.getByTestId('setup-restore').click();
  await page.getByTestId('import-input').setInputFiles({
    name: 'bell-demo.json',
    mimeType: 'application/json',
    buffer: Buffer.from(demoBackupJson()),
  });
  await page.getByTestId('import-confirm-btn').click();
  await page.getByTestId('today-date').waitFor();
  await page.clock.pauseAt(FROZEN);
  await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
  await page.waitForTimeout(200);
}

async function shot(page, name, options = {}) {
  await page.screenshot({ path: `${outDir}${name}`, ...options });
  console.log(`saved screenshots/${name}`);
}

async function scrollTo(page, selector, top = 96) {
  await page.evaluate(([sel, y]) => {
    const el = document.querySelector(sel);
    if (!el) return;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - y), left: 0, behavior: 'instant' });
  }, [selector, top]);
  await page.waitForTimeout(300);
}

const browser = await chromium.launch();
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  colorScheme: 'light',
});
const page = await mobile.newPage();

// ---------- 1. Today ----------
await prepare(page);
await shot(page, '01-today.png');
await shot(page, '01-today-fullday.png', { fullPage: true });

// ---------- 2. Timetable setup ----------
await page.locator('#tabs [data-tab="timetable"]').click();
await page.getByRole('heading', { name: 'Edit your timetable' }).waitFor();
await page.waitForTimeout(200);
await shot(page, '02-timetable-setup.png');
await scrollTo(page, '#s-subjects', 92);
await shot(page, '03-timetable-grid.png');

// ---------- 3. Homework ----------
await page.locator('#tabs [data-tab="homework"]').click();
await page.getByRole('heading', { name: 'What to do next' }).waitFor();
await scrollTo(page, '#hw-open', 112);
await shot(page, '04-homework.png');

// ---------- 4. Exams and marks ----------
await page.locator('#tabs [data-tab="exams"]').click();
await page.getByRole('heading', { name: 'Tests, marks and averages' }).waitFor();
await page.locator('.exam-card').first().waitFor();
await scrollTo(page, '#exam-upcoming', 104);
await shot(page, '05-exams.png');
await scrollTo(page, '[data-testid="marks-summary"]', 84);
await shot(page, '06-marks-summary.png');

// ---------- 5. More: offline status and backup ----------
await page.locator('#tabs [data-tab="more"]').click();
await page.getByTestId('sw-status').waitFor();
await page.waitForFunction(() => document.querySelector('[data-testid="sw-status"]')?.dataset.sw === 'ready', null, { timeout: 20_000 });
await scrollTo(page, '#m-offline', 104);
await shot(page, '07-more-backup.png');

// ---------- 6. Dark theme ----------
await page.locator('input[name="theme"][value="dark"]').check();
await page.locator('#tabs [data-tab="today"]').click();
await page.getByTestId('today-date').waitFor();
await page.waitForTimeout(200);
await shot(page, '10-today-dark.png');

// ---------- 7. Offline: cut the network and hard reload ----------
await page.locator('#tabs [data-tab="more"]').click();
await page.locator('input[name="theme"][value="auto"]').check();
await page.getByTestId('sw-status').waitFor();
await mobile.setOffline(true);
await page.reload();
await page.getByTestId('today-date').waitFor();
await page.getByTestId('offline-pill').waitFor();
await page.waitForTimeout(250);
await shot(page, '08-offline-today.png');
await page.locator('#tabs [data-tab="more"]').click();
await scrollTo(page, '#m-offline', 104);
await shot(page, '09-offline-more.png');
await mobile.setOffline(false);
await mobile.close();

// ---------- 8. Desktop layout ----------
const desktop = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light' });
const dpage = await desktop.newPage();
await prepare(dpage);
await shot(dpage, '11-desktop-today.png');
await desktop.close();

await browser.close();
server.kill();
console.log(`Done. Demo date used: ${DEMO_DATE}.`);
