const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9224;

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
  console.log('Launching Chrome for Step 3 captures...');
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
      await sendCommand('Page.enable');
      await sendCommand('Runtime.enable');

      // 1. Desktop Viewport (1440x1350 to capture the full bento showcase)
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 1350,
        deviceScaleFactor: 2,
        mobile: false
      });

      console.log('Waiting for preloader to complete...');
      await wait(4500);

      // Force preloader hidden if not already
      await sendCommand('Runtime.evaluate', {
        expression: `
          const p = document.getElementById('preloader');
          if (p) p.style.display = 'none';
        `
      });

      // Scroll to #collections
      console.log('Scrolling to Collections section...');
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('#collections', { immediate: true, offset: -70 });
          } else {
            document.getElementById('collections').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1400);

      // 1A. Capture Collections Bento Grid (Desktop 1440px)
      console.log('Capturing Collections Bento Grid (Desktop 1440px)...');
      let res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step3-collections-grid.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step3-collections-grid.png');

      // 1A-bottom. Scroll down slightly inside collections to show the Custom panel
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('.collection-panel--custom', { immediate: true, offset: -200 });
          } else {
            document.querySelector('.collection-panel--custom').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1000);
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step3-collections-custom-panel.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step3-collections-custom-panel.png');

      // Scroll back up to #collections for hover test
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('#collections', { immediate: true, offset: -70 });
          } else {
            document.getElementById('collections').scrollIntoView();
          }
        `
      });
      await wait(800);

      // 1B. Hover State on Panel 1 (Ladies' Handbags)
      console.log('Simulating hover on Panel 1 and custom cursor...');
      await sendCommand('Runtime.evaluate', {
        expression: `
          const panel = document.querySelector('.collection-panel--handbags');
          if (panel) {
            panel.classList.add('is-hovered-sim');
            const rect = panel.getBoundingClientRect();
            const cursor = document.getElementById('customCursor');
            if (cursor) {
              cursor.style.left = (rect.left + rect.width / 2) + 'px';
              cursor.style.top = (rect.bottom - 120) + 'px';
              cursor.classList.add('is-active');
            }
          }
        `
      });
      // Add a CSS rule for the simulation so the hover styles trigger in headless
      await sendCommand('Runtime.evaluate', {
        expression: `
          const style = document.createElement('style');
          style.innerHTML = \`
            .collection-panel.is-hovered-sim .collection-panel__frame { opacity: 1 !important; }
            .collection-panel.is-hovered-sim .collection-panel__bg { transform: scale(1.06) !important; }
            .collection-panel.is-hovered-sim .collection-panel__title { transform: translateY(-8px) !important; }
            .collection-panel.is-hovered-sim .collection-panel__explore { opacity: 1 !important; transform: translateY(0) !important; }
          \`;
          document.head.appendChild(style);
        `
      });
      await wait(600);

      console.log('Capturing Panel Hover State with Custom Cursor...');
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step3-collections-hover.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step3-collections-hover.png');

      // 1C. Open Collection Detail Modal (Standard 1440x960 viewport)
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 960,
        deviceScaleFactor: 2,
        mobile: false
      });
      await wait(400);

      console.log('Opening Collection Detail Modal...');
      await sendCommand('Runtime.evaluate', {
        expression: `
          document.querySelector('.collection-panel--handbags').click();
        `
      });
      await wait(800);

      console.log('Capturing Collection Detail Modal (Desktop)...');
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step3-collections-modal.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step3-collections-modal.png');

      // Close modal
      await sendCommand('Runtime.evaluate', {
        expression: `
          document.getElementById('modalCloseBtn').click();
        `
      });
      await wait(500);

      // 2. Tablet Viewport (768x1024)
      console.log('Switching to tablet viewport (768x1024)...');
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 768,
        height: 1024,
        deviceScaleFactor: 2,
        mobile: true
      });
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('#collections', { immediate: true, offset: -60 });
          } else {
            document.getElementById('collections').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1000);
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step3-collections-tablet.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step3-collections-tablet.png');

      // 3. Mobile Viewport (360x780)
      console.log('Switching to mobile viewport (360x780)...');
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 360,
        height: 780,
        deviceScaleFactor: 2,
        mobile: true
      });
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('#collections', { immediate: true, offset: -50 });
          } else {
            document.getElementById('collections').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1000);
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step3-collections-mobile.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step3-collections-mobile.png');

      console.log('All Step 3 captures finished successfully!');
    } catch (err) {
      console.error('Capture error:', err);
    } finally {
      ws.close();
      chromeProc.kill();
      process.exit(0);
    }
  };
}

run();
