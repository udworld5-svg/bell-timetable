// Bell: Homework view. Add tasks, sort by due date, tick to complete, undo.

import { formatShortDate, toDateStr } from '../logic.js';
import { getHomeworkStatus, partitionHomework } from '../homework.js';
import { addHomework, removeHomework, toggleHomework } from '../state.js';
import { esc, emptyState } from '../ui.js';
import { ICONS } from '../icons.js';

function subjectOf(state, homework) {
  return state.subjects.find((s) => s.id === homework.subjectId) || null;
}

function chipHTML(subject) {
  if (!subject) return '<span class="chip chip-muted">Other</span>';
  return `<span class="chip" style="--c:${esc(subject.color)}">${esc(subject.name)}</span>`;
}

function openItemHTML(state, hw, todayStr) {
  const status = getHomeworkStatus(hw, todayStr);
  const subject = subjectOf(state, hw);
  const dateText = formatShortDate(hw.dueDate, { weekday: true });
  return `<li class="item hw-item status-${status.key}" data-hw-id="${esc(hw.id)}" data-status="${status.key}">
    <input type="checkbox" class="hw-check" data-hw-toggle="${esc(hw.id)}" aria-label="Mark &quot;${esc(hw.title)}&quot; as done">
    <div class="item-main">
      <p class="item-title">${esc(hw.title)}</p>
      <p class="item-meta">${chipHTML(subject)} <span class="due due-${status.key}">${esc(status.label)} · ${esc(dateText)}</span></p>
      ${hw.notes ? `<p class="item-notes">${esc(hw.notes)}</p>` : ''}
    </div>
    <button type="button" class="btn btn-small btn-ghost" data-hw-delete="${esc(hw.id)}" aria-label="Delete homework: ${esc(hw.title)}">Delete</button>
  </li>`;
}

function doneItemHTML(state, hw) {
  const subject = subjectOf(state, hw);
  const dateText = formatShortDate(hw.dueDate, { weekday: true });
  return `<li class="item hw-item status-done" data-hw-id="${esc(hw.id)}" data-status="done">
    <span class="done-tick" aria-hidden="true">${ICONS.check}</span>
    <div class="item-main">
      <p class="item-title">${esc(hw.title)}</p>
      <p class="item-meta">${chipHTML(subject)} <span class="due">Was due ${esc(dateText)}</span></p>
      ${hw.notes ? `<p class="item-notes">${esc(hw.notes)}</p>` : ''}
    </div>
    <div class="item-actions">
      <button type="button" class="btn btn-small btn-secondary" data-hw-undo="${esc(hw.id)}" aria-label="Undo: move &quot;${esc(hw.title)}&quot; back to to do">Undo</button>
      <button type="button" class="btn btn-small btn-ghost" data-hw-delete="${esc(hw.id)}" aria-label="Delete homework: ${esc(hw.title)}">Delete</button>
    </div>
  </li>`;
}

