import { describe, it, expect } from 'vitest';
import {
  computePercentage, countExamStatus, getBestOf, getExamCountdown, getExamResult, getOverallPercentage,
  getSubjectAverages, hasMarks, round2, sortExams, validateMarks,
} from '../../src/marks.js';
import { countOverdue, getHomeworkStatus, isOverdue, partitionHomework, sortHomeworkByDue } from '../../src/homework.js';
import { backupFileName, backupSummary, exportBackup, migrate, parseBackup } from '../../src/backup.js';
import {
  APP_ID, COLOR_PALETTE, DATA_VERSION, addExam, addHoliday, addHomework, addSubject, buildSetupState,
  clearExamMarks, createDefaultState, defaultPeriodTimes, describeSetup, normalizeState, removeExam,
  removeHoliday, removeHomework, removeSubject, setExamMarks, setTheme, setupErrors, toggleHomework,
  updateSubject, validatePeriodTimes, sanitizeColor,
} from '../../src/state.js';
import { makeState } from './fixtures.js';

const TODAY = '2026-12-23';

describe('marks: percentage and validation', () => {
  it('computes percentages rounded to two decimals', () => {
    expect(computePercentage(42, 50)).toBe(84);
    expect(computePercentage(1, 3)).toBe(33.33);
    expect(computePercentage(0, 50)).toBe(0);
    expect(computePercentage(50, 50)).toBe(100);
    expect(computePercentage(10, 0)).toBeNull();
    expect(computePercentage(-1, 10)).toBeNull();
    expect(computePercentage('x', 10)).toBeNull();
    expect(round2(66.66666)).toBe(66.67);
  });

  it('validates marks entry with plain messages', () => {
    expect(validateMarks('', '50')).toEqual({ ok: false, error: 'Enter the marks scored and the total marks.' });
    expect(validateMarks('42', '')).toEqual({ ok: false, error: 'Enter the marks scored and the total marks.' });
    expect(validateMarks('abc', '50').error).toBe('Marks must be numbers.');
    expect(validateMarks('0', '0').error).toBe('Total marks must be more than 0.');
    expect(validateMarks('0', '1001').error).toBe('Total marks must be 1000 or less.');
    expect(validateMarks('-1', '50').error).toBe('Marks scored cannot be negative.');
    expect(validateMarks('51', '50').error).toBe('Marks scored cannot be more than the total.');
    expect(validateMarks('42', '50')).toEqual({ ok: true, scored: 42, total: 50, percentage: 84 });
    expect(validateMarks('33.5', '50').percentage).toBe(67);
    expect(validateMarks('0', '50')).toMatchObject({ ok: true, percentage: 0 });
  });

  it('reads the result of one exam', () => {
    const exam = { id: 'e1', subjectId: 'math', title: 'Test', date: '2026-12-10', marks: { scored: 42, total: 50 } };
    expect(hasMarks(exam)).toBe(true);
    expect(getExamResult(exam)).toEqual({ percentage: 84, scored: 42, total: 50 });
    expect(hasMarks({ ...exam, marks: null })).toBe(false);
    expect(hasMarks({ ...exam, marks: { scored: 5, total: 0 } })).toBe(false);
    expect(getExamResult({ ...exam, marks: null })).toBeNull();
  });
});

