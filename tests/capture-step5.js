/**
 * Step 5 Screenshot Capture via Chrome CDP (native WebSocket, Node 22+)
 */
const http = require('http');
const fs   = require('fs');

const ARTIFACT_DIR = 'C:\\Users\\dagim\\.gemini\\antigravity\\brain\\9ad92e05-09b5-4d30-9cf5-3aafc32e4161';
const BASE_URL = 'http://localhost:3000';

// --- WS shim: use native if ws not available ---
let WS;
try { WS = require('ws'); } catch { WS = WebSocket; }

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function launchChrome(port) {
  const { spawn } = require('child_process');
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const proc = spawn(chromePath, [
    `--remote-debugging-port=${port}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--disable-background-networking',
  ]);
  await sleep(2500);
  return proc;
}

function getWsUrl(port) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:${port}/json`, (res) => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => {
        const tabs = JSON.parse(body);
        const tab = tabs.find(t => t.type === 'page');
        if (tab) resolve(tab.webSocketDebuggerUrl);
        else reject(new Error('No page tab found'));
      });
    }).on('error', reject);
  });
}

function cdp(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = Math.floor(Math.random() * 999999);
    const handler = (data) => {
      const msg = JSON.parse(data);
      if (msg.id === id) {
        ws.off('message', handler);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    };
    ws.on('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function waitForEvent(ws, eventName, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout waiting for ${eventName}`)), timeout);
    const handler = (data) => {
      const msg = JSON.parse(data);
      if (msg.method === eventName) {
        clearTimeout(timer);
        ws.off('message', handler);
        resolve(msg.params);
      }
    };
    ws.on('message', handler);
  });
}

async function screenshot(ws, path) {
  const result = await cdp(ws, 'Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(path, Buffer.from(result.data, 'base64'));
  console.log('  Saved:', path);
}

async function navigate(ws, url) {
  await cdp(ws, 'Page.navigate', { url });
  await waitForEvent(ws, 'Page.loadEventFired', 20000);
  await sleep(600);
}

async function scrollToElement(ws, selector) {
  await cdp(ws, 'Runtime.evaluate', {
    expression: `
      (function() {
        const el = document.querySelector('${selector}');
        if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
      })();
    `,
    awaitPromise: false,
  });
  await sleep(1200);
}

async function clickEl(ws, selector) {
  await cdp(ws, 'Runtime.evaluate', {
    expression: `
      (function() {
        const el = document.querySelector('${selector}');
        if (el) el.click();
      })();
    `,
  });
  await sleep(600);
}

async function run() {
  const port = 9227;
  console.log('Launching Chrome on port', port, '...');
  const proc = await launchChrome(port);

  try {
    const wsUrl = await getWsUrl(port);
    // Use native global WebSocket (Node 22+)
    const ws = new globalThis.WebSocket(wsUrl);
    await new Promise((r, e) => { ws.addEventListener('open', r); ws.addEventListener('error', ev => e(ev.message || ev)); });

    // Wrap to use EventEmitter-style for compatibility
    const emitter = new (require('events'))();
    ws.addEventListener('message', ev => emitter.emit('message', ev.data));

    const cdpWrap = (method, params = {}) => new Promise((resolve, reject) => {
      const id = Math.floor(Math.random() * 999999) + 1;
      function handler(data) {
        const msg = JSON.parse(data);
        if (msg.id === id) {
          emitter.off('message', handler);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      }
      emitter.on('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });

    const waitEvt = (eventName, timeout = 20000) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timeout: ${eventName}`)), timeout);
      function handler(data) {
        const msg = JSON.parse(data);
        if (msg.method === eventName) {
          clearTimeout(timer);
          emitter.off('message', handler);
          resolve(msg.params);
        }
      }
      emitter.on('message', handler);
    });

    const shot = async (path) => {
      const result = await cdpWrap('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(path, Buffer.from(result.data, 'base64'));
      console.log('  Saved:', path);
    };

    const nav = async (url) => {
      await cdpWrap('Page.navigate', { url });
      await waitEvt('Page.loadEventFired', 25000);
      await sleep(700);
    };

    const ev = async (expr) => cdpWrap('Runtime.evaluate', { expression: expr, awaitPromise: false });

    await cdpWrap('Page.enable');
    await cdpWrap('Runtime.enable');

    // ---- [1] Desktop Custom Orders ----
    console.log('\n[1] Custom Orders — Desktop 1440×900');
    await cdpWrap('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await nav(BASE_URL);
    await sleep(3800);
    await ev(`document.querySelector('#custom').scrollIntoView({behavior:'instant',block:'start'})`);
    await sleep(1400);
    await shot(`${ARTIFACT_DIR}\\step5-custom-desktop.png`);

    // ---- [2] Validation error state ----
    console.log('\n[2] Validation Errors');
    await ev(`document.getElementById('btnSubmitWhatsApp').click()`);
    await sleep(900);
    await shot(`${ARTIFACT_DIR}\\step5-custom-validation.png`);

    // ---- [3] Mobile 390×844 ----
    console.log('\n[3] Custom Orders — Mobile 390×844');
    await cdpWrap('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await nav(BASE_URL);
    await sleep(3800);
    await ev(`document.querySelector('#custom').scrollIntoView({behavior:'instant',block:'start'})`);
    await sleep(1400);
    await shot(`${ARTIFACT_DIR}\\step5-custom-mobile.png`);

    // ---- [4] Floating WA button ----
    console.log('\n[4] Floating WA Button — 1440×900');
    await cdpWrap('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await nav(BASE_URL);
    await sleep(3800);
    await ev(`window.scrollTo({ top: 950, behavior: 'instant' })`);
    await sleep(1600);
    await shot(`${ARTIFACT_DIR}\\step5-floating-wa.png`);

    ws.close();
    console.log('\n✓ All 4 screenshots captured.');
  } catch(err) {
    console.error('CAPTURE ERROR:', err.message);
  } finally {
    proc.kill();
  }
}

run();
