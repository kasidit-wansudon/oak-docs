// Runs the real page in jsdom with a pretended Google Drive.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const FILES = { 'plan.md': '# Plan\n\n[site](https://example.com)', 'แผน.md': '# แผนไทย', 'list.md': '- [x] pack bag\n\n```\ncode\n```' };
const wait = () => new Promise(done => setTimeout(done, 20));

async function visit(hash = '', { drive = () => true, storage } = {}) {
  const html = read('index.html').replace(/<script src="([^"]+)"><\/script>/g, (_, src) => {
    assert.doesNotMatch(src, /^https?:/, 'the reader must not depend on another server');
    return `<script>${read(src)}</script>`;
  });
  const dom = new JSDOM(html, {
    url: `https://docs.test/${hash}`, runScripts: 'dangerously', virtualConsole: new VirtualConsole(),
    beforeParse(window) {
      window.matchMedia = () => ({ matches: false });
      window.Element.prototype.scrollIntoView = () => {};
      if (storage) window.localStorage.setItem('theme', storage);
      window.fetch = async url => {
        if (!drive(url)) throw new TypeError('Failed to fetch');
        const files = Object.keys(FILES).map((name, i) => ({ id: `f${i}`, name }));
        const file = files.find(f => url.includes(`/${f.id}?`));
        return { ok: true, json: async () => ({ files }), text: async () => FILES[file.name] };
      };
    },
  });
  await wait();
  const { window } = dom, $ = q => window.document.querySelector(q);
  return { window, $, go: async h => { window.location.hash = h; await wait(); }, text: () => $('#markdownBody').textContent.trim() };
}

test('opens the document of the address, also with a Thai name', async () => {
  const page = await visit('#' + encodeURIComponent('แผน'));
  assert.equal(page.text(), 'แผนไทย');
  assert.equal(page.window.document.title, 'แผน — Oak Docs');
  assert.equal(page.$('[aria-current]').textContent, 'แผน');
});

test('back at the start page the document is gone', async () => {
  const page = await visit();
  const start = page.text();
  await page.go('plan');
  assert.match(page.text(), /^Plan/);
  await page.go('');
  assert.equal(page.text(), start);
  assert.equal(page.$('[aria-current]'), null);
});

test('says so when the document does not exist', async () => {
  assert.match((await visit('#gone')).text(), /ไม่พบเอกสารนี้/);
});

test('list and document can be tried again after the network failed', async () => {
  let online = false;
  const page = await visit('#plan', { drive: () => online });
  online = true;
  assert.match(page.text(), /ไม่สามารถโหลดรายการเอกสารได้/);
  page.$('.retry').click();
  await wait();
  assert.match(page.text(), /^Plan/);
  online = false;
  await page.go('แผน');
  assert.match(page.text(), /ไม่สามารถโหลดเอกสารได้/);
  online = true;
  page.$('.retry').click();
  await wait();
  assert.equal(page.text(), 'แผนไทย');
});

test('names task boxes and lets the keyboard reach wide code', async () => {
  const page = await visit('#list');
  assert.equal(page.$('input').getAttribute('aria-label'), 'pack bag');
  assert.equal(page.$('pre').tabIndex, 0);
});

test('remembers the chosen theme', async () => {
  const page = await visit('', { storage: 'dark' });
  assert.equal(page.window.document.documentElement.dataset.theme, 'dark');
  page.$('[data-theme-toggle]').click();
  assert.equal(page.window.localStorage.getItem('theme'), 'light');
});

test('Escape closes the menu on the phone', async () => {
  const page = await visit();
  page.$('#menuToggle').click();
  assert.equal(page.$('#menuToggle').getAttribute('aria-expanded'), 'true');
  page.window.document.dispatchEvent(new page.window.KeyboardEvent('keydown', { key: 'Escape' }));
  assert.equal(page.$('#sidebar').classList.contains('open'), false);
});
