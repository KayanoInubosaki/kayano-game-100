'use strict';
const el = id => document.getElementById(id);
const field = el('field'), pets = [], fingers = new Map(), buffers = new Map(), voices = new Set();
let catalog, audio, song, pendingSong = false, epoch = 0, playing = false, touched = false;
let idle = performance.now(), previous = idle, readyMessage = '';
const pick = list => list[Math.floor(Math.random()*list.length)];
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const nearest = (list,point) => list.reduce((a,b)=>!a || distance(b,point)<distance(a,point)?b:a,null);
const limit = (value,min,max) => Math.max(min,Math.min(max,value));
const size = () => Math.min(96,innerWidth*.16,innerHeight*.15);
function report(message, temporary=false){
  readyMessage=message;
  el('progress').textContent=el('notice').textContent=message;
  if(temporary) setTimeout(()=>{if(readyMessage===message) el('notice').textContent='';},3500);
}
async function offline(){
  try {
    report('オフライン用の素材を保存中…');
    const reg=await navigator.serviceWorker.register('./sw.js');
    const worker=reg.installing || reg.waiting || reg.active;
    if(!worker) throw Error();
    await new Promise((resolve,reject)=>{
      const check=()=>{if(worker.state==='activated') resolve(); if(worker.state==='redundant') reject();};
      worker.addEventListener('statechange',check);check();
    });
    await new Promise((resolve,reject)=>{
      const channel=new MessageChannel();
      channel.port1.onmessage=event=>{channel.port1.close();event.data ? resolve() : reject();};
      worker.postMessage('verify-cache',[channel.port2]);
    });
    report('オフライン準備完了',true);
  } catch {report('オフライン保存に失敗しました。HTTPS接続と空き容量を確認して開き直してください。');}
}
function unlock(){
  touched=true; idle=performance.now();
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if(audio.state!=='running') audio.resume().catch(()=>{});
  } catch {}
}
async function buffer(url){
  if(!buffers.has(url)) buffers.set(url,(async()=>{
    const response=await fetch(url);
    if(!response.ok) throw Error(url);
    return audio.decodeAudioData(await response.arrayBuffer());
  })().catch(error=>{buffers.delete(url);throw error;}));
  return buffers.get(url);
}
function sound(data,volume){
  const source=audio.createBufferSource(), gain=audio.createGain();
  source.buffer=data; gain.gain.value=volume;
  source.connect(gain);gain.connect(audio.destination);
  voices.add(source);
  source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();};
  source.start();return source;
}
let lastFx=-1000;
async function effect(key){
  const url=catalog.sounds[key], generation=epoch, now=performance.now();
  if(!url || audio?.state!=='running' || now-lastFx<220 || voices.size>=4) return;
  lastFx=now;
  try {const data=await buffer(url);if(playing && generation===epoch && voices.size<4) sound(data,.23);} catch {}
}
async function sing(){
  pendingSong=true;
  const track=pick(catalog.songs), generation=epoch;
  try {
    const data=await buffer(track.url);
    if(generation!==epoch || !playing || fingers.size || performance.now()-idle<20000 || document.hidden) return;
    const source=sound(data,.68);
    song={start:audio.currentTime,bpm:track.bpm};
    source.addEventListener('ended',()=>{if(generation===epoch){song=null;idle=performance.now();}});
  } catch {idle=performance.now();report('歌の音声を読み込めませんでした。',true);}
  finally {pendingSong=false;}
}
function spawn(point){
  if(pets.length>=50){
    const old=pets.shift(); old.img.remove();
    for(const p of pets) if(p.base===old) p.base=null;
  }
  const img=new Image();img.alt='';img.className='pet';img.src=pick(catalog.images);
  field.append(img);
  pets.push({...point,img,age:0,phase:Math.random()*6.28,angle:Math.random()*6.28,
    decide:1+Math.random()*3,jump:0,base:null,friend:null});
}
function clearFingers(){fingers.clear();idle=performance.now();}
field.onpointerdown=e=>{
  if(!playing) return;
  unlock();field.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,time:idle,mode:'tap'});
};
function move(e){
  const f=fingers.get(e.pointerId);if(!f)return;
  f.x=e.clientX;f.y=e.clientY;idle=performance.now();
  if(f.mode!=='drag' && Math.hypot(f.x-f.sx,f.y-f.sy)>=12){
    f.mode='drag';
    const taken=new Set([...fingers.values()].map(g=>g.pet));
    f.pet=nearest(pets.filter(p=>!taken.has(p)),{x:f.sx,y:f.sy});
    if(f.pet){f.pet.base=null;for(const p of pets) if(p.base===f.pet)p.base=null;effect('02');}
  }
}
field.onpointermove=move;
field.onpointerup=e=>{
  const f=fingers.get(e.pointerId);if(!f)return;
  move(e);
  if(f.mode==='tap' && performance.now()-f.time<500){
    if(song){
      for(const p of pets) if(distance(p,f)<size()*1.8) p.jump=.55;
      effect('05');
    } else {spawn({x:f.x,y:f.y});effect('03');}
  }
  fingers.delete(e.pointerId);idle=performance.now();
};
field.onlostpointercapture=field.onpointercancel=e=>{fingers.delete(e.pointerId);idle=performance.now();};
function update(now){
  const dt=Math.min(.05,(now-previous)/1000);previous=now;
  if(playing){
    const s=size(), margin=s*.72;
    const holds=[], dragged=new Map();
    for(const f of fingers.values()){
      if(f.mode==='tap' && now-f.time>=500){f.mode='hold';if(pets.length)effect('04');}
      if(f.mode==='hold') holds.push(f);
      if(f.pet) dragged.set(f.pet,f);
    }
    for(const p of pets){
      p.age+=dt;p.decide-=dt;p.jump=Math.max(0,p.jump-dt);
      const drag=dragged.get(p), hold=nearest(holds,p);
      if(p.decide<=0){
        p.decide=2+Math.random()*4;p.angle+=Math.random()*4-2;
        const other=nearest(pets.filter(q=>q!==p),p);
        p.friend=Math.random()<.45?other:null;
        if(Math.random()<.28){p.jump=.5;if(!song && Math.random()<.15)effect('01');}
        if(!drag && !hold && !p.base && other && distance(other,p)<s*1.1 &&
          other.base?.base==null && other.base!==p && !dragged.has(other) &&
          !pets.some(q=>q.base===other || q.base===p) && Math.random()<.4) p.base=other;
      }
      if(hold || drag || (p.base && pets.some(q=>q!==p && q!==p.base && q.base!==p && q.base!==p.base && distance(q,p)<s*.35))) p.base=null;
      const target=drag || hold || p.base || (pets.includes(p.friend)?p.friend:null);
      if(target){
        const dx=target.x-p.x, dy=target.y-p.y-(target===p.base?s*.43:0);
        const k=drag?12:hold?2.1:p.base?6:.45;
        const step=Math.min(1,k*dt,(drag?1500:hold?170:85)*dt/Math.max(1,Math.hypot(dx,dy)));
        p.x+=dx*step;p.y+=dy*step;
      } else {p.x+=Math.cos(p.angle)*dt*9;p.y+=Math.sin(p.angle)*dt*9;}
      p.x=limit(p.x,margin,innerWidth-margin);p.y=limit(p.y,margin,innerHeight-margin);
      const beat=song?Math.sin((audio.currentTime-song.start)*song.bpm*Math.PI*2/60):0;
      const hop=Math.sin(Math.PI*p.jump/.55)*s*.11;
      const stretch=Math.sin(now*.003+p.phase)*.025;
      const scale=Math.min(1,.55+p.age*2.5);
      p.img.style.width=p.img.style.height=s+'px';
      p.img.style.transform='translate('+(p.x-s/2)+'px,'+(p.y-s/2-hop-Math.abs(beat)*s*.045)+'px) rotate('+beat*5+'deg) scale('+(scale*(1+stretch+(drag ? .08 : 0)))+','+(scale*(1-stretch))+')';
    }
    if(touched && pets.length && !fingers.size && !song && !pendingSong && !document.hidden && audio?.state==='running' && now-idle>=20000) sing();
  }
  requestAnimationFrame(update);
}
function begin(){el('guide').hidden=el('ended').hidden=true;el('exit').hidden=false;playing=true;idle=performance.now();}
el('start').onclick=()=>{unlock();try{localStorage.setItem('hideGuide',String(el('hideGuide').checked));}catch{}begin();};
el('again').onclick=()=>{unlock();begin();};
el('exit').onclick=()=>{unlock();clearFingers();el('confirm').hidden=false;el('yes').focus();};
el('confirm').onclick=e=>{if(e.target!==el('yes')){el('confirm').hidden=true;idle=performance.now();}};
el('yes').onclick=()=>{
  epoch++;playing=false;song=null;for(const v of voices)v.stop();
  clearFingers();pets.length=0;field.replaceChildren();
  el('confirm').hidden=el('exit').hidden=true;el('ended').hidden=false;el('again').focus();
};
document.addEventListener('visibilitychange',clearFingers);
field.oncontextmenu=e=>e.preventDefault();
(async()=>{
  try {
    const response=await fetch('catalog.json');catalog=await response.json();
    if(!catalog.images.length || catalog.songs.length!==3)throw Error();
    el('start').disabled=false;
    try{if(localStorage.getItem('hideGuide')==='true')begin();}catch{}
    offline();requestAnimationFrame(update);
  } catch {report('素材一覧が読み込めません。接続を確認して開き直してください。');}
})();
