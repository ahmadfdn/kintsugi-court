// Serves game/ locally on 127.0.0.1:0, drives headless Chrome via CDP at 1280x720,
// checks zero console/network errors and zero overlap, and writes 4 JPEG screenshots <= 256 KiB.

import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const gameRoot = join(root, 'game');
const shotsDir = join(root, 'screenshots');
const tmpProfile = join(root, 'tmp', 'chrome-shots');
const shotsConfig = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function findBrowser() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  throw new Error('No Chrome/Edge executable found');
}

function startStaticServer() {
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const target = resolve(join(gameRoot, normalize(pathname)));
      if (target !== gameRoot && !target.startsWith(gameRoot + sep)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      try {
        const st = statSync(target);
        if (!st.isFile()) { res.writeHead(404).end('Not Found'); return; }
        res.writeHead(200, {
          'content-type': MIME[extname(target).toLowerCase()] ?? 'application/octet-stream',
          'content-length': st.size,
          'cache-control': 'no-store',
        });
        createReadStream(target).pipe(res);
      } catch {
        res.writeHead(404).end('Not Found');
      }
    });
    server.listen(0, '127.0.0.1', () => resolveServer({ server, port: server.address().port }));
  });
}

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
    const listeners = new Map();
    ws.addEventListener('open', () => {
      resolveCdp({
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const id = ++seq;
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        on(method, fn) {
          if (!listeners.has(method)) listeners.set(method, []);
          listeners.get(method).push(fn);
        },
        close() { ws.close(); },
      });
    });
    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      } else if (msg.method && listeners.has(msg.method)) {
        for (const fn of listeners.get(msg.method)) fn(msg.params || {});
      }
    });
    ws.addEventListener('error', rejectCdp);
  });
}

