// 画面上の行き先と台詞。判定はすべて engine.run が行う。
const spots={
 町角:[626,766],帰り道:[805,766],鳥居:[724,763],手水舎:[293,345],拝殿:[724,356],授与所:[985,424],屋台:[360,642],参道:[724,616],日だまり:[486,783],こたつ:[1092,714],広場:[1092,938],境内:[720,790],世界:[720,790],宇宙:[720,790]
}
const highlights='- pray eat|chikuwaEat nap|kotatsuSleep work feast crowd stall buyout receivedOffering shrine holiday peace calendar walk|arrive lost charm fortune research giveCharm offer charm photo lecture groupReturn kotatsuVillage land worldBusiness newYearMoney chikuwaGive planet'.split(' ')
const quotes='お詣りできたんダナ！/おなかいっぱいなんダナ！/いい初夢を見たんダナ/働いたらぽかぽかなんダナ/みんなで食べるとおいしいんダナ！/どこを見ても仲間なんダナ！/いらっしゃいなんダナ！/屋台はぜんぶダナのお店！/拝まれちゃったんダナ/神社ができたんダナ！/今日はみんなお休みなんダナ！/仲良しがいちばんなんダナ/今年が元年なんダナ！/お散歩日和だったんダナ/寄り道も楽しいんダナ/大事に持ってきたんダナ！/大吉なんダナ！/ずいぶん詳しくなったんダナ/福をわけてきたんダナ！/願いも大きいんダナ！/お財布も無事なんダナ！/かわいく撮れたかな？/耳をよく立てて聞くんダナ！/ただいまなんダナ！/ぬくぬくなんダナ〜/ここからここまでなんダナ！/世界中にお店があるんダナ！/お年玉なんダナ！/ちくわをどうぞなんダナ！/星まで笑ってるんダナ！'.split('/')
// 固定物の足元と余裕を含む進入禁止域。上の通路は手水舎・拝殿前。
const blocked=[
 [0,0,1448,312],[0,313,155,1086],[1300,313,1448,1086],
 [155,375,531,598],[873,532,1300,696],[803,388,899,500],
 [0,837,380,1086],[1140,832,1448,1086],
 [490,802,662,1086],[786,802,958,1086],[967,753,1210,898]
]
function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
function clearPath(a,b){
 return !blocked.some(rect=>{
  let lo=0,hi=1
  for(let k=0;k<2;k++){
   const diff=b[k]-a[k]
   if(!diff){if(a[k]<rect[k]||a[k]>rect[k+2])return false;continue}
   const u=(rect[k]-a[k])/diff,v=(rect[k+2]-a[k])/diff
   lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))
  }
  return lo<=hi
 })
}
const junctions=[[570,345],[724,350],[966,350],[552,633],[724,620],[834,518],[845,732],[430,750],[724,750],[963,733],[963,924]]
function route(a,b){
 if(clearPath(a,b))return [b]
 const nodes=[a,...junctions,b],cost=nodes.map(()=>Infinity),prev=[],done=new Set()
 cost[0]=0
 while(true){
  let i=-1
  for(let j=0;j<nodes.length;j++)if(!done.has(j)&&cost[j]<(cost[i]??Infinity))i=j
  if(i<0)throw Error('通行不可 '+a+' → '+b)
  if(i===nodes.length-1){
   const path=[]
   while(i){path.unshift(nodes[i]);i=prev[i]}
   return path
  }
  done.add(i)
  nodes.forEach((n,j)=>{
   const d=cost[i]+distance(nodes[i],n)
   if(d<cost[j]&&clearPath(nodes[i],n)){cost[j]=d;prev[j]=i}
  })
 }
}
function journey(initial,seed){
 const result=engine.run(initial,seed,{trace:true}),id=result.ending,scenes=[]
 let ownedLand=false,x=542,y=766,flip=false,moment,walk=0,streetStep=0,heading=1
 // 外見だけを旅の種と役割から決める。神様と間違えた人とお供えの人は同じ外見。
 const background=(seed>>>0)%3
 const roles={directions:1,greetNeighbor:2,photo:1,walk:0,mistaken:2,receivedOffering:2}
 for(const e of result.log){
  const cost=e.spent-e.before.spent
  const food=e.chikuwa>e.before.chikuwa?'chikuwa':({100:'mikan',200:'amazake',300:'mochi',400:'zenzai'})[cost]
  const dish={chikuwa:'ちくわ',mikan:'みかん',amazake:'甘酒',mochi:'お餅',zenzai:'ぜんざい'}[food]
  const out=!e.before.arrived&&e.id!=='arrive'
  const events={
   depart:['町角','「いってくるんダナ〜！」','walk'],arrive:['鳥居','鳥居をくぐって、いざ初詣！','walk'],
   lost:['帰り道','あれれ、神社はどっち？','ear_wiggle'],directions:['町角','道を教えてもらった！','jump'],lostReturn:['帰り道','今日は近所をお散歩しよう。','walk'],
   neighborhoodWalk:['町角','ぽかぽかの道をてくてく。','walk'],greetNeighbor:['町角','ご近所さんに新年のごあいさつ。','ear_wiggle'],
   watchBirds:['町角','小鳥の声に耳をすませた。','ear_wiggle'],sunnySpot:['帰り道','日なたでひと休み。'],detourRest:['帰り道','寄り道ついでに、すやすや。','sleep'],
   cleanse:['手水舎','ゴルダナは手水舎で耳を洗っている！','ear_wiggle'],
   offer:['拝殿',cost?'お賽銭は'+yen(cost)+'！':'お賽銭なしでお詣りの準備。','idle',cost?'coin':''],
   pray:['拝殿','ニンゲンさんの幸せをお祈り中。','ear_wiggle'],
   charm:['授与所',e.charms.join('・')+'のお守りを購入！','jump','omamori'],
   fortune:['授与所',e.luckyDraw?'おみくじは大吉！':'おみくじをじっくり読んだ。',e.luckyDraw?'jump':'idle','omikuji'],
   research:['授与所','おみくじをじっくり研究中。','ear_wiggle','omikuji'],
   stallFind:['屋台',e.cash<100?'屋台を発見。みかんは100円、今日は見るだけ。':'屋台からいいにおい！','ear_wiggle'],
   eat:['屋台',dish+'を味わっている！','eat',food],chikuwaEat:['屋台','ちくわをおかわり！','eat','chikuwa'],
   meet:['境内','仲間に出会った！　ゴルダナは全部で'+e.n+'匹！','jump'],
   share:['境内','みんなの分のごちそうを用意！','idle','food_pile'],
   feast:['広場','ゴルダナたちの大宴会！','jump','', 'party'],
   bulkFood:['屋台','ごちそうをどっさり買い込んだ！','jump','food_pile'],
   split:['境内','ゴルダナは嬉しくなって分裂した！　'+e.n+'匹！','jump'],
   crowd:['境内','境内はゴルダナでいっぱい！　'+e.n+'匹！','jump'],
   sun:['日だまり','ここ、あったかいんダナ〜。','ear_wiggle'],nap:['日だまり','日なたでお昼寝。','sleep'],
   kotatsuFind:['こたつ','こたつを発見！','jump'],kotatsuSleep:['こたつ','ぬくぬく、すうすう…。','sleep'],
   kotatsuAdd:['こたつ','こたつが'+e.kotatsu+'台になった！','jump'],kotatsuVillage:['こたつ','みんなのこたつ村が誕生！','jump'],
   work:['屋台','お手伝いで500円もらった！','jump','coin'],stall:['屋台','自分の屋台を開いた！','jump'],
   addStall:['屋台','お店が増えて'+e.shops+'軒に！','jump'],buyout:['屋台','屋台を全8軒買い取った！','jump','banknotes'],
   land:['屋台','屋台の次は土地を買った！','jump','banknotes'],
   nationalBusiness:['屋台','全国にお店が広がった！','jump','banknotes'],
   worldBusiness:['世界','海を越えて世界に進出！','jump','','world'],
   mistaken:['日だまり','神様と間違えられた！','ear_wiggle'],receivedOffering:['日だまり','お供え物をいただいた！','jump','food_pile'],
   shrine:['日だまり','ゴルダナ神社が完成！','jump'],nationalShrines:['日だまり','全国にゴルダナ神社が建った！','jump'],
   bigFestival:['広場','みんなでお祭り！','jump','','party'],
   worldVisitors:['世界','世界中からお客さんが来た！'],conference:['世界','ゴルダナの世界会議が開幕！'],
   holiday:['世界','世界共通のお祭りの日ができた！'],peace:['世界','世界平和を宣言！'],calendar:['世界','今日からゴルダナ元年！'],
   planet:['宇宙','星の名前も「惑星567」に！','jump','','planet'],
   photo:['境内','写真を撮ってくれたニンゲンさんは延べ'+e.photos+'人','jump'],
   giveCharm:['境内','仲間にお守りをおすそ分け。','idle','omamori'],
   lecture:['広場','ゴルダナ先生の初講義！','jump','','party'],
   newYearMoney:['境内','仲間10匹にお年玉！','jump','banknotes'],chikuwaGive:['境内','仲間10匹にちくわを配った！','jump','chikuwa'],
   walk:['参道',e.variant,'walk'],homeward:['参道','そろそろ帰ろうかな？','ear_wiggle'],
   groupReturn:['境内','みんなで帰ろう！','jump'],return:[out?'帰り道':'鳥居','「ただいまなんダナ！」','walk']
  }
  let [place,line,pose='idle',item='',kind=place==='世界'?'world':'']=events[e.id]
  let [tx,ty]=spots[place]
  let visitor=['greetNeighbor','directions','photo','mistaken','receivedOffering'].includes(e.id)
  if(e.id==='walk'){
   const n=walk++%6
   ;[tx,ty]=[[724,560],[431,1008],[724,504],[724,726],[724,558],[724,738]][n]
   if(n===1){place='門松';kind='gate'}
   visitor=n===2
   pose=[0,5].includes(n)?'walk':'ear_wiggle'
   if(pose==='walk'&&y===ty)ty-=100
  }
  if(e.id==='depart')tx=857
  if(out&&!['depart','return'].includes(e.id)){
   const stroll=pose==='walk',step=streetStep++
   const span=stroll?[478,361,513,406][step%4]:[156,208,129][step%3]
   if(x+heading*span>1440||x+heading*span<220)heading*=-1
   tx=x+heading*span;ty=[536,592,514,561,612][step%5]
  }
  if(e.id==='land')ownedLand=true
  const streetLine=['arrive','lost','directions'].includes(e.id)?'初詣へてくてく。':'近所をてくてく。'
  const base={guest:(background+(visitor?roles[e.id]:0))%3,land:ownedLand,coins:e.id==='offer'?[0,5,50,100,500,10000,1000000,100000000].indexOf(cost):0,source:e.id,event:e.id,place:out&&e.id!=='return'?'住宅街':place,line:e.id==='neighborhoodWalk'?streetLine:line,pose,item,kind:out?'outside':place==='鳥居'?'gate':kind,visitor,count:e.n-1,lecture:e.id==='lecture',shops:e.shops,kotatsu:e.kotatsu,cash:e.cash}
  function push(nx,ny,duration,extra={}){
   if(Math.abs(nx-x)>Math.max(8,Math.abs(ny-y)*.12))flip=nx>x
   const s={...base,fromX:x,fromY:y,x:nx,y:ny,duration,flip,...extra}
   scenes.push(s);x=nx;y=ny;return s
  }
  let d=e.duration
  function travel(points,time,text,area=''){
   const lengths=points.map(([a,b],i)=>distance(i?points[i-1]:[x,y],[a,b]))
   const sum=lengths.reduce((a,b)=>a+b,0)
   if(!sum)return
   points.forEach(([a,b],i)=>{
    if(lengths[i])push(a,b,time*lengths[i]/sum,{land:ownedLand&&e.id!=='land',coins:0,event:'move',guest:background,place:area==='outside'?'住宅街':area==='house'?'帰り道':'移動中',line:area==='outside'?streetLine:text,pose:'walk',kind:area,item:'',visitor:false,cash:e.before.cash,count:0,shops:e.before.shops,kotatsu:e.before.kotatsu})
   })
   d-=time
  }
  if(e.id==='arrive'){
   if(!streetStep)travel([[590,554]],1.85,streetLine,'outside')
   x=724;y=1075
  }
  if(e.id==='depart'){
   x=724;y=490
   push(724,1040,d,{kind:'house',place:'おうち'})
   x=263;y=530;continue
  }
  if(e.id==='return'){
   if(!out){
    travel(route([x,y],[724,760]),2.6,'鳥居へ向かう。')
    travel([[724,1075]],2.1,'鳥居をくぐって帰り道へ。','gate')
    x=865;y=766
   }
   x=724;y=1040
   travel([[724,490]],d-1.65,'帰り道をてくてく。','house')
   push(x,y,d,{place:'おうち',pose:'jump',kind:'house'})
   continue
  }
  if(['nationalBusiness','nationalShrines'].includes(e.id)){base.kind='national';base.place='全国'}
  if(kind==='world'||kind==='planet'||base.kind==='national'){tx=x;ty=y}
  const path=out?[[tx,ty]]:route([x,y],[tx,ty])
  if(pose==='walk'&&path.length>1){
   travel(path.slice(0,-1),d*.5,'参道へ向かう。')
  }else if(pose!=='walk'&&distance([x,y],[tx,ty])>0){
   travel(path,Math.min(d*.45,Math.max(1.1,distance([x,y],[tx,ty])/190)),place==='町角'?'近所をてくてく。':place+'へ、てくてく。',out?'outside':'')
  }
  if(place==='門松'||visitor)flip=true
  if(place==='授与所'||place==='屋台')flip=false
  const scene=push(tx,ty,e.id==='cleanse'?d-1.8:d)
  if(e.id==='cleanse')push(tx,ty,1.8,{line:'「きれいになったんダナ〜！」',pose:'jump',event:'clean'})
  if(highlights[id].split('|').includes(e.id)&&(id!==17||e.luckyDraw))moment=scene
 }
 // 参道の常駐人物と、別の場所で出会う人を区別する。
 const actor=s=>!s?'':s.visitor&&s.event!=='walk'
  ?(['mistaken','receivedOffering'].includes(s.event)?'offering':s.event)
  :s.kind==='outside'?'':'path'
 for(let i=0;i<scenes.length;i++){
  const s=scenes[i],a=actor(s),prev=actor(scenes[i-1]),next=actor(scenes[i+1])
  if((a&&prev&&prev!==a)||(s.visitor&&!prev))s.guestIn=true
  if((a&&next&&next!==a)||(s.visitor&&!next))s.guestOut=true
 }
 if(!moment)throw Error('missing scene '+id)
 return {scenes,total:result.t,record:{id,initial,name:engine.endings[id],cash:result.cash,prayed:result.prayed,gifts:result.charms,secret:result.secret,quote:quotes[id-1],moment,time:Math.min(moment.duration*.72,2.1),note:result.n>1?'仲間と一緒に '+result.n+'匹':result.meals?'食事 '+result.meals+'回':'お出かけ '+result.t+'秒'}}
}
