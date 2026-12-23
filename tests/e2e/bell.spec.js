import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.use({ viewport: { width: 390, height: 844 } });

const pad = (n) => String(n).padStart(2, '0');
function dateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

test('Bell: setup, today, homework, exams, marks, reload and offline', async ({ page, context }) => {
  test.setTimeout(120_000);
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(`pageerror: ${String(err)}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') pageErrors.push(`console: ${msg.text()}`);
  });

  // ---------- 1. First run: set up the timetable ----------
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Set up your school timetable' })).toBeVisible();
  await expect(page.getByTestId('tabs')).toBeHidden();

  // 6 periods a day, filled from 08:00 in 45 minute blocks.
  await page.locator('#in-periods').selectOption('6');
  await page.locator('#in-first-start').fill('08:00');
  await page.locator('#in-length').fill('45');
  await page.locator('#fill-times').click();
  await expect(page.locator('#period-times .pt-row')).toHaveCount(6);
  await expect(page.locator('#pt-start-5')).toHaveValue('11:45');
  await expect(page.locator('#pt-end-5')).toHaveValue('12:30');

  // Make Sunday a school day too (Day 1) so Today always has periods during this test.
  await page.locator('#day-checks input[data-day="sun"]').check();
  await expect(page.locator('#rm-sun')).toBeVisible();
  await page.locator('#rm-sun').selectOption('1');
  await expect(page.locator('#day-checks input[data-day="sun"]')).toBeChecked();

  // Add a sixth subject and give Mathematics a new colour.
  await page.locator('#add-subject').click();
  const newSubject = page.locator('#subject-list input[type="text"]').nth(5);
  await newSubject.fill('Computer Science');
  await newSubject.press('Tab');
  await expect(page.locator('#subject-list .subject-edit')).toHaveCount(6);
  const compId = await page.locator('#subject-list .subject-edit').nth(5).getAttribute('data-sid');
  expect(compId).toBeTruthy();

  await page.locator('[data-color-toggle="sub_math"]').click();
  await page.locator('[data-palette="sub_math"] [data-color="#c2410c"]').click();
  const mathColor = await page.locator('.subject-edit[data-sid="sub_math"]').evaluate((el) => el.style.getPropertyValue('--c'));
  expect(mathColor.trim()).toBe('#c2410c');

  // Fill the whole rotation grid (6 days x 6 periods).
  const m = 'sub_math';
  const s = 'sub_sci';
  const e = 'sub_eng';
  const c = compId;
  const rows = {
    1: [m, s, e, m, s, c],
    2: [s, m, c, e, m, s],
    3: [e, c, s, m, e, m],
    4: [m, e, m, s, c, s],
    5: [c, s, e, c, m, e],
    6: [s, e, c, m, s, m],
  };
  for (const [day, cells] of Object.entries(rows)) {
    for (let i = 0; i < cells.length; i += 1) {
      await page.locator(`#tt-${day}-${i}`).selectOption(cells[i]);
    }
  }
  await expect(page.locator('#tt-1-0')).toHaveValue('sub_math');
  await expect(page.locator('#tt-3-1')).toHaveValue(compId);
  await expect(page.locator('#tt-6-5')).toHaveValue('sub_math');

  await page.getByTestId('setup-save').click();

  // ---------- 2. Today view ----------
  await expect(page.getByTestId('today-date')).toBeVisible();
  await expect(page.locator('#tabs')).toBeVisible();
  const dayLabel = (await page.getByTestId('day-label').textContent()).trim();
  expect(dayLabel).toMatch(/^Day [1-6]$/);
  await expect(page.locator('.period-row')).toHaveCount(6);
  const hero = page.getByTestId('today-hero');
  await expect(hero).toBeVisible();
  expect(['before-school', 'in-class', 'break', 'after-school']).toContain(await hero.getAttribute('data-state'));
  // Mark period 2 as "no class / free" with one tap.
  await page.locator('.period-row[data-period="2"] [data-toggle="2"]').click();
  await expect(page.locator('.period-row[data-period="2"]')).toHaveClass(/is-free/);
  await expect(page.locator('.period-row[data-period="2"] [data-toggle="2"]')).toHaveText('Undo');
  await expect(page.locator('.period-row[data-period="2"] .tag-free')).toBeVisible();
  await expect(page.locator('.period-row[data-period="2"] [data-toggle="2"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#toast')).toContainText('Period 2 marked as no class');

  // ---------- 3. Homework ----------
  await page.locator('#tabs [data-tab="homework"]').click();
  await expect(page.getByRole('heading', { name: 'What to do next' })).toBeVisible();
  // Empty task shows a friendly error.
  await page.getByRole('button', { name: 'Add homework' }).click();
  await expect(page.locator('#hw-error')).toBeVisible();
  await expect(page.locator('#hw-error')).toContainText('Add a short task name');

  await page.locator('#hw-subject').selectOption('sub_math');
  await page.locator('#hw-title').fill('Ex 6.2 Q1 to Q5');
  await page.locator('#hw-notes').fill('Bring geometry box');
  await page.locator('#hw-due').fill(dateStr(0));
  await page.getByRole('button', { name: 'Add homework' }).click();
  await expect(page.getByTestId('hw-open-list').locator('.hw-item')).toHaveCount(1);
  await expect(page.getByTestId('hw-open-list')).toContainText('Ex 6.2 Q1 to Q5');
  await expect(page.getByTestId('hw-open-list')).toContainText('Due today');
  await expect(page.getByTestId('hw-open-list')).toContainText('Bring geometry box');

  // Second task, already overdue.
  await page.locator('#hw-subject').selectOption('sub_sci');
  await page.locator('#hw-title').fill('Lab record');
  await page.locator('#hw-due').fill(dateStr(-2));
  await page.getByRole('button', { name: 'Add homework' }).click();
  const openItems = page.getByTestId('hw-open-list').locator('.hw-item');
  await expect(openItems).toHaveCount(2);
  // Sorted by due date: the overdue task comes first and is marked in red.
  await expect(openItems.first()).toContainText('Lab record');
  await expect(openItems.first()).toHaveClass(/status-overdue/);
  await expect(openItems.first()).toContainText('Overdue by 2 days');
  await expect(page.getByTestId('hw-open-count')).toHaveText('2 to do');

  // Tick the overdue task as done: it moves to the Done list.
  // (Click, not check(): the item leaves the to-do list, so the same box no longer exists.)
  await page.getByTestId('hw-open-list').locator('[data-hw-toggle]').first().click();
  await expect(openItems).toHaveCount(1);
  await expect(page.getByTestId('hw-done-list').locator('.hw-item')).toHaveCount(1);
  await expect(page.getByTestId('hw-done-list')).toContainText('Lab record');
  await expect(page.locator('#hw-done-section')).toBeVisible();
  await expect(page.getByTestId('hw-open-count')).toHaveText('1 to do');

  // Undo puts it back, then tick it again.
  await page.locator('[data-hw-undo]').click();
  await expect(openItems).toHaveCount(2);
  await expect(page.locator('#hw-done-section')).toBeHidden();
  await page.getByTestId('hw-open-list').locator('[data-hw-toggle]').first().click();
  await expect(openItems).toHaveCount(1);
  await expect(page.getByTestId('hw-done-list').locator('.hw-item')).toHaveCount(1);
  await expect(page.getByTestId('hw-done-list')).toContainText('Lab record');

  // ---------- 4. Exams and marks ----------
  await page.locator('#tabs [data-tab="exams"]').click();
  await expect(page.getByRole('heading', { name: 'Tests, marks and averages' })).toBeVisible();
  await expect(page.getByTestId('marks-summary')).toContainText('No marks yet');

  await page.locator('#exam-subject').selectOption('sub_math');
  await page.locator('#exam-date').fill(dateStr(14));
  await page.locator('#exam-title').fill('Unit Test 2');
  await page.locator('#exam-syllabus').fill('Chapters 4 to 6');
  await page.getByRole('button', { name: 'Add exam' }).click();
  const upcomingCard = page.getByTestId('exam-upcoming').locator('[data-testid="exam-card"]');
  await expect(upcomingCard).toHaveCount(1);
  await expect(upcomingCard).toContainText('Unit Test 2');
  await expect(upcomingCard).toContainText('Chapters 4 to 6');
  await expect(upcomingCard).toContainText('in 14 days');
  await expect(upcomingCard.locator('.exam-badge')).toContainText('14');

  // A past exam.
  await page.locator('#exam-subject').selectOption('sub_sci');
  await page.locator('#exam-date').fill(dateStr(-3));
  await page.locator('#exam-title').fill('Unit Test 1');
  await page.getByRole('button', { name: 'Add exam' }).click();
  await expect(upcomingCard).toHaveCount(1);
  await expect(page.locator('#exam-past-section')).toBeVisible();
  const pastCard = page.getByTestId('exam-past').locator('[data-testid="exam-card"]');
  await expect(pastCard).toHaveCount(1);
  await expect(pastCard).toContainText('3 days ago');

  // Save marks for the Maths exam: 42 out of 50 = 84%.
  await upcomingCard.locator('input[name="scored"]').fill('42');
  await upcomingCard.locator('input[name="total"]').fill('50');
  await upcomingCard.getByRole('button', { name: 'Save marks' }).click();
  await expect(upcomingCard.getByTestId('exam-percentage')).toHaveText('84%');
  await expect(upcomingCard.getByTestId('marks-result')).toContainText('42 out of 50 marks');

  // Bad marks are rejected with a message and the old marks stay.
  await upcomingCard.getByRole('button', { name: 'Edit marks' }).click();
  await upcomingCard.locator('input[name="scored"]').fill('55');
  await upcomingCard.getByRole('button', { name: 'Update marks' }).click();
  await expect(upcomingCard.locator('[data-marks-error]')).toHaveText('Marks scored cannot be more than the total.');
  await upcomingCard.getByRole('button', { name: 'Cancel' }).click();
  await expect(upcomingCard.getByTestId('exam-percentage')).toHaveText('84%');

  // Save marks for the Science exam: 28 out of 40 = 70%.
  await pastCard.locator('input[name="scored"]').fill('28');
  await pastCard.locator('input[name="total"]').fill('40');
  await pastCard.getByRole('button', { name: 'Save marks' }).click();
  await expect(pastCard.getByTestId('exam-percentage')).toHaveText('70%');

  // Marks summary: overall = 70 / 90 = 77.78%, best of 5 = (84 + 70) / 2 = 77%.
  await expect(page.getByTestId('overall-percentage')).toHaveText('77.78%');
  await expect(page.getByTestId('best-of-five')).toHaveText('77%');
  await expect(page.getByTestId('marks-summary').locator('tbody tr')).toHaveCount(2);
  await expect(page.getByTestId('marks-summary')).toContainText('Mathematics');
  await expect(page.getByTestId('marks-summary')).toContainText('84%');
  await expect(page.getByTestId('marks-summary')).toContainText('Science');
  await expect(page.getByTestId('marks-summary')).toContainText('70%');

  // ---------- 5. Reload: everything is still there ----------
  await page.reload();
  await expect(page.getByTestId('today-date')).toBeVisible();
  await expect(page.getByTestId('day-label')).toHaveText(dayLabel);
  await expect(page.locator('.period-row')).toHaveCount(6);
  await expect(page.locator('.period-row[data-period="2"]')).toHaveClass(/is-free/);
  await expect(page.locator('.period-row[data-period="2"] [data-toggle="2"]')).toHaveText('Undo');

  await page.locator('#tabs [data-tab="homework"]').click();
  await expect(page.getByTestId('hw-open-list').locator('.hw-item')).toHaveCount(1);
  await expect(page.getByTestId('hw-open-list')).toContainText('Ex 6.2 Q1 to Q5');
  await expect(page.getByTestId('hw-open-list')).toContainText('Due today');
  await expect(page.getByTestId('hw-done-list')).toContainText('Lab record');

  await page.locator('#tabs [data-tab="exams"]').click();
  await expect(page.getByTestId('exam-upcoming').locator('[data-testid="exam-card"]')).toHaveCount(1);
  await expect(page.getByTestId('exam-upcoming').getByTestId('exam-percentage')).toHaveText('84%');
  await expect(page.getByTestId('exam-past').getByTestId('exam-percentage')).toHaveText('70%');
  await expect(page.getByTestId('overall-percentage')).toHaveText('77.78%');
  await expect(page.getByTestId('best-of-five')).toHaveText('77%');

  await page.locator('#tabs [data-tab="timetable"]').click();
  await expect(page.getByRole('heading', { name: 'Edit your timetable' })).toBeVisible();
  await expect(page.locator('#period-times .pt-row')).toHaveCount(6);
  await expect(page.locator('#tt-1-0')).toHaveValue('sub_math');
  await expect(page.locator('#tt-3-1')).toHaveValue(compId);
  await expect(page.locator('#tt-6-5')).toHaveValue('sub_math');
  await expect(page.locator('#subject-list input[type="text"]').nth(5)).toHaveValue('Computer Science');
  await expect(page.locator('#subject-list .subject-edit')).toHaveCount(6);
  await page.locator('#setup-cancel').click();
  await expect(page.getByTestId('today-date')).toBeVisible();

  // ---------- 6. Offline: cache ready, then cut the network ----------
  await page.locator('#tabs [data-tab="more"]').click();
  await expect(page.getByTestId('sw-status')).toHaveAttribute('data-sw', 'ready', { timeout: 20_000 });
  await expect(page.getByTestId('sw-status')).toContainText('Offline mode is ready');
  await expect(page.getByTestId('storage-status')).toContainText('IndexedDB');

  // Dark theme is saved with the rest of the settings.
  await page.locator('input[name="theme"][value="dark"]').check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await context.setOffline(true);
  await expect(page.getByTestId('offline-pill')).toBeVisible();
  await expect(page.getByTestId('offline-pill')).toContainText('Offline');

  // Hard reload with no network at all: the service worker serves the app.
  await page.reload();
  await expect(page.getByTestId('today-date')).toBeVisible();
  await expect(page.getByTestId('today-hero')).toBeVisible();
  await expect(page.locator('.period-row')).toHaveCount(6);
  await expect(page.locator('.period-row[data-period="2"] .tag-free')).toBeVisible();
  await expect(page.getByTestId('offline-pill')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  // The app still works offline: add homework and check marks.
  await page.locator('#tabs [data-tab="homework"]').click();
  await page.locator('#hw-subject').selectOption('sub_eng');
  await page.locator('#hw-title').fill('Offline task: read chapter 5');
  await page.locator('#hw-due').fill(dateStr(1));
  await page.getByRole('button', { name: 'Add homework' }).click();
  await expect(page.getByTestId('hw-open-list')).toContainText('Offline task: read chapter 5');
  await expect(page.getByTestId('hw-open-list').locator('.hw-item')).toHaveCount(2);

  await page.locator('#tabs [data-tab="exams"]').click();
  await expect(page.getByTestId('overall-percentage')).toHaveText('77.78%');
  await expect(page.getByTestId('best-of-five')).toHaveText('77%');

  // Back online: the offline addition is kept.
  await context.setOffline(false);
  await page.reload();
  await expect(page.getByTestId('today-date')).toBeVisible();
  await page.locator('#tabs [data-tab="homework"]').click();
  await expect(page.getByTestId('hw-open-list')).toContainText('Offline task: read chapter 5');
  await expect(page.getByTestId('hw-open-list')).toContainText('Ex 6.2 Q1 to Q5');
  await page.locator('#tabs [data-tab="more"]').click();
  await page.locator('input[name="theme"][value="auto"]').check();
  await expect(page.locator('input[name="theme"][value="auto"]')).toBeChecked();
  await expect(page.getByTestId('offline-pill')).toBeHidden();

  expect(pageErrors).toEqual([]);
});