describe('marks: subject averages, overall and best of 5', () => {
  const subjects = makeState().subjects;
  const exams = [
    { id: 'e1', subjectId: 'math', title: 'Unit Test 1', date: '2026-12-10', marks: { scored: 8, total: 10 }, createdAt: '2026-12-01T00:00:00.000Z' }, // 80%
    { id: 'e2', subjectId: 'sci', title: 'Unit Test 1', date: '2026-12-12', marks: { scored: 70, total: 100 }, createdAt: '2026-12-01T00:01:00.000Z' }, // 70%
    { id: 'e3', subjectId: 'math', title: 'Unit Test 2', date: '2026-12-20', marks: { scored: 46, total: 50 }, createdAt: '2026-12-01T00:02:00.000Z' }, // 92%
    { id: 'e4', subjectId: 'eng', title: 'Unit Test 2', date: '2027-01-10', marks: null, createdAt: '2026-12-01T00:03:00.000Z' },
  ];

  it('averages each subject and ignores exams without marks', () => {
    const averages = getSubjectAverages(exams, subjects);
    expect(averages).toHaveLength(2);
    expect(averages[0]).toMatchObject({ subjectId: 'math', name: 'Mathematics', count: 2, average: 86, scored: 54, total: 60 });
    expect(averages[1]).toMatchObject({ subjectId: 'sci', name: 'Science', count: 1, average: 70, scored: 70, total: 100 });
    expect(averages.find((a) => a.subjectId === 'eng')).toBeUndefined();
  });

  it('computes the overall percentage from all marks', () => {
    expect(getOverallPercentage(exams)).toEqual({ percentage: 77.5, scored: 124, total: 160, count: 3 });
    expect(getOverallPercentage([])).toBeNull();
    expect(getOverallPercentage([{ id: 'x', marks: null }])).toBeNull();
  });

  it('uses every subject when fewer than 5 subjects have marks', () => {
    const best = getBestOf(exams, subjects, 5);
    expect(best.percentage).toBe(78);
    expect(best.count).toBe(2);
    expect(best.outOf).toBe(5);
    expect(best.subjects.map((s) => s.name)).toEqual(['Mathematics', 'Science']);
  });

  it('takes the best 5 subject averages when 6 subjects have marks', () => {
    const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, name: `Sub ${id.toUpperCase()}`, color: COLOR_PALETTE[0] }));
    const mk = (subjectId, pct) => ({ id: `ex_${subjectId}`, subjectId, title: 'Test', date: '2026-12-01', marks: { scored: pct, total: 100 } });
    const list = [mk('a', 90), mk('b', 80), mk('c', 70), mk('d', 60), mk('e', 50), mk('f', 100)];
    const best = getBestOf(list, six, 5);
    expect(best.percentage).toBe(80);
    expect(best.count).toBe(5);
    expect(best.subjects.map((s) => s.name)).toEqual(['Sub F', 'Sub A', 'Sub B', 'Sub C', 'Sub D']);
    expect(getBestOf(list, six, 3).percentage).toBe(90);
    expect(getBestOf([], six, 5)).toBeNull();
  });

  it('averages several exams of the same subject before picking the best 5', () => {
    const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, name: `Sub ${id.toUpperCase()}`, color: COLOR_PALETTE[0] }));
    const mk = (id, subjectId, scored, total) => ({ id, subjectId, title: 'Test', date: '2026-12-01', marks: { scored, total } });
    // a: 80 and 100 -> 90 ; b: 90 ; c: 70 ; d: 60 ; e: 50 ; f: 40
    const list = [mk('1', 'a', 80, 100), mk('2', 'a', 100, 100), mk('3', 'b', 90, 100), mk('4', 'c', 70, 100), mk('5', 'd', 60, 100), mk('6', 'e', 50, 100), mk('7', 'f', 40, 100)];
    const best = getBestOf(list, six, 5);
    // best five subject averages: 90 (a), 90 (b), 70, 60, 50 -> 360 / 5 = 72
    expect(best.percentage).toBe(72);
    expect(best.subjects[0].name).toBe('Sub A');
    expect(best.subjects[1].name).toBe('Sub B');
  });

  it('puts exams with an unknown subject under "Other"', () => {
    const averages = getSubjectAverages([{ id: 'x', subjectId: 'gone', title: 'T', date: '2026-12-01', marks: { scored: 9, total: 10 } }], subjects);
    expect(averages).toHaveLength(1);
    expect(averages[0].name).toBe('Other');
    expect(averages[0].average).toBe(90);
  });
});

describe('exams: countdown and order', () => {
  it('counts down in days from today', () => {
    expect(getExamCountdown({ date: TODAY }, TODAY)).toMatchObject({ days: 0, label: 'Today', status: 'today' });
    expect(getExamCountdown({ date: '2026-12-24' }, TODAY)).toMatchObject({ days: 1, label: 'Tomorrow', status: 'upcoming' });
    expect(getExamCountdown({ date: '2027-01-02' }, TODAY)).toMatchObject({ days: 10, label: 'in 10 days', status: 'upcoming' });
    expect(getExamCountdown({ date: '2027-01-15' }, TODAY)).toMatchObject({ days: 23, label: 'in 23 days', status: 'upcoming' });
    expect(getExamCountdown({ date: '2026-12-22' }, TODAY)).toMatchObject({ days: -1, label: 'Yesterday', status: 'past' });
    expect(getExamCountdown({ date: '2026-12-18' }, TODAY)).toMatchObject({ days: -5, label: '5 days ago', status: 'past' });
    expect(getExamCountdown({ date: 'bad' }, TODAY)).toMatchObject({ days: null, label: 'No date', status: 'none' });
  });

  it('sorts upcoming exams first and past exams last', () => {
    const list = [
      { id: 'p1', date: '2026-12-20' },
      { id: 'f1', date: '2026-12-25' },
      { id: 'p2', date: '2026-12-10' },
      { id: 't', date: TODAY },
      { id: 'f2', date: '2026-12-24' },
    ];
    expect(sortExams(list, TODAY).map((e) => e.id)).toEqual(['t', 'f2', 'f1', 'p1', 'p2']);
    expect(sortExams(list, TODAY)).toHaveLength(5);
    expect(list[0].id).toBe('p1');
  });

  it('counts upcoming, today and past exams', () => {
    const list = [
      { id: 'p1', date: '2026-12-20' }, { id: 'f1', date: '2026-12-25' }, { id: 'p2', date: '2026-12-10' },
      { id: 't', date: TODAY }, { id: 'f2', date: '2026-12-24' },
    ];
    expect(countExamStatus(list, TODAY)).toEqual({ upcoming: 2, today: 1, past: 2 });
    expect(countExamStatus([], TODAY)).toEqual({ upcoming: 0, today: 0, past: 0 });
  });
});

