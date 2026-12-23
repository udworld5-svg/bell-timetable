// Demo data used for the README screenshots and the demo video.
// Wednesday 23 December 2026 is Day 3. The clock in the capture scripts is set to 10:02.
import { createDefaultState, normalizeState, COLOR_PALETTE } from '../src/state.js';
import { exportBackup } from '../src/backup.js';

export const DEMO_DATE = '2026-12-23';
export const DEMO_TIME = new Date(2026, 11, 23, 10, 2, 0);

export function buildDemoState() {
  const subjects = [
    { id: 'math', name: 'Mathematics', color: COLOR_PALETTE[0] },
    { id: 'sci', name: 'Science', color: COLOR_PALETTE[1] },
    { id: 'eng', name: 'English', color: COLOR_PALETTE[2] },
    { id: 'sst', name: 'Social Science', color: COLOR_PALETTE[3] },
    { id: 'hin', name: 'Hindi', color: COLOR_PALETTE[4] },
    { id: 'cs', name: 'Computer Science', color: COLOR_PALETTE[5] },
  ];
  const periodTimes = [
    ['08:00', '08:45'], ['08:45', '09:30'], ['09:30', '10:15'], ['10:15', '11:00'],
    ['11:20', '12:05'], ['12:05', '12:50'], ['12:50', '13:35'],
  ].map(([start, end]) => ({ start, end }));
  const rotation = {
    1: ['math', 'sci', 'eng', 'sst', null, 'hin', 'cs'],
    2: ['sci', 'math', 'hin', 'eng', null, 'sst', 'cs'],
    3: ['eng', 'cs', 'math', 'sci', null, 'hin', 'sst'],
    4: ['math', 'eng', 'sci', 'cs', null, 'sst', 'hin'],
    5: ['hin', 'sst', 'math', 'eng', null, 'sci', 'cs'],
    6: ['cs', 'sci', 'sst', 'math', null, 'eng', 'hin'],
  };
  const hw = (id, subjectId, title, dueDate, createdAt, extra = {}) => ({
    id, subjectId, title, dueDate, notes: '', done: false, doneAt: null, createdAt, ...extra,
  });
  const ex = (id, subjectId, title, date, syllabus, marks, createdAt) => ({
    id, subjectId, title, date, syllabus, marks, createdAt,
  });

  const raw = {
    ...createDefaultState(),
    setupComplete: true,
    settings: {
      mode: 'rotation',
      periodsPerDay: 7,
      rotationDays: 6,
      periodTimes,
      schoolDays: { mon: true, tue: true, wed: true, thu: true, fri: true, sat: true, sun: false },
      rotationMap: { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: null },
      theme: 'auto',
    },
    subjects,
    timetable: { rotation, weekly: {} },
    freePeriods: { '2026-12-23': [7] },
    holidays: [
      { date: '2026-12-25', name: 'Christmas' },
      { date: '2027-01-01', name: 'New Year' },
      { date: '2027-01-26', name: 'Republic Day' },
    ],
    homework: [
      hw('hw_1', 'hin', "Learn poem 'Saathi Haath Badhana'", '2026-12-22', '2026-12-19T09:00:00.000Z', { done: true, doneAt: '2026-12-22T13:00:00.000Z' }),
      hw('hw_2', 'math', 'Ex 6.2, Q1 to Q5', '2026-12-21', '2026-12-20T09:00:00.000Z', { notes: 'Page 94. Bring geometry box.' }),
      hw('hw_3', 'sci', "Lab record: Ohm's law experiment", '2026-12-22', '2026-12-20T10:00:00.000Z'),
      hw('hw_4', 'eng', 'Essay: My favourite place (150 words)', '2026-12-23', '2026-12-21T09:00:00.000Z', { notes: 'Use the words from today’s list.' }),
      hw('hw_5', 'sst', 'Map work: Rivers of India', '2026-12-24', '2026-12-22T11:00:00.000Z'),
      hw('hw_6', 'math', 'Revise Chapter 4 for Unit Test 2', '2026-12-28', '2026-12-22T12:00:00.000Z'),
    ],
    exams: [
      ex('ex_1', 'sst', 'Unit Test 1', '2026-12-15', 'Chapters 1 to 3', { scored: 72, total: 80 }, '2026-12-01T09:00:00.000Z'),
      ex('ex_2', 'math', 'Half Yearly Exam', '2027-01-05', 'Chapters 4 to 6: Linear Equations, Geometry, Data Handling', { scored: 42, total: 50 }, '2026-12-02T09:00:00.000Z'),
      ex('ex_3', 'sci', 'Half Yearly Exam', '2027-01-09', 'Chapters 5 to 8: Motion, Force and Laws, Light', { scored: 28, total: 40 }, '2026-12-02T09:05:00.000Z'),
      ex('ex_4', 'eng', 'Unit Test 2', '2027-01-14', 'Writing skills, grammar and the poem “The Road Not Taken”', { scored: 38, total: 40 }, '2026-12-02T09:10:00.000Z'),
      ex('ex_5', 'hin', 'Unit Test 2', '2027-01-18', 'Poems and grammar: sandhi, samas', null, '2026-12-02T09:15:00.000Z'),
      ex('ex_6', 'cs', 'Practical Test', '2027-01-22', 'HTML tables and basic JavaScript', { scored: 18, total: 20 }, '2026-12-02T09:20:00.000Z'),
    ],
  };
  return normalizeState(raw, '2026-12-01T00:00:00.000Z');
}

export function demoBackupJson() {
  return exportBackup(buildDemoState(), new Date('2026-12-23T09:00:00.000Z'));
}
