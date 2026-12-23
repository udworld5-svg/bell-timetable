// Renders the 1920x1080 title cards for the demo video with Playwright.
// Usage: node scripts/video-slides.mjs [outputDir]
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { SCENES } from './video-scenes.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const shotsDir = `${root}screenshots/`;

const BELL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`;
const BELL_FILLED = `<svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" fill="#ffffff"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><circle cx="12" cy="11.2" r="2.1" fill="#2458e6" stroke="none"/></svg>`;

const CSS = `
*{box-sizing:border-box}
html,body{margin:0;width:1920px;height:1080px;overflow:hidden}
body{font-family:'Noto Sans','Liberation Sans','DejaVu Sans',Arial,sans-serif;color:#f3f6fc;background:#0b1220;-webkit-font-smoothing:antialiased}
.slide{position:relative;width:1920px;height:1080px;overflow:hidden;background:radial-gradient(1100px 700px at 88% 6%, rgba(59,130,246,.3), transparent 62%),radial-gradient(900px 640px at 2% 100%, rgba(245,158,11,.17), transparent 62%),linear-gradient(160deg,#0b1220 0%,#0e1729 55%,#0b1220 100%)}
.s-head{position:absolute;top:44px;left:84px;right:84px;display:flex;align-items:center;justify-content:space-between;z-index:5}
.s-brand{display:flex;align-items:center;gap:14px;font-size:30px;font-weight:800;letter-spacing:-.02em}
.s-mark{width:52px;height:52px;border-radius:16px;background:rgba(255,196,107,.16);color:#ffc46b;display:grid;place-items:center}
.s-mark svg{width:29px;height:29px;fill:currentColor;transform:rotate(-12deg)}
.s-step{font-size:21px;font-weight:700;letter-spacing:.16em;color:#8fa3c4}
.s-main{position:absolute;inset:112px 84px 58px 84px;display:flex;align-items:center;gap:56px}
.col-text{flex:1 1 0;min-width:0;max-width:840px}
.eyebrow{display:inline-flex;align-items:center;gap:14px;font-size:24px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#ffc46b}
.eyebrow::before{content:"";width:36px;height:3px;border-radius:3px;background:#ffc46b}
h1{margin:22px 0 0;font-size:72px;line-height:1.07;font-weight:800;letter-spacing:-.025em;color:#ffffff}
.bullets{list-style:none;margin:38px 0 0;padding:0;display:flex;flex-direction:column;gap:20px}
.bullets li{display:flex;gap:16px;font-size:30px;line-height:1.32;color:#d7e0ef;font-weight:500}
.bullets li::before{content:"";flex:none;width:12px;height:12px;margin-top:15px;border-radius:50%;background:#ffc46b;box-shadow:0 0 0 5px rgba(255,196,107,.16)}
.note{margin-top:38px;display:inline-block;font-size:21px;font-weight:600;color:#9fb0cb;background:rgba(148,163,184,.12);border:1px solid rgba(148,163,184,.24);padding:10px 18px;border-radius:999px}
.col-visual{flex:1 1 0;min-width:0;display:flex;justify-content:center;align-items:center;height:100%}
.phone{width:392px;height:836px;flex:none;border-radius:58px;background:#080d16;border:11px solid #24324a;box-shadow:0 50px 90px -24px rgba(0,0,0,.82);position:relative}
.phone::after{content:"";position:absolute;top:12px;left:50%;transform:translateX(-50%);width:90px;height:22px;border-radius:99px;background:#080d16;z-index:3}
.phone-screen{width:100%;height:100%;border-radius:46px;overflow:hidden;background:#f5f2ea}
.phone img{width:100%;height:100%;object-fit:cover;object-position:top center;display:block}
.phones{display:flex;align-items:center;justify-content:center;width:100%}
.phones .phone:first-child{transform:rotate(-4deg) translateY(-18px);z-index:1}
.phones .phone:last-child{transform:rotate(3deg) translate(-34px,28px);z-index:2}
/* paper mock */
.paper-wrap{position:relative;width:640px;height:790px}
.paper{position:absolute;inset:0;background:#fbf6ea;color:#1f2937;border-radius:14px;padding:42px 44px 34px;transform:rotate(3deg);box-shadow:0 44px 84px -26px rgba(0,0,0,.75)}
.paper-head{font-size:30px;font-weight:800;letter-spacing:.05em}
.paper-sub{font-size:21px;color:#6b7280;margin-top:6px;margin-bottom:20px}
.p-row{display:flex;gap:18px;padding:12px 0;border-top:1.5px dashed rgba(31,41,55,.25);font-size:22px;font-weight:600}
.p-day{width:62px;font-weight:800;color:#1d4ed8}
.p-row.strike span:last-child{text-decoration:line-through;text-decoration-color:#dc2626;text-decoration-thickness:3px}
.p-row.strike .p-day{color:#dc2626}
.p-foot{margin-top:20px;font-size:24px;color:#b91c1c;font-weight:750}
.sticky{position:absolute;padding:18px 22px;border-radius:8px;font-size:24px;font-weight:750;line-height:1.3;box-shadow:0 18px 34px -14px rgba(0,0,0,.6)}
.s1{right:-36px;top:96px;background:#ffe08a;color:#3b2c05;transform:rotate(7deg);max-width:250px}
.s2{left:-46px;bottom:52px;background:#bfe3ff;color:#0c2c4a;transform:rotate(-5deg);max-width:320px}
/* notes mock */
.chaos{position:relative;width:670px;height:780px}
.c-card{position:absolute;width:530px;padding:30px 34px;border-radius:22px;display:flex;flex-direction:column;gap:10px;box-shadow:0 32px 62px -22px rgba(0,0,0,.78)}
.c-card strong{font-size:35px;font-weight:800;letter-spacing:-.01em;line-height:1.15}
.c-card span:last-child{font-size:23px;opacity:.82}
.c-tag{align-self:flex-start;font-size:19px;font-weight:800;letter-spacing:.13em;text-transform:uppercase;padding:6px 14px;border-radius:999px;background:rgba(0,0,0,.12)}
.c1{left:0;top:6px;background:#fbf6ea;color:#1f2937;transform:rotate(-4deg)}
.c2{left:120px;top:262px;background:#ffe08a;color:#3b2c05;transform:rotate(3deg)}
.c3{left:26px;top:540px;background:#1c2d50;color:#dbe6fb;border:1.5px solid rgba(130,170,255,.42);transform:rotate(-2deg)}
.c3 .c-tag{background:rgba(130,170,255,.2);color:#a9c4ff}
/* centered slides */
.slide-center .s-main{flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:0;inset:112px 120px 70px}
.big-mark{width:152px;height:152px;border-radius:46px;background:linear-gradient(145deg,#2563eb 0%,#1d4ed8 45%,#3b2fb3 100%);display:grid;place-items:center;box-shadow:0 34px 70px -18px rgba(37,88,230,.72)}
.big-mark svg{width:88px;height:88px;transform:rotate(-10deg)}
.title-name{margin-top:24px;font-size:152px;font-weight:800;letter-spacing:-.04em;line-height:1;color:#ffffff}
.tagline{margin-top:10px;font-size:48px;color:#c9d5e8;font-weight:500}
.chips{margin-top:46px;display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
.chip{font-size:27px;font-weight:700;padding:14px 28px;border-radius:999px;border:1.5px solid rgba(255,196,107,.5);color:#ffd58f;background:rgba(255,196,107,.08)}
.center-note{margin-top:42px;font-size:25px;color:#93a5c2}
.url-pill{margin-top:42px;font-size:42px;font-weight:800;color:#0b1220;background:linear-gradient(135deg,#ffd68a,#ffb347);padding:20px 44px;border-radius:20px;letter-spacing:-.01em;box-shadow:0 26px 54px -18px rgba(255,180,71,.55)}
.repo{margin-top:26px;font-size:30px;color:#c9d5e8;font-weight:600}
.end-foot{margin-top:42px;font-size:24px;color:#8fa3c4;letter-spacing:.04em}
`;

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function phone(src, extraClass = '') {
  return `<div class="phone ${extraClass}"><div class="phone-screen"><img src="${src}" alt=""></div></div>`;
}