describe('homework: due status, sort order and completion', () => {
  const homework = [
    { id: 'h4', title: 'Upcoming', dueDate: '2026-12-28', done: false, doneAt: null, createdAt: '2026-12-20T09:00:00.000Z' },
    { id: 'h1', title: 'Overdue', dueDate: '2026-12-20', done: false, doneAt: null, createdAt: '2026-12-19T09:00:00.000Z' },
    { id: 'h6', title: 'Done today', dueDate: '2026-12-21', done: true, doneAt: '2026-12-23T08:00:00.000Z', createdAt: '2026-12-18T09:00:00.000Z' },
    { id: 'h2', title: 'Today', dueDate: TODAY, done: false, doneAt: null, createdAt: '2026-12-21T09:00:00.000Z' },
    { id: 'h5', title: 'Done earlier', dueDate: '2026-12-22', done: true, doneAt: '2026-12-22T10:00:00.000Z', createdAt: '2026-12-17T09:00:00.000Z' },
    { id: 'h3', title: 'Tomorrow', dueDate: '2026-12-24', done: false, doneAt: null, createdAt: '2026-12-21T10:00:00.000Z' },
  ];

  it('labels overdue, today, tomorrow, upcoming and done tasks', () => {
    expect(getHomeworkStatus({ dueDate: '2026-12-22', done: false }, TODAY)).toMatchObject({ key: 'overdue', days: -1, label: 'Overdue by 1 day' });
    expect(getHomeworkStatus({ dueDate: '2026-12-20', done: false }, TODAY)).toMatchObject({ key: 'overdue', days: -3, label: 'Overdue by 3 days' });
    expect(getHomeworkStatus({ dueDate: TODAY, done: false }, TODAY)).toMatchObject({ key: 'today', label: 'Due today' });
    expect(getHomeworkStatus({ dueDate: '2026-12-24', done: false }, TODAY)).toMatchObject({ key: 'tomorrow', label: 'Due tomorrow' });
    expect(getHomeworkStatus({ dueDate: '2026-12-28', done: false }, TODAY)).toMatchObject({ key: 'upcoming', days: 5, label: 'Due in 5 days' });
    expect(getHomeworkStatus({ dueDate: '2026-12-20', done: true }, TODAY)).toMatchObject({ key: 'done', label: 'Done' });
    expect(getHomeworkStatus({ dueDate: 'nope', done: false }, TODAY).key).toBe('upcoming');
    expect(isOverdue({ dueDate: '2026-12-22', done: false }, TODAY)).toBe(true);
    expect(isOverdue({ dueDate: '2026-12-22', done: true }, TODAY)).toBe(false);
  });

  it('sorts open tasks by due date, then oldest added first', () => {
    const open = homework.filter((h) => !h.done);
    expect(sortHomeworkByDue(open).map((h) => h.id)).toEqual(['h1', 'h2', 'h3', 'h4']);
    const tie = [
      { id: 'b', dueDate: '2026-12-24', createdAt: '2026-12-21T10:00:00.000Z' },
      { id: 'a', dueDate: '2026-12-24', createdAt: '2026-12-21T09:00:00.000Z' },
    ];
    expect(sortHomeworkByDue(tie).map((h) => h.id)).toEqual(['a', 'b']);
  });

  it('splits open and done tasks and keeps the input order intact', () => {
    const { open, done } = partitionHomework(homework, TODAY);
    expect(open.map((h) => h.id)).toEqual(['h1', 'h2', 'h3', 'h4']);
    expect(done.map((h) => h.id)).toEqual(['h6', 'h5']);
    expect(homework.map((h) => h.id)).toEqual(['h4', 'h1', 'h6', 'h2', 'h5', 'h3']);
    expect(countOverdue(homework, TODAY)).toBe(1);
    expect(partitionHomework([], TODAY)).toEqual({ open: [], done: [] });
  });
});

