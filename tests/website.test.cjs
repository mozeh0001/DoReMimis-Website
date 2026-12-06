const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const source = fs.readFileSync(path.join(root, 'script.js'), 'utf8');

async function page(authenticated) {
  const elements = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([, id]) => [id, {
    hidden: false, style: {}, value: '', files: [], handlers: {},
    addEventListener(event, handler) { this.handlers[event] = handler; },
    appendChild() {},
  }]));
  const calls = [];
  const context = {
    document: { getElementById: id => elements[id] || null, createElement: () => ({ addEventListener() {} }) },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    console, URL, Blob, FormData,
    setTimeout: fn => { fn(); },
    fetch: async (url, options) => {
      calls.push({url, options});
      const data = url.endsWith('/api/me') ? { authenticated, login: 'test-player' }
        : url.endsWith('/api/upload') ? { uploadId: 'a'.repeat(64), filename: 'song.wav' }
        : url.includes('/api/status') ? { status: 'completed', runId: 1 } : {};
      return { ok: true, json: async () => data };
    },
  };
  vm.runInNewContext(source, context);
  await new Promise(resolve => setImmediate(resolve));
  return { elements, calls };
}

test('guest sees a working sign-in link without missing-element errors', async () => {
  const { elements } = await page(false);
  assert.equal(elements.loggedOut.hidden, false);
  assert.equal(elements.loggedIn.hidden, true);
  assert.match(elements.status.textContent, /Please sign in/);
  assert.match(html, /workers\.dev\/auth\/login/);
});

test('signed-in player generates a single-lane chart through the existing API', async () => {
  const { elements, calls } = await page(true);
  assert.equal(elements.loggedIn.hidden, false);
  assert.equal(elements.githubUsername.textContent, 'test-player');
  elements.audio.files = [new Blob(['audio'], { type: 'audio/wav' })];
  elements.bpm.value = '120';
  elements.offset.value = '500';
  await elements.beatmapForm.handlers.submit({ preventDefault() {} });
  const generation = calls.find(c => c.url.endsWith('/api/generate'));
  assert.deepEqual(JSON.parse(generation.options.body), { uploadId: 'a'.repeat(64), bpm: 120, offset: 500 });
  assert.equal(elements.results.hidden, false);
  assert.equal(elements.csvDownload.hidden, false);
  assert.equal(elements.generateBtn.disabled, false);
  assert.match(html, /single-lane/);
});
