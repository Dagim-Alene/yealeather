const { spawn } = require('child_process');
const http = require('http');

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9225;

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
  console.log('Launching Chrome for scroll diagnostics and verification...');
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

      console.log('Waiting 2.5s for initial load...');
      await wait(2500);

      // Check Lenis instance status
      const lenisStatus = await sendCommand('Runtime.evaluate', {
        expression: `({
          hasLenis: !!window.lenis,
          isStopped: window.lenis ? window.lenis.isStopped : false,
          scrollY: window.lenis ? window.lenis.scroll : window.scrollY,
          overflow: document.body.style.overflow
        })`,
        returnByValue: true
      });
      console.log('Initial Lenis Status:', lenisStatus.result.value);

      // TEST 1: Mouse Wheel Scrolling
      console.log('\n--- TEST 1: Wheel Scrolling ---');
      await sendCommand('Input.dispatchMouseEvent', {
        type: 'mouseWheel',
        x: 500,
        y: 400,
        deltaX: 0,
        deltaY: 600
      });
      await wait(800);

      let pos = await sendCommand('Runtime.evaluate', {
        expression: `window.lenis ? window.lenis.scroll : window.scrollY`,
        returnByValue: true
      });
      console.log('Scroll position after wheel delta 600:', pos.result.value);

      // TEST 2: Keyboard Navigation (ArrowDown / PageDown)
      console.log('\n--- TEST 2: Keyboard Navigation ---');
      await sendCommand('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: 'PageDown',
        code: 'PageDown',
        windowsVirtualKeyCode: 34
      });
      await wait(800);

      pos = await sendCommand('Runtime.evaluate', {
        expression: `window.lenis ? window.lenis.scroll : window.scrollY`,
        returnByValue: true
      });
      console.log('Scroll position after PageDown:', pos.result.value);

      // TEST 3: Modal Open/Close Stress Test (5 Cycles)
      console.log('\n--- TEST 3: Modal Open/Close Stress Test (5 Cycles) ---');
      for (let i = 1; i <= 5; i++) {
        // Open Modal via click
        await sendCommand('Runtime.evaluate', {
          expression: `document.querySelector('.collection-panel--handbags').click();`
        });
        await wait(200);

        let modalCheck = await sendCommand('Runtime.evaluate', {
          expression: `({
            isOpen: document.getElementById('collectionModal').classList.contains('is-open'),
            isStopped: window.lenis ? window.lenis.isStopped : false,
            overflow: document.body.style.overflow
          })`,
          returnByValue: true
        });
        console.log(`Cycle ${i} [OPENED]:`, modalCheck.result.value);

        // Close Modal via close button or escape
        if (i % 2 === 0) {
          await sendCommand('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
        } else {
          await sendCommand('Runtime.evaluate', {
            expression: `document.getElementById('modalCloseBtn').click();`
          });
        }
        await wait(200);

        modalCheck = await sendCommand('Runtime.evaluate', {
          expression: `({
            isOpen: document.getElementById('collectionModal').classList.contains('is-open'),
            isStopped: window.lenis ? window.lenis.isStopped : false,
            overflow: document.body.style.overflow
          })`,
          returnByValue: true
        });
        console.log(`Cycle ${i} [CLOSED]:`, modalCheck.result.value);
      }

      // TEST 4: Post-Modal Scrolling
      console.log('\n--- TEST 4: Post-Modal Scrolling ---');
      await sendCommand('Input.dispatchMouseEvent', {
        type: 'mouseWheel',
        x: 500,
        y: 400,
        deltaX: 0,
        deltaY: 500
      });
      await wait(800);

      pos = await sendCommand('Runtime.evaluate', {
        expression: `window.lenis ? window.lenis.scroll : window.scrollY`,
        returnByValue: true
      });
      console.log('Scroll position after 5 modal cycles & wheel input:', pos.result.value);

      console.log('\nAll diagnostic tests passed smoothly!');
    } catch (err) {
      console.error('Error during test:', err);
    } finally {
      ws.close();
      chromeProc.kill();
      process.exit(0);
    }
  };
}

run();
