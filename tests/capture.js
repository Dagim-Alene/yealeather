const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9222;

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
  console.log('Launching headless Chrome for CDP capture...');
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

  if (!wsUrl) {
    console.error('Could not connect to Chrome debugging endpoint');
    chromeProc.kill();
    process.exit(1);
  }

  console.log('Connected to CDP endpoint:', wsUrl);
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
      if (msg.error) {
        reject(msg.error);
      } else {
        resolve(msg.result);
      }
    }
  };

  ws.onopen = async () => {
    try {
      console.log('Enabling Page & Runtime...');
      await sendCommand('Page.enable');
      await sendCommand('Runtime.enable');

      // Set desktop viewport
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 900,
        deviceScaleFactor: 2,
        mobile: false
      });

      console.log('Waiting 4.5s for complete preloader and hero entrance...');
      await wait(4500);

      // Desktop Screenshot
      console.log('Capturing Desktop Hero screenshot...');
      const desktopRes = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'hero-desktop.png'), Buffer.from(desktopRes.data, 'base64'));
      console.log('Saved hero-desktop.png');

      // Mobile Viewport (iPhone 14 / modern standard 390x844)
      console.log('Switching to mobile viewport (390x844)...');
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 390,
        height: 844,
        deviceScaleFactor: 2,
        mobile: true
      });
      await wait(1000);

      const mobileRes = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'hero-mobile.png'), Buffer.from(mobileRes.data, 'base64'));
      console.log('Saved hero-mobile.png');

      // Click Hamburger Menu to test mobile overlay
      console.log('Opening mobile navigation menu...');
      await sendCommand('Runtime.evaluate', {
        expression: `document.getElementById('menuToggle').click()`
      });
      await wait(800);

      const menuRes = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'hero-mobile-menu.png'), Buffer.from(menuRes.data, 'base64'));
      console.log('Saved hero-mobile-menu.png');

      console.log('All captures successful!');
    } catch (err) {
      console.error('Error during capture:', err);
    } finally {
      ws.close();
      chromeProc.kill();
      process.exit(0);
    }
  };
}

run();
