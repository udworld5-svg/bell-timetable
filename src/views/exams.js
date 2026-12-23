// Bell: Exams view. Exam countdowns, marks entry, subject averages, overall and best of 5.

import { formatShortDate, toDateStr } from '../logic.js';
import {
  getBestOf, getExamCountdown, getExamResult, getOverallPercentage, getSubjectAverages,
  hasMarks, sortExams, validateMarks,
} from '../marks.js';
import { addExam, clearExamMarks, removeExam, setExamMarks } from '../state.js';
import { esc, emptyState } from '../ui.js';
import { ICONS } from '../icons.js';

function fmtPct(n) {
  return `${Math.round((Number(n) + Number.EPSILON) * 100) / 100}%`;
}

function fmtNum(n) {
  return String(Math.round((Number(n) + Number.EPSILON) * 100) / 100);
}

function chipHTML(subject) {
  if (!subject) return '<span class="chip chip-muted">Other</span>';
  return `<span class="chip" style="--c:${esc(subject.color)}">${esc(subject.name)}</span>`;
}

function marksBlockHTML(exam, editing) {
  const result = getExamResult(exam);
  const id = esc(exam.id);
  if (result && !editing) {
    return `<div class="marks-result" data-testid="marks-result">
      <div class="marks-top">
        <p class="marks-pct" data-testid="exam-percentage">${fmtPct(result.percentage)}</p>
        <p class="marks-frac">${fmtNum(result.scored)} out of ${fmtNum(result.total)} marks</p>
      </div>
      <div class="bar" aria-hidden="true"><span style="width:${Math.max(0, Math.min(100, result.percentage))}%"></span></div>
      <div class="marks-actions">
        <button type="button" class="btn btn-small btn-secondary" data-marks-edit="${id}" aria-label="Edit marks for ${esc(exam.title)}">Edit marks</button>
        <button type="button" class="btn btn-small btn-ghost" data-marks-clear="${id}" aria-label="Clear marks for ${esc(exam.title)}">Clear marks</button>
      </div>
    </div>`;
  }
  return `<form class="marks-form" data-marks-form="${id}" novalidate>
    <div class="field">
      <label for="ms-${id}">Marks scored</label>
      <input id="ms-${id}" name="scored" type="number" inputmode="decimal" min="0" step="any" value="${result ? fmtNum(result.scored) : ''}" placeholder="42">
    </div>
    <div class="field">
      <label for="mt-${id}">Out of</label>
      <input id="mt-${id}" name="total" type="number" inputmode="decimal" min="1" step="any" value="${result ? fmtNum(result.total) : ''}" placeholder="50">
    </div>
    <div class="marks-buttons">
      <button type="submit" class="btn btn-small btn-primary">${result ? 'Update marks' : 'Save marks'}</button>
      ${result ? `<button type="button" class="btn btn-small btn-ghost" data-marks-cancel="${id}">Cancel</button>` : ''}
    </div>
    <p class="form-error" data-marks-error role="alert" hidden></p>
  </form>`;
}

function examCardHTML(state, exam, todayStr, editingIds) {
  const subject = state.subjects.find((s) => s.id === exam.subjectId) || null;
  const countdown = getExamCountdown(exam, todayStr);
  const editing = editingIds.has(exam.id);
  const color = subject ? subject.color : '#64748b';

  let badge;
  if (countdown.status === 'today') badge = '<strong>Today</strong><span>All the best</span>';
  else if (countdown.status === 'upcoming') badge = `<strong>${countdown.days}</strong><span>${countdown.days === 1 ? 'day to go' : 'days to go'}</span>`;
  else if (countdown.status === 'past') badge = `<strong>${Math.abs(countdown.days)}</strong><span>${Math.abs(countdown.days) === 1 ? 'day ago' : 'days ago'}</span>`;
  else badge = '<strong>No date</strong>';

  return `<li class="card exam-card exam-${countdown.status}" style="--c:${esc(color)}" data-exam-id="${esc(exam.id)}" data-testid="exam-card" data-status="${countdown.status}">
    <div class="exam-head">
      <div class="exam-title-wrap">
        <p class="exam-meta">${chipHTML(subject)}</p>
        <h3 class="exam-name">${esc(exam.title)}</h3>
        <p class="exam-date">${esc(formatShortDate(exam.date, { weekday: true }))} <span aria-hidden="true">·</span> <span class="exam-count-text">${esc(countdown.label)}</span></p>
      </div>
      <div class="exam-badge exam-badge-${countdown.status}" aria-label="Countdown: ${esc(countdown.label)}">${badge}</div>
    </div>
    ${exam.syllabus ? `<p class="exam-syllabus"><span class="syllabus-label">Syllabus:</span> ${esc(exam.syllabus)}</p>` : ''}
    ${marksBlockHTML(exam, editing)}
    <div class="exam-foot">
      <button type="button" class="btn btn-small btn-ghost btn-danger-text" data-exam-delete="${esc(exam.id)}" aria-label="Delete exam: ${esc(exam.title)}">Delete exam</button>
    </div>
  </li>`;
}

