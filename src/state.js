// Bell: data shape, defaults, cleaning and pure state updates.

import {
  WEEKDAYS, addMinutesToTime, isDateStr, normalizeTime, toMinutes, pad2,
} from './logic.js';
import { validateMarks, hasMarks } from './marks.js';

export const APP_ID = 'bell-timetable';
export const DATA_VERSION = 1;
export const DEFAULT_COLOR = '#475569';

// Ten colours that are dark enough for white text (WCAG AA contrast).
export const COLOR_PALETTE = [
  '#1d4ed8', '#b91c1c', '#047857', '#6d28d9', '#c2410c',
  '#0f766e', '#be185d', '#4d7c0f', '#4338ca', '#a21caf',
];

export const MAX_PERIODS = 12;
export const MAX_ROTATION_DAYS = 6;

export function sanitizeColor(color, fallback = DEFAULT_COLOR) {
  return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : fallback;
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function createId(prefix = 'id') {
  const time = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${time}${rand}`;
}

// Evenly spaced periods starting at `start` with `length` minutes each.
export function defaultPeriodTimes(count, start = '08:00', length = 45) {
  const n = clampInt(count, 1, MAX_PERIODS, 8);
  const minutes = clampInt(length, 5, 240, 45);
  let cursor = normalizeTime(start) || '08:00';
  const times = [];
  for (let i = 0; i < n; i += 1) {
    const end = addMinutesToTime(cursor, minutes);
    times.push({ start: cursor, end });
    cursor = end;
  }
  return times;
}

export function validatePeriodTimes(times, count) {
  if (!Array.isArray(times) || times.length !== count) return 'Set a start and end time for every period.';
  for (let i = 0; i < count; i += 1) {
    const start = toMinutes(times[i] && times[i].start);
    const end = toMinutes(times[i] && times[i].end);
    if (start === null || end === null) return `Period ${i + 1} needs a valid start and end time.`;
    if (end <= start) return `Period ${i + 1} must end after it starts.`;
  }
  return null;
}

function sanitizePeriodTimes(raw, count) {
  const fallback = defaultPeriodTimes(count);
  if (!Array.isArray(raw)) return fallback;
  return fallback.map((def, i) => {
    const item = raw[i];
    const start = normalizeTime(item && item.start);
    const end = normalizeTime(item && item.end);
    if (start && end && toMinutes(end) > toMinutes(start)) return { start, end };
    return def;
  });
}

export function createDefaultState() {
  const subjects = [
    { id: 'sub_math', name: 'Mathematics', color: COLOR_PALETTE[0] },
    { id: 'sub_sci', name: 'Science', color: COLOR_PALETTE[1] },
    { id: 'sub_eng', name: 'English', color: COLOR_PALETTE[2] },
    { id: 'sub_sst', name: 'Social Science', color: COLOR_PALETTE[3] },
    { id: 'sub_hin', name: 'Hindi', color: COLOR_PALETTE[4] },
  ];
  const periodsPerDay = 8;
  return {
    version: DATA_VERSION,
    setupComplete: false,
    settings: {
      mode: 'rotation',
      periodsPerDay,
      rotationDays: 6,
      periodTimes: defaultPeriodTimes(periodsPerDay),
      schoolDays: { mon: true, tue: true, wed: true, thu: true, fri: true, sat: true, sun: false },
      rotationMap: { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: null },
      theme: 'auto',
    },
    subjects,
    timetable: { rotation: {}, weekly: {} },
    freePeriods: {},
    holidays: [],
    homework: [],
    exams: [],
  };
}

function sanitizeSubjects(raw) {
  if (!Array.isArray(raw)) return null;
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const name = String(item.name ?? '').trim().slice(0, 40);
    if (!name) continue;
    let id = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 60) : createId('sub');
    if (seen.has(id)) id = createId('sub');
    seen.add(id);
    out.push({ id, name, color: sanitizeColor(item.color, COLOR_PALETTE[out.length % COLOR_PALETTE.length]) });
    if (out.length >= 40) break;
  }
  return out.length ? out : null;
}

function sanitizeGrid(raw, subjectIds, periodsPerDay) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [key, row] of Object.entries(raw)) {
    if (!/^[a-z0-9]{1,12}$/i.test(key) || !Array.isArray(row)) continue;
    const cells = [];
    for (let i = 0; i < periodsPerDay; i += 1) {
      const cell = row[i];
      cells.push(typeof cell === 'string' && subjectIds.has(cell) ? cell : null);
    }
    out[key] = cells;
  }
  return out;
}

function sanitizeFreePeriods(raw, periodsPerDay) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [dateStr, list] of Object.entries(raw)) {
    if (!isDateStr(dateStr) || !Array.isArray(list)) continue;
    const clean = [...new Set(list.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= periodsPerDay))].sort((a, b) => a - b);
    if (clean.length) out[dateStr] = clean;
  }
  return out;
}

function sanitizeHolidays(raw) {
  if (!Array.isArray(raw)) return [];
  const byDate = new Map();
  for (const item of raw) {
    if (!item || typeof item !== 'object' || !isDateStr(item.date) || byDate.has(item.date)) continue;
    byDate.set(item.date, { date: item.date, name: String(item.name ?? '').trim().slice(0, 60) });
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function sanitizeHomework(raw, subjectIds, fallbackTime) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const title = String(item.title ?? '').trim().slice(0, 120);
    if (!title || !isDateStr(item.dueDate)) continue;
    let id = typeof item.id === 'string' && item.id ? item.id.slice(0, 60) : createId('hw');
    if (seen.has(id)) id = createId('hw');
    seen.add(id);
    out.push({
      id,
      subjectId: subjectIds.has(item.subjectId) ? item.subjectId : null,
      title,
      dueDate: item.dueDate,
      notes: String(item.notes ?? '').trim().slice(0, 300),
      done: item.done === true,
      doneAt: item.done === true && typeof item.doneAt === 'string' ? item.doneAt : null,
      createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : fallbackTime,
    });
    if (out.length >= 500) break;
  }
  return out;
}

function sanitizeExams(raw, subjectIds, fallbackTime) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    if (!item || typeof item !== 'object' || !isDateStr(item.date)) continue;
    let id = typeof item.id === 'string' && item.id ? item.id.slice(0, 60) : createId('ex');
    if (seen.has(id)) id = createId('ex');
    seen.add(id);
    let marks = null;
    if (item.marks && typeof item.marks === 'object') {
      const scored = Number(item.marks.scored);
      const total = Number(item.marks.total);
      if (Number.isFinite(scored) && Number.isFinite(total) && total > 0 && scored >= 0) marks = { scored, total };
    }
    out.push({
      id,
      subjectId: subjectIds.has(item.subjectId) ? item.subjectId : null,
      title: String(item.title ?? '').trim().slice(0, 80) || 'Exam',
      date: item.date,
      syllabus: String(item.syllabus ?? '').trim().slice(0, 400),
      marks,
      createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : fallbackTime,
    });
    if (out.length >= 300) break;
  }
  return out;
}

// Turn any object (from storage or a backup file) into a safe, complete state.
export function normalizeState(raw, nowIso = new Date().toISOString()) {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

  const rawSettings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const periodsPerDay = clampInt(rawSettings.periodsPerDay, 1, MAX_PERIODS, base.settings.periodsPerDay);
  const rotationDays = clampInt(rawSettings.rotationDays, 1, MAX_ROTATION_DAYS, base.settings.rotationDays);
  const mode = rawSettings.mode === 'weekly' ? 'weekly' : 'rotation';
  const schoolDays = {};
  for (const day of WEEKDAYS) {
    const v = rawSettings.schoolDays ? rawSettings.schoolDays[day] : base.settings.schoolDays[day];
    schoolDays[day] = v === undefined ? base.settings.schoolDays[day] : !!v;
  }
  const rotationMap = {};
  for (const day of WEEKDAYS) {
    const v = rawSettings.rotationMap ? Number(rawSettings.rotationMap[day]) : Number(base.settings.rotationMap[day]);
    rotationMap[day] = Number.isInteger(v) && v >= 1 && v <= rotationDays ? v : null;
  }
  const theme = ['auto', 'light', 'dark'].includes(rawSettings.theme) ? rawSettings.theme : 'auto';

  const subjects = sanitizeSubjects(raw.subjects) || base.subjects;
  const subjectIds = new Set(subjects.map((s) => s.id));
  const rawTimetable = raw.timetable && typeof raw.timetable === 'object' ? raw.timetable : {};

  const state = {
    version: DATA_VERSION,
    setupComplete: raw.setupComplete === true,
    settings: {
      mode,
      periodsPerDay,
      rotationDays,
      periodTimes: sanitizePeriodTimes(rawSettings.periodTimes, periodsPerDay),
      schoolDays,
      rotationMap,
      theme,
    },
    subjects,
    timetable: {
      rotation: sanitizeGrid(rawTimetable.rotation, subjectIds, periodsPerDay),
      weekly: sanitizeGrid(rawTimetable.weekly, subjectIds, periodsPerDay),
    },
    freePeriods: sanitizeFreePeriods(raw.freePeriods, periodsPerDay),
    holidays: sanitizeHolidays(raw.holidays),
    homework: sanitizeHomework(raw.homework, subjectIds, nowIso),
    exams: sanitizeExams(raw.exams, subjectIds, nowIso),
  };
  return state;
}

/* ---------- Pure updates. Each returns a new state (or the same one on no-op). ---------- */

export function setTheme(state, theme) {
  const next = ['auto', 'light', 'dark'].includes(theme) ? theme : 'auto';
  if (next === state.settings.theme) return state;
  return { ...state, settings: { ...state.settings, theme: next } };
}

export function addSubject(state, { name, color }) {
  const clean = String(name ?? '').trim().slice(0, 40);
  if (!clean || state.subjects.length >= 40) return state;
  const sub = { id: createId('sub'), name: clean, color: sanitizeColor(color, COLOR_PALETTE[state.subjects.length % COLOR_PALETTE.length]) };
  return { ...state, subjects: [...state.subjects, sub] };
}

export function updateSubject(state, id, patch) {
  let changed = false;
  const subjects = state.subjects.map((s) => {
    if (s.id !== id) return s;
    const name = patch.name !== undefined ? String(patch.name).trim().slice(0, 40) : s.name;
    if (!name) return s;
    const color = patch.color !== undefined ? sanitizeColor(patch.color, s.color) : s.color;
    if (name === s.name && color === s.color) return s;
    changed = true;
    return { ...s, name, color };
  });
  return changed ? { ...state, subjects } : state;
}

export function removeSubject(state, id) {
  const subjects = state.subjects.filter((s) => s.id !== id);
  if (subjects.length === state.subjects.length || !subjects.length) return state;
  const clear = (grid) => {
    const out = {};
    for (const [key, row] of Object.entries(grid || {})) out[key] = row.map((v) => (v === id ? null : v));
    return out;
  };
  return { ...state, subjects, timetable: { rotation: clear(state.timetable.rotation), weekly: clear(state.timetable.weekly) } };
}

export function addHomework(state, { subjectId, title, dueDate, notes = '' }, nowIso = new Date().toISOString()) {
  const clean = String(title ?? '').trim().slice(0, 120);
  if (!clean || !isDateStr(dueDate)) return state;
  const hw = {
    id: createId('hw'),
    subjectId: state.subjects.some((s) => s.id === subjectId) ? subjectId : null,
    title: clean,
    dueDate,
    notes: String(notes ?? '').trim().slice(0, 300),
    done: false,
    doneAt: null,
    createdAt: nowIso,
  };
  return { ...state, homework: [...state.homework, hw] };
}

export function toggleHomework(state, id, nowIso = new Date().toISOString()) {
  let changed = false;
  const homework = state.homework.map((h) => {
    if (h.id !== id) return h;
    changed = true;
    return { ...h, done: !h.done, doneAt: !h.done ? nowIso : null };
  });
  return changed ? { ...state, homework } : state;
}

export function removeHomework(state, id) {
  const homework = state.homework.filter((h) => h.id !== id);
  return homework.length === state.homework.length ? state : { ...state, homework };
}

export function addExam(state, { subjectId, title, date, syllabus = '' }, nowIso = new Date().toISOString()) {
  if (!isDateStr(date)) return state;
  const exam = {
    id: createId('ex'),
    subjectId: state.subjects.some((s) => s.id === subjectId) ? subjectId : null,
    title: String(title ?? '').trim().slice(0, 80) || 'Exam',
    date,
    syllabus: String(syllabus ?? '').trim().slice(0, 400),
    marks: null,
    createdAt: nowIso,
  };
  return { ...state, exams: [...state.exams, exam] };
}

export function setExamMarks(state, id, scored, total) {
  const check = validateMarks(scored, total);
  if (!check.ok) return state;
  let changed = false;
  const exams = state.exams.map((e) => {
    if (e.id !== id) return e;
    changed = true;
    return { ...e, marks: { scored: check.scored, total: check.total } };
  });
  return changed ? { ...state, exams } : state;
}

export function clearExamMarks(state, id) {
  let changed = false;
  const exams = state.exams.map((e) => {
    if (e.id !== id || !hasMarks(e)) return e;
    changed = true;
    return { ...e, marks: null };
  });
  return changed ? { ...state, exams } : state;
}

export function removeExam(state, id) {
  const exams = state.exams.filter((e) => e.id !== id);
  return exams.length === state.exams.length ? state : { ...state, exams };
}

export function addHoliday(state, { date, name = '' }) {
  if (!isDateStr(date) || state.holidays.some((h) => h.date === date)) return state;
  const holidays = [...state.holidays, { date, name: String(name ?? '').trim().slice(0, 60) }].sort((a, b) => a.date.localeCompare(b.date));
  return { ...state, holidays };
}

export function removeHoliday(state, date) {
  const holidays = state.holidays.filter((h) => h.date !== date);
  return holidays.length === state.holidays.length ? state : { ...state, holidays };
}

// Validate and apply the setup editor draft. Returns null when the draft is not valid.
export function buildSetupState(state, draft) {
  const mode = draft.mode === 'weekly' ? 'weekly' : 'rotation';
  const periodsPerDay = clampInt(draft.periodsPerDay, 1, MAX_PERIODS, state.settings.periodsPerDay);
  const rotationDays = clampInt(draft.rotationDays, 1, MAX_ROTATION_DAYS, 6);
  if (validatePeriodTimes(draft.periodTimes, periodsPerDay)) return null;

  const schoolDays = {};
  for (const day of WEEKDAYS) schoolDays[day] = !!(draft.schoolDays && draft.schoolDays[day]);
  if (!WEEKDAYS.some((d) => schoolDays[d])) return null;

  const rotationMap = {};
  for (const day of WEEKDAYS) {
    const v = schoolDays[day] && mode === 'rotation' ? Number(draft.rotationMap && draft.rotationMap[day]) : NaN;
    rotationMap[day] = Number.isInteger(v) && v >= 1 && v <= rotationDays ? v : null;
  }
  if (mode === 'rotation' && !WEEKDAYS.some((d) => schoolDays[d] && rotationMap[d])) return null;

  const subjects = [];
  const seenIds = new Set();
  for (const s of Array.isArray(draft.subjects) ? draft.subjects : []) {
    if (!s) continue;
    const name = String(s.name ?? '').trim().slice(0, 40);
    if (!name) continue;
    let id = typeof s.id === 'string' && s.id ? s.id.slice(0, 60) : createId('sub');
    if (seenIds.has(id)) id = createId('sub');
    seenIds.add(id);
    subjects.push({ id, name, color: sanitizeColor(s.color, COLOR_PALETTE[subjects.length % COLOR_PALETTE.length]) });
  }
  if (!subjects.length) return null;
  const ids = new Set(subjects.map((s) => s.id));

  const trimGrid = (grid, keys) => {
    const out = {};
    for (const key of keys) {
      const row = grid && grid[key];
      out[key] = Array.from({ length: periodsPerDay }, (_, i) => (Array.isArray(row) && ids.has(row[i]) ? row[i] : null));
    }
    return out;
  };

  let timeline = state.timetable;
  if (mode === 'rotation') {
    const rotation = trimGrid(draft.rotation, Array.from({ length: rotationDays }, (_, i) => String(i + 1)));
    timeline = { rotation, weekly: state.timetable.weekly };
  } else {
    const weekly = trimGrid(draft.weekly, WEEKDAYS.filter((d) => schoolDays[d]));
    timeline = { rotation: state.timetable.rotation, weekly };
  }

  return {
    ...state,
    setupComplete: true,
    settings: {
      ...state.settings,
      mode,
      periodsPerDay,
      rotationDays,
      periodTimes: draft.periodTimes.map((pt) => ({ start: normalizeTime(pt.start), end: normalizeTime(pt.end) })),
      schoolDays,
      rotationMap,
    },
    subjects,
    timetable: timeline,
  };
}

// Human-readable list of setup problems, for the editor's error box.
export function setupErrors(draft) {
  const errors = [];
  const count = Number(draft.periodsPerDay);
  if (!Number.isInteger(count) || count < 1 || count > MAX_PERIODS) errors.push('Pick between 1 and 12 periods per day.');
  else {
    const timeError = validatePeriodTimes(draft.periodTimes, count);
    if (timeError) errors.push(timeError);
  }
  const days = WEEKDAYS.filter((d) => draft.schoolDays && draft.schoolDays[d]);
  if (!days.length) errors.push('Tick at least one school day.');
  const subjects = (draft.subjects || []).filter((s) => s && String(s.name || '').trim());
  if (!subjects.length) errors.push('Add at least one subject with a name.');
  if (draft.mode !== 'weekly') {
    const mapped = days.filter((d) => Number(draft.rotationMap && draft.rotationMap[d]) >= 1);
    if (days.length && !mapped.length) errors.push('Map at least one school day to a rotation day.');
  }
  return errors;
}

// Short plain-text summary for the "more" page and README examples.
export function describeSetup(state) {
  const s = state.settings;
  const days = WEEKDAYS.filter((d) => s.schoolDays[d]).length;
  const parts = [
    s.mode === 'weekly' ? `Fixed weekly timetable (${days} school days)` : `Rotation of ${s.rotationDays} days (${days} school days)`,
    `${s.periodsPerDay} periods per day`,
    `${state.subjects.length} subjects`,
  ];
  return parts.join(' · ');
}

export { pad2 };
