const http = require('http');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { spawn } = require('child_process');
const { EventEmitter } = require('events');

const ROOT = path.join(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

/**
 * Build a standard multi-resolution ICO file containing PNG-encoded frames.
 */
function buildIcoFromPngs(entries) {
  const headerSize = 6 + entries.length * 16;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);              // Reserved
  header.writeUInt16LE(1, 2);              // Type: 1 = ICO
  header.writeUInt16LE(entries.length, 4); // Image count

  const dirEntries = [];
  let offset = headerSize;

  for (const { size, buf } of entries) {
    const dir = Buffer.alloc(16);
    dir.writeUInt8(size >= 256 ? 0 : size, 0); // Width
    dir.writeUInt8(size >= 256 ? 0 : size, 1); // Height
    dir.writeUInt8(0, 2);                      // Color palette
    dir.writeUInt8(0, 3);                      // Reserved
    dir.writeUInt16LE(1, 4);                   // Color planes
    dir.writeUInt16LE(32, 6);                  // Bits per pixel
    dir.writeUInt32LE(buf.length, 8);          // Image byte size
    dir.writeUInt32LE(offset, 12);             // Image offset
    dirEntries.push(dir);
    offset += buf.length;
  }

  return Buffer.concat([header, ...dirEntries, ...entries.map(e => e.buf)]);
}

async function run() {
  const server = http.createServer((req, res) => {
    const cleanUrl = decodeURI(req.url.split('?')[0]);
    const filePath = path.join(ROOT, cleanUrl === '/' ? 'index.html' : cleanUrl);
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const cdpPort = 9259;

  const proc = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    `--remote-debugging-port=${cdpPort}`,
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  ]);

  try {
    let wsUrl = null;
    for (let i = 0; i < 20; i++) {
      await sleep(300);
      try {
        wsUrl = await new Promise((resolve, reject) => {
          http.get(`http://127.0.0.1:${cdpPort}/json`, res => {
            let body = '';
            res.on('data', d => body += d);
            res.on('end', () => {
              const tab = JSON.parse(body).find(t => t.type === 'page');
              tab ? resolve(tab.webSocketDebuggerUrl) : reject(new Error('No tab'));
            });
          }).on('error', reject);
        });
        break;
      } catch (_) {}
    }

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
    const waitEvt = (name, t = 10000) => new Promise((res, rej) => {
      const timer = setTimeout(() => res(), t);
      const h = msg => { if (msg.method === name) { clearTimeout(timer); bus.off('msg', h); res(msg.params); }};
      bus.on('msg', h);
    });

    await send('Page.enable');
    await send('Runtime.enable');

    // 1. OG Image 1200x630
    console.log('Rendering 1200x630 og-image.jpg...');
    await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    const ogLoad = waitEvt('Page.loadEventFired');
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/tests/og-preview.html` });
    await ogLoad;
    await sleep(1200);
    const ogShot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    const ogBuf = await sharp(Buffer.from(ogShot.data, 'base64'))
      .resize(1200, 630)
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer();
    fs.writeFileSync(path.join(ROOT, 'assets', 'og-image.jpg'), ogBuf);
    console.log('✓ Saved assets/og-image.jpg (1200x630)');

    // 2. High-res master PNG (512x512) from apple-touch-icon.html scaled nicely, then resize down crisply
    console.log('Rendering brand favicon master...');
    await send('Emulation.setDeviceMetricsOverride', { width: 180, height: 180, deviceScaleFactor: 2, mobile: false });
    const iconLoad = waitEvt('Page.loadEventFired');
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/tests/apple-touch-icon.html` });
    await iconLoad;
    await sleep(1000);
    const iconShot = await send('Page.captureScreenshot', { format: 'png' });
    const masterBuf = Buffer.from(iconShot.data, 'base64');

    // apple-touch-icon.png (180x180)
    await sharp(masterBuf).resize(180, 180, { kernel: 'lanczos3' }).png().toFile(path.join(ROOT, 'assets', 'apple-touch-icon.png'));
    console.log('✓ Saved assets/apple-touch-icon.png (180x180)');

    // Rounded square favicons for browser tabs & Google Search results (48x48, 32x32, 16x16)
    const makeRoundedIcon = async (size) => {
      const rx = Math.round(size * (104 / 512));
      const mask = Buffer.from(`<svg width="${size}" height="${size}"><rect x="0" y="0" width="${size}" height="${size}" rx="${rx}" ry="${rx}" fill="#fff"/></svg>`);
      return sharp(masterBuf)
        .resize(size, size, { kernel: 'lanczos3' })
        .ensureAlpha()
        .composite([{ input: mask, blend: 'dest-in' }])
        .png()
        .toBuffer();
    };

    const png48 = await makeRoundedIcon(48);
    const png32 = await makeRoundedIcon(32);
    const png16 = await makeRoundedIcon(16);

    fs.writeFileSync(path.join(ROOT, 'assets', 'favicon-48x48.png'), png48);
    fs.writeFileSync(path.join(ROOT, 'assets', 'favicon-32x32.png'), png32);

    const icoBuf = buildIcoFromPngs([
      { size: 16, buf: png16 },
      { size: 32, buf: png32 },
      { size: 48, buf: png48 }
    ]);
    fs.writeFileSync(path.join(ROOT, 'assets', 'favicon.ico'), icoBuf);
    fs.writeFileSync(path.join(ROOT, 'favicon.ico'), icoBuf);
    console.log('✓ Saved assets/favicon-48x48.png, assets/favicon-32x32.png, assets/favicon.ico, and favicon.ico');

    ws.close();
  } finally {
    proc.kill();
    server.close();
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
