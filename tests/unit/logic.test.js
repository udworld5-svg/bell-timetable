import { describe, it, expect } from 'vitest';
import {
  WEEKDAYS, addDays, addMinutesToTime, computePeriodStatus, dateStrToUTC, daysBetween,
  describeLivePeriod, findHoliday, formatRange12, formatShortDate, formatTime12, formatTime12Str,
  getDayInfo, getDayPlan, getFreePeriods, getNextSchoolDay, getRotationDay, getTodayStatus,
  isDateStr, normalizeTime, parseDateStr, toDateStr, toMinutes, toggleFreePeriod, weekdayKey,
} from '../../src/logic.js';
import { DATES, at, makeState } from './fixtures.js';

describe('date helpers', () => {
  it('formats a local date as YYYY-MM-DD', () => {
    expect(toDateStr(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toDateStr(new Date(2026, 11, 23))).toBe('2026-12-23');
  });

  it('parses only real calendar dates', () => {
    expect(parseDateStr('2026-12-23')).toBeInstanceOf(Date);
    expect(parseDateStr('2026-12-23').getDate()).toBe(23);
    expect(parseDateStr('2026-02-30')).toBeNull();
    expect(parseDateStr('2026-13-01')).toBeNull();
    expect(parseDateStr('23-12-2026')).toBeNull();
    expect(parseDateStr(null)).toBeNull();
    expect(isDateStr('2026-12-23')).toBe(true);
    expect(isDateStr('2026-2-3')).toBe(false);
  });

  it('counts whole days between dates, across months and years', () => {
    expect(daysBetween('2026-12-23', '2026-12-23')).toBe(0);
    expect(daysBetween('2026-12-23', '2026-12-31')).toBe(8);
    expect(daysBetween('2027-01-01', '2026-12-31')).toBe(-1);
    expect(daysBetween('2026-12-23', '2027-01-15')).toBe(23);
    expect(Number.isNaN(daysBetween('bad', '2026-12-23'))).toBe(true);
    expect(dateStrToUTC('2026-12-23')).toBe(Date.UTC(2026, 11, 23));
  });

  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-23', 10)).toBe('2027-01-02');
    expect(addDays('bad', 1)).toBeNull();
  });

  it('finds the weekday key, Monday first', () => {
    expect(WEEKDAYS).toEqual(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
    expect(weekdayKey(DATES.wed)).toBe('wed');
    expect(weekdayKey(DATES.sun)).toBe('sun');
    expect(weekdayKey(DATES.mon)).toBe('mon');
  });

  it('formats short dates in English', () => {
    expect(formatShortDate('2026-12-23')).toBe('23 Dec 2026');
    expect(formatShortDate('2026-12-23', { year: false })).toBe('23 Dec');
  });
});

describe('clock time helpers', () => {
  it('converts HH:MM to minutes since midnight', () => {
    expect(toMinutes('08:00')).toBe(480);
    expect(toMinutes('8:45')).toBe(525);
    expect(toMinutes('00:00')).toBe(0);
    expect(toMinutes('23:59')).toBe(1439);
    expect(toMinutes('24:00')).toBeNull();
    expect(toMinutes('12:60')).toBeNull();
    expect(toMinutes('noon')).toBeNull();
    expect(toMinutes('')).toBeNull();
  });

  it('normalises time strings', () => {
    expect(normalizeTime('8:05')).toBe('08:05');
    expect(normalizeTime(' 18:30 ')).toBe('18:30');
    expect(normalizeTime('25:00')).toBeNull();
    expect(normalizeTime(undefined)).toBeNull();
  });

  it('adds minutes and wraps around midnight', () => {
    expect(addMinutesToTime('08:00', 45)).toBe('08:45');
    expect(addMinutesToTime('23:30', 45)).toBe('00:15');
    expect(addMinutesToTime('00:10', -20)).toBe('23:50');
    expect(addMinutesToTime('nope', 10)).toBeNull();
  });

  it('formats 12 hour times with am and pm', () => {
    expect(formatTime12(0)).toBe('12:00 am');
    expect(formatTime12(480)).toBe('8:00 am');
    expect(formatTime12(525)).toBe('8:45 am');
    expect(formatTime12(720)).toBe('12:00 pm');
    expect(formatTime12(750)).toBe('12:30 pm');
    expect(formatTime12(855)).toBe('2:15 pm');
    expect(formatTime12(1439)).toBe('11:59 pm');
    expect(formatTime12Str('09:05')).toBe('9:05 am');
    expect(formatTime12Str('bad')).toBe('');
    expect(formatRange12('08:00', '08:45')).toBe('8:00 am – 8:45 am');
  });
});

