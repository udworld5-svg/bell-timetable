// Builds the Bell demo video: slides (Playwright) + voice-over (edge-tts) + ffmpeg.
// Needs: ffmpeg, ffprobe, edge-tts on PATH, and screenshots/ already generated.
// Usage: npm run video        (output: demo/bell-demo.mp4)
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access, mkdir, stat, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SCENES } from './video-scenes.mjs';
import { renderSlides } from './video-slides.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const work = process.env.BELL_VIDEO_WORK || '/tmp/bell-video';
const slidesDir = `${work}/slides/`;
const audioDir = `${work}/audio/`;
const segDir = `${work}/segments/`;
const outDir = `${root}demo/`;
const outFile = `${outDir}bell-demo.mp4`;
const VOICE = process.env.BELL_VOICE || 'en-IN-NeerjaNeural';
const RATE = process.env.BELL_VOICE_RATE || '-2%';
const FPS = 30;
const FADE = 0.35;
const MIN_TOTAL = 152; // 2:32
const MAX_TOTAL = 176; // 2:56

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve({ out, err });
      else reject(new Error(`${cmd} exited with code ${code}\n${err.slice(-1800)}`));
    });
  });
}

async function exists(path) {
  try {
    await access(path, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function probeDuration(file) {
  const { out } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  return Number(out.trim());
}

async function ensureVoice(scene) {
  const hash = createHash('sha1').update(`${VOICE}|${RATE}|${scene.voice}`).digest('hex').slice(0, 8);
  const mp3 = `${audioDir}${scene.id}-${hash}.mp3`;
  if (await exists(mp3)) return mp3;
  console.log(`[tts] ${scene.id}`);
  await run('edge-tts', ['--voice', VOICE, `--rate=${RATE}`, '--text', scene.voice, '--write-media', mp3]);
  return mp3;
}

function snap(seconds) {
  return Math.round(seconds * FPS) / FPS;
}

await mkdir(audioDir, { recursive: true });
await mkdir(segDir, { recursive: true });
await mkdir(outDir, { recursive: true });

// 1. Slides.
await renderSlides(slidesDir);

// 2. Voice-over and scene lengths.
const plan = [];
for (const scene of SCENES) {
  const mp3 = await ensureVoice(scene);
  const voiceDur = await probeDuration(mp3);
  plan.push({ scene, mp3, voiceDur });
}
const speechTotal = plan.reduce((sum, p) => sum + p.voiceDur, 0);

function lengthsFor(lead, tail, minScene = 4.2) {
  return plan.map((p) => snap(Math.max(minScene, p.voiceDur + lead + tail)));
}
const sum = (list) => list.reduce((a, b) => a + b, 0);

let lead = 0.7;
let tail = 1.4;
let durations = lengthsFor(lead, tail);
let total = sum(durations);
if (total < MIN_TOTAL) {
  const extra = (MIN_TOTAL - total) / plan.length;
  lead += extra / 2;
  tail += extra / 2;
  durations = lengthsFor(lead, tail);
  total = sum(durations);
} else if (total > MAX_TOTAL) {
  lead = 0.5;
  tail = 0.9;
  durations = lengthsFor(lead, tail);
  total = sum(durations);
}
console.log(`[plan] speech ${speechTotal.toFixed(1)}s, video ${total.toFixed(1)}s (lead ${lead.toFixed(2)}s, tail ${tail.toFixed(2)}s)`);

// 3. One video clip per scene, with the voice-over delayed by `lead` and a short fade.
const listLines = [];
for (let i = 0; i < plan.length; i += 1) {
  const { scene, mp3, voiceDur } = plan[i];
  const dur = durations[i];
  const slide = `${slidesDir}${scene.id}.png`;
  const seg = `${segDir}${scene.id}.mp4`;
  if (!(await exists(slide))) throw new Error(`Missing slide ${slide}. Run screenshots first.`);
  const delayMs = Math.round(lead * 1000);
  const filters = [
    `[0:v]scale=1920:1080,setsar=1,format=yuv420p,fade=t=in:st=0:d=${FADE},fade=t=out:st=${(dur - FADE).toFixed(3)}:d=${FADE}[v]`,
    `[1:a]aresample=48000,adelay=${delayMs}|${delayMs},apad=pad_dur=${(dur + 1).toFixed(2)}[a]`,
  ].join(';');
  console.log(`[ffmpeg] ${scene.id}: ${dur.toFixed(2)}s (voice ${voiceDur.toFixed(2)}s)`);
  await run('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-loop', '1', '-framerate', String(FPS), '-t', dur.toFixed(3), '-i', slide,
    '-i', mp3,
    '-filter_complex', filters,
    '-map', '[v]', '-map', '[a]', '-t', dur.toFixed(3),
    '-r', String(FPS), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2',
    seg,
  ]);
  listLines.push(`file '${seg}'`);
}

// 4. Join the clips.
const listFile = `${segDir}list.txt`;
await writeFile(listFile, `${listLines.join('\n')}\n`);
console.log('[ffmpeg] joining clips');
await run('ffmpeg', [
  '-y', '-hide_banner', '-loglevel', 'error',
  '-f', 'concat', '-safe', '0', '-i', listFile,
  '-c', 'copy', '-movflags', '+faststart',
  outFile,
]);

const info = await stat(outFile);
const finalDuration = await probeDuration(outFile);
const mm = Math.floor(finalDuration / 60);
const ss = Math.round(finalDuration % 60);
console.log(`[video] ${outFile}`);
console.log(`[video] ${info.size} bytes, ${finalDuration.toFixed(2)}s (${mm}:${String(ss).padStart(2, '0')})`);
if (finalDuration < 150 || finalDuration > 180) {
  console.error('[video] WARNING: duration is outside the 2:30 to 3:00 window');
  process.exitCode = 1;
}
