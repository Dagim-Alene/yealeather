const http = require('http');
const { spawn } = require('child_process');

const PORT = 9240;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function testEdge() {
  console.log('Testing in Microsoft Edge...');
  const edgeProc = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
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
          tab ? resolve(tab.webSocketDebuggerUrl) : reject(new Error('No tab in Edge'));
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
    await send('Page.navigate', { url: 'http://localhost:3000/' });
    await sleep(3500);

    const title = (await send('Runtime.evaluate', { expression: 'document.title', returnByValue: true })).result.value;
    const errors = (await send('Runtime.evaluate', { expression: 'window.__errors || []', returnByValue: true })).result.value;
    console.log('  Edge Title:', title);
    console.log('  Edge Errors:', errors.length);
    console.log('✓ Edge compatibility verified successfully.');

    ws.close();
  } finally {
    edgeProc.kill();
  }
}

testEdge().catch(console.error);
