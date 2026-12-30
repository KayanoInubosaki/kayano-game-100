const $=id=>document.getElementById(id), art={}, red='#a63124',ink='#492f22',green='#205a4f'
const ready=Promise.all(Object.entries(data.images).map(([k,url])=>{
 const i=art[k]=new Image();i.src=url;return i.decode()
}))
const yen=n=>n.toLocaleString('ja-JP')+'円'
const clamp=(n,l,h)=>Math.min(h,Math.max(n,l))
function sprite(c,k,x,y,w){
 const i=art[k],h=w*i.height/i.width
 c.drawImage(i,x-w/2,y-h,w,h)
}
const inkCells=new Map()
function outlined(k,f){
 const key=k+f
 if(!inkCells.has(key)){
  const cv=document.createElement('canvas');cv.width=cv.height=256
  const g=cv.getContext('2d'),a=art[k],x=f%8*256,y=Math.floor(f/8)*256
  g.globalAlpha=.58
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])g.drawImage(a,x,y,256,256,dx,dy,256,256)
  g.globalCompositeOperation='source-in';g.globalAlpha=1;g.fillStyle='#322d38';g.fillRect(0,0,256,256)
  g.globalCompositeOperation='source-over'
  if(k==='eat'&&f>=29&&f<=51){g.fillStyle='#f78581';g.fillRect(77,148,44,42)}
  g.drawImage(a,x,y,256,256,0,0,256,256)
  inkCells.set(key,cv)
 }
 return inkCells.get(key)
}
function dana(c,k,x,y,w,t){
 if(k==='idle'){
  const phase=t%(99/12)
  if(phase<37/12)return dana(c,'sniff',x,y,w,phase<29/12?phase:(7-Math.floor(phase*12-29))/12)
  return dana(c,'lower_ears',x,y,w,phase-37/12)
 }
 const a=data.atlas[k],n=Math.floor(t*a.fps)
 if(!a.loop&&n>=a.frames)return dana(c,'idle',x,y,w,t-a.frames/a.fps)
 const f=n%a.frames
 if((k==='eat'||k==='ear_wiggle'||k==='lower_ears')&&document.createElement){
  c.drawImage(outlined(k,f),x-w/2,y-w*240/256,w,w);return
 }
 // 黒背景の除去時に口内だけが抜けた区間。下地は顔の内側に限定。
 if(k==='eat'&&f>=29&&f<=51){
  c.fillStyle='#f78581'
  c.fillRect(x-51*w/256,y-92*w/256,44*w/256,42*w/256)
 }
 c.drawImage(art[k],f%a.columns*256,Math.floor(f/a.columns)*256,256,256,x-w/2,y-w*240/256,w,w)
}
function blessing(el,visible){
 el.className=visible?'lucky':''
 el.textContent=visible?'✦　福が舞いこんだんダナ！　✦':''
}
function cover(){
 const c=$('portrait').getContext('2d')
 c.save();c.scale(1.58,1.58);c.translate(-376,-749)
 c.drawImage(art.shrine_background,0,0)
 for(let l of data.layers)c.drawImage(art[l.file.split('/')[1].slice(0,-4)],l.x,l.y)
 dana(c,'jump',724,1072,240,1.45);c.restore()
}
function person(c,k,x,y,width,t,active){
 c.save();c.translate(x,y-(active?7*Math.sin(Math.PI*clamp((t-.32)/.46,0,1)):0))
 if(k.startsWith('visitor_'))c.scale(-1,1)
 sprite(c,k,0,0,width);c.restore()
}
function shop(c,x,y,width,owned){
 sprite(c,'stall',x,y,width)
 if(owned)sprite(c,'IMG_5020_r1c3',x,y-width*.686,width*.224)
}
function house(c,w,h,s,t){
 const leaving=s.event==='depart',moving=s.event==='move'
 const u=clamp((t-(leaving?1.35:0))/(s.duration-(leaving?1.35:0)),0,1)
 const f=u*u*(3-2*u),y=s.fromY+(s.y-s.fromY)*f
 const scale=Math.max(w/1448,h/1086,Math.min(w/750,h/615))
 const cy=clamp(y-165,h/scale/2,1086-h/scale/2)
 c.save();c.translate(w/2-724*scale,h/2-cy*scale);c.scale(scale,scale)
 c.drawImage(art.house,0,0)
 c.fillStyle='#70462844';c.beginPath();c.ellipse(724,y,44,9,0,0,7);c.fill()
 dana(c,leaving&&t<1.35?'ear_wiggle':s.pose,724,y,169,leaving&&t>=1.35?t-1.35:t)
 c.restore()
 const fade=leaving?1-(s.duration-t)/.42:moving?1-t/.32:0
 if(fade>0){c.save();c.globalAlpha=fade;c.fillStyle='#fff5d8';c.fillRect(0,0,w,h);c.restore()}
}
function cosmic(c,w,h,k,t,event){
 const planet=k==='planet',d=Math.min(w,h)
 const bg=c.createRadialGradient(w/2,h*.45,0,w/2,h*.45,Math.max(w,h)*.64)
 bg.addColorStop(0,planet?'#426798':'#fff5ca');bg.addColorStop(1,planet?'#162446':'#e6b662')
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 c.fillStyle=planet?'#ffeab1':'#fff5ca'
 for(let n=1;n<=80;n++){
  let x=w*((n*.763)%1),y=h*((n*n*.381)%1),r=d*(.002+.001*(n%4))
  c.beginPath();c.arc(x,y,r,0,7);c.fill()
 }
 if(planet){
  sprite(c,'planet567',w/2,h/2+d*.44,d*.92)
  dana(c,'jump',w/2+d*.28,h/2+d*.44,d*.31,t)
 }else if(k==='national'){
  const size=Math.min(w/1.36,h)*.94
  const icon=event==='nationalBusiness'?'stall':'small_shrine'
  const unit=size/64
  c.drawImage(art.world_map,426,72,87,64,w/2-43.5*unit,h/2-size/2,87*unit,size)
  for(const [i,[dx,dy]] of [[454,130],[464,121],[475,112],[480,96]].entries()){
   if(t>=i*.68){
    const x=w/2+(dx-469.5)*unit,y=h/2+(dy-104)*unit
    if(icon==='stall')shop(c,x,y,unit*11,true)
    else sprite(c,icon,x,y,unit*10)
   }
  }
 }else{
  const mw=Math.min(w*.92,h*1.48)
  sprite(c,'world_map',w/2,h*.5+mw*.27,mw)
  for(let [i,x] of [-.32,-.12,.12,.33].entries()){
   if(t>i*.35)dana(c,'jump',w/2+x*mw,h*.5+(i%2?.18:-.035)*mw,mw*.17,t-i*.35)
  }
 }
}
function camera(w,h,s,t){
 const party=s.kind==='party', gate=s.kind==='gate'
 const f=clamp(t/s.duration,0,1),u=f*f*(3-2*f)
 const x=s.fromX+(s.x-s.fromX)*u,y=s.fromY+(s.y-s.fromY)*u
 if(s.kind==='outside'){
  const scale=Math.max(w/1672,h/941,Math.min(w/421,h/445))
  const dx=w/scale/2,dy=h/scale/2
  return {x,y,scale,cx:clamp(x,dx,1672-dx),focusY:clamp(y-132,dy,941-dy),party,gate}
 }
 const zoom=party?1-Math.pow(1-clamp(t/1.25,0,1),3):0
 const vw=s.place==='屋台'&&s.shops>1?Math.max(w/h*412,540):Math.max(w/h*(gate?320:party?445:360),gate?460:party?465+zoom*(w<h?27:200):s.place==='こたつ'?475:s.place==='屋台'&&s.shops>1?470:Math.min(590,Math.max(370,505*w/h)))
 const scale=Math.max(w/vw,h/1086,w/1448)
 const cx=clamp(x,w/scale/2,1448-w/scale/2),cy=clamp(y-(s.place==='屋台'&&s.shops>1?113:90)-zoom*38,h/scale/2,1086-h/scale/2)
 const focusY=party?cy+(Math.min(1086-h/scale/2,835)-cy)*zoom:cy
 return {x,y,scale,cx,focusY,party,gate}
}
function render(canvas,s,t){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 if(s.kind==='house')return house(c,w,h,s,t)
 if(['planet','world','national'].includes(s.kind))return cosmic(c,w,h,s.kind,t,s.event)
 const guest=['visitor_woman','visitor_man','visitor_child'][s.guest]||'visitor_woman'
 const ratio=guest==='visitor_child'?.77:guest==='visitor_man'?1.04:1
 function drawGuest(a,b,width,active){
  c.save()
  c.globalAlpha=clamp(Math.min(s.guestIn?t:1,s.guestOut?s.duration-t:1)/.25,0,1)
  person(c,guest,a,b,width*ratio,t,active)
  c.restore()
 }
 const {x,y,scale,cx,focusY,party,gate}=camera(w,h,s,t)
 c.save();c.translate(w/2-cx*scale,h/2-focusY*scale);c.scale(scale,scale)
 c.drawImage(art.shrine_background,0,0)
 if(s.kind==='outside'){
  c.drawImage(art.street,0,0)
  if(s.visitor)drawGuest(x+113,y-9,67,true)
  if(s.event==='lost')sprite(c,'question',x-99,y-106+4*Math.sin(t*3),86)
  c.save();c.translate(x,y);if(s.flip)c.scale(-1,1);dana(c,s.pose,0,0,160,t);c.restore()
  c.restore();return
 }
 const objects=[]
 function put(k,x,y,w){objects.push([y,()=>sprite(c,k,x,y,w)])}
 for(let l of data.layers)objects.push([l.sort_y,()=>c.drawImage(art[l.file.split('/')[1].slice(0,-4)],l.x,l.y)])
 const eight=s.shops===8
 const stalls=eight?[[295,571],[195,571],[395,571],[495,571],[195,466],[295,466],[395,466],[495,466]]:
 s.shops>1?[[345,565],[196,565],[494,565]].slice(0,s.shops):[[345,560]]
 for(const [sx,sy] of stalls)objects.push([sy,()=>shop(c,sx,sy,eight?98:s.shops>1?143:200,s.shops>0)])
 if(s.land)put('IMG_5022_r2c4',163+4*Math.sin(t*2),601,63)
 if(['shrine','nationalShrines'].includes(s.event))put('small_shrine',482,716,128)
 if(s.kotatsu>1)put('kotatsu',950,644,118)
 if(s.kotatsu>2)put('kotatsu',1233,644,118)
 if(!party&&s.count&&['境内','こたつ'].includes(s.place)){
  const many=s.count>15
  for(let i=0;i<Math.min(s.count,72);i++){
   const a=i*2.4,r=94+Math.sqrt(i)*(many?15:22)
   const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.68
   if((i===0||t>i*.025)&&clearPath([px,py],[px,py]))objects.push([py,()=>dana(c,'jump',px,py,many?40:64,t-i*.025)])
  }
 }
 const atStore=s.place==='屋台'&&s.pose!=='walk',atOffice=s.place==='授与所'&&s.pose!=='walk'
 function human(k,a,b,width,active){objects.push([b,()=>person(c,k,a,b,width,t,active)])}
 human('stallkeeper',atStore?245:476,atStore?636:570,65,atStore)
 human('miko',atOffice?872:1030,atOffice?409:350,76,atOffice)
 if(s.visitor&&s.event!=='walk'){
  objects.push([y-12,()=>drawGuest(x+(s.event==='photo'&&s.count?153:117),y-12,64,true)])
 }else if(!atOffice)objects.push([485,()=>drawGuest(856,485,63,s.visitor)])
 if(!party)put('kotatsu',1092,680,188)
 if(party){
  put('lantern_stand',1090,794,222);put('banquet_table',1092,878,211)
  objects.push([879,()=>sprite(c,s.lecture?'omikuji':'food_pile',1092,826,47)])
  const seats=[[960,815],[1030,778],[1152,778],[1230,820],[940,886],[1244,886],[980,942],[1195,946],[902,768],[1270,760],[909,955],[1235,972],[1010,1008],[1170,1008],[1090,1012]]
  seats.slice(0,s.count).forEach(([a,b],i)=>{
   if(i===0||t>i*.09)objects.push([b,()=>dana(c,'jump',a,b,73,t-i*.09)])
  })
 }
 objects.push([y,()=>{
  c.fillStyle='#86603140';c.beginPath();c.ellipse(x,y,43,8,0,0,7);c.fill()
  c.save();c.translate(x,y);if(s.flip)c.scale(-1,1)
  dana(c,s.pose==='idle'&&['offer','giveCharm','fortune'].includes(s.event)&&t<5?'lower_ears':s.pose,0,0,party?134:gate?137:160,t);c.restore()
  if(s.event==='cleanse'){
   for(let j=0;j<10;j++){
    const u=(t*1.5+j*.39)%1
    c.fillStyle='#60ccea';c.strokeStyle='#fff';c.lineWidth=2
    c.beginPath();c.arc(x+(j%2?1:-1)*(52+u*34),y-46-40*Math.sin(Math.PI*u)+j*2,5-u*3,0,7);c.fill();c.stroke()
   }
  }
  if(s.coins){
   for(let i=0;i<s.coins;i++){
    const p=clamp((t-.18-i*.115)/.85,0,1)
    const dx=(i-(s.coins-1)/2)*23
    if(p<1)sprite(c,'coin',x-(116+dx*.50)*(1-p*p)+dx*p*.2,y-17-i*14-(105-i*14)*p-76*Math.sin(p*Math.PI),19)
   }
  }else if(s.item)sprite(c,s.item,x+(s.flip?-55:55),y-8,45)
 }])
 objects.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]())
 c.restore()
}
function reportImage(r){
 const canvas=document.createElement('canvas');canvas.width=1454;canvas.height=2048
 const c=canvas.getContext('2d');c.drawImage(art.frame,0,0)
 function text(str,y,size,color=ink,x=727,max=910,align='center'){
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
  do{c.font='bold '+size--+'px "UD Digi Kyokasho NK-B","Yu Gothic",Meiryo,sans-serif'}while(c.measureText(str).width>max&&size>26)
  c.fillText(str,x,y)
 }
 text('初 詣 代 行 報 告 書',337,53,green)
 text(r.name,442,96,red)
 const shot=document.createElement('canvas');shot.width=940;shot.height=568
 const moment=r.moment
 render(shot,moment.kind==='outside'&&moment.y===766?{...moment,y:550,fromY:550}:moment,r.time)
 c.drawImage(shot,257,520);c.strokeStyle='#b98d55';c.lineWidth=4;c.strokeRect(257,520,940,568)
 if(r.secret){sprite(c,'stamp',1104,701,174);text('福',616,74,green,1104)}
 text('「'+r.quote+'」',1159,55)
 text(r.prayed?'お詣りしました':'今回は未参拝',1250,55,green)
 for(let [i,key] of ['お小遣い','帰りの残金'].entries()){
  const y=1342+80*i
  text(key,y,49,ink,270,260,'left');text(yen(i?r.cash:r.initial),y,57,ink,1184,640,'right')
  c.fillStyle='#dcc197';c.fillRect(270,y+37,914,2)
 }
 if(r.gifts.length){
  const step=930/r.gifts.length
  r.gifts.forEach((g,i)=>{const x=727+step*(i-(r.gifts.length-1)/2);sprite(c,'omamori',x,1550,60);text(g,1583,48,red,x,step-8)})
 }else text(r.note,1540,51,red)
 text('ゴルダナの初詣代行',1660,46,green)
 text('#ゴルダナの初詣代行　#ゴルダナランナウェイ',1721,41)
 return canvas
}