describe('which rotation day is today', () => {
  const state = makeState();

  it('maps Wednesday 23 Dec 2026 to Day 3 in rotation mode', () => {
    const info = getDayInfo(state, DATES.wed);
    expect(info.kind).toBe('school');
    expect(info.key).toBe(3);
    expect(info.label).toBe('Day 3');
    expect(info.weekday).toBe('wed');
    expect(getRotationDay(state, DATES.wed)).toBe(3);
  });

  it('maps each weekday through the rotation map', () => {
    const plain = makeState({ holidays: [] });
    expect(getRotationDay(plain, DATES.mon)).toBe(1);
    expect(getRotationDay(plain, DATES.thu)).toBe(4);
    expect(getRotationDay(plain, DATES.fri)).toBe(5);
    expect(getRotationDay(plain, DATES.sat)).toBe(6);
  });

  it('treats Sunday as a day off when it is not a school day', () => {
    const info = getDayInfo(state, DATES.sun);
    expect(info.kind).toBe('off');
    expect(info.key).toBeNull();
    expect(getRotationDay(state, DATES.sun)).toBeNull();
  });

  it('treats a listed holiday as a holiday, even on a school day', () => {
    expect(findHoliday(state, '2026-12-25')?.name).toBe('Christmas');
    const info = getDayInfo(state, DATES.fri);
    expect(info.kind).toBe('holiday');
    expect(info.label).toBe('Christmas');
    expect(info.holidayName).toBe('Christmas');
    expect(getRotationDay(state, DATES.fri)).toBeNull();
  });

  it('uses a plain "Holiday" label when the holiday has no name', () => {
    const noName = makeState({ holidays: [{ date: '2026-12-24', name: '' }] });
    expect(getDayInfo(noName, DATES.thu).label).toBe('Holiday');
    expect(getDayInfo(noName, DATES.thu).kind).toBe('holiday');
  });

  it('treats an unmapped school day as a day off', () => {
    const rotated = makeState({ holidays: [] });
    rotated.settings.rotationDays = 3;
    rotated.settings.rotationMap = { ...rotated.settings.rotationMap, fri: 5 };
    expect(getDayInfo(rotated, DATES.fri).kind).toBe('off');
    expect(getDayInfo(rotated, DATES.wed).key).toBe(3);
  });

  it('returns the weekday key in fixed weekly mode', () => {
    const weekly = makeState();
    weekly.settings.mode = 'weekly';
    const info = getDayInfo(weekly, DATES.wed);
    expect(info.kind).toBe('school');
    expect(info.key).toBe('wed');
    expect(info.label).toBe('Wednesday');
    expect(getRotationDay(weekly, DATES.wed)).toBe('wed');
    expect(getDayInfo(weekly, DATES.sun).kind).toBe('off');
  });

  it('treats a school day switched off as a day off', () => {
    const s = makeState();
    s.settings.schoolDays.sat = false;
    expect(getDayInfo(s, DATES.sat).kind).toBe('off');
    expect(getDayInfo(s, DATES.sat).label).toBe('No school');
  });
});

