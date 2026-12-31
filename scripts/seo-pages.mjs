import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
const core=createRequire(import.meta.url)('../core.js');
export const baseURL='https://kayanoinubosaki.github.io/kayano-game-100/';
export const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escapeHTML;
export const gameImage=g=>g.image||`images/games/${String(g.id).padStart(3,'0')}.png`;
export const ipImage=ip=>ip.image||`images/ip/${ip.id}.png`;
export const absolute=rel=>new URL(rel,baseURL).href;
const description=value=>String(value??'').replace(/\s+/g,' ').trim();
export function metadata({title,description:desc,url,image,noindex=false,siteName='カヤノ産ゲーム100本ノック'}){
 return `<title>${e(title)} | ${siteName}</title>\n<meta name="description" content="${e(description(desc))}">\n<link rel="canonical" href="${e(url)}">\n${noindex?'<meta name="robots" content="noindex,follow">\n':''}<meta property="og:title" content="${e(title)} | ${siteName}">\n<meta property="og:description" content="${e(description(desc))}">\n<meta property="og:type" content="website">\n<meta property="og:url" content="${e(url)}">\n<meta property="og:image" content="${e(absolute(image))}">\n<meta name="twitter:card" content="summary_large_image">`;
}
const link=(url,label,cls='dialog-link',id='')=>core.validUrl(url)?`<a${id?` id="${e(id)}"`:''} class="${cls}" href="${e(core.validUrl(url))}" target="_blank" rel="noopener noreferrer">${e(label)} ↗</a>`:'';
export function gameCard(g){return `<a class="game-card${g.status==='upcoming'?' game-card--upcoming':''}" href="${core.gamePath(g)}" aria-label="${e(g.title)}の詳細を開く"><div class="game-art game-art--${e(g.art||'clean')} game-art--image"><img src="${e(gameImage(g))}" alt="" loading="lazy" decoding="async"><span class="art-number">#${String(g.id).padStart(3,'0')}</span>${core.label(g)?`<span class="art-badge">${e(core.label(g))}</span>`:''}</div><div class="game-name">${e(g.title)}${core.label(g)?`<span class="game-name-status"> · ${e(core.label(g))}</span>`:''}</div><p class="game-meta">${e(g.genre)}</p></a>`;}
export function ipCard(ip){return `<a class="ip-card ip-card--linked" href="${core.ipPath(ip)}" aria-label="${e(ip.name)}の紹介ページへ"><div class="ip-visual ip-visual--image"><img src="${e(ipImage(ip))}" loading="lazy" decoding="async" alt=""></div><div class="ip-body"><small>${e(ip.category||'')}</small><h2>${e(ip.name)}</h2>${ip.summary?`<p>${e(ip.summary)}</p>`:''}<span class="ip-button ip-button--link">紹介ページを見る ↗</span></div></a>`;}
const goldanaGuide = `<section class="ip-detail-section"><h2>iPadに追加する方法</h2>
<p>『ゴルダナとあそぼ』は、一度保存すればインターネットがない場所でも遊べます。</p>
<h3>はじめて遊ぶとき（Wi-Fi接続が必要です）</h3>
<ol><li>「ゲームを開く」を押して、Safariでゲーム画面を開きます。</li>
<li>Safariの共有ボタン（四角から上向き矢印が出ているマーク）を押し、「ホーム画面に追加」を選びます。</li>
<li>「ウェブアプリとして開く」が表示された場合はオンにして、「追加」を押します。</li>
<li>ホーム画面にできた「ゴルダナとあそぼ」のアイコンから起動します。「オフライン準備完了」と表示されたら準備OK！</li></ol>
<p><strong>次回からは、ホーム画面のアイコンを押すだけ！</strong></p><p>保存したゲームはインターネットに接続していなくても遊べます。</p>
<p>※iPad内の保存データが削除された場合は、再度インターネットに接続して保存してください。</p>
<h3>お子さんが別のアプリを開いてしまうのを防ぐには</h3><p>iPadの「アクセスガイド」を使うと、お子さんが遊んでいる途中にほかのアプリへ移動するのを防げます。設定方法はゲームの初回起動時にご案内します。</p></section>
<section class="ip-detail-section"><h2>クレジット</h2><p>ゴルダナのキャラクター・イラスト：Sui<br>ゲーム制作：カヤノ<br>歌声合成：VOICEVOX:春歌ナナ</p></section>`;
export function gameExtraImages(g){
 return [g.detailImage,...(g.gallery||[]).map(row=>row.image)].filter(Boolean);
}
function gameExtraContent(sections, facts, gallery) {
 const paragraphs = sections.map(({heading,body}) => {
  const text = body.split(/\r?\n\r?\n/).map(p => '<p>' + e(p).replace(/\r?\n/g, '<br>') + '</p>').join('');
  return `<section class="ip-detail-section">${heading ? `<h2>${e(heading)}</h2>` : ''}${text}</section>`;
 }).join('');
 const images = gallery.map(({image,caption}) =>
  `<div class="game-detail-cover"><img src="../../${e(image)}" alt="" loading="lazy"><p class="game-detail-description">${e(caption)}</p></div>`
 ).join('');
 const rows = facts.map(({label,value}) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('');
 return paragraphs
  + (images ? `<section class="ip-detail-section"><h2>ゲーム画面</h2><div class="ip-detail-links">${images}</div></section>` : '')
  + (rows ? `<section class="ip-detail-section"><h2>作品情報</h2><dl class="game-detail-facts">${rows}</dl></section>` : '');
}
function gameContent(g,games){
 const sections = [...(g.detailSections || [])];
 const intro = sections.length && !sections[0].heading ? sections.shift().body : g.description;
 const facts = g.detailFacts || [];
 const dates = facts.filter(row => /予定$/.test(row.label));
 const schedule = dates.map(row => row.label + '：' + row.value).join('\n');
 const description = [intro, schedule].filter(Boolean).join('\n\n');
 const extra = gameExtraContent(sections, facts.filter(row => !dates.includes(row)), g.gallery || []);
 const related=core.related(g,games),status=core.label(g)||(g.status==='published'?'公開中':'');
 const time=g.timeLabel||(g.minutes!=null?`${g.minutes}分`:'');
 return `<a class="ip-back" href="../../index.html#collection">← ゲーム一覧へ戻る</a><article class="game-detail-article"><div class="game-detail-hero"><div class="game-detail-cover"><img src="../../${e(g.detailImage||gameImage(g))}" alt="${e(g.title)}"></div><div class="game-detail-heading"><p class="dialog-subtitle">GAME ${String(g.id).padStart(3,'0')} / ${e(g.genre)}</p><h1>${e(g.title)}</h1>${description?`<p class="game-detail-description">${e(description)}</p>`:''}<div class="dialog-tags">${(g.tags||[]).map(t=>`<span class="dialog-tag">#${e(t)}</span>`).join('')}</div><dl class="game-detail-facts">${status?`<div><dt>公開状態</dt><dd>${e(status)}</dd></div>`:''}${g.releaseDate&&!schedule?`<div><dt>公開日</dt><dd><time datetime="${e(g.releaseDate)}">${e(g.releaseDate)}</time></dd></div>`:''}${time?`<div><dt>プレイ時間</dt><dd>${e(time)}</dd></div>`:''}</dl>${core.accessLabel(g)?`<p class="game-access-label">${e(core.accessLabel(g))}</p>`:''}<div class="game-detail-actions">${g.id===10 ? `<a class="dialog-link" href="../../play/goldana-asobo/">ゲームを開く</a>` : core.gameLinks(g).length?`<div class="game-play-links">${core.gameLinks(g).map((item,index)=>link(item.url,item.label,'dialog-link',`game-${g.id}-link-${index+1}`)).join('')}</div>`:''}${link(g.noteUrl,'制作日記を読む','dialog-note')}${link(g.trailerUrl,'紹介PVを見る（YouTube）','dialog-link',`game-${g.id}-trailer`)}</div></div></div>${g.id===10 ? goldanaGuide : ""}${extra}${g.authorProfile?'<section class="ip-detail-section"><h2>作者プロフィール</h2>'+g.authorProfile.split(/\r?\n\r?\n/).map(p=>'<p>'+e(p)+'</p>').join('')+(g.pressContact?'<p>広報窓口 <a href="mailto:'+e(g.pressContact)+'">'+e(g.pressContact)+'</a></p>':'')+(g.copyright?'<p>'+e(g.copyright)+'</p>':'')+'</section>':''}${[[g.aiDisclosureJa,'制作・AI利用について','ja'],[g.aiDisclosureEn,'Development and Use of AI','en']].map(([body,title,lang])=>body?'<section class="ip-detail-section" lang="'+lang+'"><h2>'+e(title)+'</h2>'+body.split(/\r?\n\r?\n/).map(p=>'<p>'+e(p)+'</p>').join('')+'</section>':'').join('')}${related.length?`<section class="ip-detail-section"><h2>関連ゲーム</h2><ul class="game-detail-related">${related.map(r=>`<li><a href="../../${core.gamePath(r)}">${e(r.title)} →</a></li>`).join('')}</ul></section>`:''}</article>`;
}
const labels={youtube:'YouTube',instagram:'Instagram',suzuri:'SUZURI',lineStickers:'LINEスタンプ',x:'X',website:'公式サイト'};
const paths={youtube:'<rect x="3" y="5" width="18" height="14" rx="4"/><path d="m10 9 5 3-5 3Z"/>',instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7"/>',suzuri:'<path d="M5 7h14l1 14H4L5 7Z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>',lineStickers:'<path d="M20 11c0 5-5 8-9 8l-5 3 1-5C1 13 3 4 11 3c5-1 9 3 9 8Z"/><path d="M8 10h8M8 14h5"/>',x:'<path d="m5 3 14 18M19 3 5 21"/>',website:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',custom:'<path d="m10 14 4-4M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M16 8l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0"/>'};
function icon(key){return `<svg class="ip-link-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[key]||paths.custom}</svg>`;}
function ipContent(ip,games){
 const links=Object.entries(labels).map(([key,label])=>({key,label,url:core.validUrl(ip.links?.[key])})).concat((ip.customLinks||[]).map(l=>({key:'custom',label:l.label,url:core.validUrl(l.url)}))).filter(l=>l.label&&l.url);
 const related=games.filter(g=>core.visible(g)&&ip.gameTag&&(g.tags||[]).includes(ip.gameTag));
 return `<a class="ip-back" href="../../index.html#ip">← 個人IP一覧へ戻る</a><article id="ip-detail"><div class="ip-detail-hero"><div class="ip-detail-cover"><img src="../../${e(ipImage(ip))}" alt="${e(ip.name)}"></div><div class="ip-detail-heading"><h1>${e(ip.name)}</h1>${ip.description?`<p class="ip-detail-description">${e(ip.description)}</p>`:''}<div class="ip-detail-meta"><p class="ip-detail-category">${e(ip.category||'個人IP')}</p>${ip.summary&&ip.summary!==ip.category?`<p class="ip-detail-summary">${e(ip.summary)}</p>`:''}</div></div></div>${links.length?`<section class="ip-detail-section"><h2>関連リンク</h2><div class="ip-detail-links">${links.map(l=>`<a href="${e(l.url)}" target="_blank" rel="noopener noreferrer">${icon(l.key)}<span class="ip-link-label">${e(l.label)}</span><span class="ip-link-arrow" aria-hidden="true">↗</span></a>`).join('')}</div></section>`:''}${related.length?`<section class="ip-detail-section"><h2>関連ゲーム</h2><ul class="ip-related-games">${related.map(g=>`<li><a class="ip-related-link" href="../../${core.gamePath(g)}"><img src="../../${e(gameImage(g))}" alt="" loading="lazy"><span class="ip-related-title">${e(g.title)}</span><span class="ip-related-status">${e(g.status==='published'?'公開中':core.label(g))}</span><span class="ip-related-arrow" aria-hidden="true">→</span></a></li>`).join('')}</ul><p><a class="ip-detail-allgames" href="../../index.html#collection?tag=${encodeURIComponent(ip.gameTag)}">関連ゲームを一覧で見る ↗</a></p></section>`:''}</article>`;
}
function modCard(m){
 const facts=[['対応ゲーム',m.game+' '+m.version],['対応言語',m.languages],['MOD利用料金',m.fee],
  ['必須DLC・必須外部MOD',m.requirements],['制作',m.author],['公開日',m.date]];
 const action=(url,label,cls='')=>{
  if(!core.validUrl(url)||!url.startsWith('https://')) throw Error('MODリンク不正: '+url);
  return link(url,label,cls);
 };
 return `<article class="feature-work">
 <div><img src="../images/mods/${e(m.thumbnail)}" alt="${e(m.title)} 紹介画像">
 ${m.screenshot?`<img src="../images/mods/${e(m.screenshot)}" alt="${e(m.title)} ゲーム画面">`:''}</div>
 <div><h2>${e(m.title)}</h2>
 ${m.description.map(p=>'<p>'+e(p)+'</p>').join('')}
 <dl>${facts.filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
 <p class="requires">${e(m.notice)}</p>
 ${action(m.download,m.button,'dialog-link')}
 <div class="more">${m.pv?action(m.pv,'YouTubeで紹介PVを見る'):''}
 ${(m.related||[]).map(([label,url])=>action(url,label)).join('')}</div>
 <small>${e(m.credit)}</small><small lang="en">${e(m.rights)}</small></div></article>`;
}
function shell(template,meta,body,isIP,mods=false){
 const header=template.match(/<header\b[\s\S]*?<\/header>/)[0].replace(/href="#/g,'href="../../index.html#').replace(/ aria-current="page"/g,'')
  .replace('href="mods/"',mods?'aria-current="page" href="./"':'href="../../mods/"');
 const footer=template.match(/<footer\b[\s\S]*?<\/footer>/)[0].replace(/href="#games"/g,'href="../../index.html#games"');
 const ribbon=template.match(/<div aria-hidden="true" class="ribbon">[\s\S]*?<\/div>/)[0];
 return `<!doctype html>\n<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f6f3e9">\n${meta}\n<link rel="icon" href="data:,"><link rel="stylesheet" href="../../styles.css"></head><body><a class="skip-link" href="#detail-main">本文に移動</a>${ribbon}${header}<main id="detail-main" class="shell ip-detail-main${isIP?'':' game-detail-main'}" tabindex="-1">${body}</main>${footer}</body></html>\n`;
}
export async function generatePages(out,content,template){
 const games=content.games.filter(core.visible),ips=content.ips,urls=[baseURL];
 const pageMetadata=options=>metadata({...options,siteName:content.site.common.siteName});
 const mods=content.mods;
 const intro='カヤノゲームスが制作したゲームMODを紹介します。';
 const body=`<h1>MOD</h1><p>${intro}</p>
 <p>既存のゲームに、新しいキャラクターや遊び方を追加する作品です。MODごとに対応ゲームや導入条件が異なりますので、各作品の説明をご確認ください。</p>
 ${mods.map(modCard).join('\n')}`;
 const modURL=absolute('mods/');
 const modMeta=pageMetadata({title:'MOD',description:intro,url:modURL,image:'images/mods/'+mods[0].thumbnail});
 await fs.mkdir(path.join(out,'mods'),{recursive:true});
 await fs.writeFile(path.join(out,'mods/index.html'),shell(template,modMeta,body,false,true).replaceAll('../../','../'));
 urls.push(modURL);
 // A real, visible HTML card grid is present even without JavaScript.
 let home=template.replace('<div aria-label="ゲーム作品一覧" class="games-grid" id="games-grid"></div>',`<div aria-label="ゲーム作品一覧" class="games-grid" id="games-grid">${Array.from({length:Math.max(100,...games.map(g=>g.id))},(_,i)=>{const g=games.find(g=>g.id===i+1);return g?gameCard(g):`<div class="empty-slot" aria-label="No.${String(i+1).padStart(3,'0')} これからのゲーム"><span class="slot-num">${String(i+1).padStart(3,'0')}</span><span class="slot-star" aria-hidden="true">✳</span><span class="slot-title">未登録</span></div>`;}).join('')}</div>`).replace('<div class="ip-grid" id="ip-grid"></div>',`<div class="ip-grid" id="ip-grid">${ips.map(ipCard).join('')}</div>`);
 home=home.replace('id="registered-total">00','id="registered-total">'+String(content.games.length).padStart(2,'0')).replace('id="live-total">00','id="live-total">'+String(games.filter(g=>g.status==='published').length).padStart(2,'0'));
 home=home.replace('</head>',`<link rel="canonical" href="${baseURL}"><meta property="og:url" content="${baseURL}">\n<noscript><style>#page-ip[hidden]{display:block!important}</style></noscript>\n</head>`);
 await fs.writeFile(path.join(out,'index.html'),home);
 for(const g of games){const rel=core.gamePath(g),url=absolute(rel);await fs.mkdir(path.join(out,rel),{recursive:true});await fs.writeFile(path.join(out,rel,'index.html'),shell(template,pageMetadata({title:g.title,description:g.description,url,image:g.detailImage||gameImage(g),noindex:g.status!=='published'}),gameContent(g,games),false));if(g.status==='published')urls.push(url);}
 for(const ip of ips){const rel=core.ipPath(ip),url=absolute(rel);await fs.mkdir(path.join(out,rel),{recursive:true});await fs.writeFile(path.join(out,rel,'index.html'),shell(template,pageMetadata({title:ip.name,description:ip.description,url,image:ipImage(ip)}),ipContent(ip,games),true));urls.push(url);
  for(const alias of ip.aliases||[]){const aliasDir=path.join(out,'ips',alias);await fs.mkdir(aliasDir,{recursive:true});await fs.writeFile(path.join(aliasDir,'index.html'),`<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(ip.name)}</title><link rel="canonical" href="${e(url)}"><meta http-equiv="refresh" content="0;url=${e(url)}"></head><body><a href="${e(url)}">${e(ip.name)}</a></body></html>`);}
 }
 await fs.writeFile(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(url=>`  <url><loc>${e(url)}</loc></url>`).join('\n')}\n</urlset>\n`);
 return urls;
}