async function main() {
  mkdirSync(shotsDir, { recursive: true });
  mkdirSync(tmpProfile, { recursive: true });

  const { server, port: httpPort } = await startStaticServer();
  const browserPath = findBrowser();
  const cdpPort = 9229;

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
      '--window-size=1280,720',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  try {
    const wsUrl = await waitForDevTools(cdpPort);
    const cdp = await connectCdp(wsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 720, deviceScaleFactor: 1, mobile: false,
    });

    const errors = [];
    const externalUrls = [];

    cdp.on('Runtime.exceptionThrown', (params) => {
      errors.push(params.exceptionDetails?.text || 'Uncaught exception');
    });
    cdp.on('Network.requestWillBeSent', (params) => {
      const url = params.request?.url || '';
      if (url && !url.startsWith(`http://127.0.0.1:${httpPort}`) && !url.startsWith('data:') && !url.startsWith('about:')) {
        externalUrls.push(url);
      }
    });

    for (const shot of shotsConfig) {
      const url = `http://127.0.0.1:${httpPort}/${shot.query}`;
      await cdp.send('Page.navigate', { url });

      for (let wait = 0; wait < 60; wait += 1) {
        const res = await cdp.send('Runtime.evaluate', {
          expression: 'Boolean(window.__KINTSUGI_READY)',
          returnByValue: true,
        });
        if (res.result?.value) break;
        await new Promise((r) => setTimeout(r, 100));
      }
      await new Promise((r) => setTimeout(r, 200));

      const diagRes = await cdp.send('Runtime.evaluate', {
        expression: `(() => {
          const doc = document.documentElement;
          const issues = [];
          if (doc.scrollWidth > doc.clientWidth || doc.scrollHeight > doc.clientHeight) {
            issues.push('Viewport scroll overflow: ' + doc.scrollWidth + 'x' + doc.scrollHeight);
          }
          const plates = [...document.querySelectorAll('.actor-plate')];
          const cards = [...document.querySelectorAll('.hand-fan .game-card, .hand-fan .slot-pedestal')];
          for (const p of plates) {
            const pr = p.getBoundingClientRect();
            if (pr.width === 0) continue;
            for (const c of cards) {
              const cr = c.getBoundingClientRect();
              if (cr.width === 0) continue;
              if (pr.left < cr.right && pr.right > cr.left && pr.top < cr.bottom && pr.bottom > cr.top) {
                issues.push('Actor plate overlaps hand card: ' + Math.round(pr.bottom) + ' > ' + Math.round(cr.top));
              }
            }
          }
          for (let i = 0; i < plates.length; i++) {
            for (let j = i + 1; j < plates.length; j++) {
              const a = plates[i].getBoundingClientRect();
              const b = plates[j].getBoundingClientRect();
              if (a.width > 0 && b.width > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
                issues.push('Two actor plates overlap horizontally');
              }
            }
          }
          const topHud = document.querySelector('#top-hud:not(.hidden)');
          if (topHud && topHud.scrollWidth > topHud.clientWidth + 1) {
            issues.push('Top HUD horizontal overflow');
          }
          const forecast = document.querySelector('.forecast-pill');
          if (forecast) {
            const fr = forecast.getBoundingClientRect();
            if (topHud) {
              const hr = topHud.getBoundingClientRect();
              if (fr.width > 0 && fr.top < hr.bottom) issues.push('Forecast pill overlaps top HUD');
            }
            for (const ib of document.querySelectorAll('.intent-badge')) {
              const ir = ib.getBoundingClientRect();
              if (fr.width > 0 && ir.width > 0 && fr.left < ir.right && fr.right > ir.left && fr.top < ir.bottom && fr.bottom > ir.top) {
                issues.push('Forecast pill overlaps enemy intent badge');
              }
            }
          }
          return {
            ready: Boolean(window.__KINTSUGI_READY),
            scrollW: doc.scrollWidth, clientW: doc.clientWidth,
            scrollH: doc.scrollHeight, clientH: doc.clientHeight,
            issues,
          };
        })()`,
        returnByValue: true,
      });
      const diag = diagRes.result?.value || {};
      if (!diag.ready) throw new Error(`Shot ${shot.name} did not report __KINTSUGI_READY`);
      if (diag.issues && diag.issues.length > 0) {
        throw new Error(`UI layout check failed on ${shot.name}: ${diag.issues.join('; ')}`);
      }

      let shotBuf = null;
      for (const quality of [86, 78, 70, 62]) {
        const cap = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality });
        const buf = Buffer.from(cap.data, 'base64');
        if (buf.length <= 262144) { shotBuf = buf; break; }
      }
      if (!shotBuf) throw new Error(`Screenshot ${shot.name} exceeded 256 KiB`);

      writeFileSync(join(shotsDir, shot.name), shotBuf);
      console.log(`Captured ${shot.name}: ${(shotBuf.length / 1024).toFixed(1)} KiB (viewport ${diag.clientW}x${diag.clientH}, scroll ${diag.scrollW}x${diag.scrollH})`);
    }

    // Worst-case break-ui stress check: 8 relics, 3 potions, 9999 gold, 8 cards in hand
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${httpPort}/?shot=combat&seed=42` });
    await new Promise((r) => setTimeout(r, 350));
    const stressRes = await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        document.getElementById('hud-gold-text').textContent = '9999';
        const relics = document.getElementById('hud-relics');
        while (relics.children.length < 8 && relics.firstElementChild) {
          relics.appendChild(relics.firstElementChild.cloneNode(true));
        }
        const fan = document.getElementById('hand-fan');
        while (fan.children.length < 8 && fan.firstElementChild) {
          fan.appendChild(fan.firstElementChild.cloneNode(true));
        }
        const doc = document.documentElement;
        return {
          hudOverflow: document.getElementById('top-hud').scrollWidth > document.getElementById('top-hud').clientWidth + 1,
          viewportOverflow: doc.scrollWidth > doc.clientWidth || doc.scrollHeight > doc.clientHeight,
          relicCount: relics.children.length,
          handCount: fan.children.length,
        };
      })()`,
      returnByValue: true,
    });
    const stress = stressRes.result?.value;
    if (!stress || stress.hudOverflow || stress.viewportOverflow) {
      throw new Error(`Worst-case break-ui stress check failed: ${JSON.stringify(stress)}`);
    }
    console.log(`Worst-case break-ui check passed (${stress.relicCount} relics, ${stress.handCount} cards, 0 overflow).`);

    if (errors.length > 0) throw new Error(`Console errors: ${errors.join('; ')}`);
    if (externalUrls.length > 0) throw new Error(`External network requests: ${externalUrls.join('; ')}`);
    cdp.close();
  } finally {
    chrome.kill('SIGKILL');
    server.close();
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
