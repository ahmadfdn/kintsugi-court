// Processes raw generated illustrations via headless Chrome Canvas 2D:
// resizes backdrops & card art, flood-fill keys exterior white backgrounds on character sprites
// (preserving interior white porcelain armor/robes!), composites card-sovereign.webp, and saves optimized WebP under game/assets/.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const artifactDir = 'C:\\Users\\Hype G12\\.gemini\\antigravity\\brain\\f492772b-fff4-4cdb-968f-65417f845cbc';
const outAssetsDir = join(root, 'game', 'assets');
const tmpProfile = join(root, 'tmp', 'chrome-prep');

function findLatestMatch(prefix) {
  const files = readdirSync(artifactDir)
    .filter((f) => f.startsWith(prefix) && /\.(jpg|jpeg|png|webp)$/i.test(f))
    .sort();
  if (files.length === 0) throw new Error(`Missing generated image matching prefix: ${prefix}`);
  return join(artifactDir, files[files.length - 1]);
}

function findBrowser() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  throw new Error('Chrome/Edge executable not found');
}

const JOBS = [
  { prefix: 'arena_kiln_', out: 'arena-kiln.webp', width: 1280, height: 720, cutout: false, quality: 0.86 },
  { prefix: 'arena_boss_', out: 'arena-boss.webp', width: 1280, height: 720, cutout: false, quality: 0.86 },
  { prefix: 'map_scroll_', out: 'map-scroll.webp', width: 1280, height: 720, cutout: false, quality: 0.86 },
  { prefix: 'hero_mender_', out: 'hero-mender.webp', width: 560, height: 560, cutout: true, quality: 0.90 },
  { prefix: 'enemy_sentinel_', out: 'enemy-sentinel.webp', width: 560, height: 560, cutout: true, quality: 0.90 },
  { prefix: 'enemy_hound_', out: 'enemy-hound.webp', width: 560, height: 560, cutout: true, quality: 0.90 },
  { prefix: 'enemy_censer_', out: 'enemy-censer.webp', width: 560, height: 560, cutout: true, quality: 0.90 },
  { prefix: 'boss_sovereign_', out: 'boss-sovereign.webp', width: 560, height: 560, cutout: true, quality: 0.90 },
  { prefix: 'card_strike_', out: 'card-strike.webp', width: 400, height: 300, cutout: false, quality: 0.86 },
  { prefix: 'card_ward_', out: 'card-ward.webp', width: 400, height: 300, cutout: false, quality: 0.86 },
  { prefix: 'card_crack_', out: 'card-crack.webp', width: 400, height: 300, cutout: false, quality: 0.86 },
  { prefix: 'card_glaze_', out: 'card-glaze.webp', width: 400, height: 300, cutout: false, quality: 0.86 },
  { prefix: 'card_kiln_', out: 'card-kiln.webp', width: 400, height: 300, cutout: false, quality: 0.86 },
];

