#!/usr/bin/env node
/**
 * Render Vikram & Betal 9:16 video via headless Google Chrome CDP + FFmpeg.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TIMINGS = JSON.parse(fs.readFileSync(path.join(ROOT, 'build/vikram/vikram_timings.json'), 'utf-8'));

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const HTML_URL = 'file://' + path.join(ROOT, 'renderer/vikram.html');
const AUDIO_PATH = path.join(ROOT, 'build/vikram/vikram_audio.wav');
const OUT_MP4 = path.join(ROOT, 'output/vikram_betal.mp4');

const W = TIMINGS.width || 1080;
const H = TIMINGS.height || 1920;
const FPS = TIMINGS.fps || 30;
const TOTAL_FRAMES = Math.round(TIMINGS.totalDuration * FPS);
const PORT = 9231;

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
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { this.ws.close(); }
}

async function waitForChrome(port) {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find(t => t.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('Chrome CDP did not start in time');
}

async function main() {
  const userDataDir = path.join(ROOT, 'build/chrome_profile_vikram');
  fs.mkdirSync(userDataDir, { recursive: true });
  fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });

  const chrome = spawn(CHROME_PATH, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${userDataDir}`,
    `--window-size=${W},${H}`,
    '--hide-scrollbars', HTML_URL
  ], { stdio: 'ignore' });

  let cdp;
  try {
    const wsUrl = await waitForChrome(PORT);
    cdp = new CDPClient(wsUrl);
    await cdp.connect();
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await new Promise(r => setTimeout(r, 400));
    await cdp.send('Runtime.evaluate', { expression: `window.initStory(${JSON.stringify(TIMINGS)}); true;` });

    const ffmpeg = spawn('ffmpeg', [
      '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(FPS), '-i', '-',
      '-i', AUDIO_PATH, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
      '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest',
      '-movflags', '+faststart', OUT_MP4
    ], { stdio: ['pipe', 'inherit', 'inherit'] });

    const startTime = Date.now();
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const t = f / FPS;
      await cdp.send('Runtime.evaluate', { expression: `window.renderAt(${t.toFixed(4)});` });
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
      const buf = Buffer.from(data, 'base64');
      if (!ffmpeg.stdin.write(buf)) await new Promise(r => ffmpeg.stdin.once('drain', r));
      if (f % 200 === 0 || f === TOTAL_FRAMES - 1) {
        console.log(`Rendered ${f + 1}/${TOTAL_FRAMES} (${((Date.now() - startTime) / 1000).toFixed(1)}s)`);
      }
    }
    ffmpeg.stdin.end();
    await new Promise((res, rej) => ffmpeg.on('close', c => c === 0 ? res() : rej(new Error(`ffmpeg exit ${c}`))));
    console.log(`Saved ${OUT_MP4}`);
  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGKILL');
  }
}

main().catch(e => { console.error(e); process.exit(1); });
