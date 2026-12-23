// Bell: pure marks logic (percentages, subject averages, best of 5) and exam countdowns.

import { daysBetween, parseDateStr } from './logic.js';

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function computePercentage(scored, total) {
  const s = Number(scored);
  const t = Number(total);
  if (!Number.isFinite(s) || !Number.isFinite(t) || t <= 0 || s < 0) return null;
  return round2((s / t) * 100);
}

// Friendly, user-facing validation for the marks form.
export function validateMarks(scored, total) {
  const sRaw = typeof scored === 'string' ? scored.trim() : scored;
  const tRaw = typeof total === 'string' ? total.trim() : total;
  if (sRaw === '' || sRaw === null || sRaw === undefined || tRaw === '' || tRaw === null || tRaw === undefined) {
    return { ok: false, error: 'Enter the marks scored and the total marks.' };
  }
  const s = Number(sRaw);
  const t = Number(tRaw);
  if (!Number.isFinite(s) || !Number.isFinite(t)) {
    return { ok: false, error: 'Marks must be numbers.' };
  }
  if (t <= 0) return { ok: false, error: 'Total marks must be more than 0.' };
  if (t > 1000) return { ok: false, error: 'Total marks must be 1000 or less.' };
  if (s < 0) return { ok: false, error: 'Marks scored cannot be negative.' };
  if (s > t) return { ok: false, error: 'Marks scored cannot be more than the total.' };
  return { ok: true, scored: s, total: t, percentage: computePercentage(s, t) };
}

export function hasMarks(exam) {
  if (!exam || !exam.marks) return false;
  const s = Number(exam.marks.scored);
  const t = Number(exam.marks.total);
  return Number.isFinite(s) && Number.isFinite(t) && t > 0 && s >= 0;
}

function examDateValid(exam) {
  return !!(exam && typeof exam.date === 'string' && parseDateStr(exam.date));
}

// Marks for one exam: { percentage, scored, total } or null.
export function getExamResult(exam) {
  if (!hasMarks(exam)) return null;
  const scored = Number(exam.marks.scored);
  const total = Number(exam.marks.total);
  return { percentage: computePercentage(scored, total), scored, total };
}

// Subject-wise average percentage across all graded exams of that subject.
export function getSubjectAverages(exams, subjects = []) {
  const order = new Map((subjects || []).map((s, i) => [s.id, i]));
  const byId = new Map((subjects || []).map((s) => [s.id, s]));
  const buckets = new Map();
  for (const exam of exams || []) {
    if (!hasMarks(exam)) continue;
    const key = exam.subjectId || '__other__';
    const scored = Number(exam.marks.scored);
    const total = Number(exam.marks.total);
    const b = buckets.get(key) || { subjectId: key, count: 0, sumPct: 0, scored: 0, total: 0 };
    b.count += 1;
    b.sumPct += (scored / total) * 100;
    b.scored += scored;
    b.total += total;
    buckets.set(key, b);
  }
  return [...buckets.values()]
    .map((b) => {
      const subject = byId.get(b.subjectId);
      return {
        subjectId: b.subjectId,
        name: subject ? subject.name : 'Other',
        color: subject ? subject.color : '#64748b',
        count: b.count,
        average: round2(b.sumPct / b.count),
        scored: b.scored,
        total: b.total,
      };
    })
    .sort((a, b) => (order.get(a.subjectId) ?? 9999) - (order.get(b.subjectId) ?? 9999) || a.name.localeCompare(b.name));
}

// Overall percentage from every graded exam: total marks scored / total marks.
export function getOverallPercentage(exams) {
  let scored = 0;
  let total = 0;
  let count = 0;
  for (const exam of exams || []) {
    if (!hasMarks(exam)) continue;
    scored += Number(exam.marks.scored);
    total += Number(exam.marks.total);
    count += 1;
  }
  if (!count || total <= 0) return null;
  return { percentage: round2((scored / total) * 100), scored, total, count };
}

// "Best of N": the mean of the N best subject averages.
// When fewer than N subjects have marks, all of them are used.
export function getBestOf(exams, subjects = [], n = 5) {
  const averages = getSubjectAverages(exams, subjects);
  if (!averages.length) return null;
  const picked = averages
    .slice()
    .sort((a, b) => b.average - a.average || a.name.localeCompare(b.name))
    .slice(0, n);
  const percentage = round2(picked.reduce((sum, a) => sum + a.average, 0) / picked.length);
  return { percentage, count: picked.length, outOf: n, subjects: picked };
}

// Days until an exam and a short label for it.
export function getExamCountdown(exam, todayStr) {
  if (!examDateValid(exam)) {
    return { days: null, label: 'No date', status: 'none', startDays: null, endDays: null };
  }
  const days = daysBetween(todayStr, exam.date);
  if (days > 1) return { days, label: `in ${days} days`, status: 'upcoming', startDays: days, endDays: days };
  if (days === 1) return { days, label: 'Tomorrow', status: 'upcoming', startDays: 1, endDays: 1 };
  if (days === 0) return { days, label: 'Today', status: 'today', startDays: 0, endDays: 0 };
  if (days === -1) return { days, label: 'Yesterday', status: 'past', startDays: 1, endDays: 1 };
  return { days, label: `${-days} days ago`, status: 'past', startDays: -days, endDays: -days };
}

// Upcoming exams first (soonest first), then past exams (most recent first).
export function sortExams(exams, todayStr) {
  const isPast = (exam) => {
    if (!examDateValid(exam)) return false;
    return daysBetween(todayStr, exam.date) < 0;
  };
  return [...(exams || [])].sort((a, b) => {
    const pa = isPast(a);
    const pb = isPast(b);
    if (pa !== pb) return pa ? 1 : -1;
    if (pa) return (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || '');
    return (a.date || '').localeCompare(b.date || '') || (a.createdAt || '').localeCompare(b.createdAt || '');
  });
}

export function countExamStatus(exams, todayStr) {
  const counts = { upcoming: 0, today: 0, past: 0 };
  for (const exam of exams || []) {
    const c = getExamCountdown(exam, todayStr);
    if (c.status === 'upcoming') counts.upcoming += 1;
    else if (c.status === 'today') counts.today += 1;
    else if (c.status === 'past') counts.past += 1;
  }
  return counts;
}
