const engine=(()=>{
// Shared candidate engine; no DOM, no preselected ending.
const MAX=1_000_000_000_000;
const charms=['健康祈願','立身出世','家内安全','ゴルダナ繁栄','商売繁盛','学問成就','金運上昇','良縁祈願','道中安全'];
const endings={
1:'無事に初詣',2:'食べ歩きツアー',3:'寝正月の代行',4:'初仕事',5:'ゴルダナ大宴会',6:'境内占拠',7:'屋台の経営者',8:'ゴルダナ財閥',9:'参拝される側',10:'ゴルダナ教の誕生',11:'世界ゴルダナ祭り',12:'世界平和',13:'ゴルダナ元年',14:'お散歩してきた',15:'迷子なんダナ',16:'お守りのお土産',17:'大吉なんダナ！',18:'おみくじ研究家',19:'ご利益のおすそ分け',20:'大口奉納',21:'堅実なゴルダナ',22:'神社の人気者',23:'学士ゴルダナの初講義',24:'ゴルダナ御一行',25:'こたつ村',26:'ゴルダナ不動産',27:'世界有数の大企業',28:'お年玉配り',29:'ちくわ大使',30:'惑星567'};
const priority=[30,13,12,27,11,10,26,8,6,20,28,25,23,29,9,7,5,24,22,21,19,16,18,17,3,4,2,1,15,14];
function random(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const choice=(r,a)=>a[Math.floor(r()*a.length)];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function run(initial,seed,{trace=false}={}){
 if(!Number.isSafeInteger(initial)||initial<0||initial>MAX)throw Error('invalid allowance');
 const r=random(seed), s={initial,cash:initial,spent:0,earned:0,t:0,deadline:128+Math.floor(r()*40),arrived:false,prayed:false,lost:false,returned:false,joy:25,hunger:45,sleep:20,n:1,food:0,meals:0,chikuwa:0,nap:0,offered:0,wages:0,shops:0,sales:0,photos:0,charms:[],bought:0,gifted:0,draws:0,lucky:false,kotatsu:0,recipients:0,gifts:0,flags:{},counts:{},log:[],secret:initial===567};
 const traits=Object.fromEntries(['pray','food','sleep','social','work','faith','study','spend','wander'].map(k=>[k,0.08+4.5*r()**3]));
 const has=f=>!!s.flags[f], mark=f=>s.flags[f]=true, count=id=>s.counts[id]||0;
 const pay=n=>{if(!Number.isSafeInteger(n)||n<0||n>s.cash)throw Error('bad spend');s.cash-=n;s.spent+=n};
 const gain=n=>{s.cash+=n;s.earned+=n};
 const addJoy=n=>s.joy=clamp(s.joy+n,0,100);
 const buff=k=>Math.min(2,1.5**s.charms.filter(c=>({健康祈願:'sleep',立身出世:'work',家内安全:'pray',ゴルダナ繁栄:'social',商売繁盛:'work',学問成就:'study',金運上昇:'spend',良縁祈願:'social',道中安全:'pray'}[c]===k)).length);
 let pool=[];
 const groups={cleanse:'pray',offer:'pray',pray:'pray',charm:'pray',fortune:'study',research:'study',stallFind:'food',eat:'food',chikuwaEat:'food',meet:'social',share:'social',feast:'social',bulkFood:'social',split:'social',crowd:'social',sun:'sleep',nap:'sleep',kotatsuFind:'sleep',kotatsuSleep:'sleep',kotatsuAdd:'sleep',kotatsuVillage:'sleep',work:'work',stall:'work',addStall:'work',buyout:'work',land:'work',nationalBusiness:'work',worldBusiness:'work',mistaken:'faith',receivedOffering:'faith',shrine:'faith',nationalShrines:'faith',bigFestival:'faith',worldVisitors:'faith',conference:'faith',holiday:'faith',peace:'faith',calendar:'faith',planet:'faith',photo:'social',giveCharm:'social',lecture:'study',newYearMoney:'spend',chikuwaGive:'food'};
 let interests={}, distinct=0;
 function add(id,d,w,ok,fn){let g=groups[id];if(s.arrived&&g){d+=['worldVisitors','conference','holiday','peace','calendar','planet','nationalShrines','worldBusiness','nationalBusiness','bigFestival'].includes(id)?0:3; if(interests[g])w*=1.5;else if(distinct>=2&&!['pray','faith'].includes(g))w*=.26;else if(distinct>=1)w*=.65; if(id==='meet'||id==='photo')w*=.65; if(id==='split')w*=.6; if(id==='mistaken')w*=.85;
 if(['worldVisitors','conference','holiday','peace','calendar','planet','nationalShrines'].includes(id))w*=4.5;
 if(id==='shrine')w*=3.5;
 if(id==='work'&&s.cash>=5000)w*=s.cash>=10000000000?4.0:2.2;
 if(id==='stall'&&s.cash>=5000)w*=s.cash>=10000000000?5:2.5;
 if(['addStall','buyout','land','nationalBusiness','worldBusiness'].includes(id))w*=s.cash>=10000000000?7:3.8;
 if(id==='stallFind'&&s.cash>=5000)w*=1+traits.work*(s.cash>=10000000000?1.6:.65);
 if(id==='mistaken'&&s.cash>=100000000)w*=2.7;
 if(id==='receivedOffering'&&s.cash>=100000000)w*=2.0;
 if(id==='bigFestival')w*=2.2;
 if(['kotatsuAdd','kotatsuVillage','chikuwaGive','crowd'].includes(id))w*=1.9;
 if(id==='bulkFood')w*=1.4; }if(ok&&w>0&&s.t+d<=s.deadline)pool.push({id,d,w,fn})}
 let luckyDraw=false; function act(e){luckyDraw=false;const before={cash:s.cash,spent:s.spent,earned:s.earned,n:s.n,joy:s.joy,food:s.food,shops:s.shops,wages:s.wages,sales:s.sales,nap:s.nap,charms:s.charms.length,draws:s.draws,arrived:s.arrived,prayed:s.prayed,kotatsu:s.kotatsu,meals:s.meals,chikuwa:s.chikuwa};e.fn();let g=groups[e.id];if(g){if(!interests[g])distinct++;interests[g]=(interests[g]||0)+1;}s.t+=e.d;s.counts[e.id]=count(e.id)+1;
  // Business revenue is paid only for elapsed five-second ticks, using active stalls.
  if(s.shops&&e.id!=='stall'&&e.id!=='addStall'&&e.id!=='buyout'){const ticks=Math.floor(s.t/5)-Math.floor((s.t-e.d)/5);let gross=ticks*s.shops*(1000+Math.floor(r()*2001));s.sales+=gross;gain(Math.floor(gross*.6));}
  s.hunger=clamp(s.hunger+e.d*.55,0,100);s.sleep=clamp(s.sleep+e.d*.4,0,100);
  if(trace)s.log.push({id:e.id,luckyDraw,photos:s.photos,kotatsu:s.kotatsu,chikuwa:s.chikuwa,t:s.t,duration:e.d,variant:e.id==='walk'?['境内をゆっくり散策','門松を眺める','参道ですれ違うニンゲンさんに会釈','空を見上げる','足を止めて景色を観察','耳を揺らしててくてく'][((count('walk')-1)%6)]:undefined,before,cash:s.cash,n:s.n,prayed:s.prayed,spent:s.spent,earned:s.earned,charms:[...s.charms],food:s.food,shops:s.shops});
  if(s.cash!==initial+s.earned-s.spent||s.cash<0||!Number.isSafeInteger(s.cash))throw Error('ledger');
 }
 function raw(id,d,fn){act({id,d,fn})}
 raw('depart',5,()=>{});
 // Arrival is itself an event, and the route can be found after wandering.
 for(let i=0;i<4&&!s.arrived&&!has('lostReturn');i++){
  pool=[];add('arrive',5,traits.pray*2.0,true,()=>s.arrived=true);
  add('lost',7,traits.wander*1.5,!s.lost,()=>s.lost=true);
  add('directions',6,3.5,s.lost&&!has('directions'),()=>{mark('directions');addJoy(8)});
  add('arrive',5,has('directions')?7:0,s.lost,()=>s.arrived=true);
  add('lostReturn',8,traits.wander*.65,s.lost,()=>mark('lostReturn'));
  const e=weighted();act(e);
 }
 if(!s.arrived&&!has('lostReturn'))raw('arrive',5,()=>s.arrived=true);
 // The wandering ending includes a visible pleasant detour; no shrine events.
 if(!s.arrived){for(const [id,d] of [['neighborhoodWalk',12],['greetNeighbor',12],['watchBirds',12],['sunnySpot',12],['detourRest',16],['neighborhoodWalk',12]]){if(s.t+d<=120)raw(id,d,()=>{});}if(s.t<112)raw('neighborhoodWalk',112-s.t,()=>{});raw('return',8,()=>s.returned=true);return finish();}
 const T=k=>traits[k]*buff(k);
 function weighted(){let z=r()*pool.reduce((a,e)=>a+e.w,0);for(const e of pool){z-=e.w;if(z<0)return e;}return pool.at(-1)}
 while(s.t<s.deadline){
  pool=[];let left=s.deadline-s.t;
  // Actions, not outcome targets. Continue an open chain with elevated local weights.
  add('cleanse',4,T('pray')*3,!has('cleanse'),()=>{mark('cleanse');addJoy(5)});
  add('offer',3,T('pray')*4.0,has('cleanse')&&!has('offer'),()=>{let a=[5,50,100,500,10000,1000000,100000000].filter(x=>x<=s.cash);let v=a.length?(r()<.15*T('spend')?a.at(-1):choice(r,a.slice(0,Math.min(4,a.length)))):0;pay(v);s.offered+=v;mark('offer');addJoy(5)});
  add('pray',5,T('pray')*6,has('offer')&&!s.prayed,()=>{s.prayed=true;addJoy(15)});
  add('charm',6,T('pray')*1.6,s.cash>=500&&!s.bought,()=>{let n=Math.min(1+Math.floor(r()*3),Math.floor(s.cash/500));for(let i=0;i<n;i++){let c=choice(r,charms.filter(x=>!s.charms.includes(x)));pay(500);s.charms.push(c);s.bought++;}});
  add('fortune',4,T('study')*(s.draws?1.6:2.2),s.cash>=100&&s.draws<3,()=>{pay(100);s.draws++;if(r()<.22)s.lucky=luckyDraw=true});
  add('research',6,T('study')*4,s.draws===3&&!has('research'),()=>mark('research'));
  add('stallFind',3,T('food')*3,!has('stallFind'),()=>mark('stallFind'));
  add('eat',5,T('food')*(s.hunger>50?3:1.2),has('stallFind')&&s.cash>=100&&s.meals<6,()=>{let item=choice(r,[[100,15,10],[200,25,20],[300,30,20],[200,10,15],[400,35,25]].filter(x=>x[0]<=s.cash));pay(item[0]);s.meals++;if(item[1]===25)s.chikuwa++;s.hunger=clamp(s.hunger-item[1],0,100);addJoy(item[2]);s.sleep+=8;});
  add('chikuwaEat',5,T('food')*2,s.chikuwa>0&&s.chikuwa<3&&s.cash>=200,()=>{pay(200);s.chikuwa++;s.meals++;s.hunger=clamp(s.hunger-25,0,100);addJoy(20)});
  add('meet',5,T('social')*2.7,count('meet')<4,()=>{s.n+=2+Math.floor(r()*4);addJoy(15)});
  add('share',5,T('social')*2.5,s.n>=4&&s.cash>=100&&!has('share'),()=>{pay(100);s.food+=4;mark('share');addJoy(20)});
  add('feast',8,T('social')*3,has('share')&&s.food>=4&&!has('feast'),()=>{s.food-=4;mark('feast');addJoy(25)});
  add('bulkFood',6,T('food')*1.5,s.n>=8&&s.cash>=50000&&!has('bulkFood'),()=>{pay(50000);s.food+=200;mark('bulkFood');addJoy(25)});
  add('split',5,T('social')*2.5,s.joy>=80&&s.n<64&&count('split')<5,()=>{s.n*=2;addJoy(-30)});
  add('crowd',6,T('social')*5,s.n>=64&&!has('crowd'),()=>mark('crowd'));
  add('sun',3,T('sleep')*2,!has('sun'),()=>mark('sun'));
  add('nap',8,T('sleep')*(s.sleep>40?3.2:1.3),has('sun')&&count('nap')<3,()=>{s.nap+=8;s.sleep=clamp(s.sleep-60,0,100);addJoy(15)});
  add('kotatsuFind',4,T('sleep')*2.5,has('sun')&&!s.kotatsu,()=>s.kotatsu=1);
  add('kotatsuSleep',10,T('sleep')*3,s.kotatsu>0&&count('kotatsuSleep')<2,()=>{s.nap+=10;s.sleep=0;addJoy(25)});
  add('kotatsuAdd',5,T('sleep')*3,s.kotatsu>0&&s.kotatsu<3&&s.n>=4&&s.cash>=500,()=>{pay(500);s.kotatsu++});
  add('kotatsuVillage',8,T('sleep')*4,s.kotatsu>=3&&s.n>=8&&s.nap>=10&&!has('kotatsuVillage'),()=>mark('kotatsuVillage'));
  add('work',6,T('work')*2.6,has('stallFind')&&count('work')<3,()=>{gain(500);s.wages+=500;s.food++;addJoy(8)});
  add('stall',6,T('work')*3.2,s.wages>0&&s.cash>=5000&&!s.shops,()=>{pay(5000);s.shops=1});
  add('addStall',6,T('work')*6,s.shops>=1&&s.shops<3&&s.sales>=10000&&s.cash>=5000,()=>{pay(5000);s.shops++});
  add('buyout',8,T('work')*6,s.shops>=3&&s.shops<8&&s.cash>=1000000,()=>{pay(1000000);s.shops=8;mark('buyout')});
  add('land',9,T('work')*3.2,has('buyout')&&!has('land')&&s.cash>=100000000,()=>{pay(100000000);mark('land')});
  add('nationalBusiness',9,T('work')*3.8,has('buyout')&&!has('nationalBusiness')&&s.cash>=1000000000,()=>{pay(1000000000);mark('nationalBusiness')});
  add('worldBusiness',10,T('work')*6,has('nationalBusiness')&&!has('worldBusiness')&&s.cash>=10000000000,()=>{pay(10000000000);mark('worldBusiness')});
  add('mistaken',5,T('faith')*2.5,s.nap>0&&s.joy>=50&&!has('mistaken'),()=>mark('mistaken'));
  add('receivedOffering',5,T('faith')*6,has('mistaken')&&!has('receivedOffering'),()=>{gain(1000);s.food+=10;mark('receivedOffering');addJoy(15)});
  add('shrine',9,T('faith')*5,has('receivedOffering')&&!has('shrine')&&s.cash>=100000000,()=>{pay(100000000);mark('shrine')});
  add('nationalShrines',9,T('faith')*6,has('shrine')&&!has('nationalShrines')&&s.cash>=1000000000,()=>{pay(1000000000);mark('nationalShrines')});
  add('bigFestival',8,T('social')*5,s.n>=16&&s.food>=30&&!has('bigFestival'),()=>{s.food-=30;mark('bigFestival');addJoy(25)});
  add('worldVisitors',8,T('faith')*5,(has('nationalShrines')||has('bigFestival'))&&!has('worldVisitors'),()=>{mark('worldVisitors');addJoy(10)});
  add('conference',9,T('faith')*6,has('worldVisitors')&&!has('conference'),()=>mark('conference'));
  add('holiday',8,T('faith')*6,has('conference')&&!has('holiday'),()=>mark('holiday'));
  add('peace',8,T('faith')*4,has('conference')&&!has('peace'),()=>mark('peace'));
  add('calendar',8,T('faith')*4,(has('holiday')||has('peace'))&&!has('calendar'),()=>mark('calendar'));
  add('planet',9,T('faith')*6,has('calendar')&&has('peace')&&!has('planet'),()=>mark('planet'));
  add('photo',4,T('social')*1.6,s.photos<10,()=>s.photos+=3+Math.floor(r()*3));
  add('giveCharm',5,T('social')*2,s.charms.length>0&&s.n>=3,()=>{s.charms.splice(Math.floor(r()*s.charms.length),1);s.gifted++});
  add('lecture',7,T('study')*5,s.n>=6&&(has('research')||s.charms.includes('学問成就'))&&!has('lecture'),()=>mark('lecture'));
  add('newYearMoney',7,T('spend')*2.5,s.cash>=100000&&s.n>=11&&!has('newYearMoney'),()=>{pay(100000);s.gifts=100000;s.recipients=10;mark('newYearMoney')});
  add('chikuwaGive',7,T('food')*5,s.chikuwa>=3&&s.n>=11&&s.cash>=2000&&!has('chikuwaGive'),()=>{pay(2000);mark('chikuwaGive')});
  add('walk',9,3.0,true,()=>{});
  // After the minimum runtime, finish by choice rather than force a fresh arc.
  if(s.t>=96)add('homeward',5,(4+(s.t-96)*.28)*(has('worldVisitors')&&!has('planet')?.55:1),true,()=>mark('homeward'));
  if(!pool.length)break;
  act(weighted());if(has('homeward'))break;
 }
 // The return journey fills only a small remaining interval; world events can end remotely.
 if(s.t<112)raw('walk',112-s.t,()=>{});
 if(s.n>=16&&!has('crowd')&&!has('planet')&&r()<.65)raw('groupReturn',5,()=>mark('groupReturn'));
 raw('return',8,()=>s.returned=true);
 return finish();
 function finish(){
  const hit={
   1:s.prayed,2:s.meals>=3,3:s.nap>=16,4:s.wages>=1500,5:has('feast')&&s.n>=4,6:has('crowd'),7:s.shops>=1,8:has('buyout'),9:has('receivedOffering'),10:has('shrine'),11:has('holiday'),12:has('peace'),13:has('calendar'),14:s.arrived&&!s.prayed,15:!s.arrived&&s.lost,16:s.returned&&s.charms.length>=1,17:s.lucky,18:has('research'),19:s.bought>0&&s.gifted===s.bought,20:s.offered>=1000000,21:s.initial>=100000000&&s.charms.length>=1&&s.spent<=1000,22:s.photos>=10,23:has('lecture'),24:has('groupReturn'),25:has('kotatsuVillage'),26:has('land'),27:has('worldBusiness'),28:s.recipients>=10&&s.gifts>=100000,29:has('chikuwaGive'),30:has('planet')};
  const ending=priority.find(x=>hit[x]);if(!ending||!s.returned||s.t<120||s.t>180||s.cash!==initial+s.earned-s.spent)throw Error('invalid final '+JSON.stringify({ending,t:s.t,seed,initial}));
  return {...s,ending,eligible:priority.filter(x=>hit[x])};
 }
}

return {run,endings}
})()