function summaryHTML(state) {
  const graded = state.exams.filter(hasMarks);
  const heading = '<h2 id="summary-heading">Marks summary</h2>';
  if (!graded.length) {
    return `${heading}<p class="empty-text">No marks yet. Save marks on an exam and your subject averages, overall percentage and best of 5 will show here.</p>`;
  }
  const overall = getOverallPercentage(state.exams);
  const best = getBestOf(state.exams, state.subjects, 5);
  const averages = getSubjectAverages(state.exams, state.subjects);
  return `${heading}
    <div class="summary-stats">
      <div class="stat">
        <p class="stat-num" data-testid="overall-percentage">${fmtPct(overall.percentage)}</p>
        <p class="stat-label">Overall average</p>
        <p class="stat-sub">${fmtNum(overall.scored)} of ${fmtNum(overall.total)} marks from ${overall.count} ${overall.count === 1 ? 'exam' : 'exams'}</p>
      </div>
      <div class="stat">
        <p class="stat-num" data-testid="best-of-five">${fmtPct(best.percentage)}</p>
        <p class="stat-label">Best of 5</p>
        <p class="stat-sub">Average of your best ${best.count} ${best.count === 1 ? 'subject' : 'subjects'}</p>
      </div>
    </div>
    <div class="table-wrap">
      <table class="summary-table">
        <caption class="sr-only">Subject-wise average percentage</caption>
        <thead><tr><th scope="col">Subject</th><th scope="col">Exams</th><th scope="col">Avg %</th></tr></thead>
        <tbody>
          ${averages.map((a) => `<tr>
            <th scope="row"><span class="dot" style="--c:${esc(a.color)}" aria-hidden="true"></span>${esc(a.name)}</th>
            <td>${a.count}</td>
            <td class="num">${fmtPct(a.average)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    ${best.count < 5 ? `<p class="hint">Best of 5 uses your best ${best.count} ${best.count === 1 ? 'subject' : 'subjects'} so far. It will use 5 subjects as soon as more subjects have marks.</p>` : ''}`;
}

export function mount(root, ctx) {
  root.innerHTML = `<section class="exams" aria-labelledby="exam-heading">
    <header class="view-head">
      <p class="eyebrow">Exams</p>
      <h1 id="exam-heading" tabindex="-1">Tests, marks and averages</h1>
      <p class="lead">Add each exam with its date and syllabus. After the paper, save your marks to see percentages, subject averages and your best of 5.</p>
    </header>

    <form id="exam-form" class="card form-card" novalidate>
      <div class="field-row">
        <div class="field">
          <label for="exam-subject">Subject</label>
          <select id="exam-subject" name="subject"></select>
        </div>
        <div class="field">
          <label for="exam-date">Exam date</label>
          <input id="exam-date" name="date" type="date" required>
        </div>
      </div>
      <div class="field">
        <label for="exam-title">Exam name <span class="optional">(optional)</span></label>
        <input id="exam-title" name="title" type="text" maxlength="80" placeholder="e.g. Unit Test 2" autocomplete="off">
      </div>
      <div class="field">
        <label for="exam-syllabus">Syllabus <span class="optional">(optional)</span></label>
        <textarea id="exam-syllabus" name="syllabus" rows="2" maxlength="400" placeholder="Chapters, page numbers, topics"></textarea>
      </div>
      <p class="form-error" id="exam-error" role="alert" hidden></p>
      <button type="submit" class="btn btn-primary">Add exam</button>
    </form>

    <div id="exam-lists">
      <section class="list-section" aria-labelledby="exam-upcoming-heading">
        <div class="section-head">
          <h2 id="exam-upcoming-heading">Upcoming</h2>
          <span class="count" id="exam-upcoming-count"></span>
        </div>
        <div id="exam-upcoming" data-testid="exam-upcoming"></div>
      </section>
      <section class="list-section" id="exam-past-section" aria-labelledby="exam-past-heading" hidden>
        <div class="section-head">
          <h2 id="exam-past-heading">Past</h2>
          <span class="count" id="exam-past-count"></span>
        </div>
        <div id="exam-past" data-testid="exam-past"></div>
      </section>
    </div>

    <section class="card summary-card" data-testid="marks-summary" aria-labelledby="summary-heading"></section>
  </section>`;

  const form = root.querySelector('#exam-form');
  const subjectSel = root.querySelector('#exam-subject');
  const dateInput = root.querySelector('#exam-date');
  const titleInput = root.querySelector('#exam-title');
  const syllabusInput = root.querySelector('#exam-syllabus');
  const errorEl = root.querySelector('#exam-error');
  const listsEl = root.querySelector('#exam-lists');
  const upcomingEl = root.querySelector('#exam-upcoming');
  const pastEl = root.querySelector('#exam-past');
  const pastSection = root.querySelector('#exam-past-section');
  const upcomingCount = root.querySelector('#exam-upcoming-count');
  const pastCount = root.querySelector('#exam-past-count');
  const summaryEl = root.querySelector('[data-testid="marks-summary"]');

  const editingIds = new Set();
  let pendingFocus = null;

  function fillSubjects() {
    const previous = subjectSel.value;
    subjectSel.innerHTML = ctx.state.subjects.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    if (previous && ctx.state.subjects.some((s) => s.id === previous)) subjectSel.value = previous;
  }

  function renderExams() {
    const state = ctx.state;
    const todayStr = toDateStr(ctx.now());
    const sorted = sortExams(state.exams, todayStr);
    const upcoming = sorted.filter((e) => getExamCountdown(e, todayStr).status !== 'past');
    const past = sorted.filter((e) => getExamCountdown(e, todayStr).status === 'past');

    upcomingEl.innerHTML = upcoming.length
      ? `<ul class="exam-list">${upcoming.map((e) => examCardHTML(state, e, todayStr, editingIds)).join('')}</ul>`
      : emptyState(ICONS.award, 'No upcoming exams', 'Add your next test or exam above. Bell counts down the days for you.');
    upcomingCount.textContent = upcoming.length ? `${upcoming.length} ${upcoming.length === 1 ? 'exam' : 'exams'}` : '';

    pastEl.innerHTML = `<ul class="exam-list">${past.map((e) => examCardHTML(state, e, todayStr, editingIds)).join('')}</ul>`;
    pastCount.textContent = past.length ? `${past.length} ${past.length === 1 ? 'exam' : 'exams'}` : '';
    pastSection.hidden = past.length === 0;

    summaryEl.innerHTML = summaryHTML(state);

    if (pendingFocus) {
      const target = root.querySelector(pendingFocus);
      pendingFocus = null;
      if (target) target.focus();
    }
  }

  subjectSel.innerHTML = ctx.state.subjects.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
  dateInput.value = toDateStr(ctx.now());

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const date = dateInput.value;
    if (!date) {
      errorEl.textContent = 'Choose the exam date.';
      errorEl.hidden = false;
      dateInput.focus();
      return;
    }
    errorEl.hidden = true;
    ctx.update((s) => addExam(s, { subjectId: subjectSel.value, title: titleInput.value, date, syllabus: syllabusInput.value }));
    titleInput.value = '';
    syllabusInput.value = '';
    ctx.toast('Exam added');
  });

  listsEl.addEventListener('submit', (event) => {
    const marksForm = event.target.closest('[data-marks-form]');
    if (!marksForm) return;
    event.preventDefault();
    const id = marksForm.dataset.marksForm;
    const scoredInput = marksForm.elements.scored;
    const totalInput = marksForm.elements.total;
    const err = marksForm.querySelector('[data-marks-error]');
    const check = validateMarks(scoredInput.value, totalInput.value);
    if (!check.ok) {
      err.textContent = check.error;
      err.hidden = false;
      if (String(scoredInput.value).trim() === '' || Number.isNaN(Number(scoredInput.value))) scoredInput.focus();
      else totalInput.focus();
      return;
    }
    editingIds.delete(id);
    ctx.update((s) => setExamMarks(s, id, check.scored, check.total));
    ctx.toast(`Marks saved: ${fmtPct(check.percentage)}`);
  });

  listsEl.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-marks-edit]');
    if (edit) {
      editingIds.add(edit.dataset.marksEdit);
      pendingFocus = `#ms-${CSS.escape(edit.dataset.marksEdit)}`;
      renderExams();
      return;
    }
    const cancel = event.target.closest('[data-marks-cancel]');
    if (cancel) {
      editingIds.delete(cancel.dataset.marksCancel);
      renderExams();
      return;
    }
    const clear = event.target.closest('[data-marks-clear]');
    if (clear) {
      ctx.update((s) => clearExamMarks(s, clear.dataset.marksClear));
      ctx.toast('Marks cleared');
      return;
    }
    const del = event.target.closest('[data-exam-delete]');
    if (del) {
      const id = del.dataset.examDelete;
      const exam = ctx.state.exams.find((e) => e.id === id);
      editingIds.delete(id);
      ctx.update((s) => removeExam(s, id));
      ctx.toast(exam ? `Deleted "${exam.title}"` : 'Exam deleted');
    }
  });

  const unsubscribe = ctx.subscribe(() => {
    fillSubjects();
    renderExams();
  });
  renderExams();

  return () => unsubscribe();
}
