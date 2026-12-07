const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9226;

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
  console.log('Launching Chrome for Step 4 Craftsmanship captures...');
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

      // Desktop Viewport (1440x900)
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 900,
        deviceScaleFactor: 2,
        mobile: false
      });

      console.log('Waiting 3.5s for page init...');
      await wait(3500);

      // Force preloader hidden if still up
      await sendCommand('Runtime.evaluate', {
        expression: `
          const p = document.getElementById('preloader');
          if (p) p.style.display = 'none';
          document.body.style.overflow = '';
          if (window.lenis) { window.lenis.start(); window.lenis.resize(); }
        `
      });

      // 1. Capture Craftsmanship Intro Block
      console.log('Scrolling to Craftsmanship section...');
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('#craftsmanship', { immediate: true, offset: -70 });
          } else {
            document.getElementById('craftsmanship').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1200);

      console.log('Capturing Craftsmanship Intro (Desktop 1440px)...');
      let res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step4-craft-intro.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step4-craft-intro.png');

      // 2. Capture Timeline Mid-Scroll
      console.log('Scrolling into Pinned Timeline mid-scroll...');
      await sendCommand('Runtime.evaluate', {
        expression: `
          // Compute absolute document offset of the pinned timeline
          const pin = document.getElementById('craftTimelinePin');
          const rect = pin.getBoundingClientRect();
          const pinDocTop = rect.top + (window.lenis ? window.lenis.scroll : window.scrollY);
          // Scroll 1200px into the pinned section
          const targetY = pinDocTop + 1200;
          if (window.lenis) {
            window.lenis.scrollTo(targetY, { immediate: true });
          } else {
            window.scrollTo(0, targetY);
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1400);

      console.log('Capturing Timeline Mid-Scroll (Desktop 1440px)...');
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step4-craft-timeline-mid.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step4-craft-timeline-mid.png');

      // 3. Capture Material Strip & Image Band
      console.log('Scrolling to Material Strip & Image Band...');
      await sendCommand('Runtime.evaluate', {
        expression: `
          const el = document.querySelector('.material-strip');
          if (window.lenis) {
            window.lenis.scrollTo(el, { immediate: true, offset: -70 });
          } else {
            el.scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1200);

      console.log('Capturing Material Strip (Desktop 1440px)...');
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step4-material-strip.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step4-material-strip.png');

      // 4. Capture Mobile Layout (360x780)
      console.log('Switching to mobile viewport (360x780)...');
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 360,
        height: 780,
        deviceScaleFactor: 2,
        mobile: true
      });

      // Mobile Craft Timeline
      await sendCommand('Runtime.evaluate', {
        expression: `
          const el = document.getElementById('craftTimelinePin');
          if (window.lenis) {
            window.lenis.scrollTo(el, { immediate: true, offset: -50 });
          } else {
            el.scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1000);

      console.log('Capturing Mobile Craft Timeline Stack (360px)...');
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step4-craft-mobile.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step4-craft-mobile.png');

      // 5. Verify smooth scrolling post-craftsmanship into Collections
      console.log('Testing post-pinned scroll continuity into Collections...');
      const postPinCheck = await sendCommand('Runtime.evaluate', {
        expression: `
          const coll = document.getElementById('collections');
          if (window.lenis) {
            window.lenis.scrollTo(coll, { immediate: true, offset: -70 });
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
          ({
            currentScroll: window.lenis ? window.lenis.scroll : window.scrollY,
            collectionsTop: coll.offsetTop,
            isStopped: window.lenis ? window.lenis.isStopped : false
          })
        `,
        returnByValue: true
      });
      console.log('Post-pin Scroll Check:', postPinCheck.result.value);

      console.log('All Step 4 captures finished successfully!');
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
