/**
 * Step 6 Screenshot Capture via Chrome CDP (native WebSocket, Node 22+)
 */
const http = require('http');
const fs   = require('fs');
const { spawn } = require('child_process');
const { EventEmitter } = require('events');

const ARTIFACT = 'C:\\Users\\dagim\\.gemini\\antigravity\\brain\\9ad92e05-09b5-4d30-9cf5-3aafc32e4161';
const BASE = 'http://localhost:3000';
const PORT = 9231;

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function launchChrome() {
  const proc = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    `--remote-debugging-port=${PORT}`,
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  ]);
  await sleep(2800);
  return proc;
}

function getWsUrl() {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:${PORT}/json`, res => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => {
        const tab = JSON.parse(body).find(t => t.type === 'page');
        tab ? resolve(tab.webSocketDebuggerUrl) : reject(new Error('No tab'));
      });
    }).on('error', reject);
  });
}

async function run() {
  console.log('Launching Chrome...');
  const proc = await launchChrome();
  try {
    const wsUrl = await getWsUrl();
    const ws = new WebSocket(wsUrl);
    await new Promise((r, e) => { ws.addEventListener('open', r); ws.addEventListener('error', ev => e(ev)); });

    const bus = new EventEmitter();
    ws.addEventListener('message', ev => bus.emit('msg', JSON.parse(ev.data)));

    let _id = 0;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = ++_id;
      const h = msg => { if (msg.id === id) { bus.off('msg', h); msg.error ? rej(new Error(msg.error.message)) : res(msg.result); }};
      bus.on('msg', h);
      ws.send(JSON.stringify({ id, method, params }));
    });
    const waitEvt = (name, t = 20000) => new Promise((res, rej) => {
      const timer = setTimeout(() => rej(new Error(`Timeout: ${name}`)), t);
      const h = msg => { if (msg.method === name) { clearTimeout(timer); bus.off('msg', h); res(msg.params); }};
      bus.on('msg', h);
    });
    const nav = async url => { await send('Page.navigate', { url }); await waitEvt('Page.loadEventFired'); await sleep(600); };
    const ev  = expr => send('Runtime.evaluate', { expression: expr, awaitPromise: false });
    const shot = async file => {
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
      console.log('  Saved:', file);
    };
    const setView = (w, h, mobile = false) =>
      send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });

    await send('Page.enable');
    await send('Runtime.enable');

    // [1] Contact section — desktop 1440×900
    console.log('\n[1] Contact Section — 1440×900');
    await setView(1440, 900);
    await nav(BASE);
    await sleep(3600);
    await ev(`document.getElementById('contact').scrollIntoView({behavior:'instant',block:'start'})`);
    await sleep(1300);
    await shot(`${ARTIFACT}\\step6-contact-desktop.png`);

    // [2] Footer — desktop 1440×900
    console.log('\n[2] Footer — 1440×900');
    await ev(`document.getElementById('footer').scrollIntoView({behavior:'instant',block:'start'})`);
    await sleep(1000);
    await shot(`${ARTIFACT}\\step6-footer-desktop.png`);

    // [3] Mobile contact + footer — 390×844
    console.log('\n[3] Mobile — 390×844 (Contact)');
    await setView(390, 844, true);
    await nav(BASE);
    await sleep(3600);
    await ev(`document.getElementById('contact').scrollIntoView({behavior:'instant',block:'start'})`);
    await sleep(1300);
    await shot(`${ARTIFACT}\\step6-contact-mobile.png`);

    // [4] Mobile Footer
    console.log('\n[4] Mobile Footer — 390×844');
    await ev(`document.getElementById('footer').scrollIntoView({behavior:'instant',block:'start'})`);
    await sleep(1000);
    await shot(`${ARTIFACT}\\step6-footer-mobile.png`);

    ws.close();
    console.log('\n✓ All 4 screenshots captured.');
  } finally {
    proc.kill();
  }
}

run().catch(e => { console.error('ERROR:', e.message); process.exit(1); });