const WORKER_HTML = `<!doctype html><html><body><script>
function removeWhiteBg(ctx, width, height) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;
  const total = width * height;
  const visited = new Uint8Array(total);
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0, tail = 0;

  function isNearWhite(idx) {
    const p = idx * 4;
    const r = d[p], g = d[p + 1], b = d[p + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return min > 228 && (max - min) < 26;
  }

  for (let x = 0; x < width; x++) {
    const top = x;
    const bot = (height - 1) * width + x;
    if (isNearWhite(top)) { visited[top] = 1; isBg[top] = 1; queue[tail++] = top; }
    if (isNearWhite(bot) && !visited[bot]) { visited[bot] = 1; isBg[bot] = 1; queue[tail++] = bot; }
  }
  for (let y = 0; y < height; y++) {
    const left = y * width;
    const right = y * width + (width - 1);
    if (isNearWhite(left) && !visited[left]) { visited[left] = 1; isBg[left] = 1; queue[tail++] = left; }
    if (isNearWhite(right) && !visited[right]) { visited[right] = 1; isBg[right] = 1; queue[tail++] = right; }
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0 && !visited[idx - 1] && isNearWhite(idx - 1)) { visited[idx - 1] = 1; isBg[idx - 1] = 1; queue[tail++] = idx - 1; }
    if (x + 1 < width && !visited[idx + 1] && isNearWhite(idx + 1)) { visited[idx + 1] = 1; isBg[idx + 1] = 1; queue[tail++] = idx + 1; }
    if (y > 0 && !visited[idx - width] && isNearWhite(idx - width)) { visited[idx - width] = 1; isBg[idx - width] = 1; queue[tail++] = idx - width; }
    if (y + 1 < height && !visited[idx + width] && isNearWhite(idx + width)) { visited[idx + width] = 1; isBg[idx + width] = 1; queue[tail++] = idx + width; }
  }

  for (let i = 0; i < total; i++) {
    if (isBg[i]) {
      d[i * 4 + 3] = 0;
      continue;
    }
    const x = i % width;
    const y = (i - x) / width;
    let touchesBg = false;
    if (x > 0 && isBg[i - 1]) touchesBg = true;
    else if (x + 1 < width && isBg[i + 1]) touchesBg = true;
    else if (y > 0 && isBg[i - width]) touchesBg = true;
    else if (y + 1 < height && isBg[i + width]) touchesBg = true;
    if (touchesBg) {
      const p = i * 4;
      const luma = (d[p] + d[p + 1] + d[p + 2]) / 3;
      if (luma > 212) {
        d[p + 3] = Math.round(255 * Math.max(0, (244 - luma) / 32));
      }
    }
  }

  // Also clear pure-white studio holes enclosed by rings/arms (e.g. inside Sovereign halo or Censer rings)
  const holeVisited = new Uint8Array(total);
  for (let start = 0; start < total; start++) {
    if (isBg[start] || holeVisited[start]) continue;
    const sp = start * 4;
    if (d[sp] < 248 || d[sp + 1] < 248 || d[sp + 2] < 248) continue;
    const comp = [];
    let qh = 0;
    comp.push(start);
    holeVisited[start] = 1;
    let pureCount = 0;
    while (qh < comp.length) {
      const idx = comp[qh++];
      const p = idx * 4;
      if (d[p] >= 250 && d[p + 1] >= 250 && d[p + 2] >= 250) pureCount++;
      const cx = idx % width;
      const cy = (idx - cx) / width;
      const nbs = [];
      if (cx > 0) nbs.push(idx - 1);
      if (cx + 1 < width) nbs.push(idx + 1);
      if (cy > 0) nbs.push(idx - width);
      if (cy + 1 < height) nbs.push(idx + width);
      for (const n of nbs) {
        if (!isBg[n] && !holeVisited[n] && isNearWhite(n)) {
          holeVisited[n] = 1;
          comp.push(n);
        }
      }
    }
    if (comp.length > 90 && pureCount > comp.length * 0.45) {
      for (const idx of comp) {
        isBg[idx] = 1;
        d[idx * 4 + 3] = 0;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

window.processAsset = async function(dataUrl, width, height, cutout, quality) {
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = dataUrl; });
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  if (cutout) removeWhiteBg(ctx, width, height);
  return canvas.toDataURL('image/webp', quality);
};

window.composeSovereignCard = async function(bgUrl, fgUrl) {
  const bg = new Image();
  const fg = new Image();
  await Promise.all([
    new Promise((res, rej) => { bg.onload = res; bg.onerror = rej; bg.src = bgUrl; }),
    new Promise((res, rej) => { fg.onload = res; fg.onerror = rej; fg.src = fgUrl; }),
  ]);

  const fgCan = document.createElement('canvas');
  fgCan.width = 560;
  fgCan.height = 560;
  const fgCtx = fgCan.getContext('2d');
  fgCtx.drawImage(fg, 0, 0, 560, 560);
  removeWhiteBg(fgCtx, 560, 560);

  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bg, 160, 40, 960, 540, 0, 0, 400, 300);

  const glow = ctx.createRadialGradient(200, 145, 20, 200, 145, 190);
  glow.addColorStop(0, 'rgba(255, 224, 128, 0.52)');
  glow.addColorStop(0.55, 'rgba(220, 95, 42, 0.22)');
  glow.addColorStop(1, 'rgba(12, 22, 46, 0.45)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 400, 300);

  ctx.drawImage(fgCan, 30, 10, 500, 380, 18, 6, 364, 294);
  return canvas.toDataURL('image/webp', 0.88);
};
</script></body></html>`;

