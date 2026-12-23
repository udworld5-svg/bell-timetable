// Bell: More view. Theme, offline status, backup export/import, holidays and erase.

import { formatShortDate, isDateStr, parseDateStr, toDateStr } from '../logic.js';
import { backupFileName, backupSummary, exportBackup, parseBackup } from '../backup.js';
import { addHoliday, removeHoliday, setTheme } from '../state.js';
import { esc, emptyState } from '../ui.js';
import { ICONS } from '../icons.js';

const THEMES = [
  { value: 'auto', label: 'System', icon: 'auto', hint: 'Follows your device' },
  { value: 'light', label: 'Light', icon: 'sun', hint: 'Always light' },
  { value: 'dark', label: 'Dark', icon: 'moon', hint: 'Always dark' },
];

function swMessage(swState) {
  switch (swState) {
    case 'ready': return 'Offline mode is ready. Bell is saved on this device and opens without internet.';
    case 'pending': return 'Saving Bell for offline use…';
    case 'error': return 'Offline mode could not start in this browser. The app still works, but a reload needs internet.';
    case 'dev': return 'Offline mode is on in the built app. Run “npm run build” and open the built site to test it.';
    case 'unsupported': return 'This browser does not support offline mode.';
    default: return 'Checking offline mode…';
  }
}

function storageMessage(ctx) {
  const backend = ctx.storage.backend;
  if (backend === 'indexeddb') return 'Saved on this device with IndexedDB.';
  if (backend === 'localstorage') return 'Saved on this device with localStorage (IndexedDB is not available here).';
  return 'Storage is not available in this browser. Data will be lost when you close this page.';
}

function holidayListHTML(state) {
  if (!state.holidays.length) {
    return emptyState(ICONS.calendar, 'No holidays added', 'Add school holidays here and Bell will show a day off on those dates.');
  }
  return `<ul class="item-list">${state.holidays.map((h) => `<li class="item holiday-item">
    <div class="item-main">
      <p class="item-title">${esc(h.name || 'Holiday')}</p>
      <p class="item-meta"><span class="due">${esc(formatShortDate(h.date, { weekday: true }))}</span></p>
    </div>
    <button type="button" class="btn btn-small btn-ghost" data-holiday-remove="${esc(h.date)}" aria-label="Remove holiday on ${esc(formatShortDate(h.date))}">Remove</button>
  </li>`).join('')}</ul>`;
}

