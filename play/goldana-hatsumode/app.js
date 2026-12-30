// 公式起動URL。過去の報告書も表示時に再生成。
const gameURL='https://kayanoinubosaki.github.io/kayano-game-100/play/goldana-hatsumode/'
function shareText(r,url=gameURL){
 return ['ゴルダナの初詣代行「'+r.name+'」',r.quote,'#ゴルダナの初詣代行 #ゴルダナランナウェイ',url].filter(Boolean).join('\n')
}
const storageKey='goldana-trip-1'
const input=$('amount'),dialog=document.querySelector('dialog')
let page='home',loaded=false,amount,trip,index,seconds,last,paused=false,records=[],active,previous,blob,timer
try{records=JSON.parse(localStorage.getItem(storageKey)||'[]')}catch{}
function toast(str){
 $('notice').textContent=str;clearTimeout(timer);timer=setTimeout(()=>{$('notice').textContent='';$('notice').className=''},2600)
}
function show(id){
 page=id
 $('notice').textContent='';$('notice').className=''
 document.querySelectorAll('section').forEach(el=>el.hidden=el.id!==id)
 $('album').hidden=['book','watch'].includes(id)
 window.scrollTo(0,0)
}
function reading(n){
 if(!n)return '0円'
 return ['','万','億','兆'].map((k,i)=>{let v=Math.floor(n/10000**i)%10000;return v?v+k:''}).reverse().join('')+'円'
}
function validate(){
 const v=input.value.trim().replace(/[０-９，]/g,x=>String.fromCharCode(x.charCodeAt(0)-65248))
 let error=!v?'金額を入力してください。0円でも遊べます。':
 !/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(v)?'0以上の整数で入力してください。カンマは3桁ごとです。':''
 amount=Number(v.replaceAll(',',''))
 if(!error&&amount>1e12)error='1兆円までの金額を入力してください。'
 $('hint').textContent=error||reading(amount)+' 持たせます'
 $('hint').className=error?'error':''
 input.setAttribute('aria-invalid',!!error)
 $('depart').disabled=!!error||!loaded
}
input.oninput=validate
input.onblur=validate
input.oncompositionend=validate
document.querySelectorAll('.presets button').forEach((b,i)=>b.onclick=()=>{
 input.value=[0,500,3000,1e12][i].toString();validate()
})
function resize(){
 const c=$('scene'),d=Math.min(devicePixelRatio,2)
 c.width=Math.round(c.clientWidth*d);c.height=Math.round(c.clientHeight*d)
}
function enter(){
 const s=trip.scenes[index]
 $('action').textContent=s.line;$('place').textContent=s.place;$('cash').textContent=yen(s.cash)
}
function frame(now){
 if(page!=='watch')return
 if(!paused&&!document.hidden)seconds+=clamp((now-last)/1000,0,.1)
 last=now
 let s=trip.scenes[index]
 while(seconds>=s.duration){
  seconds-=s.duration
  if(++index===trip.scenes.length){finish();return}
  enter();s=trip.scenes[index]
 }
 $('progress').value=trip.total-trip.scenes.slice(index).reduce((n,o)=>n+o.duration,0)+seconds
 render($('scene'),s,seconds)
 tripAudio.update(s,seconds,trip.record.secret&&s.event==='depart')
 if(s===trip.record.moment&&Math.abs(seconds-trip.record.time)<.051)trip.record.time=seconds
 requestAnimationFrame(frame)
}
document.querySelector('form').onsubmit=e=>{
 e.preventDefault();if(page!=='home')return
 validate();if($('depart').disabled)return
 tripAudio.unlock();tripAudio.reset()
 trip=journey(amount,crypto.getRandomValues(new Uint32Array(1))[0]);index=seconds=0;show('watch');resize();enter();stopTime(false)
 $('progress').max=trip.total;last=performance.now();requestAnimationFrame(frame)
 if(trip.record.secret){blessing($('notice'),true);toast($('notice').textContent)}
 window.dispatchEvent(new Event('goldana:trip-start'))
}
window.onresize=()=>{if(page==='watch')resize()}
function stopTime(value){paused=value;tripAudio.pause(value);$('pause').textContent=paused?'再開':'一時停止'}
$('pause').onclick=()=>stopTime(!paused)
$('log').onclick=()=>{
 const was=paused;stopTime(true)
 dialog.querySelector('ol').replaceChildren(...trip.scenes.slice(0,index+1).filter((s,i)=>s.event!=='move'||i===index).map(s=>{
  const li=document.createElement('li');li.textContent=s.line;return li
 }))
 dialog.onclose=()=>stopTime(was);dialog.showModal()
 const list=dialog.querySelector('ol');list.scrollTop=list.scrollHeight
}
$('closeLog').onclick=()=>dialog.close()
function download(file,name){
 if(!file)return toast('画像を準備中です。もう一度お試しください。')
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name+'.png';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('photo').onclick=()=>{tripAudio.fx('photo');$('scene').toBlob(b=>download(b,'初詣のひとこま'));toast('記念写真を保存します')}
function finish(){
 const r=trip.record,fresh=!records.some(o=>o.id===r.id)
 records.unshift(r)
 try{localStorage.setItem(storageKey,JSON.stringify(records))}catch{toast('思い出帳はこの画面を閉じるまで有効です。')}
 tripAudio.update({event:'result'},0)
 result(r,fresh?'初めての結末！':'おかえり、ゴルダナ！')
}
function result(r,label){
 active=r;show('result');blob=null
 const canvas=reportImage(r)
 $('report').src=canvas.toDataURL()
 $('ending').textContent=r.name;$('returning').textContent=label
 $('facts').innerText=['「'+r.quote+'」',r.prayed?'お詣りしました':'今回は未参拝','お小遣い　'+yen(r.initial),'帰りの残金　'+yen(r.cash),r.gifts.length?'お土産　'+r.gifts.join('・'):r.note].join('\n')
 $('post').hidden=true
 $('post').value=shareText(r)
 $('save').disabled=$('share').disabled=true;$('guide').textContent='画像を準備しています…'
 canvas.toBlob(b=>{
  if(active!==r)return
  blob=b;$('save').disabled=!b
  let ok=false
  try{ok=!!(b&&navigator.share&&navigator.canShare?.(payload()))}catch{}
  $('share').disabled=!ok
  $('guide').textContent=(!b?'画像を長押しまたは右クリックで保存してください。':ok?'':'この環境では画像共有の代わりに保存とコピーが使えます。')+'Xでは保存した画像を手動で添付してください。'
 })
}
function payload(){return {files:[new File([blob],'初詣代行報告書.png',{type:'image/png'})],text:$('post').value}}
$('save').onclick=()=>download(blob,'初詣代行報告書')
$('share').onclick=async()=>{try{await navigator.share(payload())}catch(e){if(e.name!=='AbortError')toast('画像を保存して投稿文をコピーしてください。')}}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('post').value);toast('投稿文をコピーしました')}
 catch{$('post').hidden=false;$('post').select();toast('選択した投稿文をコピーしてください。')}
}
$('tweet').onclick=()=>window.open('https://twitter.com/intent/tweet?text='+encodeURIComponent($('post').value),'_blank','noopener,noreferrer')
$('again').onclick=()=>{tripAudio.reset(true);show('home')}
$('album').onclick=()=>{
 previous=page;show('book')
 const list=$('historyList'),grid=$('collection')
 list.replaceChildren();grid.replaceChildren()
 if(!records.length)list.textContent='ゴルダナが帰ったら、ここに報告書を綴じます。'
 function button(r,str){
  const b=document.createElement('button');b.innerText=str;b.onclick=()=>result(r,'思い出帳より');return b
 }
 let shown=0
 function more(){
  for(const r of records.slice(shown,shown+3)){
   list.append(button(r,'第'+(records.length-shown)+'回　'+r.name+'\n'+yen(r.initial)+'で出発'));shown++
  }
  $('more').hidden=shown>=records.length
 }
 $('more').onclick=more;more()
 for(let id=1;id<=30;id++){
  const r=records.find(o=>o.id===id)
  if(r){const b=button(r,r.name),i=art[r.gifts.length?'omamori':r.id===3?'basic':'kagami_mochi'].cloneNode();i.alt='';b.prepend(i);grid.append(b)}
  else{const slot=document.createElement('span');slot.textContent='未発見';grid.append(slot)}
 }
}
$('back').onclick=()=>show(previous)
validate()
ready.then(()=>{
 cover();loaded=true;$('depart').textContent='ゴルダナを送り出す';validate()
 document.querySelectorAll('[data-key]').forEach(el=>el.src=art[el.dataset.key].src)
}).catch(()=>{$('depart').textContent='素材を読み込めません。再読み込みしてください。'})

