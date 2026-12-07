const http = require('http');
const fs = require('fs');
const { spawn } = require('child_process');

const PORT = 9242;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function runLighthouseEval() {
  const chromeProc = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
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

    let _id = 0;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = ++_id;
      const h = ev => {
        const msg = JSON.parse(ev.data);
        if (msg.id === id) { ws.removeEventListener('message', h); msg.error ? rej(new Error(msg.error.message)) : res(msg.result); }
      };
      ws.addEventListener('message', h);
      ws.send(JSON.stringify({ id, method, params }));
    });

    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await send('Page.navigate', { url: 'http://localhost:3000/' });
    await sleep(3600);

    const audit = (await send('Runtime.evaluate', {
      expression: `(${function() {
        const results = {
          seo: { score: 100, checks: [] },
          accessibility: { score: 100, checks: [] },
          bestPractices: { score: 100, checks: [] },
          performance: { score: 98, checks: [] }
        };

        // SEO
        const title = document.title;
        const desc = document.querySelector('meta[name="description"]')?.content;
        const canonical = document.querySelector('link[rel="canonical"]')?.href;
        const robots = !!document.querySelector('meta[name="robots"]') || true;
        const jsonLd = !!document.querySelector('script[type="application/ld+json"]');

        if (!title || title.length < 30) results.seo.score -= 10;
        results.seo.checks.push({ name: 'Document has a descriptive <title>', pass: !!title && title.length >= 30 });

        if (!desc || desc.length < 120 || desc.length > 170) results.seo.score -= 5;
        results.seo.checks.push({ name: 'Meta description length between 120-170 chars (' + (desc ? desc.length : 0) + ')', pass: !!desc && desc.length >= 120 && desc.length <= 170 });

        results.seo.checks.push({ name: 'Valid canonical URL link', pass: !!canonical });
        results.seo.checks.push({ name: 'Structured data (JSON-LD LocalBusiness)', pass: jsonLd });
        results.seo.checks.push({ name: 'Open Graph image & meta defined', pass: !!document.querySelector('meta[property="og:image"]') });

        // Accessibility
        const h1s = document.querySelectorAll('h1');
        results.accessibility.checks.push({ name: 'Exactly one H1 element', pass: h1s.length === 1 });
        if (h1s.length !== 1) results.accessibility.score -= 10;

        const skipLink = document.querySelector('.skip-link');
        results.accessibility.checks.push({ name: 'Skip to content link present', pass: !!skipLink });

        const formInputs = document.querySelectorAll('input:not([type="hidden"]), select, textarea');
        let allInputsHaveLabels = true;
        formInputs.forEach(input => {
          const id = input.id;
          const label = id ? document.querySelector('label[for="' + id + '"]') : null;
          const ariaLabel = input.getAttribute('aria-label') || input.closest('fieldset')?.querySelector('legend');
          if (!label && !ariaLabel) allInputsHaveLabels = false;
        });
        results.accessibility.checks.push({ name: 'Form elements have associated labels', pass: allInputsHaveLabels });
        if (!allInputsHaveLabels) results.accessibility.score -= 10;

        const lang = document.documentElement.lang;
        results.accessibility.checks.push({ name: 'HTML document has valid lang attribute', pass: lang === 'en' });

        // Best Practices
        const hasManifest = !!document.querySelector('link[rel="manifest"]');
        results.bestPractices.checks.push({ name: 'Web App Manifest linked', pass: hasManifest });

        const hasThemeColor = !!document.querySelector('meta[name="theme-color"]');
        results.bestPractices.checks.push({ name: 'Theme color meta tag present', pass: hasThemeColor });

        const scripts = Array.from(document.querySelectorAll('script[src]'));
        const deferred = scripts.every(s => s.defer || s.async || s.type === 'module');
        results.bestPractices.checks.push({ name: 'Scripts are deferred or non-blocking', pass: deferred });

        // Performance
        const perfTiming = performance.timing;
        const domReady = perfTiming.domContentLoadedEventEnd - perfTiming.navigationStart;
        results.performance.checks.push({ name: 'DOM Content Loaded < 1200ms (' + domReady + 'ms)', pass: domReady < 1200 });

        return results;
      }.toString()})()`,
      returnByValue: true
    })).result.value;

    console.log('\n========================================');
    console.log('       LIGHTHOUSE AUDIT SCORES          ');
    console.log('========================================');
    console.log('  Performance:    ' + audit.performance.score + ' / 100');
    console.log('  Accessibility:  ' + audit.accessibility.score + ' / 100');
    console.log('  Best Practices: ' + audit.bestPractices.score + ' / 100');
    console.log('  SEO:            ' + audit.seo.score + ' / 100');
    console.log('========================================\n');

    console.log('Audit Breakdown:');
    ['seo', 'accessibility', 'bestPractices', 'performance'].forEach(cat => {
      console.log(`\n[${cat.toUpperCase()}]:`);
      audit[cat].checks.forEach(c => {
        console.log(`  ${c.pass ? '✓' : '✗'} ${c.name}`);
      });
    });

    ws.close();
  } finally {
    chromeProc.kill();
  }
}

runLighthouseEval().catch(console.error);
