// Bell: backup export and import with a version field.

import { APP_ID, DATA_VERSION, normalizeState, createDefaultState } from './state.js';
import { isDateStr } from './logic.js';

// Wrap the whole state into a JSON string for a backup file.
export function exportBackup(state, now = new Date()) {
  const payload = {
    app: APP_ID,
    version: DATA_VERSION,
    exportedAt: now.toISOString(),
    data: {
      setupComplete: state.setupComplete,
      settings: state.settings,
      subjects: state.subjects,
      timetable: state.timetable,
      freePeriods: state.freePeriods,
      holidays: state.holidays,
      homework: state.homework,
      exams: state.exams,
    },
  };
  return JSON.stringify(payload, null, 2);
}

// Read a backup file. Returns { ok: true, data, meta } or { ok: false, error }.
export function parseBackup(text, nowIso = new Date().toISOString()) {
  if (typeof text !== 'string' || !text.trim()) {
    return { ok: false, error: 'This file is empty.' };
  }
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'This file is not a Bell backup.' };
  }
  if (raw.app !== APP_ID) {
    return { ok: false, error: 'This file is not a Bell backup.' };
  }
  if (!Number.isInteger(raw.version) || raw.version < 1) {
    return { ok: false, error: 'This backup has no valid version.' };
  }
  if (raw.version > DATA_VERSION) {
    return { ok: false, error: `This backup was made by a newer version of Bell (version ${raw.version}). Update the app first.` };
  }
  if (!raw.data || typeof raw.data !== 'object' || Array.isArray(raw.data)) {
    return { ok: false, error: 'This backup has no data in it.' };
  }

  const state = normalizeState(migrate(raw.data, raw.version), nowIso);
  const meta = {
    version: raw.version,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : null,
    homework: state.homework.length,
    exams: state.exams.length,
    subjects: state.subjects.length,
    holidays: state.holidays.length,
    hadSetup: state.setupComplete,
  };
  return { ok: true, data: state, meta };
}

// Older backups are lifted to the current shape here, one version at a time.
// Version 1 is the first format, so there is nothing to convert yet. The steps
// for future versions go in front of the v1 branch.
export function migrate(data, version) {
  let out = { ...data };
  if (version < 1) out = { ...createDefaultState(), ...out };
  return out;
}

export function backupFileName(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `bell-backup-${y}-${m}-${d}.json`;
}

export function backupSummary(meta) {
  if (!meta) return '';
  const bits = [];
  if (meta.hadSetup) bits.push(`${meta.subjects} subjects`);
  bits.push(`${meta.homework} homework`);
  bits.push(`${meta.exams} exams`);
  if (meta.holidays) bits.push(`${meta.holidays} holidays`);
  return bits.join(', ');
}

export { isDateStr };