describe('day plan', () => {
  const state = makeState();

  it('builds the full day for a rotation day with times and subjects', () => {
    const plan = getDayPlan(state, DATES.wed);
    expect(plan.label).toBe('Day 3');
    expect(plan.periods).toHaveLength(6);
    expect(plan.periods.map((p) => p.number)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(plan.periods.map((p) => p.subjectName)).toEqual(['Science', 'English', 'Mathematics', 'Science', 'English', 'Mathematics']);
    expect(plan.periods[0].start).toBe('08:00');
    expect(plan.periods[0].end).toBe('08:45');
    expect(plan.periods[0].startSec).toBe(28800);
    expect(plan.periods[0].endSec).toBe(31500);
    expect(plan.periods[2].color).toBe('#1d4ed8');
    expect(plan.periods.every((p) => p.isFree === false)).toBe(true);
  });

  it('keeps a period with no subject as a free slot', () => {
    const plan = getDayPlan(state, DATES.mon);
    expect(plan.label).toBe('Day 1');
    expect(plan.periods[5].subjectId).toBeNull();
    expect(plan.periods[5].subjectName).toBeNull();
    expect(plan.periods[5].isFree).toBe(false);
  });

  it('uses the weekly grid in weekly mode', () => {
    const weekly = makeState();
    weekly.settings.mode = 'weekly';
    const plan = getDayPlan(weekly, DATES.wed);
    expect(plan.periods.map((p) => p.subjectName)).toEqual(['Mathematics', 'Mathematics', 'Science', 'English', null, null]);
    expect(plan.periods[4].subjectId).toBeNull();
  });

  it('has no periods on a holiday or a day off', () => {
    const holiday = getDayPlan(state, DATES.fri);
    expect(holiday.kind).toBe('holiday');
    expect(holiday.periods).toHaveLength(0);
    const off = getDayPlan(state, DATES.sun);
    expect(off.kind).toBe('off');
    expect(off.periods).toHaveLength(0);
  });

  it('marks a period as free for one date only', () => {
    const marked = getDayPlan(toggleFreePeriod(state, '2026-12-23', 3), DATES.wed);
    expect(marked.periods[2].isFree).toBe(true);
    expect(marked.periods[1].isFree).toBe(false);
    const nextDay = getDayPlan(toggleFreePeriod(state, '2026-12-23', 3), DATES.thu);
    expect(nextDay.periods.every((p) => p.isFree === false)).toBe(true);
  });

  it('skips a period whose times are not valid', () => {
    const broken = makeState();
    broken.settings.periodTimes = [{ start: '08:00', end: '08:45' }, { start: '09:00', end: '08:00' }, { start: '09:30', end: '10:15' }];
    broken.settings.periodsPerDay = 3;
    const plan = getDayPlan(broken, DATES.wed);
    expect(plan.periods.map((p) => p.number)).toEqual([1, 3]);
  });
});

describe('live status: current period, minutes left, next period', () => {
  const state = makeState();
  const statusAt = (date, h, m, s = 0) => {
    const now = at(date, h, m, s);
    return getTodayStatus(state, now).status;
  };

  it('is before school early in the morning', () => {
    const s = statusAt(DATES.wed, 7, 30);
    expect(s.state).toBe('before-school');
    expect(s.current).toBeNull();
    expect(s.next.number).toBe(1);
    expect(s.next.subjectName).toBe('Science');
    expect(s.nextInMinutes).toBe(30);
    expect(s.minutesLeft).toBeNull();
  });

  it('shows the live period with minutes left', () => {
    const s = statusAt(DATES.wed, 8, 10);
    expect(s.state).toBe('in-class');
    expect(s.current.number).toBe(1);
    expect(s.current.subjectName).toBe('Science');
    expect(s.secondsLeft).toBe(2100);
    expect(s.minutesLeft).toBe(35);
    expect(s.next.number).toBe(2);
    expect(s.nextInMinutes).toBe(35);
    expect(s.progress).toBeCloseTo(600 / 2700, 5);
  });

  it('shows Period 3, Mathematics with 25 min left at 09:50', () => {
    const s = statusAt(DATES.wed, 9, 50);
    expect(s.state).toBe('in-class');
    expect(s.current.number).toBe(3);
    expect(s.current.subjectName).toBe('Mathematics');
    expect(s.minutesLeft).toBe(25);
    expect(s.secondsLeft).toBe(1500);
    expect(s.next.number).toBe(4);
    expect(s.nextInMinutes).toBe(25);
    expect(describeLivePeriod(getDayPlan(state, DATES.wed), s)).toBe('Period 3, Mathematics, 25 min left');
  });

  it('rounds a part minute up, so 1 second left still shows 1 min left', () => {
    const s = statusAt(DATES.wed, 8, 44, 59);
    expect(s.state).toBe('in-class');
    expect(s.current.number).toBe(1);
    expect(s.secondsLeft).toBe(1);
    expect(s.minutesLeft).toBe(1);
  });

  it('switches to the next period on the exact end time', () => {
    const s = statusAt(DATES.wed, 8, 45, 0);
    expect(s.state).toBe('in-class');
    expect(s.current.number).toBe(2);
    expect(s.current.subjectName).toBe('English');
    expect(s.minutesLeft).toBe(45);
  });

  it('is on a break between periods and counts down to the next one', () => {
    const s = statusAt(DATES.wed, 11, 5);
    expect(s.state).toBe('break');
    expect(s.current).toBeNull();
    expect(s.next.number).toBe(5);
    expect(s.next.subjectName).toBe('English');
    expect(s.nextInMinutes).toBe(10);
    expect(s.minutesLeft).toBeNull();
  });

  it('starts the next period at its exact start time after a break', () => {
    const s = statusAt(DATES.wed, 11, 15, 0);
    expect(s.state).toBe('in-class');
    expect(s.current.number).toBe(5);
    expect(s.minutesLeft).toBe(45);
  });

  it('has no next period during the last period', () => {
    const s = statusAt(DATES.wed, 12, 30);
    expect(s.state).toBe('in-class');
    expect(s.current.number).toBe(6);
    expect(s.current.subjectName).toBe('Mathematics');
    expect(s.minutesLeft).toBe(15);
    expect(s.next).toBeNull();
    expect(s.nextInMinutes).toBeNull();
  });

  it('is after school from the last end time onwards', () => {
    const s = statusAt(DATES.wed, 12, 45, 0);
    expect(s.state).toBe('after-school');
    expect(s.current).toBeNull();
    expect(s.next).toBeNull();
    expect(s.minutesLeft).toBeNull();
    expect(statusAt(DATES.wed, 23, 59, 59).state).toBe('after-school');
  });

  it('at midnight the date, rotation day and countdown all roll over', () => {
    const before = getTodayStatus(state, at(DATES.wed, 23, 59, 59));
    expect(before.plan.label).toBe('Day 3');
    expect(before.plan.dateStr).toBe('2026-12-23');
    expect(before.status.state).toBe('after-school');

    const after = getTodayStatus(state, at(DATES.thu, 0, 0, 0));
    expect(after.plan.dateStr).toBe('2026-12-24');
    expect(after.plan.label).toBe('Day 4');
    expect(after.status.state).toBe('before-school');
    expect(after.status.next.number).toBe(1);
    expect(after.status.next.subjectName).toBe('Mathematics');
    expect(after.status.nextInMinutes).toBe(480);
  });

  it('a free mark on the live period is reported as a free period', () => {
    let s = statusAt(DATES.wed, 9, 50);
    expect(describeLivePeriod(getDayPlan(state, DATES.wed), s)).toBe('Period 3, Mathematics, 25 min left');
    const marked = toggleFreePeriod(state, '2026-12-23', 3);
    const now = at(DATES.wed, 9, 50);
    const plan = getDayPlan(marked, now);
    s = computePeriodStatus(now, plan);
    expect(s.state).toBe('in-class');
    expect(s.current.isFree).toBe(true);
    expect(describeLivePeriod(plan, s)).toBe('Period 3, Free period, 25 min left');
  });

  it('a free mark on a later period still shows the live subject', () => {
    const marked = toggleFreePeriod(state, '2026-12-23', 5);
    const now = at(DATES.wed, 9, 50);
    const plan = getDayPlan(marked, now);
    const s = computePeriodStatus(now, plan);
    expect(s.next.number).toBe(4);
    expect(s.next.isFree).toBe(false);
    expect(describeLivePeriod(plan, s)).toBe('Period 3, Mathematics, 25 min left');
  });

  it('on a holiday there is no live period and no next period', () => {
    const now = at(DATES.fri, 9, 50);
    const { plan, status } = getTodayStatus(state, now);
    expect(plan.kind).toBe('holiday');
    expect(plan.holidayName).toBe('Christmas');
    expect(status.state).toBe('holiday');
    expect(status.current).toBeNull();
    expect(status.next).toBeNull();
    expect(describeLivePeriod(plan, status)).toBe('');
  });

  it('on a day off there is no live period', () => {
    const { plan, status } = getTodayStatus(state, at(DATES.sun, 10, 0));
    expect(plan.kind).toBe('off');
    expect(status.state).toBe('off');
    expect(status.current).toBeNull();
    expect(status.next).toBeNull();
  });

  it('works in weekly mode on the school day rows', () => {
    const weekly = makeState();
    weekly.settings.mode = 'weekly';
    const { plan, status } = getTodayStatus(weekly, at(DATES.wed, 9, 50));
    expect(plan.label).toBe('Wednesday');
    expect(status.state).toBe('in-class');
    expect(status.current.subjectName).toBe('Science');
    expect(status.current.number).toBe(3);
    expect(describeLivePeriod(plan, status)).toBe('Period 3, Science, 25 min left');
  });
});

describe('free period marks', () => {
  const state = makeState();

  it('adds, sorts and removes free marks per date', () => {
    let s = toggleFreePeriod(state, '2026-12-23', 5);
    expect(getFreePeriods(s, '2026-12-23')).toEqual([5]);
    s = toggleFreePeriod(s, '2026-12-23', 2);
    expect(getFreePeriods(s, '2026-12-23')).toEqual([2, 5]);
    s = toggleFreePeriod(s, '2026-12-23', 5);
    expect(getFreePeriods(s, '2026-12-23')).toEqual([2]);
    s = toggleFreePeriod(s, '2026-12-23', 2);
    expect(s.freePeriods['2026-12-23']).toBeUndefined();
    expect(state.freePeriods).toEqual({});
  });

  it('keeps marks for different dates apart', () => {
    let s = toggleFreePeriod(state, '2026-12-23', 1);
    s = toggleFreePeriod(s, '2026-12-24', 4);
    expect(getFreePeriods(s, '2026-12-23')).toEqual([1]);
    expect(getFreePeriods(s, '2026-12-24')).toEqual([4]);
    expect(getFreePeriods(s, '2026-12-25')).toEqual([]);
  });
});

describe('next school day', () => {
  it('skips holidays and Sundays', () => {
    const state = makeState();
    const next = getNextSchoolDay(state, DATES.fri);
    expect(next.dateStr).toBe('2026-12-26');
    expect(next.inDays).toBe(1);
    expect(next.dayInfo.label).toBe('Day 6');
  });

  it('skips a Saturday that is not a school day', () => {
    const state = makeState();
    state.settings.schoolDays.sat = false;
    const next = getNextSchoolDay(state, DATES.fri);
    expect(next.dateStr).toBe('2026-12-28');
    expect(next.inDays).toBe(3);
    expect(next.dayInfo.label).toBe('Day 1');
  });

  it('can include today', () => {
    const state = makeState();
    const next = getNextSchoolDay(state, DATES.wed, { includeToday: true });
    expect(next.dateStr).toBe('2026-12-23');
    expect(next.inDays).toBe(0);
  });
});
