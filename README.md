# Bell

**A free, offline-first school timetable, homework and exam tracker for Indian students in classes 6 to 12.**

No account. No server. No internet needed after the first load. Everything stays on your device.

- **Live app:** https://udworld5-svg.github.io/bell-timetable/
- **Track:** Open ended, Syntax Hacks 2026 (Devpost id 32103)
- **Licence:** MIT

![Bell: Today view](screenshots/01-today.png)

## The problem

Indian schools hand out a printed timetable, and students copy homework and exam dates into notebooks. The timetable is not static: it rotates (Day 1 to Day 6), some weeks are odd or even, periods get swapped, and exam dates move. School apps usually need a login and an internet connection, and they stop working offline. Bell fixes that with one small web app that runs in the browser and works with no network.

## What Bell does

1. **Timetable setup.** Pick periods per day (1 to 12), the time for each period, and your subjects with a colour for each. Choose a **rotation** timetable (Day 1 to Day 6, each weekday mapped to a rotation day) or a **fixed weekly** timetable. Fill the grid once. You can edit everything later; homework, exams and marks are kept.
2. **Today view.** Shows the live period with a countdown ("Period 3 of 7 · Day 3", "Mathematics", "13 min left"), the next period, and the full day with times. One tap marks any period as **no class / free** for that date, and one tap undoes it. Holidays show a day off and tell you the next school day.
3. **Homework.** Add tasks per subject with a due date and optional notes. The list is sorted by due date. Overdue tasks turn red ("Overdue by 2 days"). Tick a task to complete it; **Undo** moves it back.
4. **Exams and marks.** Add an exam with a date, subject and syllabus note. See a countdown in days. After the paper, save marks scored and the total to see the percentage. Bad values get a plain message ("Marks scored cannot be more than the total.").
5. **Marks summary.** Subject-wise average, overall percentage (total scored ÷ total marks), and a **Best of 5** average (the mean of your five best subject averages; it uses fewer subjects until five subjects have marks).
6. **Fully offline.** A generated service worker precaches every built file. The app opens after a hard reload with the network off. The web app manifest and maskable icon let you install it to the home screen. A header badge shows "Offline, still working" when the network is gone.
7. **Backup.** Export all data to a versioned JSON file (`bell-backup-YYYY-MM-DD.json`, `version: 1`) and import it back, also on a new phone before setup. Bad or newer files are rejected with a message. Importing asks for confirmation and replaces the data on the device.
8. **Also included:** light and dark themes (System, Light, Dark), school holidays, a "restore from backup" entry on the first screen, an erase-all option, and an install hint.

## Screenshots

All screenshots are captured from the built app with real demo data for Wednesday 23 December 2026, 10:02 am (Day 3).

| | |
|---|---|
| ![Today view](screenshots/01-today.png) **Today:** live period, countdown, next period, full day | ![Homework](screenshots/04-homework.png) **Homework:** overdue in red, tick to complete, undo |
| ![Exams](screenshots/05-exams.png) **Exams:** countdown in days, marks and percentage | ![Marks summary](screenshots/06-marks-summary.png) **Marks summary:** overall 86.09%, best of 5 85.8% |
| ![Timetable setup](screenshots/02-timetable-setup.png) **Timetable setup:** rotation or weekly, school days, period times | ![Timetable grid](screenshots/03-timetable-grid.png) **Subjects and timetable grid:** colours, rotation days |
| ![Offline](screenshots/08-offline-today.png) **Offline:** hard reload with the network off | ![Offline status](screenshots/09-offline-more.png) **Offline status:** cache ready, data in IndexedDB |

More: [full day list](screenshots/01-today-fullday.png) · [backup and offline settings](screenshots/07-more-backup.png) · [dark theme](screenshots/10-today-dark.png) · [desktop layout](screenshots/11-desktop-today.png)

### Demo video (2:55)

[`demo/bell-demo.mp4`](demo/bell-demo.mp4), 1920×1080, 30 fps, H.264 + AAC, with an English voice-over. It shows the problem first, then the app, then the offline proof. The screenshots use a fixed clock (10:02 on 23 December 2026) so the countdown is easy to read; the offline part is a real offline reload of the built app.

## Install on a phone

1. Open https://udworld5-svg.github.io/bell-timetable/ in Chrome (Android) or Safari (iPhone).
2. Chrome: menu → **Install app** or **Add to Home screen**. Safari: Share → **Add to Home Screen**.
3. Open Bell once while online. After that it opens without internet.

The **More** tab shows when offline mode is ready.

## Run it locally

Needs Node.js 20 or newer.

```bash
npm install
npm run dev        # local dev server
npm run build      # production build into dist/ (also writes dist/sw.js)
npm run preview    # serve dist/ locally
```

