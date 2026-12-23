// Bell: Today view. Live period, countdown, next period and the full day.

import {
  describeLivePeriod, formatLongDate, formatRange12, formatShortDate, formatTime12,
  getNextSchoolDay, getTodayStatus, toDateStr, toggleFreePeriod, WEEKDAY_NAMES,
} from '../logic.js';
import { esc, emptyState } from '../ui.js';
import { ICONS } from '../icons.js';

function subjectLabel(period) {
  if (period.isFree) return 'Free period';
  return period.subjectName || 'Free period';
}

function nextSchoolText(state, now) {
  const next = getNextSchoolDay(state, now);
  if (!next) return 'No school days are set up yet.';
  return `${next.dayInfo.label} on ${WEEKDAY_NAMES[next.dayInfo.weekday]}, ${formatShortDate(next.dateStr, { year: false })}`;
}

function heroHTML(state, plan, status, now) {
  const total = plan.periods.length;
  let tone = 'neutral';
  let style = '';
  let eyebrow = '';
  let title = '';
  let big = '';
  let sub = '';
  let progress = null;

  if (status.state === 'in-class') {
    const p = status.current;
    const hasSubject = !p.isFree && !!p.subjectName;
    tone = p.isFree ? 'free' : hasSubject ? 'live' : 'neutral';
    if (hasSubject) style = `style="--c:${esc(p.color)}"`;
    eyebrow = `Period ${p.number} of ${total} · ${plan.label}`;
    title = p.isFree ? 'Free period' : p.subjectName || 'Free period';
    big = `${status.minutesLeft} min left`;
    sub = formatRange12(p.start, p.end);
    if (p.isFree) sub += ' · No class this period';
    else if (!p.subjectName) sub += ' · No subject set for this period';
    progress = Math.max(0, Math.min(1, status.progress));
  } else if (status.state === 'break' || status.state === 'before-school') {
    const n = status.next;
    tone = status.state === 'break' ? 'break' : 'neutral';
    eyebrow = `${status.state === 'break' ? 'Break' : 'Before school'} · ${plan.label}`;
    title = `Period ${n.number} · ${subjectLabel(n)}`;
    big = `Starts in ${status.nextInMinutes} min`;
    sub = formatRange12(n.start, n.end);
  } else if (status.state === 'after-school') {
    eyebrow = `${plan.label} · Day over`;
    title = 'School is over for today';
    sub = `Next school day: ${nextSchoolText(state, now)}.`;
  } else if (status.state === 'holiday') {
    tone = 'holiday';
    eyebrow = 'Holiday';
    title = plan.holidayName || 'No school today';
    sub = `Next school day: ${nextSchoolText(state, now)}.`;
  } else {
    tone = 'holiday';
    eyebrow = 'No school';
    title = 'No school today';
    sub = `Next school day: ${nextSchoolText(state, now)}.`;
  }

  return `<div class="hero hero-${tone}" ${style} data-testid="today-hero" data-state="${status.state}">
    <p class="hero-eyebrow">${esc(eyebrow)}</p>
    <h2 class="hero-title">${tone === 'live' ? '<span class="dot" aria-hidden="true"></span>' : ''}<span>${esc(title)}</span></h2>
    ${big ? `<p class="hero-big">${esc(big)}</p>` : ''}
    ${progress !== null ? `<div class="bar hero-bar" aria-hidden="true"><span style="width:${Math.round(progress * 100)}%"></span></div>` : ''}
    <p class="hero-sub">${esc(sub)}</p>
  </div>`;
}

function nextHTML(status) {
  if (status.state !== 'in-class' || !status.next) return '';
  const n = status.next;
  const color = !n.isFree && n.color ? `style="--c:${esc(n.color)}"` : '';
  return `<div class="card next-card" data-testid="next-card" ${color}>
    <p class="eyebrow">Next up</p>
    <div class="next-row">
      <div>
        <p class="next-title">Period ${n.number} · ${esc(subjectLabel(n))}</p>
        <p class="next-time">${esc(formatRange12(n.start, n.end))}</p>
      </div>
      <span class="next-in">in ${status.nextInMinutes} min</span>
    </div>
  </div>`;
}

