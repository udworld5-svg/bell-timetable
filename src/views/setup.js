// Bell: timetable setup and editor. Used for first-run onboarding and for later edits.

import {
  WEEKDAYS, WEEKDAY_NAMES, WEEKDAY_SHORT, addMinutesToTime, formatTime12Str, normalizeTime,
} from '../logic.js';
import {
  COLOR_PALETTE, MAX_PERIODS, MAX_ROTATION_DAYS, buildSetupState, createId, defaultPeriodTimes, setupErrors,
} from '../state.js';
import { esc } from '../ui.js';
import { ICONS } from '../icons.js';

function cloneGrid(grid) {
  const out = {};
  for (const [key, row] of Object.entries(grid || {})) out[key] = Array.isArray(row) ? [...row] : [];
  return out;
}

function resizeTimes(times, count) {
  const out = (Array.isArray(times) ? times : []).slice(0, count).map((t) => ({ start: t.start, end: t.end }));
  let cursor = out.length ? out[out.length - 1].end : '08:00';
  while (out.length < count) {
    const end = addMinutesToTime(cursor, 45);
    if (!end) break;
    out.push({ start: cursor, end });
    cursor = end;
  }
  return out;
}

function shellHTML(firstRun) {
  return `<section class="setup${firstRun ? ' setup-first' : ''}" aria-labelledby="setup-title">
    <header class="view-head">
      <p class="eyebrow">${firstRun ? 'Welcome to Bell' : 'Timetable'}</p>
      <h1 id="setup-title" tabindex="-1">${firstRun ? 'Set up your school timetable' : 'Edit your timetable'}</h1>
      <p class="lead">${firstRun
    ? 'Tell Bell about your school days, period times and subjects. It takes about two minutes. Everything stays on this device and works without internet.'
    : 'Change your school days, period times, subjects or the timetable itself. Your homework, exams and marks are kept.'}</p>
      ${firstRun ? '<button type="button" class="btn btn-ghost btn-inline" id="setup-restore" data-testid="setup-restore">' + ICONS.upload + '<span>Restore from a backup file</span></button>' : ''}
    </header>

    <form id="setup-form" class="setup-form" novalidate>
      <div id="setup-errors" class="error-box" role="alert" tabindex="-1" hidden></div>

      <section class="card setup-section" aria-labelledby="s-plan">
        <h2 id="s-plan"><span class="step-num" aria-hidden="true">1</span>Plan your week</h2>
        <fieldset class="fieldset">
          <legend class="legend">How does your timetable repeat?</legend>
          <div class="choice-grid">
            <label class="choice">
              <input type="radio" name="mode" value="rotation">
              <span class="choice-body"><span class="choice-title">Rotation days</span><span class="choice-text">For example Day 1 to Day 6. Each weekday follows the next rotation day.</span></span>
            </label>
            <label class="choice">
              <input type="radio" name="mode" value="weekly">
              <span class="choice-body"><span class="choice-title">Fixed weekly</span><span class="choice-text">The same timetable every week, Monday to Saturday.</span></span>
            </label>
          </div>
        </fieldset>
        <div class="field-row">
          <div class="field" id="rotation-days-field">
            <label for="in-rotation-days">Rotation days</label>
            <select id="in-rotation-days">
              ${Array.from({ length: MAX_ROTATION_DAYS }, (_, i) => `<option value="${i + 1}">Day 1 to Day ${i + 1}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="in-periods">Periods per day</label>
            <select id="in-periods">
              ${Array.from({ length: MAX_PERIODS }, (_, i) => `<option value="${i + 1}">${i + 1} ${i === 0 ? 'period' : 'periods'}</option>`).join('')}
            </select>
          </div>
        </div>
        <fieldset class="fieldset">
          <legend class="legend">School days</legend>
          <div class="day-checks" id="day-checks">
            ${WEEKDAYS.map((day) => `<label class="check-chip"><input type="checkbox" data-day="${day}"><span>${WEEKDAY_SHORT[day]}</span></label>`).join('')}
          </div>
        </fieldset>
        <div id="rotation-map-wrap">
          <h3 class="subhead">Which rotation day is each weekday?</h3>
          <p class="hint">Match this to your school timetable. If your school runs odd and even weeks, the same Day 1 to Day 6 order simply continues from week to week.</p>
          <div id="rotation-map" class="map-grid"></div>
        </div>
      </section>

      <section class="card setup-section" aria-labelledby="s-times">
        <h2 id="s-times"><span class="step-num" aria-hidden="true">2</span>Period times</h2>
        <div class="time-fill">
          <div class="field">
            <label for="in-first-start">First period starts</label>
            <input type="time" id="in-first-start" value="08:00">
          </div>
          <div class="field">
            <label for="in-length">Length (minutes)</label>
            <input type="number" id="in-length" value="45" min="5" max="240" step="5" inputmode="numeric">
          </div>
          <button type="button" class="btn btn-secondary" id="fill-times">Fill times</button>
        </div>
        <p class="hint">Use “Fill times” for equal periods, or edit any row by hand. A period must end after it starts.</p>
        <div id="period-times" class="period-times"></div>
      </section>

      <section class="card setup-section" aria-labelledby="s-subjects">
        <h2 id="s-subjects"><span class="step-num" aria-hidden="true">3</span>Subjects and colours</h2>
        <p class="hint">Type each subject name. Tap the colour square to pick a colour.</p>
        <ul id="subject-list" class="subject-edit-list"></ul>
        <button type="button" class="btn btn-secondary" id="add-subject">${ICONS.plus}<span>Add subject</span></button>
      </section>

      <section class="card setup-section" aria-labelledby="s-grid">
        <h2 id="s-grid"><span class="step-num" aria-hidden="true">4</span>Timetable</h2>
        <p class="hint" id="grid-hint"></p>
        <div id="tt-grid" class="tt-grid"></div>
      </section>

      <div class="setup-actions">
        <button type="submit" class="btn btn-primary btn-wide" id="setup-save" data-testid="setup-save">${firstRun ? 'Save and open Today' : 'Save changes'}</button>
        ${firstRun ? '' : '<button type="button" class="btn btn-ghost" id="setup-cancel">Cancel</button>'}
      </div>
    </form>
  </section>`;
}

export function mount(root, ctx, opts = {}) {
  const firstRun = !!opts.firstRun;
  const st = ctx.state;
  const settings = st.settings;
  const draft = {
    mode: settings.mode,
    periodsPerDay: settings.periodsPerDay,
    rotationDays: settings.rotationDays,
    periodTimes: resizeTimes(settings.periodTimes, settings.periodsPerDay),
    schoolDays: { ...settings.schoolDays },
    rotationMap: { ...settings.rotationMap },
    subjects: st.subjects.map((s) => ({ ...s })),
    rotation: cloneGrid(st.timetable.rotation),
    weekly: cloneGrid(st.timetable.weekly),
  };

  root.innerHTML = shellHTML(firstRun);
  const form = root.querySelector('#setup-form');
  const errorsEl = root.querySelector('#setup-errors');
  const rotationDaysField = root.querySelector('#rotation-days-field');
  const rotationDaysSel = root.querySelector('#in-rotation-days');
  const periodsSel = root.querySelector('#in-periods');
  const dayChecksEl = root.querySelector('#day-checks');
  const mapWrap = root.querySelector('#rotation-map-wrap');
  const mapEl = root.querySelector('#rotation-map');
  const firstStartEl = root.querySelector('#in-first-start');
  const lengthEl = root.querySelector('#in-length');
  const fillBtn = root.querySelector('#fill-times');
  const periodTimesEl = root.querySelector('#period-times');
  const subjectListEl = root.querySelector('#subject-list');
  const addSubjectBtn = root.querySelector('#add-subject');
  const gridHintEl = root.querySelector('#grid-hint');
  const gridEl = root.querySelector('#tt-grid');
  const cancelBtn = root.querySelector('#setup-cancel');

  function gridFor(mode) {
    return mode === 'rotation' ? draft.rotation : draft.weekly;
  }

  function cellValue(key, index) {
    const row = gridFor(draft.mode)[key];
    const value = Array.isArray(row) ? row[index] : null;
    return value && draft.subjects.some((s) => s.id === value) ? value : '';
  }

  function setCell(key, index, value) {
    const grid = gridFor(draft.mode);
    if (!Array.isArray(grid[key])) grid[key] = Array.from({ length: draft.periodsPerDay }, () => null);
    while (grid[key].length < draft.periodsPerDay) grid[key].push(null);
    grid[key][index] = value || null;
  }

  function updateModeUI() {
    rotationDaysField.hidden = draft.mode !== 'rotation';
    mapWrap.hidden = draft.mode !== 'rotation';
  }

  function renderPeriodTimes() {
    periodTimesEl.innerHTML = draft.periodTimes.map((pt, i) => `<div class="pt-row">
      <span class="pt-label">Period ${i + 1}</span>
      <div class="pt-inputs">
        <label class="sr-only" for="pt-start-${i}">Period ${i + 1} start time</label>
        <input id="pt-start-${i}" type="time" data-pt-start="${i}" value="${esc(pt.start)}">
        <span class="pt-to" aria-hidden="true">to</span>
        <label class="sr-only" for="pt-end-${i}">Period ${i + 1} end time</label>
        <input id="pt-end-${i}" type="time" data-pt-end="${i}" value="${esc(pt.end)}">
      </div>
    </div>`).join('');
  }

  function renderMap() {
    if (draft.mode !== 'rotation') {
      mapWrap.hidden = true;
      return;
    }
    mapWrap.hidden = false;
    const days = WEEKDAYS.filter((d) => draft.schoolDays[d]);
    if (!days.length) {
      mapEl.innerHTML = '<p class="hint">Tick at least one school day to map rotation days.</p>';
      return;
    }
    mapEl.innerHTML = days.map((d) => {
      let value = Number(draft.rotationMap[d]);
      if (!Number.isInteger(value) || value < 1 || value > draft.rotationDays) value = 1;
      draft.rotationMap[d] = value;
      const options = Array.from({ length: draft.rotationDays }, (_, i) => `<option value="${i + 1}"${i + 1 === value ? ' selected' : ''}>Day ${i + 1}</option>`).join('');
      return `<div class="field">
        <label for="rm-${d}">${WEEKDAY_NAMES[d]}</label>
        <select id="rm-${d}" data-rmap="${d}">${options}</select>
      </div>`;
    }).join('');
  }

  function renderSubjects(focusId) {
    subjectListEl.innerHTML = draft.subjects.map((s, idx) => {
      const label = s.name.trim() || `new subject ${idx + 1}`;
      return `<li class="subject-edit" data-sid="${esc(s.id)}" style="--c:${esc(s.color)}">
        <div class="subject-row">
          <button type="button" class="color-btn" data-color-toggle="${esc(s.id)}" aria-label="Change colour for ${esc(label)}" aria-expanded="false" style="--c:${esc(s.color)}"></button>
          <label class="sr-only" for="sub-name-${esc(s.id)}">Subject name</label>
          <input id="sub-name-${esc(s.id)}" type="text" maxlength="40" value="${esc(s.name)}" data-subject-name="${esc(s.id)}" placeholder="Subject name" autocomplete="off">
          <button type="button" class="icon-btn btn-danger-text" data-subject-remove="${esc(s.id)}" aria-label="Remove ${esc(label)}"${draft.subjects.length <= 1 ? ' disabled' : ''}>${ICONS.trash}</button>
        </div>
        <div class="palette" data-palette="${esc(s.id)}" hidden role="group" aria-label="Colours for ${esc(label)}">
          ${COLOR_PALETTE.map((c, i) => `<button type="button" class="color-btn color-btn-small${c === s.color ? ' is-active' : ''}" data-color="${c}" data-for="${esc(s.id)}" style="--c:${c}" aria-label="Colour ${i + 1}" aria-pressed="${c === s.color}"></button>`).join('')}
        </div>
      </li>`;
    }).join('');
    if (focusId) {
      const input = subjectListEl.querySelector(`[data-subject-name="${CSS.escape(focusId)}"]`);
      if (input) input.focus();
    }
  }

  function renderGrid() {
    const keys = draft.mode === 'rotation'
      ? Array.from({ length: draft.rotationDays }, (_, i) => String(i + 1))
      : WEEKDAYS.filter((d) => draft.schoolDays[d]);
    gridHintEl.textContent = draft.mode === 'rotation'
      ? 'Fill each rotation day. Leave a period on “Free” when there is no class.'
      : 'Fill each school day. Leave a period on “Free” when there is no class.';
    if (!keys.length) {
      gridEl.innerHTML = '<p class="hint">Tick at least one school day above.</p>';
      return;
    }
    gridEl.innerHTML = keys.map((key) => {
      const title = draft.mode === 'rotation' ? `Day ${key}` : WEEKDAY_NAMES[key];
      const cells = draft.periodTimes.map((pt, i) => {
        const value = cellValue(key, i);
        const subject = value ? draft.subjects.find((s) => s.id === value) : null;
        const options = `<option value="">Free</option>${draft.subjects.map((s) => `<option value="${esc(s.id)}"${s.id === value ? ' selected' : ''}>${esc(s.name.trim() || 'Untitled subject')}</option>`).join('')}`;
        return `<div class="tt-cell">
          <label class="tt-label" for="tt-${esc(key)}-${esc(String(i))}"><span class="tt-p">Period ${i + 1}</span><span class="tt-time">${esc(formatTime12Str(pt.start))} – ${esc(formatTime12Str(pt.end))}</span></label>
          <select id="tt-${esc(key)}-${esc(String(i))}" class="tt-select${subject ? ' has-subject' : ''}" data-tt="${esc(key)}" data-tt-i="${i}" style="--c:${subject ? esc(subject.color) : 'transparent'}">${options}</select>
        </div>`;
      }).join('');
      return `<div class="tt-day"><h3 class="tt-day-title">${esc(title)}</h3><div class="tt-cells">${cells}</div></div>`;
    }).join('');
  }

  function showErrors(errors) {
    errorsEl.innerHTML = `<p class="error-title">Please fix this before saving:</p><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>`;
    errorsEl.hidden = false;
    errorsEl.focus();
    try {
      errorsEl.scrollIntoView({ block: 'center' });
    } catch {
      // ignore
    }
  }

  // Initial values.
  rotationDaysSel.value = String(draft.rotationDays);
  periodsSel.value = String(draft.periodsPerDay);
  for (const box of dayChecksEl.querySelectorAll('input[data-day]')) box.checked = !!draft.schoolDays[box.dataset.day];
  for (const radio of form.querySelectorAll('input[name="mode"]')) radio.checked = radio.value === draft.mode;
  updateModeUI();
  renderPeriodTimes();
  renderMap();
  renderSubjects();
  renderGrid();

  form.addEventListener('change', (event) => {
    const t = event.target;
    if (t.name === 'mode') {
      draft.mode = t.value === 'weekly' ? 'weekly' : 'rotation';
      updateModeUI();
      renderMap();
      renderGrid();
      return;
    }
    if (t === rotationDaysSel) {
      draft.rotationDays = Number(t.value);
      for (const d of WEEKDAYS) {
        let v = Number(draft.rotationMap[d]);
        if (!Number.isInteger(v) || v < 1) v = draft.schoolDays[d] ? 1 : null;
        else if (v > draft.rotationDays) v = draft.rotationDays;
        draft.rotationMap[d] = v;
      }
      renderMap();
      renderGrid();
      return;
    }
    if (t === periodsSel) {
      const count = Number(t.value);
      draft.periodsPerDay = Math.min(MAX_PERIODS, Math.max(1, Number.isInteger(count) ? count : 1));
      draft.periodTimes = resizeTimes(draft.periodTimes, draft.periodsPerDay);
      renderPeriodTimes();
      renderGrid();
      return;
    }
    if (t.dataset.day) {
      const day = t.dataset.day;
      draft.schoolDays[day] = t.checked;
      if (draft.mode === 'rotation') {
        if (t.checked) {
          const v = Number(draft.rotationMap[day]);
          if (!Number.isInteger(v) || v < 1 || v > draft.rotationDays) draft.rotationMap[day] = 1;
        } else {
          draft.rotationMap[day] = null;
        }
        renderMap();
      }
      renderGrid();
      return;
    }
    if (t.dataset.rmap) {
      draft.rotationMap[t.dataset.rmap] = Number(t.value);
      return;
    }
    if (t.dataset.ptStart !== undefined) {
      draft.periodTimes[Number(t.dataset.ptStart)].start = t.value;
      renderGrid();
      return;
    }
    if (t.dataset.ptEnd !== undefined) {
      draft.periodTimes[Number(t.dataset.ptEnd)].end = t.value;
      renderGrid();
      return;
    }
    if (t.dataset.tt !== undefined) {
      setCell(t.dataset.tt, Number(t.dataset.ttI), t.value);
      const subject = t.value ? draft.subjects.find((s) => s.id === t.value) : null;
      t.classList.toggle('has-subject', !!subject);
      t.style.setProperty('--c', subject ? subject.color : 'transparent');
      return;
    }
    if (t.dataset.subjectName) {
      const subject = draft.subjects.find((s) => s.id === t.dataset.subjectName);
      if (subject) {
        subject.name = t.value;
        renderGrid();
      }
    }
  });

  form.addEventListener('input', (event) => {
    const t = event.target;
    if (t.dataset && t.dataset.subjectName) {
      const subject = draft.subjects.find((s) => s.id === t.dataset.subjectName);
      if (subject) subject.name = t.value;
    }
  });

  fillBtn.addEventListener('click', () => {
    const start = normalizeTime(firstStartEl.value);
    const length = Number(lengthEl.value);
    if (!start || !Number.isFinite(length) || length < 5 || length > 240) {
      ctx.toast('Enter a start time and a length from 5 to 240 minutes', 'error');
      return;
    }
    draft.periodTimes = defaultPeriodTimes(draft.periodsPerDay, start, Math.round(length));
    renderPeriodTimes();
    renderGrid();
    ctx.toast('Period times filled');
  });

  addSubjectBtn.addEventListener('click', () => {
    if (draft.subjects.length >= 40) {
      ctx.toast('You can add up to 40 subjects');
      return;
    }
    const used = new Set(draft.subjects.map((s) => s.color));
    const color = COLOR_PALETTE.find((c) => !used.has(c)) || COLOR_PALETTE[draft.subjects.length % COLOR_PALETTE.length];
    const id = createId('sub');
    draft.subjects.push({ id, name: '', color });
    renderSubjects(id);
    renderGrid();
  });

  subjectListEl.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-color-toggle]');
    if (toggle) {
      const palette = subjectListEl.querySelector(`[data-palette="${CSS.escape(toggle.dataset.colorToggle)}"]`);
      if (palette) {
        palette.hidden = !palette.hidden;
        toggle.setAttribute('aria-expanded', String(!palette.hidden));
      }
      return;
    }
    const swatch = event.target.closest('[data-color]');
    if (swatch) {
      const id = swatch.dataset.for;
      const subject = draft.subjects.find((s) => s.id === id);
      if (!subject) return;
      subject.color = swatch.dataset.color;
      const row = swatch.closest('.subject-edit');
      row.style.setProperty('--c', subject.color);
      const main = row.querySelector('[data-color-toggle]');
      main.style.setProperty('--c', subject.color);
      for (const b of row.querySelectorAll('[data-color]')) {
        const active = b.dataset.color === subject.color;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      }
      renderGrid();
      return;
    }
    const remove = event.target.closest('[data-subject-remove]');
    if (remove) {
      if (draft.subjects.length <= 1) {
        ctx.toast('Keep at least one subject');
        return;
      }
      const id = remove.dataset.subjectRemove;
      draft.subjects = draft.subjects.filter((s) => s.id !== id);
      for (const grid of [draft.rotation, draft.weekly]) {
        for (const key of Object.keys(grid)) grid[key] = grid[key].map((v) => (v === id ? null : v));
      }
      renderSubjects();
      renderGrid();
      ctx.toast('Subject removed');
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const errors = setupErrors(draft);
    if (errors.length) {
      showErrors(errors);
      return;
    }
    const next = buildSetupState(ctx.state, draft);
    if (!next) {
      showErrors(['Please check the period times, school days and subjects.']);
      return;
    }
    errorsEl.hidden = true;
    ctx.replaceState(next);
    ctx.go('today');
    ctx.toast(firstRun ? 'Timetable saved. Welcome to Bell!' : 'Timetable saved');
  });

  if (cancelBtn) cancelBtn.addEventListener('click', () => ctx.go('today'));
  const restoreBtn = root.querySelector('#setup-restore');
  if (restoreBtn) restoreBtn.addEventListener('click', () => ctx.openRestore());

  return () => {};
}
