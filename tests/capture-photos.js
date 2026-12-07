const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9226;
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
  console.log('Launching Chrome for photography captures...');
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

      console.log('Waiting for preloader and fonts to finish...');
      await wait(4500);

      // --- 1. Desktop 1440px Hero ---
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 900,
        deviceScaleFactor: 2,
        mobile: false
      });
      await sendCommand('Runtime.evaluate', { expression: "window.scrollTo(0, 0);" });
      await wait(1000);
      await saveScreenshot('photo-hero-desktop.png');

      // --- 2. Desktop 1440px About Section ---
      await sendCommand('Runtime.evaluate', {
        expression: "document.getElementById('about').scrollIntoView({ behavior: 'instant' });"
      });
      await wait(1200);
      await saveScreenshot('photo-about-desktop.png');

      // --- 3. Desktop 1440px Collections Bento (Full 5-Panel Showcase) ---
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 1900,
        deviceScaleFactor: 2,
        mobile: false
      });
      await sendCommand('Runtime.evaluate', {
        expression: "document.getElementById('collections').scrollIntoView({ behavior: 'instant' });"
      });
      await wait(1500);
      await saveScreenshot('photo-collections-desktop.png');

      // Reset height to 900 for subsequent captures
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 900,
        deviceScaleFactor: 2,
        mobile: false
      });

      // --- 4. Desktop 1440px Craftsmanship Image Band ---
      await sendCommand('Runtime.evaluate', {
        expression: "document.getElementById('craftImageBand').scrollIntoView({ behavior: 'instant', block: 'center' });"
      });
      await wait(1200);
      await saveScreenshot('photo-craft-band-desktop.png');

      // --- 5. Desktop 1440px Custom Orders Section ---
      await sendCommand('Runtime.evaluate', {
        expression: "document.getElementById('custom').scrollIntoView({ behavior: 'instant' });"
      });
      await wait(1200);
      await saveScreenshot('photo-custom-desktop.png');

      // --- 6. Desktop 1440px Collection Modal with Real Product Cards ---
      await sendCommand('Runtime.evaluate', {
        expression: "openCollectionModal('handbags');"
      });
      await wait(1000);
      await saveScreenshot('photo-modal-handbags.png');

      // Shoes modal with new loafers, oxfords, chelsea boots
      await sendCommand('Runtime.evaluate', {
        expression: "openCollectionModal('shoes');"
      });
      await wait(1000);
      await saveScreenshot('photo-modal-shoes.png');

      // Belts modal with coiled artisan belts
      await sendCommand('Runtime.evaluate', {
        expression: "openCollectionModal('belts');"
      });
      await wait(1000);
      await saveScreenshot('photo-modal-belts.png');

      // Close modal
      await sendCommand('Runtime.evaluate', {
        expression: "closeCollectionModal();"
      });
      await wait(500);

      // --- Craftsmanship Timeline with Real Stage 01 and Stage 02 Photos ---
      await sendCommand('Runtime.evaluate', {
        expression: "document.getElementById('craftsmanship').scrollIntoView({ behavior: 'instant' });"
      });
      await wait(1200);
      await saveScreenshot('photo-craft-timeline.png');

      // --- 7. Tablet 768px Collections Bento ---
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 768,
        height: 1024,
        deviceScaleFactor: 2,
        mobile: true
      });
      await sendCommand('Runtime.evaluate', {
        expression: "document.getElementById('collections').scrollIntoView({ behavior: 'instant' });"
      });
      await wait(1000);
      await saveScreenshot('photo-collections-tablet.png');

      // --- 8. Mobile 360px Collections Bento ---
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 360,
        height: 800,
        deviceScaleFactor: 2,
        mobile: true
      });
      await sendCommand('Runtime.evaluate', {
        expression: "document.getElementById('collections').scrollIntoView({ behavior: 'instant' });"
      });
      await wait(1000);
      await saveScreenshot('photo-collections-mobile.png');

      // --- 9. Mobile 360px Hero ---
      await sendCommand('Runtime.evaluate', {
        expression: "if (window.lenis) { window.lenis.scrollTo(0, { immediate: true }); } else { window.scrollTo(0, 0); }"
      });
      await wait(1200);
      await saveScreenshot('photo-hero-mobile.png');

      console.log('\n✓ All photography verification screenshots captured successfully!');
      ws.close();
      chromeProc.kill();
      process.exit(0);

    } catch (err) {
      console.error('Error during capture:', err);
      ws.close();
      chromeProc.kill();
      process.exit(1);
    }
  };
}

run();
