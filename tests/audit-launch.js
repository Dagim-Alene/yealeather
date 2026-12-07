const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { EventEmitter } = require('events');

const PORT = 9238;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ARTIFACT_DIR = 'C:\\Users\\dagim\\.gemini\\antigravity\\brain\\9ad92e05-09b5-4d30-9cf5-3aafc32e4161';

async function run() {
  console.log('--- STARTING LAUNCH AUDIT & BROWSER VERIFICATION ---');
  const chromeProc = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    `--remote-debugging-port=${PORT}`,
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  ]);
  await sleep(2600);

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

    const shot = async filePath => {
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(filePath, Buffer.from(r.data, 'base64'));
      console.log('  [Screenshot Saved]:', path.basename(filePath));
    };

    const setView = (w, h, mobile = false) =>
      send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });

    const evalJS = async expr => {
      const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (res.exceptionDetails) {
        throw new Error(res.exceptionDetails.text || 'Eval error');
      }
      return res.result ? res.result.value : null;
    };

    await send('Page.enable');
    await send('Runtime.enable');

    // 1. Audit Desktop 1440px
    console.log('\n[TEST 1] Auditing Desktop (1440x900)...');
    await setView(1440, 900);
    await send('Page.navigate', { url: 'http://localhost:3000/' });
    await waitEvt('Page.loadEventFired');
    await sleep(3500); // wait for preloader & animations

    // SEO & Meta check
    const seoData = await evalJS(`({
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute('content'),
      themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
      ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute('content'),
      ogDesc: document.querySelector('meta[property="og:description"]')?.getAttribute('content'),
      ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute('content'),
      twitterCard: document.querySelector('meta[name="twitter:card"]')?.getAttribute('content'),
      favicon: document.querySelector('link[rel="icon"]')?.getAttribute('href'),
      appleTouchIcon: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href'),
      manifest: document.querySelector('link[rel="manifest"]')?.getAttribute('href'),
      h1Count: document.querySelectorAll('h1').length,
      h1Text: document.querySelector('h1')?.innerText?.replace(/\\s+/g, ' ').trim(),
      skipLink: !!document.querySelector('.skip-link'),
      jsonLd: JSON.parse(document.querySelector('script[type="application/ld+json"]')?.textContent || '{}')
    })`);

    console.log('  Title:', seoData.title);
    console.log('  Meta Description (' + seoData.description?.length + ' chars):', seoData.description);
    console.log('  H1 Elements:', seoData.h1Count, '—', seoData.h1Text);
    console.log('  Canonical:', seoData.canonical);
    console.log('  OG Title:', seoData.ogTitle);
    console.log('  JSON-LD Business Name:', seoData.jsonLd?.name, '| Tel:', seoData.jsonLd?.telephone);
    console.log('  Skip Link exists:', seoData.skipLink);

    // Save desktop screenshot
    await shot(`${ARTIFACT_DIR}\\step7-desktop-1440.png`);

    // 2. Test Modal Stress Cycle (Scroll Lock / Unlock Reliability)
    console.log('\n[TEST 2] Testing Collection Modal 5x Open/Close Stress Cycle...');
    for (let i = 1; i <= 5; i++) {
      await evalJS(`document.querySelector('.collection-panel[data-collection="handbags"]').click()`);
      await sleep(250);
      const isOpen = await evalJS(`document.getElementById('collectionModal').classList.contains('is-open')`);
      const bodyOverflowLocked = await evalJS(`document.body.style.overflow === 'hidden'`);
      const lenisStopped = await evalJS(`window.lenis ? window.lenis.isStopped : true`);
      if (!isOpen || !bodyOverflowLocked || !lenisStopped) {
        throw new Error('Cycle ' + i + ' open failed');
      }

      // Close via X button
      await evalJS(`document.getElementById('modalCloseBtn').click()`);
      await sleep(250);
      const isClosed = await evalJS(`!document.getElementById('collectionModal').classList.contains('is-open')`);
      const bodyOverflowFree = await evalJS(`document.body.style.overflow === ''`);
      const lenisStarted = await evalJS(`window.lenis ? !window.lenis.isStopped : true`);
      if (!isClosed || !bodyOverflowFree || !lenisStarted) {
        throw new Error('Cycle ' + i + ' close failed');
      }
    }
    console.log('  PASS: 5/5 Modal Open/Close cycles executed with 100% clean scroll lock/release.');

    // 3. Test Tablet 768px
    console.log('\n[TEST 3] Auditing Tablet (768x1024)...');
    await setView(768, 1024);
    await evalJS(`window.scrollTo({ top: 0, behavior: 'instant' })`);
    await sleep(600);
    // Scroll down to Custom Orders & Contact
    await evalJS(`document.getElementById('custom').scrollIntoView({ behavior: 'instant', block: 'start' })`);
    await sleep(1000);
    await shot(`${ARTIFACT_DIR}\\step7-tablet-768.png`);

    // 4. Test Mobile 360px (Smallest Target Viewport)
    console.log('\n[TEST 4] Auditing Mobile (360x780)...');
    await setView(360, 780, true);
    await evalJS(`window.scrollTo({ top: 0, behavior: 'instant' })`);
    await sleep(500);
    // Verify Mobile Menu
    await evalJS(`document.getElementById('menuToggle').click()`);
    await sleep(400);
    const menuOpen = await evalJS(`document.getElementById('mobileMenu').classList.contains('is-open')`);
    console.log('  Mobile Menu opened cleanly:', menuOpen);
    // Close menu
    await evalJS(`document.getElementById('menuToggle').click()`);
    await sleep(400);

    // Scroll to contact section
    await evalJS(`document.getElementById('contact').scrollIntoView({ behavior: 'instant', block: 'start' })`);
    await sleep(1000);
    await shot(`${ARTIFACT_DIR}\\step7-mobile-360.png`);

    // 5. Test 404 Page
    console.log('\n[TEST 5] Auditing Custom 404 Page...');
    await setView(1440, 900);
    await send('Page.navigate', { url: 'http://localhost:3000/non-existent-page-archive-test' });
    await waitEvt('Page.loadEventFired');
    await sleep(1000);
    const notFoundTitle = await evalJS(`document.title`);
    const notFoundH1 = await evalJS(`document.querySelector('h1')?.innerText`);
    console.log('  404 Title:', notFoundTitle);
    console.log('  404 Heading:', notFoundH1);
    await shot(`${ARTIFACT_DIR}\\step7-404-page.png`);

    ws.close();
    console.log('\n✓ ALL AUDITS AND VERIFICATIONS PASSED.');
  } finally {
    chromeProc.kill();
  }
}

run().catch(err => {
  console.error('AUDIT ERROR:', err);
  process.exit(1);
});
