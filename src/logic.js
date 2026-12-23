// Bell: pure time and rotation logic. No DOM, no storage, no side effects.

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const WEEKDAY_NAMES = {
  mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday',
  fri: 'Friday', sat: 'Saturday', sun: 'Sunday',
};
export const WEEKDAY_SHORT = {
  mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun',
};

export function pad2(n) {
  return String(n).padStart(2, '0');
}

/* ---------- Calendar dates (local time, 'YYYY-MM-DD' strings) ---------- */

export function toDateStr(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateStr(str) {
  if (typeof str !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return dt;
}

export function isDateStr(str) {
  return parseDateStr(str) !== null;
}

export function dateStrToUTC(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

// Whole days from `fromStr` to `toStr`. Positive means `toStr` is later.
export function daysBetween(fromStr, toStr) {
  const a = dateStrToUTC(fromStr);
  const b = dateStrToUTC(toStr);
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  return Math.round((b - a) / 86400000);
}

export function addDays(dateStr, n) {
  const dt = parseDateStr(dateStr);
  if (!dt) return null;
  dt.setDate(dt.getDate() + n);
  return toDateStr(dt);
}

export function weekdayKey(date) {
  return WEEKDAYS[(date.getDay() + 6) % 7];
}

export function formatLongDate(date) {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(date);
}

export function formatDayMonth(date) {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}

export function formatShortDate(dateStr, options = {}) {
  const dt = parseDateStr(dateStr);
  if (!dt) return String(dateStr || '');
  const { year = true, weekday = false } = options;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short',
    ...(year ? { year: 'numeric' } : {}),
    ...(weekday ? { weekday: 'short' } : {}),
  }).format(dt);
}

/* ---------- Clock times ('HH:MM' strings and minutes since midnight) ---------- */

export function toMinutes(time) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(time ?? '').trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}

export function normalizeTime(time) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(time ?? '').trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23 || mi > 59) return null;
  return `${pad2(h)}:${pad2(mi)}`;
}

