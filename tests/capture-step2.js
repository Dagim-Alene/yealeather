const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9223;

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
  console.log('Launching Chrome for Step 2 captures...');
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

      // 1. Desktop Viewport (1440x900)
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 900,
        deviceScaleFactor: 2,
        mobile: false
      });

      console.log('Waiting for preloader to complete...');
      await wait(3000);

      // Scroll to #about and capture
      console.log('Scrolling to About section...');
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('#about', { immediate: true, offset: 0 });
          } else {
            document.getElementById('about').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1200);

      console.log('Capturing About section (Desktop 1440px)...');
      let res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step2-about-desktop.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step2-about-desktop.png');

      // Scroll to #vision and capture
      console.log('Scrolling to Vision & Mission section...');
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('#vision', { immediate: true, offset: -70 });
          } else {
            document.getElementById('vision').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1200);

      console.log('Capturing Vision & Mission section (Desktop 1440px)...');
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step2-vision-desktop.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step2-vision-desktop.png');

      // Scroll to #values (including pull-quote) and capture
      console.log('Scrolling to Pull-Quote & Values section...');
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('#values', { immediate: true, offset: -70 });
          } else {
            document.getElementById('values').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1200);

      console.log('Capturing Values section (Desktop 1440px)...');
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step2-values-desktop.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step2-values-desktop.png');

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
            window.lenis.scrollTo('#about', { immediate: true, offset: -50 });
          } else {
            document.getElementById('about').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1000);
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step2-about-tablet.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step2-about-tablet.png');

      // 3. Mobile Viewport (360x780)
      console.log('Switching to mobile viewport (360x780)...');
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 360,
        height: 780,
        deviceScaleFactor: 2,
        mobile: true
      });

      // Mobile About
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('#about', { immediate: true, offset: -50 });
          } else {
            document.getElementById('about').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1000);
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step2-about-mobile.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step2-about-mobile.png');

      // Mobile Vision & Mission
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('#vision', { immediate: true, offset: -50 });
          } else {
            document.getElementById('vision').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1000);
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step2-vision-mobile.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step2-vision-mobile.png');

      // Mobile Values
      await sendCommand('Runtime.evaluate', {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo('#values', { immediate: true, offset: -50 });
          } else {
            document.getElementById('values').scrollIntoView();
          }
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        `
      });
      await wait(1000);
      res = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'step2-values-mobile.png'), Buffer.from(res.data, 'base64'));
      console.log('Saved step2-values-mobile.png');

      console.log('All Step 2 captures finished successfully!');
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