describe('backup: export and import', () => {
  function buildState() {
    let s = makeState();
    s = addHomework(s, { subjectId: 'math', title: 'Ex 6.2 Q1 to Q5', dueDate: '2026-12-24', notes: 'Bring geometry box' }, '2026-12-23T10:00:00.000Z');
    s = addExam(s, { subjectId: 'math', title: 'Unit Test 2', date: '2027-01-05', syllabus: 'Chapters 4 to 6' }, '2026-12-23T10:01:00.000Z');
    s = setExamMarks(s, s.exams[0].id, 42, 50);
    return s;
  }

  it('exports a versioned JSON file with all data', () => {
    const state = buildState();
    const text = exportBackup(state, new Date('2026-12-23T12:00:00.000Z'));
    const raw = JSON.parse(text);
    expect(raw.app).toBe(APP_ID);
    expect(raw.version).toBe(DATA_VERSION);
    expect(raw.version).toBe(1);
    expect(raw.exportedAt).toBe('2026-12-23T12:00:00.000Z');
    expect(raw.data.subjects).toHaveLength(4);
    expect(raw.data.timetable.rotation['3']).toEqual(['sci', 'eng', 'math', 'sci', 'eng', 'math']);
    expect(raw.data.homework).toHaveLength(1);
    expect(raw.data.exams).toHaveLength(1);
    expect(raw.data.exams[0].marks).toEqual({ scored: 42, total: 50 });
    expect(raw.data.holidays).toHaveLength(1);
    expect(raw.data.setupComplete).toBe(true);
  });

  it('imports its own export back to the same state', () => {
    const state = buildState();
    const text = exportBackup(state, new Date('2026-12-23T12:00:00.000Z'));
    const result = parseBackup(text, '2026-12-23T13:00:00.000Z');
    expect(result.ok).toBe(true);
    expect(result.meta).toEqual({ version: 1, exportedAt: '2026-12-23T12:00:00.000Z', homework: 1, exams: 1, subjects: 4, holidays: 1, hadSetup: true });
    expect(result.data).toEqual(normalizeState(state, '2026-12-23T13:00:00.000Z'));
    expect(result.data.homework[0].title).toBe('Ex 6.2 Q1 to Q5');
    expect(result.data.exams[0].marks).toEqual({ scored: 42, total: 50 });
  });

  it('rejects files that are not Bell backups', () => {
    expect(parseBackup('')).toEqual({ ok: false, error: 'This file is empty.' });
    expect(parseBackup('   ')).toEqual({ ok: false, error: 'This file is empty.' });
    expect(parseBackup('{not json')).toEqual({ ok: false, error: 'This file is not valid JSON.' });
    expect(parseBackup('[1,2,3]')).toEqual({ ok: false, error: 'This file is not a Bell backup.' });
    expect(parseBackup(JSON.stringify({ app: 'other-app', version: 1, data: {} }))).toEqual({ ok: false, error: 'This file is not a Bell backup.' });
    expect(parseBackup(JSON.stringify({ app: APP_ID, version: '1', data: {} })).error).toBe('This backup has no valid version.');
    expect(parseBackup(JSON.stringify({ app: APP_ID, data: {} })).error).toBe('This backup has no valid version.');
    const newer = parseBackup(JSON.stringify({ app: APP_ID, version: 2, data: {} }));
    expect(newer.ok).toBe(false);
    expect(newer.error).toContain('newer version of Bell');
    expect(parseBackup(JSON.stringify({ app: APP_ID, version: 1 }))).toEqual({ ok: false, error: 'This backup has no data in it.' });
    expect(parseBackup(JSON.stringify({ app: APP_ID, version: 1, data: [] }))).toEqual({ ok: false, error: 'This backup has no data in it.' });
  });

  it('cleans bad items inside an older or hand-edited backup instead of crashing', () => {
    const text = JSON.stringify({
      app: APP_ID, version: 1, data: {
        setupComplete: true,
        homework: [{ title: 'No date' }, { title: 'Good', dueDate: '2026-12-30', subjectId: 'ghost', done: 'yes' }],
        exams: 'nope',
        subjects: [],
        holidays: [{ date: 'bad' }, { date: '2026-12-25', name: 'Christmas' }],
      },
    });
    const result = parseBackup(text);
    expect(result.ok).toBe(true);
    expect(result.data.homework).toHaveLength(1);
    expect(result.data.homework[0].subjectId).toBeNull();
    expect(result.data.homework[0].done).toBe(false);
    expect(result.data.exams).toEqual([]);
    expect(result.data.subjects).toHaveLength(5);
    expect(result.data.holidays).toEqual([{ date: '2026-12-25', name: 'Christmas' }]);
  });

  it('has a dated file name, a short summary, and a migrate hook', () => {
    expect(backupFileName(new Date(2026, 11, 23))).toBe('bell-backup-2026-12-23.json');
    expect(backupSummary({ hadSetup: true, subjects: 4, homework: 1, exams: 1, holidays: 1 })).toBe('4 subjects, 1 homework, 1 exams, 1 holidays');
    expect(backupSummary(null)).toBe('');
    const data = { hello: 'world' };
    expect(migrate(data, 1)).toEqual({ hello: 'world' });
    expect(migrate(data, 1)).not.toBe(data);
  });
});