export function addMinutesToTime(time, mins) {
  const start = toMinutes(time);
  if (start === null || !Number.isFinite(Number(mins))) return null;
  const total = ((start + Number(mins)) % 1440 + 1440) % 1440;
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

// 0 -> '12:00 am', 480 -> '8:00 am', 750 -> '12:30 pm', 855 -> '2:15 pm'
export function formatTime12(minutes) {
  const t = ((Math.round(Number(minutes)) % 1440) + 1440) % 1440;
  const h24 = Math.floor(t / 60);
  const mi = t % 60;
  const suffix = h24 < 12 ? 'am' : 'pm';
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${pad2(mi)} ${suffix}`;
}

export function formatTime12Str(time) {
  const m = toMinutes(time);
  return m === null ? '' : formatTime12(m);
}

export function formatRange12(start, end) {
  return `${formatTime12Str(start)} – ${formatTime12Str(end)}`;
}

/* ---------- Rotation day and day plan ---------- */

export function findHoliday(state, dateStr) {
  return (state.holidays || []).find((h) => h && h.date === dateStr) || null;
}

// What kind of day is `date`? Holiday, no-school day, or a school day with a
// rotation day number (rotation mode) or weekday key (weekly mode).
export function getDayInfo(state, date) {
  const dateStr = toDateStr(date);
  const weekday = weekdayKey(date);
  const settings = state.settings || {};
  const holiday = findHoliday(state, dateStr);
  if (holiday) {
    return { dateStr, weekday, kind: 'holiday', key: null, label: holiday.name || 'Holiday', holidayName: holiday.name || '' };
  }
  if (!settings.schoolDays || !settings.schoolDays[weekday]) {
    return { dateStr, weekday, kind: 'off', key: null, label: 'No school', holidayName: '' };
  }
  if (settings.mode === 'weekly') {
    return { dateStr, weekday, kind: 'school', key: weekday, label: WEEKDAY_NAMES[weekday], holidayName: '' };
  }
  const rd = Number(settings.rotationMap ? settings.rotationMap[weekday] : NaN);
  const maxDays = Number(settings.rotationDays) || 6;
  if (!Number.isInteger(rd) || rd < 1 || rd > maxDays) {
    return { dateStr, weekday, kind: 'off', key: null, label: 'No school', holidayName: '' };
  }
  return { dateStr, weekday, kind: 'school', key: rd, label: `Day ${rd}`, holidayName: '' };
}

// The rotation day for `date` (1..N), or null when it is not a school day.
// In weekly mode this returns the weekday key ('mon'..'sun') instead.
export function getRotationDay(state, date) {
  const info = getDayInfo(state, date);
  return info.kind === 'school' ? info.key : null;
}

export function getFreePeriods(state, dateStr) {
  const list = (state.freePeriods && state.freePeriods[dateStr]) || [];
  return list.filter((n) => Number.isInteger(n)).slice().sort((a, b) => a - b);
}

// Full plan for one date: the day info plus each period with its subject.
export function getDayPlan(state, date) {
  const info = getDayInfo(state, date);
  const settings = state.settings || {};
  const periodTimes = Array.isArray(settings.periodTimes) ? settings.periodTimes : [];
  const subjects = state.subjects || [];
  const byId = new Map(subjects.map((s) => [s.id, s]));
  const timetable = state.timetable || {};

  let row = [];
  if (info.kind === 'school') {
    const grid = settings.mode === 'weekly' ? timetable.weekly : timetable.rotation;
    if (grid && info.key !== null && grid[String(info.key)]) row = grid[String(info.key)];
  }
  const free = new Set(info.kind === 'school' ? getFreePeriods(state, info.dateStr) : []);
  const periods = [];
  if (info.kind === 'school') {
    periodTimes.forEach((pt, i) => {
      const startMin = toMinutes(pt && pt.start);
      const endMin = toMinutes(pt && pt.end);
      if (startMin === null || endMin === null || endMin <= startMin) return;
      const subjectId = row[i] ?? null;
      const subject = subjectId ? byId.get(subjectId) || null : null;
      periods.push({
        number: i + 1,
        start: normalizeTime(pt.start),
        end: normalizeTime(pt.end),
        startMin,
        endMin,
        startSec: startMin * 60,
        endSec: endMin * 60,
        subjectId: subject ? subject.id : null,
        subjectName: subject ? subject.name : null,
        color: subject ? subject.color : null,
        isFree: free.has(i + 1),
      });
    });
  }
  return { ...info, periods };
}

/* ---------- Live status: current period, minutes left, next period ---------- */

const EMPTY_STATUS = {
  state: 'after-school',
  current: null,
  next: null,
  secondsLeft: null,
  minutesLeft: null,
  nextInMinutes: null,
  progress: null,
};

function secondsOfDay(now) {
  return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
}

// States: 'holiday' | 'off' | 'before-school' | 'in-class' | 'break' | 'after-school'
export function computePeriodStatus(now, plan) {
  if (plan.kind === 'holiday') return { ...EMPTY_STATUS, state: 'holiday' };
  if (plan.kind !== 'school') return { ...EMPTY_STATUS, state: 'off' };

  const periods = plan.periods || [];
  if (!periods.length) return { ...EMPTY_STATUS, state: 'after-school' };

  const nowSec = secondsOfDay(now);

  // Live period: start <= now < end
  for (let i = 0; i < periods.length; i += 1) {
    const p = periods[i];
    if (nowSec >= p.startSec && nowSec < p.endSec) {
      const next = periods.slice(i + 1).find((q) => q.startSec >= p.endSec) || null;
      const secondsLeft = p.endSec - nowSec;
      return {
        state: 'in-class',
        current: p,
        next,
        secondsLeft,
        minutesLeft: Math.ceil(secondsLeft / 60),
        nextInMinutes: next ? Math.ceil((next.startSec - nowSec) / 60) : null,
        progress: (nowSec - p.startSec) / (p.endSec - p.startSec),
      };
    }
  }

  // Not in class: find the next period that has not started yet.
  const next = periods.find((p) => p.startSec > nowSec) || null;
  if (next) {
    const state = nowSec < periods[0].startSec ? 'before-school' : 'break';
    return {
      ...EMPTY_STATUS,
      state,
      next,
      nextInMinutes: Math.ceil((next.startSec - nowSec) / 60),
    };
  }
  return { ...EMPTY_STATUS, state: 'after-school' };
}

export function getTodayStatus(state, now) {
  const plan = getDayPlan(state, now);
  return { plan, status: computePeriodStatus(now, plan), now };
}

// First school day after `fromDate` (or today when includeToday is true).
export function getNextSchoolDay(state, fromDate, options = {}) {
  const { includeToday = false, maxDays = 60 } = options;
  for (let i = includeToday ? 0 : 1; i <= maxDays; i += 1) {
    const dt = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate() + i);
    const info = getDayInfo(state, dt);
    if (info.kind === 'school') {
      return { date: dt, dateStr: toDateStr(dt), dayInfo: info, inDays: i };
    }
  }
  return null;
}

// One-line text for the live period, e.g. "Period 4, Mathematics, 12 min left".
export function describeLivePeriod(plan, status) {
  if (status.state !== 'in-class' || !status.current) return '';
  const p = status.current;
  const name = p.isFree || !p.subjectName ? 'Free period' : p.subjectName;
  return `Period ${p.number}, ${name}, ${status.minutesLeft} min left`;
}

// Toggle the "no class / free" mark for one period on one date.
export function toggleFreePeriod(state, dateStr, periodNumber) {
  const current = new Set(getFreePeriods(state, dateStr));
  if (current.has(periodNumber)) current.delete(periodNumber);
  else current.add(periodNumber);
  const freePeriods = { ...(state.freePeriods || {}) };
  const list = [...current].sort((a, b) => a - b);
  if (list.length) freePeriods[dateStr] = list;
  else delete freePeriods[dateStr];
  return { ...state, freePeriods };
}
