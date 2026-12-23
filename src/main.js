// Bell: app shell, state store, theme, tabs and service worker glue.

import './styles.css';
import { createStorage } from './storage.js';
import { createDefaultState, normalizeState, setTheme } from './state.js';
import { ICONS } from './icons.js';
import { mount as mountToday } from './views/today.js';
import { mount as mountHomework } from './views/homework.js';
import { mount as mountExams } from './views/exams.js';
import { mount as mountSetup } from './views/setup.js';
import { mount as mountMore } from './views/more.js';

const THEME_ORDER = ['auto', 'light', 'dark'];
const THEME_LABELS = { auto: 'System', light: 'Light', dark: 'Dark' };
const THEME_ICONS = { auto: 'auto', light: 'sun', dark: 'moon' };

const TABS = [
  { id: 'today', label: 'Today', icon: 'sun', mount: mountToday },
  { id: 'homework', label: 'Homework', icon: 'check', mount: mountHomework },
  { id: 'exams', label: 'Exams', icon: 'award', mount: mountExams },
  { id: 'timetable', label: 'Timetable', icon: 'grid', mount: mountSetup },
  { id: 'more', label: 'More', icon: 'sliders', mount: mountMore },
];

const storage = createStorage();
let state = createDefaultState();
let currentTab = 'today';
let restoreMode = false; // lets a new device open the backup import before setup is done
let cleanup = null;
let toastTimer = null;
const subscribers = new Set();
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

const ctx = {
  get state() {
    return state;
  },
  now: () => new Date(),
  storage,
  swState: import.meta.env.PROD ? 'pending' : 'dev',
  installPrompt: null,
  update(mutator, opts = {}) {
    const next = mutator(state);
    const changed = !!next && next !== state;
    if (changed) {
      state = next;
      persist();
    }
    if (opts.notify !== false && changed) notify();
    return changed;
  },
  replaceState(next, opts = {}) {
    state = next;
    persist();
    if (opts.notify !== false) notify();
  },
  async resetAll() {
    try {
      await storage.clear();
    } catch {
      // ignore
    }
    state = createDefaultState();
    persist();
    restoreMode = false;
    notify();
    currentTab = 'timetable';
    renderView();
  },
  subscribe(fn) {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  },
  toast,
  go(tab) {
    go(tab);
  },
  openRestore() {
    restoreMode = true;
    currentTab = 'more';
    renderView();
    scrollToTop();
  },
};

function persist() {
  storage.save(state).catch((error) => console.warn('Bell could not save data', error));
}

function notify() {
  for (const fn of [...subscribers]) {
    try {
      fn();
    } catch (error) {
      console.error('Bell view update failed', error);
    }
  }
  applyChrome();
}

function toast(message, kind = 'info') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.dataset.kind = kind;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

/* ---------- Theme ---------- */

function resolvedTheme() {
  const pref = state.settings.theme;
  if (pref === 'light' || pref === 'dark') return pref;
  return darkQuery.matches ? 'dark' : 'light';
}

function applyTheme() {
  const theme = resolvedTheme();
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f141b' : '#f6f4ef');
  const btn = document.getElementById('theme-btn');
  if (btn) {
    const pref = state.settings.theme;
    btn.innerHTML = ICONS[THEME_ICONS[pref]];
    btn.setAttribute('aria-label', `Theme: ${THEME_LABELS[pref]}. Tap to change.`);
    btn.title = `Theme: ${THEME_LABELS[pref]}`;
  }
}

function cycleTheme() {
  const index = THEME_ORDER.indexOf(state.settings.theme);
  const next = THEME_ORDER[(index + 1) % THEME_ORDER.length];
  ctx.update((s) => setTheme(s, next));
  toast(`Theme: ${THEME_LABELS[next]}`);
}

/* ---------- Online / offline indicator ---------- */

function applyOnline() {
  const pill = document.getElementById('offline-pill');
  if (pill) pill.hidden = navigator.onLine !== false;
}

/* ---------- Shell ---------- */