function paperMock() {
  const rows = [
    ['MON', 'Maths · Science · English · Hindi'],
    ['TUE', 'Science · Maths · Hindi · English'],
    ['WED', 'English · Computer · Maths · Science'],
    ['THU', 'Maths · English · Science · Computer'],
    ['FRI', 'Hindi · Social · Maths · English'],
  ];
  return `<div class="paper-wrap">
    <div class="paper">
      <div class="paper-head">CLASS 9A · SCHOOL TIMETABLE</div>
      <div class="paper-sub">Day 1 to Day 6 rotation · printed in April</div>
      ${rows.map(([day, subjects]) => `<div class="p-row"><span class="p-day">${day}</span><span>${subjects}</span></div>`).join('')}
      <div class="p-row strike"><span class="p-day">WED</span><span>P4 Maths (now Science?)</span></div>
      <div class="p-foot">Science exam: 5 Jan? 12 Jan? Ask Sir.</div>
    </div>
    <div class="sticky s1">Period 4 is now Science!</div>
    <div class="sticky s2">Homework: Ex 6.2, lab record, essay… due when?</div>
  </div>`;
}

function notesMock() {
  return `<div class="chaos">
    <div class="c-card c1"><span class="c-tag">Rotation</span><strong>Day 1 → Day 6</strong><span>Each weekday follows the next rotation day</span></div>
    <div class="c-card c2"><span class="c-tag">Odd / even weeks</span><strong>“Is this week Day 2 or Day 5?”</strong><span>Copied by hand, often wrong</span></div>
    <div class="c-card c3"><span class="c-tag">School app</span><strong>“Login required”</strong><span>Needs internet for every check</span></div>
  </div>`;
}