The Vite `base` is `./`, so the built site works from any subpath, such as `/bell-timetable/` on GitHub Pages. `scripts/serve-subpath.mjs` serves `dist/` under `/bell-timetable/` to test that path locally:

```bash
npm run build && node scripts/serve-subpath.mjs 4173
# http://localhost:4173/bell-timetable/
```

## Tests

```bash
npm test           # unit tests (Vitest, 90 tests, 469 assertions)
npm run test:e2e   # Playwright end-to-end tests (builds, serves under /bell-timetable/, 2 tests, 138 assertions)
```

**Unit tests** (`tests/unit/`, 3 files):

- `logic.test.js` (44 tests): date helpers, clock time parsing and 12 hour formatting, rotation day and weekly mode mapping, holidays and days off, the day plan, live period, minutes left, next period, break and boundary seconds, midnight rollover, free period marks, next school day.
- `data.test.js` (35 tests): marks validation, percentages, subject averages, overall percentage, best of 5, exam countdown and ordering, homework status, sorting, completion and undo logic, backup export and import (round trip, version checks, bad files), state defaults, cleaning and setup validation.
- `storage.test.js` (11 tests): IndexedDB save/load/clear (via `fake-indexeddb`), localStorage fallback when IndexedDB is missing or broken, memory fallback when storage is full or blocked.

**Playwright test** (`tests/e2e/bell.spec.js`, 2 tests):

1. Full journey on a 390×844 viewport: set up a 6 period rotation timetable with a new subject and colour, save it, see Today and mark a period free, add two homework tasks (one overdue), tick it, undo, tick again, add two exams, save marks (including a rejected bad value), check 84% and 70%, overall 77.78% and best of 5 77%, reload and confirm everything is still there, wait for the service worker, switch the network **off**, hard reload, confirm the app still opens and still adds homework offline, then go back online and confirm the offline task is saved.
2. Backup export, erase, and import back from a fresh start: invalid files are rejected, the exported JSON has `version: 1`, erasing returns to setup, and importing the file restores the data.

The first end-to-end test runs against the real built site served from `/bell-timetable/` and uses Playwright's offline mode for the offline step. A Sunday is not a school day by default, so the test ticks Sunday in setup to keep the Today checks independent of the day it runs on.

## How it works

| File | Role |
|---|---|
| `src/logic.js` | Pure functions: rotation day, day plan, live period, minutes left, next period, midnight and holiday handling, free period marks. No DOM, no storage. |
| `src/marks.js` | Pure functions: percentages, marks validation, subject averages, overall percentage, best of 5, exam countdowns, exam order. |
| `src/homework.js` | Pure functions: due status, overdue, sorting, open/done split. |
| `src/state.js` | Data shape, defaults, cleaning (`normalizeState`), pure updates, setup validation. |
| `src/backup.js` | Versioned export and import (`app`, `version`, `exportedAt`, `data`). |
| `src/storage.js` | One storage module: IndexedDB (`bell-db`) first, localStorage fallback, in-memory fallback. |
| `src/views/*.js` | Today, Homework, Exams, Timetable setup, More. Plain DOM, no framework. |
| `vite.config.js` | Relative base and a small build plugin that writes `dist/sw.js` with a hash based precache list of every built file. |

**Service worker.** On install it caches every file in the build (`./`, `index.html`, hashed JS and CSS, manifest, icons). Page loads try the network first and fall back to the cached shell. Assets are cache first. On activate, old `bell-*` caches are removed.

**Storage.** Data is saved as one JSON document under the `state` key. If IndexedDB cannot open, the same document goes to `localStorage` under `bell:state:v1`.

**Data stays on the device.** There is no backend, no analytics, no external API, and no web font. The only network requests are for the app's own files.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Builds `dist/` and generates `dist/sw.js` |
| `npm run preview` | Serves `dist/` |
| `npm test` | Unit tests |
| `npm run test:e2e` | Playwright tests |
| `npm run screenshots` | Rebuilds the screenshots in `screenshots/` (needs `dist/` from `npm run build`) |
| `npm run video` | Rebuilds `demo/bell-demo.mp4` (needs `screenshots/`, plus `ffmpeg`, `ffprobe` and `edge-tts` on the PATH) |

To regenerate icons: `node scripts/make-icons.mjs`.

## Limits

- App text is English only, as requested.
- Data lives in one browser on one device. Use **More → Export backup** to move it, or install the app and keep using the same browser.
- Installing to the home screen is done from the browser menu. On iOS, use Safari's Share → Add to Home Screen.
- The optional `edge-tts` voice-over tool (used only by `npm run video`) needs internet the first time it runs. The app itself never needs it.

## Licence

MIT. See [LICENSE](LICENSE).
