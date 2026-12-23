// Bell: pure homework list helpers.

import { daysBetween, isDateStr } from './logic.js';

// key: 'done' | 'overdue' | 'today' | 'tomorrow' | 'upcoming'
export function getHomeworkStatus(homework, todayStr) {
  if (homework.done) return { key: 'done', days: null, label: 'Done' };
  const days = isDateStr(homework.dueDate) ? daysBetween(todayStr, homework.dueDate) : null;
  if (days === null) return { key: 'upcoming', days: null, label: 'No due date' };
  if (days < 0) {
    return { key: 'overdue', days, label: days === -1 ? 'Overdue by 1 day' : `Overdue by ${-days} days` };
  }
  if (days === 0) return { key: 'today', days, label: 'Due today' };
  if (days === 1) return { key: 'tomorrow', days, label: 'Due tomorrow' };
  return { key: 'upcoming', days, label: `Due in ${days} days` };
}

export function isOverdue(homework, todayStr) {
  return getHomeworkStatus(homework, todayStr).key === 'overdue';
}

// Pending homework: earliest due date first, then oldest added first.
export function sortHomeworkByDue(list) {
  return [...(list || [])].sort((a, b) => (
    String(a.dueDate || '').localeCompare(String(b.dueDate || ''))
    || String(a.createdAt || '').localeCompare(String(b.createdAt || ''))
    || String(a.id || '').localeCompare(String(b.id || ''))
  ));
}

// Split into "to do" and "done". Done items show the latest completed first.
export function partitionHomework(homework, todayStr) {
  const open = sortHomeworkByDue((homework || []).filter((h) => !h.done));
  const done = (homework || [])
    .filter((h) => h.done)
    .sort((a, b) => String(b.doneAt || '').localeCompare(String(a.doneAt || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  return { open, done };
}

export function countOverdue(homework, todayStr) {
  return (homework || []).filter((h) => getHomeworkStatus(h, todayStr).key === 'overdue').length;
}