async function waitForDevTools(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error('Timed out waiting for Chrome DevTools');
}

function connectCdp(wsUrl) {
  return new Promise((resolveCdp, rejectCdp) => {
    const ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    ws.addEventListener('open', () => {
      resolveCdp({
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const id = ++seq;
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          ws.close();
        },
      });
    });
    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      }
    });
    ws.addEventListener('error', rejectCdp);
  });
}

async function main() {
  mkdirSync(outAssetsDir, { recursive: true });
  mkdirSync(tmpProfile, { recursive: true });

  const server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(WORKER_HTML);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const httpPort = server.address().port;

  const browserPath = findBrowser();
  const cdpPort = 9228;
  const chrome = spawn(
    browserPath,
    [
      '--headless=new',
      '--no-sandbox',
      '--hide-scrollbars',
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${tmpProfile}-${Date.now()}`,
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  try {
    const wsUrl = await waitForDevTools(cdpPort);
    const cdp = await connectCdp(wsUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${httpPort}/` });
    await new Promise((r) => setTimeout(r, 400));

    let totalBytes = 0;
    for (const job of JOBS) {
      const srcPath = findLatestMatch(job.prefix);
      const b64 = readFileSync(srcPath).toString('base64');
      const dataUrl = `data:image/jpeg;base64,${b64}`;
      const expr = `window.processAsset(${JSON.stringify(dataUrl)}, ${job.width}, ${job.height}, ${job.cutout}, ${job.quality})`;
      const res = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      const outDataUrl = res.result?.value;
      if (!outDataUrl || !outDataUrl.startsWith('data:image/webp;base64,')) {
        throw new Error(`Failed encoding ${job.out}`);
      }
      const buf = Buffer.from(outDataUrl.slice('data:image/webp;base64,'.length), 'base64');
      const outPath = join(outAssetsDir, job.out);
      writeFileSync(outPath, buf);
      totalBytes += buf.length;
      console.log(`Prepared ${job.out}: ${(buf.length / 1024).toFixed(1)} KiB`);
    }

    // Compose card-sovereign.webp from arena_boss + boss_sovereign
    const bgUrl = `data:image/jpeg;base64,${readFileSync(findLatestMatch('arena_boss_')).toString('base64')}`;
    const fgUrl = `data:image/jpeg;base64,${readFileSync(findLatestMatch('boss_sovereign_')).toString('base64')}`;
    const compRes = await cdp.send('Runtime.evaluate', {
      expression: `window.composeSovereignCard(${JSON.stringify(bgUrl)}, ${JSON.stringify(fgUrl)})`,
      awaitPromise: true,
      returnByValue: true,
    });
    const sovUrl = compRes.result?.value;
    const sovBuf = Buffer.from(sovUrl.slice('data:image/webp;base64,'.length), 'base64');
    writeFileSync(join(outAssetsDir, 'card-sovereign.webp'), sovBuf);
    totalBytes += sovBuf.length;
    console.log(`Prepared card-sovereign.webp: ${(sovBuf.length / 1024).toFixed(1)} KiB`);
    console.log(`Total game/assets size: ${(totalBytes / 1024).toFixed(1)} KiB`);
    cdp.close();
  } finally {
    chrome.kill('SIGKILL');
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