function rowClass(period, status, nowSec) {
  const classes = ['period-row'];
  if (nowSec >= period.endSec) classes.push('is-done');
  if (status.current && status.current.number === period.number) classes.push('is-now');
  if (status.next && status.next.number === period.number) classes.push('is-next');
  if (period.isFree) classes.push('is-free');
  return classes.join(' ');
}

function rowsHTML(plan, status, nowSec) {
  return plan.periods.map((p) => {
    const color = p.color ? `--c:${esc(p.color)}` : '--c:var(--muted)';
    const name = p.subjectName || 'Free period';
    return `<li class="${rowClass(p, status, nowSec)}" style="${color}" data-period="${p.number}">
      <span class="p-num" aria-hidden="true">${p.number}</span>
      <div class="p-main">
        <p class="p-subject">${esc(name)}${p.isFree ? ' <span class="tag tag-free">Free · no class</span>' : ''}</p>
        <p class="p-time">${esc(formatRange12(p.start, p.end))}</p>
      </div>
      <span class="tag tag-now"${status.current && status.current.number === p.number ? '' : ' hidden'}>Now</span>
      <span class="tag tag-next"${status.next && status.next.number === p.number ? '' : ' hidden'}>Next</span>
      <button type="button" class="btn btn-small btn-ghost p-toggle" data-toggle="${p.number}" aria-pressed="${p.isFree}" aria-label="${p.isFree ? `Put the class back for Period ${p.number}` : `Mark Period ${p.number} as no class`}">${p.isFree ? 'Undo' : 'Mark free'}</button>
    </li>`;
  }).join('');
}