export function mount(root, ctx) {
  root.innerHTML = `<section class="homework" aria-labelledby="hw-heading">
    <header class="view-head">
      <p class="eyebrow">Homework</p>
      <h1 id="hw-heading" tabindex="-1">What to do next</h1>
      <p class="lead">Add classwork and homework with a due date. Overdue tasks turn red. Tick a task when it is done.</p>
    </header>

    <form id="hw-form" class="card form-card" novalidate>
      <div class="field-row">
        <div class="field">
          <label for="hw-subject">Subject</label>
          <select id="hw-subject" name="subject"></select>
        </div>
        <div class="field">
          <label for="hw-due">Due date</label>
          <input id="hw-due" name="due" type="date" required>
        </div>
      </div>
      <div class="field">
        <label for="hw-title">Task</label>
        <input id="hw-title" name="title" type="text" maxlength="120" placeholder="e.g. Ex 6.2, Q1 to Q5" autocomplete="off" required>
      </div>
      <div class="field">
        <label for="hw-notes">Notes <span class="optional">(optional)</span></label>
        <textarea id="hw-notes" name="notes" rows="2" maxlength="300" placeholder="Page numbers, questions, reminders"></textarea>
      </div>
      <p class="form-error" id="hw-error" role="alert" hidden></p>
      <button type="submit" class="btn btn-primary">Add homework</button>
    </form>

    <section class="list-section" aria-labelledby="hw-open-heading">
      <div class="section-head">
        <h2 id="hw-open-heading">To do</h2>
        <span class="count" id="hw-open-count" data-testid="hw-open-count"></span>
      </div>
      <div id="hw-open" data-testid="hw-open-list"></div>
    </section>

    <section class="list-section" id="hw-done-section" aria-labelledby="hw-done-heading" hidden>
      <div class="section-head">
        <h2 id="hw-done-heading">Done</h2>
        <span class="count" id="hw-done-count"></span>
      </div>
      <div id="hw-done" data-testid="hw-done-list"></div>
    </section>
  </section>`;

  const form = root.querySelector('#hw-form');
  const subjectSel = root.querySelector('#hw-subject');
  const dueInput = root.querySelector('#hw-due');
  const titleInput = root.querySelector('#hw-title');
  const notesInput = root.querySelector('#hw-notes');
  const errorEl = root.querySelector('#hw-error');
  const openEl = root.querySelector('#hw-open');
  const doneEl = root.querySelector('#hw-done');
  const doneSection = root.querySelector('#hw-done-section');
  const openCount = root.querySelector('#hw-open-count');
  const doneCount = root.querySelector('#hw-done-count');

  function fillSubjects() {
    const previous = subjectSel.value;
    subjectSel.innerHTML = ctx.state.subjects.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    if (previous && ctx.state.subjects.some((s) => s.id === previous)) subjectSel.value = previous;
  }

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = !message;
  }

  function renderLists() {
    const state = ctx.state;
    const todayStr = toDateStr(ctx.now());
    const { open, done } = partitionHomework(state.homework, todayStr);

    openCount.textContent = open.length ? `${open.length} to do` : '';
    doneCount.textContent = done.length ? `${done.length} done` : '';
    openEl.innerHTML = open.length
      ? `<ul class="item-list">${open.map((hw) => openItemHTML(state, hw, todayStr)).join('')}</ul>`
      : emptyState(ICONS.check, 'No homework to do', 'Nothing is pending. Add a task above when your teacher gives one.');
    doneEl.innerHTML = `<ul class="item-list">${done.map((hw) => doneItemHTML(state, hw)).join('')}</ul>`;
    doneSection.hidden = done.length === 0;
  }

  subjectSel.innerHTML = ctx.state.subjects.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
  dueInput.value = toDateStr(ctx.now());
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const dueDate = dueInput.value;
    if (!title) {
      showError('Add a short task name, like "Ex 6.2 Q1 to Q5".');
      titleInput.focus();
      return;
    }
    if (!dueDate) {
      showError('Choose a due date.');
      dueInput.focus();
      return;
    }
    showError('');
    ctx.update((s) => addHomework(s, { subjectId: subjectSel.value, title, dueDate, notes: notesInput.value }));
    titleInput.value = '';
    notesInput.value = '';
    ctx.toast('Homework added');
    titleInput.focus();
  });

  function handleToggle(event) {
    const input = event.target.closest('[data-hw-toggle]');
    if (!input) return;
    const id = input.dataset.hwToggle;
    ctx.update((s) => toggleHomework(s, id));
  }

  function handleClick(event) {
    const undo = event.target.closest('[data-hw-undo]');
    if (undo) {
      const id = undo.dataset.hwUndo;
      ctx.update((s) => toggleHomework(s, id));
      ctx.toast('Homework moved back to to do');
      return;
    }
    const del = event.target.closest('[data-hw-delete]');
    if (del) {
      const id = del.dataset.hwDelete;
      const hw = ctx.state.homework.find((h) => h.id === id);
      ctx.update((s) => removeHomework(s, id));
      ctx.toast(hw ? `Deleted "${hw.title}"` : 'Homework deleted');
    }
  }

  openEl.addEventListener('change', handleToggle);
  openEl.addEventListener('click', handleClick);
  doneEl.addEventListener('click', handleClick);

  const unsubscribe = ctx.subscribe(() => {
    fillSubjects();
    renderLists();
  });
  renderLists();

  return () => unsubscribe();
}
