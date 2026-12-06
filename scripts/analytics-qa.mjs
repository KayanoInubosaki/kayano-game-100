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
  if (name !== 'privacy.html') {
    assert.match(html, /data-analytics-notice hidden/);
    assert.match(html, /data-analytics-choice="yes"/);
    assert.match(html, /data-analytics-choice="no"/);
  }
  if (name.startsWith('play')) assert.match(html, /analytics-notice--inline/);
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
function visit(initial, settings = false) {
  let saved = initial;
  const scripts = [];
  const listeners = new Map();
  const details = {href:'https://example.test/privacy.html'};
  const notice = {hidden:true, querySelector:()=>details};
  const output = settings ? {} : null;
  const window = {addEventListener(){}};
  const buttons = ['yes','no'].map(choice=>({
    dataset:{analyticsChoice:choice},
    addEventListener:(_,callback)=>listeners.set(choice,callback)
  }));
  const context = vm.createContext({
    window, URL, localStorage:{getItem:()=>saved,setItem:(_,value)=>{saved=value;}},
    location:{href:'https://example.test/games/009/?utm_source=x&utm_campaign=launch&email=test%40example.com#private'},
    document:{
      referrer:'https://note.com/user?private=value',
      querySelector:selector=>selector.includes('status')?output:settings?null:notice,
      querySelectorAll:()=>buttons, createElement:()=>({}),
      head:{append:script=>scripts.push(script)}
    }
  });
  vm.runInContext(code,context);
  return {window,scripts,notice,details,output,select:choice=>listeners.get(choice)(),saved:()=>saved};
}
const first = visit(null);
assert.equal(first.notice.hidden,false);
assert.equal(first.scripts.length,0);
assert.equal(first.details.href,'https://example.test/privacy.html?utm_source=x&utm_campaign=launch');
first.select('yes');
assert.equal(first.saved(),'yes');
assert.equal(first.notice.hidden,true);
assert.equal(first.scripts.length,1);
const configs=first.window.dataLayer.filter(command=>command[0]==='config');
assert.equal(configs.length,1);
assert.equal(configs[0][1],'G-47CXYDLGKJ');
assert.equal(configs[0][2].page_location,'https://example.test/games/009/?utm_source=x&utm_campaign=launch');
assert.equal(configs[0][2].page_referrer,'https://note.com');
assert(!first.window.dataLayer.some(command=>command[0]==='event'));
const refused = visit(null);
refused.select('no');
assert.equal(refused.saved(),'no');
assert(refused.notice.hidden);
assert.equal(refused.scripts.length,0);
for (const choice of [first.saved(), refused.saved()]) {
  const repeat = visit(choice);
  assert(repeat.notice.hidden);
  assert.equal(repeat.scripts.length,choice==='yes'?1:0);
}
const settings = visit('no',true);
settings.select('yes');
assert.equal(settings.scripts.length,1);
settings.select('no');
assert.equal(settings.window['ga-disable-G-47CXYDLGKJ'],true);
settings.select('yes');
assert.equal(settings.window['ga-disable-G-47CXYDLGKJ'],false);
assert.equal(settings.scripts.length,1);
const css=await fs.readFile(path.join(tmp,'analytics.css'),'utf8');
assert.match(css,/flex-wrap: wrap/);
assert.match(css,/min-height: 44px/);
assert.match(css,/analytics-notice--inline \{ position: static/);
console.log(`PASS: ${count} pages, consent lifecycle, UTM, original links, layout rules and single initialization`);