describe('state: defaults and pure updates', () => {
  it('creates sensible defaults', () => {
    const s = createDefaultState();
    expect(s.version).toBe(DATA_VERSION);
    expect(s.setupComplete).toBe(false);
    expect(s.settings.mode).toBe('rotation');
    expect(s.settings.periodsPerDay).toBe(8);
    expect(s.settings.rotationDays).toBe(6);
    expect(s.settings.theme).toBe('auto');
    expect(s.settings.rotationMap).toEqual({ mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: null });
    expect(s.settings.schoolDays.sun).toBe(false);
    expect(s.subjects).toHaveLength(5);
    expect(s.settings.periodTimes).toHaveLength(8);
    expect(s.settings.periodTimes[0]).toEqual({ start: '08:00', end: '08:45' });
    expect(s.settings.periodTimes[7]).toEqual({ start: '13:15', end: '14:00' });
    expect(s.homework).toEqual([]);
    expect(s.exams).toEqual([]);
    expect(s.holidays).toEqual([]);
  });

  it('builds equal period times and reports time problems', () => {
    const times = defaultPeriodTimes(4, '09:00', 40);
    expect(times.map((t) => `${t.start}-${t.end}`)).toEqual(['09:00-09:40', '09:40-10:20', '10:20-11:00', '11:00-11:40']);
    expect(validatePeriodTimes(times, 4)).toBeNull();
    expect(validatePeriodTimes(times, 5)).toBe('Set a start and end time for every period.');
    const bad = [...times.slice(0, 3), { start: '11:30', end: '11:00' }];
    expect(validatePeriodTimes(bad, 4)).toBe('Period 4 must end after it starts.');
    expect(validatePeriodTimes([{ start: 'x', end: '10:00' }, ...times.slice(1)], 4)).toBe('Period 1 needs a valid start and end time.');
  });

  it('adds, renames and removes subjects (but never the last one)', () => {
    let s = createDefaultState();
    s = addSubject(s, { name: '  Computer Science  ', color: '#123456' });
    expect(s.subjects).toHaveLength(6);
    const added = s.subjects[5];
    expect(added.name).toBe('Computer Science');
    expect(added.color).toBe('#123456');
    expect(addSubject(s, { name: '   ' })).toBe(s);
    expect(sanitizeColor('red')).toBe('#475569');
    expect(sanitizeColor('#ABCDEF')).toBe('#abcdef');
    s = updateSubject(s, added.id, { name: 'Computers' });
    expect(s.subjects[5].name).toBe('Computers');
    expect(updateSubject(s, 'missing', { name: 'X' })).toBe(s);
    const withGrid = makeState();
    const afterRemove = removeSubject(withGrid, 'math');
    expect(afterRemove.subjects.map((x) => x.id)).toEqual(['sci', 'eng', 'sst']);
    expect(afterRemove.timetable.rotation['1']).toEqual([null, 'sci', 'eng', null, 'sci', null]);
    expect(afterRemove.timetable.weekly.wed[0]).toBeNull();
    const oneLeft = makeState({ subjects: [{ id: 'only', name: 'Only', color: '#1d4ed8' }] });
    expect(removeSubject(oneLeft, 'only')).toBe(oneLeft);
  });

  it('adds, toggles and removes homework', () => {
    let s = makeState();
    s = addHomework(s, { subjectId: 'math', title: ' Ex 6.2 ', dueDate: '2026-12-24', notes: ' Q1 to Q5 ' }, '2026-12-23T10:00:00.000Z');
    expect(s.homework).toHaveLength(1);
    const hw = s.homework[0];
    expect(hw.title).toBe('Ex 6.2');
    expect(hw.notes).toBe('Q1 to Q5');
    expect(hw.done).toBe(false);
    expect(hw.doneAt).toBeNull();
    expect(hw.createdAt).toBe('2026-12-23T10:00:00.000Z');
    expect(addHomework(s, { subjectId: 'math', title: '', dueDate: '2026-12-24' })).toBe(s);
    expect(addHomework(s, { subjectId: 'math', title: 'Bad date', dueDate: '24-12-2026' })).toBe(s);
    const withGhost = addHomework(s, { subjectId: 'ghost', title: 'Ghost subject', dueDate: '2026-12-25' });
    expect(withGhost.homework[1].subjectId).toBeNull();
    s = toggleHomework(s, hw.id, '2026-12-23T11:00:00.000Z');
    expect(s.homework[0].done).toBe(true);
    expect(s.homework[0].doneAt).toBe('2026-12-23T11:00:00.000Z');
    s = toggleHomework(s, hw.id, '2026-12-23T12:00:00.000Z');
    expect(s.homework[0].done).toBe(false);
    expect(s.homework[0].doneAt).toBeNull();
    expect(toggleHomework(s, 'missing')).toBe(s);
    s = removeHomework(s, hw.id);
    expect(s.homework).toHaveLength(0);
    expect(removeHomework(s, hw.id)).toBe(s);
  });

  it('adds exams and saves or clears marks', () => {
    let s = makeState();
    s = addExam(s, { subjectId: 'sci', title: '   ', date: '2027-01-10', syllabus: ' Ch 4 to 6 ' }, '2026-12-23T10:00:00.000Z');
    expect(s.exams).toHaveLength(1);
    const exam = s.exams[0];
    expect(exam.title).toBe('Exam');
    expect(exam.syllabus).toBe('Ch 4 to 6');
    expect(exam.marks).toBeNull();
    expect(addExam(s, { subjectId: 'sci', title: 'X', date: '10-01-2027' })).toBe(s);
    expect(setExamMarks(s, exam.id, 51, 50)).toBe(s);
    expect(s.exams[0].marks).toBeNull();
    s = setExamMarks(s, exam.id, '42', '50');
    expect(s.exams[0].marks).toEqual({ scored: 42, total: 50 });
    s = setExamMarks(s, exam.id, 45, 50);
    expect(s.exams[0].marks).toEqual({ scored: 45, total: 50 });
    expect(setExamMarks(s, 'missing', 1, 2)).toBe(s);
    s = clearExamMarks(s, exam.id);
    expect(s.exams[0].marks).toBeNull();
    expect(clearExamMarks(s, exam.id)).toBe(s);
    s = removeExam(s, exam.id);
    expect(s.exams).toEqual([]);
    expect(removeExam(s, exam.id)).toBe(s);
  });

  it('adds and removes holidays once per date, sorted by date', () => {
    let s = makeState({ holidays: [] });
    s = addHoliday(s, { date: '2027-01-26', name: ' Republic Day ' });
    s = addHoliday(s, { date: '2026-12-25', name: 'Christmas' });
    expect(s.holidays.map((h) => h.date)).toEqual(['2026-12-25', '2027-01-26']);
    expect(s.holidays[1].name).toBe('Republic Day');
    expect(addHoliday(s, { date: '2027-01-26', name: 'Again' })).toBe(s);
    expect(addHoliday(s, { date: 'bad', name: 'Bad' })).toBe(s);
    s = removeHoliday(s, '2026-12-25');
    expect(s.holidays.map((h) => h.date)).toEqual(['2027-01-26']);
    expect(removeHoliday(s, '2026-12-25')).toBe(s);
  });

  it('sets the theme and ignores unknown values', () => {
    const s = makeState();
    expect(setTheme(s, 'dark').settings.theme).toBe('dark');
    expect(setTheme(s, 'purple').settings.theme).toBe('auto');
    expect(setTheme(s, 'auto')).toBe(s);
  });
});