export function mount(root, ctx) {
  root.innerHTML = `<section class="today" aria-labelledby="today-title">
    <div class="day-head">
      <div>
        <p class="eyebrow">Today</p>
        <h1 id="today-title" tabindex="-1" data-testid="today-date"></h1>
      </div>
      <span class="day-badge" data-testid="day-label"></span>
    </div>
    <div id="today-hero-slot"></div>
    <div id="today-next-slot"></div>
    <section class="card day-card" aria-labelledby="day-card-title">
      <div class="card-head">
        <h2 id="day-card-title">Full day</h2>
        <span class="hint" id="day-count"></span>
      </div>
      <div id="period-list" data-testid="period-list"></div>
    </section>
    <p class="sr-only" id="today-announce" aria-live="polite"></p>
  </section>`;

  const dateEl = root.querySelector('[data-testid="today-date"]');
  const dayEl = root.querySelector('[data-testid="day-label"]');
  const heroSlot = root.querySelector('#today-hero-slot');
  const nextSlot = root.querySelector('#today-next-slot');
  const listEl = root.querySelector('#period-list');
  const countEl = root.querySelector('#day-count');
  const announceEl = root.querySelector('#today-announce');

  let renderedDate = '';
  let lastAnnounceKey = '';
  let timer = null;

  function announce(plan, status) {
    let key;
    let text;
    if (status.state === 'in-class') {
      key = `live|${plan.dateStr}|${status.current.number}|${status.current.isFree ? 'free' : 'class'}`;
      text = `${describeLivePeriod(plan, status)}.`;
    } else if (status.state === 'break' || status.state === 'before-school') {
      key = `${status.state}|${plan.dateStr}|${status.next.number}`;
      text = `${status.state === 'break' ? 'Break' : 'Before school'}. Period ${status.next.number}, ${subjectLabel(status.next)}, starts at ${formatTime12(status.next.startMin)}.`;
    } else {
      key = `${status.state}|${plan.dateStr}`;
      if (status.state === 'holiday') text = `No school today. ${plan.holidayName || 'Holiday'}.`;
      else if (status.state === 'off') text = 'No school today.';
      else text = 'School is over for today.';
    }
    if (key === lastAnnounceKey) return;
    lastAnnounceKey = key;
    announceEl.textContent = text;
  }

  function listHTML(state, plan, status, nowSec) {
    if (plan.kind !== 'school') {
      const text = status.state === 'holiday'
        ? `It is a holiday${plan.holidayName ? ` (${plan.holidayName})` : ''}. Next school day: ${nextSchoolText(state, ctx.now())}.`
        : `There are no classes today. Next school day: ${nextSchoolText(state, ctx.now())}.`;
      return emptyState(ICONS.calendar, 'No periods today', text);
    }
    if (!plan.periods.length) {
      return emptyState(ICONS.clock, 'No periods set up', 'Open Timetable to set the period times for your school day.');
    }
    return `<ol class="period-rows">${rowsHTML(plan, status, nowSec)}</ol>`;
  }

  function renderAll() {
    const now = ctx.now();
    const state = ctx.state;
    renderedDate = toDateStr(now);
    const { plan, status } = getTodayStatus(state, now);
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

    dateEl.textContent = formatLongDate(now);
    dayEl.textContent = plan.label;
    dayEl.dataset.kind = plan.kind;
    heroSlot.innerHTML = heroHTML(state, plan, status, now);
    nextSlot.innerHTML = nextHTML(status);
    countEl.textContent = plan.kind === 'school' && plan.periods.length ? `${plan.periods.length} periods` : '';

    const active = document.activeElement;
    const focusPeriod = active && active.dataset && active.dataset.toggle && listEl.contains(active) ? active.dataset.toggle : null;
    listEl.innerHTML = listHTML(state, plan, status, nowSec);
    if (focusPeriod) {
      const again = listEl.querySelector(`[data-toggle="${focusPeriod}"]`);
      if (again) again.focus();
    }
    announce(plan, status);
  }

  // Light update once per second: text and row states only, so focus is not lost.
  function tick() {
    const now = ctx.now();
    if (toDateStr(now) !== renderedDate) {
      renderAll();
      return;
    }
    const state = ctx.state;
    const { plan, status } = getTodayStatus(state, now);
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

    heroSlot.innerHTML = heroHTML(state, plan, status, now);
    nextSlot.innerHTML = nextHTML(status);
    for (const row of listEl.querySelectorAll('.period-row')) {
      const number = Number(row.dataset.period);
      const period = plan.periods.find((p) => p.number === number);
      if (!period) continue;
      row.className = rowClass(period, status, nowSec);
      const isNow = !!(status.current && status.current.number === number);
      const isNext = !!(status.next && status.next.number === number);
      const nowTag = row.querySelector('.tag-now');
      const nextTag = row.querySelector('.tag-next');
      if (nowTag) nowTag.hidden = !isNow;
      if (nextTag) nextTag.hidden = !isNext;
    }
    announce(plan, status);
  }

  listEl.addEventListener('click', (event) => {
    const button = event.target.closest('[data-toggle]');
    if (!button) return;
    const number = Number(button.dataset.toggle);
    const dateStr = toDateStr(ctx.now());
    ctx.update((s) => toggleFreePeriod(s, dateStr, number));
    const after = getTodayStatus(ctx.state, ctx.now()).plan.periods.find((p) => p.number === number);
    ctx.toast(after && after.isFree ? `Period ${number} marked as no class` : `Period ${number} is back to normal`);
  });

  const unsubscribe = ctx.subscribe(renderAll);
  const onVisible = () => {
    if (!document.hidden) tick();
  };
  document.addEventListener('visibilitychange', onVisible);
  timer = setInterval(tick, 1000);
  renderAll();

  return () => {
    clearInterval(timer);
    unsubscribe();
    document.removeEventListener('visibilitychange', onVisible);
  };
}