function slideHTML(scene, index, shots) {
  const step = `${String(index + 1).padStart(2, '0')} / ${String(SCENES.length).padStart(2, '0')}`;
  const head = `<header class="s-head"><div class="s-brand"><span class="s-mark">${BELL}</span><span>Bell</span></div><span class="s-step">${step}</span></header>`;

  if (scene.kind === 'title') {
    return `<!doctype html><html><head><style>${CSS}</style></head><body><div class="slide slide-center">${head}
      <main class="s-main">
        <div class="big-mark">${BELL_FILLED}</div>
        <div class="title-name">${esc(scene.title)}</div>
        <div class="tagline">${esc(scene.tagline)}</div>
        <div class="chips">${scene.chips.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
        <div class="center-note">${esc(scene.note)}</div>
      </main></div></body></html>`;
  }

  if (scene.kind === 'end') {
    return `<!doctype html><html><head><style>${CSS}</style></head><body><div class="slide slide-center">${head}
      <main class="s-main">
        <div class="big-mark">${BELL_FILLED}</div>
        <div class="title-name" style="font-size:118px;margin-top:18px">${esc(scene.title)}</div>
        <div class="tagline">${esc(scene.tagline)}</div>
        <div class="url-pill">${esc(scene.url)}</div>
        <div class="repo">Source code: ${esc(scene.repo)}</div>
        <div class="end-foot">${esc(scene.note)}</div>
      </main></div></body></html>`;
  }

  let visual = '';
  if (scene.kind === 'problem') {
    visual = paperMock();
  } else if (scene.kind === 'notes') {
    visual = notesMock();
  } else if (scene.kind === 'phone') {
    visual = phone(shots[scene.images[0]]);
  } else if (scene.kind === 'phones') {
    visual = `<div class="phones">${scene.images.map((name) => phone(shots[name])).join('')}</div>`;
  }

  return `<!doctype html><html><head><style>${CSS}</style></head><body><div class="slide">${head}
    <main class="s-main">
      <div class="col-text">
        <div class="eyebrow">${esc(scene.eyebrow)}</div>
        <h1>${esc(scene.title)}</h1>
        <ul class="bullets">${scene.bullets.map((b) => `<li><span>${esc(b)}</span></li>`).join('')}</ul>
        ${scene.note ? `<div class="note">${esc(scene.note)}</div>` : ''}
      </div>
      <div class="col-visual">${visual}</div>
    </main></div></body></html>`;
}

async function dataUrl(name) {
  const buffer = await readFile(`${shotsDir}${name}`);
  return `data:image/png;base64,${buffer.toString('base64')}`;
}

export async function renderSlides(outDir) {
  const dir = outDir.endsWith('/') ? outDir : `${outDir}/`;
  await mkdir(dir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  for (let i = 0; i < SCENES.length; i += 1) {
    const scene = SCENES[i];
    const shots = {};
    for (const name of scene.images || []) shots[name] = await dataUrl(name);
    await page.setContent(slideHTML(scene, i, shots), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(120);
    await page.screenshot({ path: `${dir}${scene.id}.png` });
    console.log(`[slides] ${scene.id}.png`);
  }
  await browser.close();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await renderSlides(process.argv[2] || '/tmp/bell-video/slides/');
}
