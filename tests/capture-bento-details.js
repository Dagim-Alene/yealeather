const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9228;
const ARTIFACT_DIR = "C:\\Users\\dagim\\.gemini\\antigravity\\brain\\9ad92e05-09b5-4d30-9cf5-3aafc32e4161";

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getDebuggerUrl() {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${PORT}/json/list`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const list = JSON.parse(data);
          if (list && list.length > 0 && list[0].webSocketDebuggerUrl) {
            resolve(list[0].webSocketDebuggerUrl);
          } else {
            reject(new Error('No target found in Chrome /json/list'));
          }
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function run() {
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--disable-gpu',
    `--remote-debugging-port=${PORT}`,
    '--window-size=1440,900',
    'http://localhost:3000'
  ]);

  let wsUrl = null;
  for (let i = 0; i < 20; i++) {
    await wait(500);
    try {
      wsUrl = await getDebuggerUrl();
      if (wsUrl) break;
    } catch (err) {}
  }

  const ws = new WebSocket(wsUrl);
  let idCounter = 1;
  const pending = new Map();

  function sendCommand(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idCounter++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  };

  async function saveScreenshot(filename) {
    const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(shot.data, 'base64');
    fs.writeFileSync(path.join(ARTIFACT_DIR, filename), buf);
    console.log(`Saved screenshot: ${filename} (${(buf.length / 1024).toFixed(1)} KB)`);
  }

  ws.onopen = async () => {
    try {
      await sendCommand('Page.enable');
      await sendCommand('Runtime.enable');
      await wait(4500);

      // Desktop 1440x950
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 950,
        deviceScaleFactor: 2,
        mobile: false
      });

      // 1. Scrolled to Shoes & Belts Bento Panels via Lenis
      await sendCommand('Runtime.evaluate', {
        expression: "if (window.lenis) { window.lenis.scrollTo(document.querySelector('.collection-panel--shoes'), { offset: -60, immediate: true }); } else { document.querySelector('.collection-panel--shoes').scrollIntoView(); }"
      });
      await wait(1200);
      await saveScreenshot('photo-bento-shoes-belts.png');

      // 2. Scrolled to Craftsmanship Stages via Lenis
      await sendCommand('Runtime.evaluate', {
        expression: "if (window.lenis) { window.lenis.scrollTo(document.querySelector('.craft-step--1'), { offset: -80, immediate: true }); } else { document.querySelector('.craft-step--1').scrollIntoView(); }"
      });
      await wait(1200);
      await saveScreenshot('photo-craft-steps-visible.png');

      ws.close();
      chromeProc.kill();
      process.exit(0);
    } catch (e) {
      console.error(e);
      ws.close();
      chromeProc.kill();
      process.exit(1);
    }
  };
}

run();
