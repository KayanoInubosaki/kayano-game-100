import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { build } from './build-site.mjs';

const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'kayano-ga4-'));
await build({out: tmp});
let count = 0;
for (const name of await fs.readdir(tmp, {recursive:true})) {
  if (!name.endsWith('.html')) continue;
  const html = await fs.readFile(path.join(tmp, name), 'utf8');
  const scripts = [...html.matchAll(/<script defer src="([^"]*analytics\.js)"><\/script>/g)];
  if (html.includes('http-equiv="refresh"')) {
    assert.equal(scripts.length, 0, name);
    continue;
  }
  assert.equal(scripts.length, 1, name);
  assert.equal(path.resolve(tmp, path.dirname(name), scripts[0][1]), path.join(tmp,'analytics.js'));
  assert.equal((html.match(/googletagmanager/g) || []).length, 0);
  if (name !== 'privacy.html') assert.match(html, /href="(?:\.\.\/)*privacy\.html"/);
  count++;
}
assert.match(await fs.readFile(path.join(tmp,'index.html'),'utf8'), /google-site-verification/);
const html = await fs.readFile(path.join(tmp,'games/009/index.html'),'utf8');
const links = [...html.matchAll(/<a id="game-9-link-\d+"[^>]* href="([^"]+)"/g)].map(m=>m[1]);
const game = JSON.parse(await fs.readFile('content/games/9.json','utf8'));
assert.deepEqual(links, game.links.filter(l=>l.enabled!==false && l.url).map(l=>l.url));
const modal = await fs.readFile(path.join(tmp,'app.js'),'utf8');
assert.match(modal, /id="game-\$\{game.id\}-link-\$\{index\+1\}"[\s\S]*?href="\$\{escapeHTML\(item.url\)\}"/);
assert.doesNotMatch(modal, /gtag\s*\(/);

const code = await fs.readFile(path.join(tmp,'analytics.js'),'utf8');
for (const consent of [null,'no','yes']) {
  const scripts = [];
  const window = {};
  const context = vm.createContext({
    window, URL, localStorage:{getItem:()=>consent},
    location:{href:'https://example.test/games/009/?utm_source=x&utm_campaign=launch&email=test%40example.com#private'},
    document:{
      referrer:'https://note.com/user?private=value',
      querySelector:()=>null, createElement:()=>({}),
      head:{append:script=>scripts.push(script)}
    }
  });
  vm.runInContext(code,context);
  vm.runInContext(code,context);
  assert.equal(scripts.length, consent==='yes'?1:0);
  if (consent!=='yes') continue;
  const configs=window.dataLayer.filter(command=>command[0]==='config');
  assert.equal(configs.length,1);
  assert.equal(configs[0][1],'G-47CXYDLGKJ');
  assert.equal(configs[0][2].page_location,'https://example.test/games/009/?utm_source=x&utm_campaign=launch');
  assert.equal(configs[0][2].page_referrer,'https://note.com');
  assert(!window.dataLayer.some(command=>command[0]==='event'));
}
console.log(`PASS: ${count} public pages, original game 9 links, consent, URL filtering, single initialization`);