export function mount(root, ctx) {
  root.innerHTML = `<section class="more" aria-labelledby="more-heading">
    <header class="view-head">
      <p class="eyebrow">More</p>
      <h1 id="more-heading" tabindex="-1">Settings, backup and offline</h1>
      <p class="lead">Bell has no account and no server. Your timetable, homework and marks live only in this browser on this device.</p>
    </header>

    <section class="card more-card restore-banner" id="restore-banner" data-testid="restore-banner" hidden>
      <h2>You have not set up a timetable yet</h2>
      <p class="hint">Import a Bell backup file below to bring your data to this device, or go back and set up your timetable.</p>
      <button type="button" class="btn btn-secondary" id="back-to-setup" data-testid="back-to-setup">Back to setup</button>
    </section>

    <section class="card more-card" aria-labelledby="m-theme">
      <h2 id="m-theme">Appearance</h2>
      <div class="theme-options" role="radiogroup" aria-labelledby="m-theme">
        ${THEMES.map((t) => `<label class="theme-option">
          <input type="radio" name="theme" value="${t.value}">
          <span class="theme-body">${ICONS[t.icon]}<span class="theme-label">${t.label}</span><span class="theme-hint">${t.hint}</span></span>
        </label>`).join('')}
      </div>
    </section>

    <section class="card more-card" aria-labelledby="m-offline">
      <h2 id="m-offline">Offline and install</h2>
      <p class="status-line" id="sw-status" data-testid="sw-status"></p>
      <p class="status-line status-muted" id="storage-status" data-testid="storage-status"></p>
      <div id="install-slot"></div>
    </section>

    <section class="card more-card" aria-labelledby="m-backup">
      <h2 id="m-backup">Backup</h2>
      <p class="hint">Export saves every subject, timetable, homework task, exam and mark into one JSON file. Import puts it back on any device and replaces the data here.</p>
      <div class="backup-actions">
        <button type="button" class="btn btn-primary" id="export-btn" data-testid="export-btn">${ICONS.download}<span>Export backup (.json)</span></button>
        <label class="btn btn-secondary file-btn" for="import-input">${ICONS.upload}<span>Import backup</span></label>
        <input type="file" id="import-input" data-testid="import-input" accept=".json,application/json" class="sr-only">
      </div>
      <div class="confirm-box" id="import-confirm" data-testid="import-confirm" hidden>
        <p id="import-confirm-text"></p>
        <div class="confirm-actions">
          <button type="button" class="btn btn-primary" id="import-confirm-btn" data-testid="import-confirm-btn">Import and replace data</button>
          <button type="button" class="btn btn-ghost" id="import-cancel-btn">Cancel</button>
        </div>
      </div>
      <p class="status-line" id="import-message" role="status" data-testid="import-message" hidden></p>
    </section>

    <section class="card more-card" aria-labelledby="m-holidays">
      <h2 id="m-holidays">Holidays</h2>
      <p class="hint">On a holiday, Today shows a day off instead of your periods.</p>
      <form id="holiday-form" class="holiday-form" novalidate>
        <div class="field">
          <label for="holiday-date">Holiday date</label>
          <input id="holiday-date" name="date" type="date" required>
        </div>
        <div class="field">
          <label for="holiday-name">Name <span class="optional">(optional)</span></label>
          <input id="holiday-name" name="name" type="text" maxlength="60" placeholder="e.g. Republic Day" autocomplete="off">
        </div>
        <button type="submit" class="btn btn-secondary">Add holiday</button>
      </form>
      <p class="form-error" id="holiday-error" role="alert" hidden></p>
      <div id="holiday-list" data-testid="holiday-list"></div>
    </section>

    <section class="card more-card danger-card" aria-labelledby="m-erase">
      <h2 id="m-erase">Erase all data</h2>
      <p class="hint">This removes your timetable, homework, exams and marks from this device. You cannot undo it. Export a backup first if you want to keep a copy.</p>
      <button type="button" class="btn btn-secondary btn-danger" id="erase-btn" data-testid="erase-btn">Erase all data</button>
      <div class="confirm-box" id="erase-confirm" data-testid="erase-confirm" hidden>
        <p>Erase everything on this device and start again?</p>
        <div class="confirm-actions">
          <button type="button" class="btn btn-danger-solid" id="erase-yes" data-testid="erase-yes">Yes, erase everything</button>
          <button type="button" class="btn btn-ghost" id="erase-no">Cancel</button>
        </div>
      </div>
    </section>

    <section class="card more-card about-card" aria-labelledby="m-about">
      <h2 id="m-about">About Bell</h2>
      <p class="hint">Bell is free and open source (MIT licence). It has no account, no ads, no tracking and no external API. Built for students in classes 6 to 12 in India.</p>
      <p class="hint">Source code: <a href="https://github.com/udworld5-svg/bell-timetable" rel="noopener noreferrer" target="_blank">github.com/udworld5-svg/bell-timetable</a></p>
    </section>
  </section>`;

  const swStatus = root.querySelector('#sw-status');
  const storageStatus = root.querySelector('#storage-status');
  const installSlot = root.querySelector('#install-slot');
  const exportBtn = root.querySelector('#export-btn');
  const importInput = root.querySelector('#import-input');
  const importConfirm = root.querySelector('#import-confirm');
  const importConfirmText = root.querySelector('#import-confirm-text');
  const importConfirmBtn = root.querySelector('#import-confirm-btn');
  const importCancelBtn = root.querySelector('#import-cancel-btn');
  const importMessage = root.querySelector('#import-message');
  const holidayForm = root.querySelector('#holiday-form');
  const holidayDate = root.querySelector('#holiday-date');
  const holidayName = root.querySelector('#holiday-name');
  const holidayError = root.querySelector('#holiday-error');
  const holidayList = root.querySelector('#holiday-list');
  const eraseBtn = root.querySelector('#erase-btn');
  const eraseConfirm = root.querySelector('#erase-confirm');
  const eraseYes = root.querySelector('#erase-yes');
  const eraseNo = root.querySelector('#erase-no');

  let pendingImport = null;

  function renderStatus() {
    swStatus.textContent = swMessage(ctx.swState);
    swStatus.dataset.sw = ctx.swState || 'unknown';
    storageStatus.textContent = storageMessage(ctx);
    if (ctx.installPrompt) {
      installSlot.innerHTML = '<button type="button" class="btn btn-secondary" id="install-btn">' + ICONS.phone + '<span>Install Bell on this device</span></button>';
      root.querySelector('#install-btn').addEventListener('click', async () => {
        const prompt = ctx.installPrompt;
        ctx.installPrompt = null;
        try {
          await prompt.prompt();
          const choice = await prompt.userChoice;
          ctx.toast(choice && choice.outcome === 'accepted' ? 'Installing Bell…' : 'Install cancelled');
        } catch {
          ctx.toast('Install is not available right now');
        }
        renderStatus();
      });
    } else {
      installSlot.innerHTML = `<p class="hint install-hint">${ICONS.phone} <span>To install Bell, open your browser menu and choose “Install app” or “Add to Home screen”.</span></p>`;
    }
  }

  function renderTheme() {
    for (const radio of root.querySelectorAll('input[name="theme"]')) radio.checked = radio.value === ctx.state.settings.theme;
    const banner = root.querySelector('#restore-banner');
    if (banner) banner.hidden = ctx.state.setupComplete;
  }

  function renderHolidays() {
    holidayList.innerHTML = holidayListHTML(ctx.state);
  }

  function showImportMessage(text, isError) {
    importMessage.textContent = text;
    importMessage.dataset.kind = isError ? 'error' : 'ok';
    importMessage.hidden = !text;
  }

  for (const radio of root.querySelectorAll('input[name="theme"]')) {
    radio.addEventListener('change', () => {
      if (radio.checked) ctx.update((s) => setTheme(s, radio.value));
    });
  }

  exportBtn.addEventListener('click', () => {
    const json = exportBackup(ctx.state, ctx.now());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = backupFileName(ctx.now());
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    ctx.toast('Backup file exported');
  });

  importInput.addEventListener('change', async () => {
    const file = importInput.files && importInput.files[0];
    if (!file) return;
    let text = '';
    try {
      text = await file.text();
    } catch {
      showImportMessage('Bell could not read this file.', true);
      importInput.value = '';
      return;
    }
    importInput.value = '';
    const result = parseBackup(text);
    if (!result.ok) {
      pendingImport = null;
      importConfirm.hidden = true;
      showImportMessage(result.error, true);
      return;
    }
    pendingImport = result;
    showImportMessage('', false);
    let from = '';
    if (result.meta.exportedAt) {
      const when = new Date(result.meta.exportedAt);
      if (!Number.isNaN(when.getTime())) from = ` from ${formatShortDate(toDateStr(when), { weekday: true })}`;
    }
    const summary = backupSummary(result.meta);
    importConfirmText.textContent = `Found a Bell backup${from}${summary ? ` with ${summary}` : ''}. Importing replaces everything on this device.`;
    importConfirm.hidden = false;
    importConfirmBtn.focus();
  });

  importConfirmBtn.addEventListener('click', () => {
    if (!pendingImport) return;
    const imported = pendingImport;
    pendingImport = null;
    importConfirm.hidden = true;
    ctx.replaceState(imported.data);
    if (!ctx.state.setupComplete) {
      ctx.go('timetable');
      ctx.toast('Backup imported. Finish setting up your timetable.');
      return;
    }
    showImportMessage('Backup imported. Your data was replaced with the backup.', false);
    ctx.go('today');
    ctx.toast('Backup imported. Your data is back.');
  });

  importCancelBtn.addEventListener('click', () => {
    pendingImport = null;
    importConfirm.hidden = true;
    showImportMessage('Import cancelled. Nothing was changed.', false);
  });

  holidayForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const date = holidayDate.value;
    const year = parseDateStr(date) ? parseDateStr(date).getFullYear() : 0;
    if (!isDateStr(date)) {
      holidayError.textContent = 'Choose the holiday date.';
      holidayError.hidden = false;
      holidayDate.focus();
      return;
    }
    if (year < 2000 || year > 2100) {
      holidayError.textContent = 'Choose a date between 2000 and 2100.';
      holidayError.hidden = false;
      holidayDate.focus();
      return;
    }
    if (ctx.state.holidays.some((h) => h.date === date)) {
      holidayError.textContent = 'That date is already a holiday.';
      holidayError.hidden = false;
      return;
    }
    holidayError.hidden = true;
    ctx.update((s) => addHoliday(s, { date, name: holidayName.value }));
    holidayName.value = '';
    ctx.toast('Holiday added');
  });

  holidayList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-holiday-remove]');
    if (!button) return;
    ctx.update((s) => removeHoliday(s, button.dataset.holidayRemove));
    ctx.toast('Holiday removed');
  });

  eraseBtn.addEventListener('click', () => {
    eraseConfirm.hidden = false;
    eraseYes.focus();
  });
  eraseNo.addEventListener('click', () => {
    eraseConfirm.hidden = true;
    eraseBtn.focus();
  });
  eraseYes.addEventListener('click', async () => {
    eraseConfirm.hidden = true;
    await ctx.resetAll();
    ctx.toast('All data erased');
  });

  const backToSetup = root.querySelector('#back-to-setup');
  if (backToSetup) backToSetup.addEventListener('click', () => ctx.go('timetable'));

  renderTheme();
  renderStatus();
  renderHolidays();

  const unsubscribe = ctx.subscribe(() => {
    renderTheme();
    renderStatus();
    renderHolidays();
  });

  return () => unsubscribe();
}
