const http = require('http');
const fs = require('fs');
const { spawn } = require('child_process');
const { EventEmitter } = require('events');

const PORT = 9235;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run() {
  const proc = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    `--remote-debugging-port=${PORT}`,
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  ]);
  await sleep(2500);

  try {
    const wsUrl = await new Promise((resolve, reject) => {
      http.get(`http://localhost:${PORT}/json`, res => {
        let body = '';
        res.on('data', d => body += d);
        res.on('end', () => {
          const tab = JSON.parse(body).find(t => t.type === 'page');
          tab ? resolve(tab.webSocketDebuggerUrl) : reject(new Error('No tab'));
        });
      }).on('error', reject);
    });

    const ws = new WebSocket(wsUrl);
    await new Promise((r, e) => { ws.addEventListener('open', r); ws.addEventListener('error', e); });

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

    await send('Page.enable');

    // 1. OG Image 1200x630
    console.log('Rendering og-image.jpg...');
    await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: 'http://localhost:3000/assets/og-preview.html' });
    await waitEvt('Page.loadEventFired');
    await sleep(2000); // fonts load
    const ogShot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    fs.writeFileSync('assets/og-image.jpg', Buffer.from(ogShot.data, 'base64'));
    console.log('Saved assets/og-image.jpg (1200x630)');

    // 2. Apple Touch Icon 180x180
    console.log('Rendering apple-touch-icon.png...');
    await send('Emulation.setDeviceMetricsOverride', { width: 180, height: 180, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: 'http://localhost:3000/assets/apple-touch-icon.html' });
    await waitEvt('Page.loadEventFired');
    await sleep(2000);
    const appleShot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('assets/apple-touch-icon.png', Buffer.from(appleShot.data, 'base64'));
    console.log('Saved assets/apple-touch-icon.png (180x180)');

    ws.close();
  } finally {
    proc.kill();
  }
}

run().then(() => console.log('Done icon generation.')).catch(console.error);
