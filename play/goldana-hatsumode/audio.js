// 本編と確認画面で同じ時刻を参照。音声がなくても描画を続ける。
globalThis.tripAudio=(()=>{
 const key='goldana-sound-v1',opts={bgm:30,se:63,bgmOff:false,seOff:false}
 try{Object.assign(opts,JSON.parse(localStorage.getItem(key)))}catch{}
 const effects={depart:'小鼓（こつづみ）',cleanse:'水滴がポタポタ',offer:'saisen',pray:'神社の鈴を鳴らす',
 eat:'お菓子を食べる2',chikuwaEat:'お菓子を食べる2',fortune:'可愛く輝く1',charm:'可愛く輝く1',
 split:'ぷよん',photo:'カメラのシャッター2',feast:'歓声と拍手',bigFestival:'歓声と拍手',
 secret:'可愛く輝く1',result:'琴の滑奏',world:'ラッパのファンファーレ'}
 for(const k of 'work bulkFood stall addStall buyout land kotatsuAdd share'.split(' '))effects[k]='金額表示'
 const trim={'祝祭':.42,'ゆったり初詣':.85,'ぷよん':.26,'小鼓（こつづみ）':.55,'歓声と拍手':.5,'琴の滑奏':.55,'お菓子を食べる2':3.2,'水滴がポタポタ':1.4}
 let ctx,bus={},track='',music,scene,prev=-1,world=false,hold=false,rate=1,epoch=0,secret=false
 const pool=new Map(),active=new Set(),recent=new Map()
 function apply(){
  if(ctx)for(const k of ['bgm','se'])bus[k].gain.setTargetAtTime(opts[k+'Off']?0:opts[k]/100,ctx.currentTime,.025)
 }
 const blocked='音声を開始できません。もう一度「音・規約」を開いてください。'
 function soundError(){document.getElementById('audioError').textContent=blocked}
 function stateChanged(){
  const el=document.getElementById('audioError')
  if(ctx.state==='running'){if(el.textContent===blocked)el.textContent=''}
  else if(!hold&&!document.hidden)soundError()
 }
 let unlocking=false
 function unlock(){
  if(unlocking)return
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    ctx.onstatechange=stateChanged
    for(const k of ['bgm','se']){bus[k]=ctx.createGain();bus[k].connect(ctx.destination)}
    apply()
   }
   if(!hold&&ctx.state!=='running'){
    // デコードを待たず、タップと同じ呼び出し内で出力を開始。
    unlocking=true
    setTimeout(()=>{unlocking=false},0)
    ctx.resume().catch(soundError)
    const first=ctx.createBufferSource()
    first.buffer=ctx.createBuffer(1,1,ctx.sampleRate)
    first.connect(ctx.destination);first.onended=()=>first.disconnect();first.start()
    setTimeout(stateChanged,1200)
   }
  }catch{soundError()}
 }
 function buffer(name){
  if(!pool.has(name))pool.set(name,Promise.resolve().then(()=>{
   const bytes=Uint8Array.from(atob(soundBank[name]),x=>x.charCodeAt(0))
   return new Promise((resolve,reject)=>{
    ctx.decodeAudioData(bytes.buffer,resolve,reject)?.then(resolve,reject)
   })
  }).catch(()=>{const el=document.getElementById('audioError');if(el)el.textContent='読み込めない音源があります。'+name;return null}))
  return pool.get(name)
 }
 function fade(node,d){
  if(!node)return
  const t=ctx.currentTime,g=node.g.gain
  const current=g.value;g.cancelScheduledValues(t);g.setValueAtTime(current,t);g.linearRampToValueAtTime(0,t+d)
  try{node.src.stop(t+d)}catch{}
 }
 function start(name,b,loop){
  const src=ctx.createBufferSource(),g=ctx.createGain(),node={src,g,name}
  src.buffer=b;src.loop=loop;src.connect(g);g.connect(bus[loop?'bgm':'se'])
  if(loop){
   src.loopStart=name==='祝祭'?.18:.008;src.loopEnd=Math.min(b.duration,name==='祝祭'?82.1:152.95)
   g.gain.setValueAtTime(0,ctx.currentTime);g.gain.linearRampToValueAtTime(trim[name],ctx.currentTime+.55)
  }else{g.gain.value=trim[name]??1;src.playbackRate.value=rate}
  src.onended=()=>{active.delete(node);src.disconnect();g.disconnect()}
  src.start();return node
 }
 function bg(name){
  if(!ctx||track===name)return
  track=name
  if(!name){fade(music,.32);music=null;return}
  buffer(name).then(b=>{
   if(!b||track!==name||music?.name===name)return
   fade(music,.55);music=start(name,b,true)
  }).catch(soundError)
 }
 function fx(id){
  const name=effects[id],stamp=epoch,source=scene
  if(!ctx||!name||hold)return
  buffer(name).then(b=>{
   if(!b||stamp!==epoch||source!==scene||ctx.currentTime-(recent.get(name)??-1)<.14)return
   recent.set(name,ctx.currentTime)
   if(active.size>=3){const first=active.values().next().value;active.delete(first);fade(first,.02)}
   active.add(start(name,b,false))
  }).catch(soundError)
 }
 function clear(){
  epoch++;recent.clear()
  for(const n of active)fade(n,.025)
  active.clear()
 }
 function update(s,t,lucky=false,seek=false){
  if(!ctx)return
  const global=['world','planet'].includes(s.kind)
  if(scene!==s||seek){
   clear();scene=s;prev=seek?t:-1;secret=lucky
   bg(s.event==='result'?'':global?'祝祭':'ゆったり初詣')
   if(global&&!world&&!seek)fx('world')
   world=global
  }
  const at=s.event==='offer'?.94:s.event==='eat'||s.event==='chikuwaEat'?1.95:0
  if(prev<at&&t>=at&&(s.event!=='offer'||s.coins))fx(s.event)
  if(secret&&prev<.6&&t>=.6)fx('secret')
  prev=t
 }
 function pause(flag){
  hold=flag
  if(ctx)(flag?ctx.suspend():ctx.resume()).catch(soundError)
 }
 function reset(stop=false){
  clear();scene=null;world=false;prev=-1
  if(stop)bg('')
 }
 function speed(value){rate=value;for(const a of active)a.src.playbackRate.value=value}
 const panel=document.createElement('dialog')
 panel.id='audioPanel'
 panel.innerHTML='<h2>音設定・利用規約</h2>'+['bgm','se'].map((k,i)=>'<p><label>'+(i?'効果音':'BGM')+' <input type="range" min="0" max="100" id="'+k+'"></label> <label><input type="checkbox" id="'+k+'Off"> 消音</label></p>').join('')+
 '<p id="audioError"></p><h3>クレジット</h3><small>「ゆったり初詣」キュス<br>「祝祭」GANO<br><a href="https://opentracks.com/" target="_blank" rel="noopener">OpenTracks</a> ／ <a href="https://soundeffect-lab.info/" target="_blank" rel="noopener">効果音ラボ</a><br>効果音：<a href="https://pocket-se.info/" target="_blank" rel="noopener">ポケットサウンド</a></small><h3>ゲーム利用規約</h3><div class="terms"><p>プレイヤーの皆さまは、以下の利用規約を<span>遵守してください。</span></p><p>ゲーム外で利用する目的で、本作から音源ファイルを抽出することを<span>禁止します。</span></p><p>また、音源のゲーム外利用・再配布を<span>禁止します。</span></p><p>違反を確認した場合、運営者は利用停止や削除の要請など、状況に応じた<span>適切な対応を行います。</span></p><hr><p>本作は、日本のお正月を題材にした<span>架空のコメディです。</span></p><p>宗教的な思想の宣伝・布教・批判を<span>目的としていません。</span></p></div><button>閉じる</button>'
 document.body.append(panel)
 const button=document.createElement('button')
 button.textContent='音・規約';button.onclick=()=>{unlock();panel.showModal()}
 document.querySelector('header').append(button)
 panel.querySelector('button').onclick=()=>panel.close()
 for(const input of panel.querySelectorAll('input')){
  const prop=input.type==='range'?'value':'checked'
  input[prop]=opts[input.id]
  input.oninput=()=>{
   opts[input.id]=prop==='value'?+input.value:input.checked;apply()
   try{localStorage.setItem(key,JSON.stringify(opts))}catch{$('audioError').textContent='音量を保存できません。'}
  }
 }
 document.getElementById('depart')?.addEventListener('click',unlock)
 document.addEventListener('visibilitychange',()=>{if(ctx&&!hold)(document.hidden?ctx.suspend():ctx.resume()).catch(soundError)})
 return {unlock,update,reset,pause,fx,speed}
})()
