#!/usr/bin/env node
/**
 * Headless Google Chrome CDP frame capture -> FFmpeg MP4 muxer.
 * Zero external npm dependencies (uses Node 24 built-in WebSocket + fetch).
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STORY = JSON.parse(fs.readFileSync(path.join(ROOT, 'stories/ambaji.json'), 'utf-8'));

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const HTML_URL = 'file://' + path.join(ROOT, 'renderer/index.html');
const AUDIO_PATH = path.join(ROOT, 'build/audio_mix.wav');
const OUT_DIR = path.join(ROOT, 'output');
const OUT_MP4 = path.join(OUT_DIR, 'ambaji_chamatkar.mp4');

const W = STORY.width || 1080;
const H = STORY.height || 1920;
const FPS = STORY.fps || 30;
const TOTAL_FRAMES = Math.round((STORY.totalDuration || 60) * FPS);
const PORT = 9229;

fs.mkdirSync(OUT_DIR, { recursive: true });

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ws.onmessage = (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    };
  }
  async connect() {
    await new Promise((res, rej) => {
      this.ws.onopen = res;
      this.ws.onerror = rej;
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    this.ws.close();
  }
}

async function waitForChrome(port) {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find(t => t.type === 'page');
      if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('Chrome CDP did not start in time');
}

async function main() {
  const userDataDir = path.join(ROOT, 'build/chrome_profile');
  fs.mkdirSync(userDataDir, { recursive: true });

  const chrome = spawn(CHROME_PATH, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${userDataDir}`,
    `--window-size=${W},${H}`,
    '--hide-scrollbars',
    HTML_URL
  ], { stdio: 'ignore' });

  let cdp;
  try {
    const wsUrl = await waitForChrome(PORT);
    cdp = new CDPClient(wsUrl);
    await cdp.connect();

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: W,
      height: H,
      deviceScaleFactor: 1,
      mobile: false
    });

    // Wait for page load & init story
    await new Promise(r => setTimeout(r, 400));
    await cdp.send('Runtime.evaluate', {
      expression: `window.initStory(${JSON.stringify(STORY)}); true;`
    });

    // Spawn FFmpeg receiving JPEG stream on stdin + audio_mix.wav
    const ffmpeg = spawn('ffmpeg', [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-r', String(FPS),
      '-i', '-',
      '-i', AUDIO_PATH,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '18',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-shortest',
      '-movflags', '+faststart',
      OUT_MP4
    ], { stdio: ['pipe', 'inherit', 'inherit'] });

    const startTime = Date.now();
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const t = f / FPS;
      await cdp.send('Runtime.evaluate', {
        expression: `window.renderAt(${t.toFixed(4)});`
      });
      const { data } = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 92
      });
      const buf = Buffer.from(data, 'base64');
      if (!ffmpeg.stdin.write(buf)) {
        await new Promise(r => ffmpeg.stdin.once('drain', r));
      }
      if (f % 150 === 0 || f === TOTAL_FRAMES - 1) {
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
        console.log(`Rendered frame ${f + 1}/${TOTAL_FRAMES} (${elapsed}s)`);
      }
    }

    ffmpeg.stdin.end();
    await new Promise((resolve, reject) => {
      ffmpeg.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited with code ${code}`));
      });
    });

    console.log(`Video saved to ${OUT_MP4}`);
  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGKILL');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