function buildShell() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app">
      <header class="topbar">
        <div class="brand" aria-label="Bell">
          <span class="brand-mark">${ICONS.bell}</span>
          <span class="brand-name">Bell</span>
        </div>
        <div class="topbar-actions">
          <span id="offline-pill" class="pill pill-offline" role="status" data-testid="offline-pill" hidden>${ICONS.wifiOff}<span>Offline, still working</span></span>
          <button type="button" id="theme-btn" class="icon-btn" aria-label="Change theme"></button>
        </div>
      </header>
      <nav id="tabs" class="tabs" aria-label="Sections">
        ${TABS.map((tab) => `<button type="button" class="tab" data-tab="${tab.id}">${ICONS[tab.icon]}<span>${tab.label}</span></button>`).join('')}
      </nav>
      <main id="view" class="view" tabindex="-1"></main>
      <div id="toast" class="toast" role="status" aria-live="polite"></div>
    </div>`;

  document.getElementById('theme-btn').addEventListener('click', cycleTheme);
  document.getElementById('tabs').addEventListener('click', (event) => {
    const button = event.target.closest('[data-tab]');
    if (button) go(button.dataset.tab);
  });
  darkQuery.addEventListener('change', () => {
    if (state.settings.theme === 'auto') {
      applyTheme();
      notify();
    }
  });
  window.addEventListener('online', () => {
    applyOnline();
    notify();
  });
  window.addEventListener('offline', () => {
    applyOnline();
    notify();
  });
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    ctx.installPrompt = event;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    ctx.installPrompt = null;
    toast('Bell was installed on this device');
    notify();
  });
}

function showOnboarding() {
  return !state.setupComplete && !(restoreMode && currentTab === 'more');
}

function applyChrome() {
  const onboarding = showOnboarding();
  document.body.classList.toggle('is-onboarding', onboarding);
  const tabs = document.getElementById('tabs');
  if (tabs) tabs.hidden = onboarding;
  for (const button of document.querySelectorAll('#tabs [data-tab]')) {
    const active = button.dataset.tab === currentTab && !onboarding;
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  applyTheme();
  applyOnline();
}

function scrollToTop() {
  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  } catch {
    window.scrollTo(0, 0);
  }
}

function go(tab) {
  const allowed = TABS.some((t) => t.id === tab) ? tab : 'today';
  if (allowed !== 'more') restoreMode = false;
  currentTab = allowed;
  renderView();
  scrollToTop();
}

function renderView() {
  const view = document.getElementById('view');
  if (cleanup) {
    try {
      cleanup();
    } catch {
      // ignore
    }
    cleanup = null;
  }
  subscribers.clear();
  view.innerHTML = '';
  applyChrome();

  if (showOnboarding()) {
    view.dataset.mode = 'onboarding';
    cleanup = mountSetup(view, ctx, { firstRun: true });
    return;
  }
  view.dataset.mode = 'tab';
  const tab = TABS.find((t) => t.id === currentTab) || TABS[0];
  cleanup = tab.mount(view, ctx, tab.id === 'timetable' ? { firstRun: false } : {});
}

/* ---------- Service worker ---------- */

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || import.meta.env.PROD !== true) return;
  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      ctx.swState = 'ready';
      notify();
    })
    .catch((error) => {
      console.warn('Bell service worker failed', error);
      ctx.swState = 'error';
      notify();
    });
  if (navigator.serviceWorker.controller) ctx.swState = 'ready';
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    ctx.swState = 'ready';
    notify();
  });
}

/* ---------- Boot ---------- */

async function boot() {
  buildShell();
  let saved = null;
  try {
    saved = await storage.load();
  } catch {
    saved = null;
  }
  if (saved) {
    state = normalizeState(saved);
    // Write the cleaned shape back (adds new fields, drops bad values).
    persist();
  } else {
    state = createDefaultState();
  }
  registerServiceWorker();
  if (state.setupComplete) currentTab = 'today';
  renderView();
  document.documentElement.dataset.ready = 'true';
}

ctx.ready = boot();