test('Bell: backup export, erase and import back on a fresh start', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Set up your school timetable' })).toBeVisible();

  // Save the default timetable: 8 periods, 5 subjects, Monday to Saturday.
  await page.getByTestId('setup-save').click();
  await expect(page.getByTestId('today-date')).toBeVisible();

  await page.locator('#tabs [data-tab="homework"]').click();
  await page.locator('#hw-title').fill('Backup task');
  await page.locator('#hw-due').fill(dateStr(0));
  await page.getByRole('button', { name: 'Add homework' }).click();
  await expect(page.getByTestId('hw-open-list')).toContainText('Backup task');

  await page.locator('#tabs [data-tab="more"]').click();

  // A file that is not a Bell backup is rejected.
  await page.getByTestId('import-input').setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('hello') });
  await expect(page.getByTestId('import-message')).toHaveText('This file is not valid JSON.');
  await page.getByTestId('import-input').setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'other', version: 1, data: {} })) });
  await expect(page.getByTestId('import-message')).toHaveText('This file is not a Bell backup.');
  await expect(page.getByTestId('import-confirm')).toBeHidden();

  // Export.
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-btn').click()]);
  expect(download.suggestedFilename()).toMatch(/^bell-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const filePath = await download.path();
  const text = await readFile(filePath, 'utf8');
  const backup = JSON.parse(text);
  expect(backup.app).toBe('bell-timetable');
  expect(backup.version).toBe(1);
  expect(backup.data.homework[0].title).toBe('Backup task');
  expect(backup.data.settings.periodsPerDay).toBe(8);
  expect(backup.data.subjects).toHaveLength(5);

  // Erase everything, back to a fresh first run.
  await page.getByTestId('erase-btn').click();
  await expect(page.getByTestId('erase-confirm')).toBeVisible();
  await page.getByTestId('erase-yes').click();
  await expect(page.getByRole('heading', { name: 'Set up your school timetable' })).toBeVisible();

  // Restore from the backup file before setting anything up.
  await page.getByTestId('setup-restore').click();
  await expect(page.getByTestId('restore-banner')).toBeVisible();
  await page.getByTestId('import-input').setInputFiles(filePath);
  await expect(page.getByTestId('import-confirm')).toBeVisible();
  await expect(page.getByTestId('import-confirm')).toContainText('Importing replaces everything on this device');
  await page.getByTestId('import-confirm-btn').click();
  await expect(page.getByTestId('today-date')).toBeVisible();
  await expect(page.locator('#toast')).toContainText('Backup imported');
  await expect(page.locator('#tabs')).toBeVisible();

  await page.locator('#tabs [data-tab="homework"]').click();
  await expect(page.getByTestId('hw-open-list')).toContainText('Backup task');
  await expect(page.getByTestId('hw-open-list').locator('.hw-item')).toHaveCount(1);

  // And it is really saved on the device.
  await page.reload();
  await expect(page.getByTestId('today-date')).toBeVisible();
  await expect(page.locator('.period-row')).toHaveCount(8);
  await page.locator('#tabs [data-tab="homework"]').click();
  await expect(page.getByTestId('hw-open-list')).toContainText('Backup task');
});