describe('state: setup validation and cleaning', () => {
  function draftFrom(state) {
    const s = state.settings;
    return {
      mode: s.mode,
      periodsPerDay: s.periodsPerDay,
      rotationDays: s.rotationDays,
      periodTimes: s.periodTimes.map((p) => ({ ...p })),
      schoolDays: { ...s.schoolDays },
      rotationMap: { ...s.rotationMap },
      subjects: state.subjects.map((x) => ({ ...x })),
      rotation: Object.fromEntries(Object.entries(state.timetable.rotation).map(([k, v]) => [k, [...v]])),
      weekly: Object.fromEntries(Object.entries(state.timetable.weekly).map(([k, v]) => [k, [...v]])),
    };
  }

  it('accepts a valid draft and marks setup as complete', () => {
    const state = makeState({ setupComplete: false });
    const next = buildSetupState(state, draftFrom(state));
    expect(next.setupComplete).toBe(true);
    expect(next.settings.mode).toBe('rotation');
    expect(next.settings.periodsPerDay).toBe(6);
    expect(next.timetable.rotation['3']).toEqual(['sci', 'eng', 'math', 'sci', 'eng', 'math']);
    expect(next.timetable.weekly.wed[0]).toBe('math');
    expect(describeSetup(next)).toBe('Rotation of 6 days (6 school days) · 6 periods per day · 4 subjects');
  });

  it('trims the timetable when periods per day go down and drops unknown subject ids', () => {
    const state = makeState();
    const draft = draftFrom(state);
    draft.periodsPerDay = 4;
    draft.periodTimes = draft.periodTimes.slice(0, 4);
    draft.rotation['1'][1] = 'ghost';
    draft.subjects = draft.subjects.filter((x) => x.id !== 'eng');
    const next = buildSetupState(state, draft);
    expect(next.timetable.rotation['1']).toEqual(['math', null, null, 'math']);
    expect(next.timetable.rotation['3']).toEqual(['sci', null, 'math', 'sci']);
    expect(next.subjects.map((x) => x.id)).toEqual(['math', 'sci', 'sst']);
  });

  it('drops unnamed subjects but keeps the named ones', () => {
    const state = makeState();
    const draft = draftFrom(state);
    draft.subjects.push({ id: 'new1', name: '   ', color: '#1d4ed8' });
    const next = buildSetupState(state, draft);
    expect(next.subjects).toHaveLength(4);
  });

  it('builds a weekly timetable in weekly mode', () => {
    const state = makeState();
    const draft = draftFrom(state);
    draft.mode = 'weekly';
    draft.schoolDays.sat = false;
    draft.weekly.thu = ['math', 'sci', 'eng', 'sst', null, null];
    const next = buildSetupState(state, draft);
    expect(next.settings.mode).toBe('weekly');
    expect(Object.keys(next.timetable.weekly)).toEqual(['mon', 'tue', 'wed', 'thu', 'fri']);
    expect(next.timetable.weekly.thu).toEqual(['math', 'sci', 'eng', 'sst', null, null]);
    expect(next.timetable.rotation['1']).toHaveLength(6);
  });

  it('returns null for drafts that cannot be saved', () => {
    const state = makeState();
    const noDays = draftFrom(state);
    noDays.schoolDays = { mon: false, tue: false, wed: false, thu: false, fri: false, sat: false, sun: false };
    expect(buildSetupState(state, noDays)).toBeNull();

    const noSubjects = draftFrom(state);
    noSubjects.subjects = [{ id: 'x', name: '  ', color: '#1d4ed8' }];
    expect(buildSetupState(state, noSubjects)).toBeNull();

    const badTime = draftFrom(state);
    badTime.periodTimes[1] = { start: '09:30', end: '09:00' };
    expect(buildSetupState(state, badTime)).toBeNull();

    const noMap = draftFrom(state);
    noMap.schoolDays = { mon: true, tue: false, wed: false, thu: false, fri: false, sat: false, sun: false };
    noMap.rotationMap = { mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null };
    expect(buildSetupState(state, noMap)).toBeNull();
  });

  it('explains setup problems in plain words', () => {
    const state = makeState();
    const draft = draftFrom(state);
    expect(setupErrors(draft)).toEqual([]);

    expect(setupErrors({ ...draft, schoolDays: { mon: false, tue: false, wed: false, thu: false, fri: false, sat: false, sun: false } }))
      .toContain('Tick at least one school day.');
    expect(setupErrors({ ...draft, subjects: [{ id: 'x', name: '  ' }] })).toContain('Add at least one subject with a name.');
    expect(setupErrors({ ...draft, periodTimes: [{ start: '09:00', end: '08:00' }, ...draft.periodTimes.slice(1)] }))
      .toContain('Period 1 must end after it starts.');
    expect(setupErrors({ ...draft, periodsPerDay: 0 })).toContain('Pick between 1 and 12 periods per day.');
    expect(setupErrors({ ...draft, schoolDays: { mon: true, tue: false, wed: false, thu: false, fri: false, sat: false, sun: false }, rotationMap: {} }))
      .toContain('Map at least one school day to a rotation day.');
    expect(setupErrors({ ...draft, mode: 'weekly', schoolDays: { mon: true, tue: false, wed: false, thu: false, fri: false, sat: false, sun: false }, rotationMap: {} })).toEqual([]);
  });

  it('normalises missing or broken state back to something safe', () => {
    expect(normalizeState(null)).toEqual(createDefaultState());
    expect(normalizeState('nope')).toEqual(createDefaultState());
    expect(normalizeState({ setupComplete: 'yes' }).setupComplete).toBe(false);

    const messy = normalizeState({
      settings: {
        mode: 'weird', periodsPerDay: 99, rotationDays: 0, theme: 'blue', periodTimes: 'nope',
        schoolDays: {}, rotationMap: { mon: 99, tue: 2, wed: 'x' },
      },
      subjects: [{ id: 'a', name: '  Maths  ', color: 'red' }, { id: 'a', name: 'Dup' }, { name: '' }, null],
      timetable: { rotation: { 1: ['a', 'ghost', 5], 'bad key!': ['a'] }, weekly: [] },
      freePeriods: { '2026-12-23': [2, 2, 99, 'x'], bad: [1] },
      holidays: [{ date: 'bad' }, { date: '2026-12-25', name: 'Christmas' }, { date: '2026-12-25', name: 'Dup' }, { date: '2026-12-20' }],
      homework: [{ title: 'No date' }, { title: 'Good', dueDate: '2026-12-30', subjectId: 'ghost', done: 'yes' }, { title: 'Bad due', dueDate: 'x' }],
      exams: [{ title: 'No date' }, { title: 'Fine', date: '2027-01-05', subjectId: 'a', marks: { scored: 42, total: 50 } }, { title: 'Zero total', date: '2027-01-06', marks: { scored: 4, total: 0 } }, { title: 'Too many', date: '2027-01-07', marks: { scored: 80, total: 50 } }],
    });
    expect(messy.settings.mode).toBe('rotation');
    expect(messy.settings.periodsPerDay).toBe(12);
    expect(messy.settings.rotationDays).toBe(1);
    expect(messy.settings.theme).toBe('auto');
    expect(messy.settings.periodTimes).toHaveLength(12);
    expect(messy.settings.periodTimes[0]).toEqual({ start: '08:00', end: '08:45' });
    expect(messy.settings.schoolDays).toEqual(createDefaultState().settings.schoolDays);
    expect(messy.settings.rotationMap).toEqual({ mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null });
    expect(messy.subjects).toHaveLength(2);
    expect(messy.subjects[0]).toEqual({ id: 'a', name: 'Maths', color: '#1d4ed8' });
    expect(messy.subjects[1].name).toBe('Dup');
    expect(messy.subjects[1].id).not.toBe('a');
    expect(messy.timetable.rotation['1']).toHaveLength(12);
    expect(messy.timetable.rotation['1'].slice(0, 3)).toEqual(['a', null, null]);
    expect(messy.timetable.rotation['bad key!']).toBeUndefined();
    expect(messy.timetable.weekly).toEqual({});
    expect(messy.freePeriods).toEqual({ '2026-12-23': [2] });
    expect(messy.holidays).toEqual([{ date: '2026-12-20', name: '' }, { date: '2026-12-25', name: 'Christmas' }]);
    expect(messy.homework).toHaveLength(1);
    expect(messy.homework[0]).toMatchObject({ title: 'Good', dueDate: '2026-12-30', subjectId: null, done: false, doneAt: null });
    expect(messy.exams).toHaveLength(3);
    expect(messy.exams[0]).toMatchObject({ title: 'Fine', subjectId: 'a', marks: { scored: 42, total: 50 } });
    expect(messy.exams[1].marks).toBeNull();
    expect(messy.exams[2].marks).toEqual({ scored: 80, total: 50 });
    expect(messy.exams.every((e) => e.createdAt)).toBe(true);
  });

  it('accepts the rotation map after the rotation day count is lowered', () => {
    const cleaned = normalizeState({ settings: { mode: 'rotation', rotationDays: 4, rotationMap: { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }, schoolDays: { mon: true, tue: true, wed: true, thu: true, fri: true, sat: true } } });
    expect(cleaned.settings.rotationMap).toEqual({ mon: 1, tue: 2, wed: 3, thu: 4, fri: null, sat: null, sun: null });
  });
});
