import { createDefaultState, COLOR_PALETTE } from '../../src/state.js';

// A small but complete state: 6 periods (with a 15 minute break after period 4),
// 6 rotation days, 4 subjects, Saturday is a school day, 25 Dec is a holiday.
export function makeState(overrides = {}) {
  const base = createDefaultState();
  const periodTimes = [
    ['08:00', '08:45'], ['08:45', '09:30'], ['09:30', '10:15'],
    ['10:15', '11:00'], ['11:15', '12:00'], ['12:00', '12:45'],
  ].map(([start, end]) => ({ start, end }));
  const subjects = [
    { id: 'math', name: 'Mathematics', color: COLOR_PALETTE[0] },
    { id: 'sci', name: 'Science', color: COLOR_PALETTE[1] },
    { id: 'eng', name: 'English', color: COLOR_PALETTE[2] },
    { id: 'sst', name: 'Social Science', color: COLOR_PALETTE[3] },
  ];
  const state = {
    ...base,
    setupComplete: true,
    settings: {
      ...base.settings,
      mode: 'rotation',
      periodsPerDay: 6,
      rotationDays: 6,
      periodTimes,
      schoolDays: { mon: true, tue: true, wed: true, thu: true, fri: true, sat: true, sun: false },
      rotationMap: { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: null },
      theme: 'auto',
    },
    subjects,
    timetable: {
      rotation: {
        1: ['math', 'sci', 'eng', 'math', 'sci', null],
        2: ['eng', 'math', 'sci', 'eng', 'math', null],
        3: ['sci', 'eng', 'math', 'sci', 'eng', 'math'],
        4: ['math', 'sci', 'eng', 'math', 'sci', 'eng'],
        5: ['eng', 'eng', 'math', 'sci', 'sci', null],
        6: ['sci', 'math', 'eng', 'eng', 'math', 'sci'],
      },
      weekly: { wed: ['math', 'math', 'sci', 'eng', null, null] },
    },
    holidays: [{ date: '2026-12-25', name: 'Christmas' }],
  };
  return { ...state, ...overrides };
}

// 23 Dec 2026 is a Wednesday.
export const DATES = {
  wed: new Date(2026, 11, 23),
  thu: new Date(2026, 11, 24),
  fri: new Date(2026, 11, 25),
  sat: new Date(2026, 11, 26),
  sun: new Date(2026, 11, 27),
  mon: new Date(2026, 11, 28),
};

export function at(date, hours, minutes = 0, seconds = 0) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes, seconds);
}
