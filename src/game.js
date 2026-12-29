const $=id=>document.getElementById(id), E=$('lens'), primary=$('act'),aux=$('aux'),alt=$('alt');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=x=>(x=clamp(x),x*x*(3-2*x)),damp=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const timecode=t=>[Math.floor(t/60),Math.floor(t%60)].map(x=>('0'+x).slice(-2)).join('∶');
const areas=['hall','window','bath','box'],names={hall:'走道',window:'窗边',bath:'卫生间',box:'管井',out:'门口',landing:'楼道',stairs:'楼梯间'};
const rooms={hall:0,box:0,window:1,bath:2,landing:3,stairs:4};
const pairs={hall:['wet'],box:['wet'],window:['window','print'],bath:['bath','flood'],landing:['landing','lower'],stairs:['stairs']};
const canvas=document.createElement('canvas');canvas.width=836;canvas.height=471;
const pen=canvas.getContext('2d');
let muted=false,soft=matchMedia('(prefers-reduced-motion: reduce)').matches;
let page='',audio,space,S,busy=false,last=0,raf,drag=null;
const player=()=>S&&!page&&!busy;
const sound=(...a)=>{
 if(S&&a[0].startsWith('drop')&&S.room==='bath')S.splash=S.t+.12;
 return audio?.sound(...a);
};
const rnd=(n)=>Math.sin(n*1.638)*.5+.5;
const scene=()=>S.room,done=(r)=>S.pass===0?!!S.initial[r]:S.pass===1?S.tests[r]!==undefined:!!S.found[r];
const all=()=>areas.every(done),count=()=>areas.filter(done).length;
function settings(){
 document.querySelectorAll('.volume').forEach(b=>{
  b.innerHTML=icon(muted?'quiet':'speaker')+(muted?'开启声音':'静音');
  b.onclick=()=>{muted=!muted;audio?.silence(muted);settings()};
 });
 document.querySelectorAll('.comfort').forEach(b=>{
  b.textContent='轻缓模式';b.setAttribute('aria-pressed',soft);
  b.onclick=()=>{soft=!soft;settings()};
 });
}
const letters=[
 ['姐的留言','你到十二楼了吧？\n\n妈搬走快一年了，楼下又有人报漏水。两套房的钥匙都在你那儿。长的开楼上，短的开楼下。\n\n先敲三下再开门。她的老规矩。','走道、窗边、卫生间和管井各留张动态照片。蓝胶带是我上回给师傅留的。'],
 ['姐的留言','楼下空着好些年了。户型一样，漏的地方应该也对得上。\n\n两层之间的水管挨着楼梯。下去的时候替我听听，是哪一头在响。','十一楼的电闸没开。把十二楼的照片调出来，和楼下同一个位置对一对。不同的地方留个记号。'],
 ['姐的留言','短钥匙先别拔。\n\n我想起来了，十一楼换过锁。能开的那把还在我手里。\n\n先把楼上那组照片往前后拖一拖。挑两处，给我各留一张。','回十二楼看看水到哪儿了。走道、窗边、卫生间都得查。'],
 ['旧短信　妈','我听见你上楼了。\n\n手上要是拎着东西，就照旧敲三下，我从里面给你开。',''],
 ['姐的留言','明早我去收钥匙。\n\n两张照片给我留着，一张是你进屋的时候，一张是你出来的时候。','']
];
function folder(){
 const s=S;
 if(s.pass===0)return all()?'四处已拍，去门口下楼。':'十二楼还没拍的地方　'+areas.filter(r=>!done(r)).map(r=>names[r]).join('、');
 if(s.pass===1)return all()?'比对完成，回十二楼。':'用楼上的照片比对　'+areas.filter(r=>!done(r)).map(r=>names[r]).join('、');
 return s.gate?'回管井听一听。':'回到走道、窗边和卫生间，查清水迹的去向。';
}
function note(n,callback){
 S.note=n;S.readCallback=callback;openPage('note');
}
// Each dynamic print is rebuilt from the exact projection of its exposure.
// The centre frame is the unchanged upstairs shot. Seeking can be done out of order.
function loadPrint(r){
 const s=S;
 s.study=r;$('reel').classList.toggle('high',r==='bath'||r==='hall');space.pair(...pairs[r]);set('film');
 s.seek=s.saved[r]?.u??.5;s.lastSeek=s.seek;
 s.earliest=s.latest=s.seek;s.key='';
 $('time').value=Math.round(s.seek*300);controls();render(0);
}
function moveFilm(u){
 const s=S;
 u=clamp(u);s.earliest=Math.min(u,s.earliest);s.latest=Math.max(u,s.latest);
 const threshold=s.study==='box'?.79:.68;
 if((s.seek-threshold)*(u-threshold)<=0 && s.t-s.tick>.35){
   s.tick=s.t;sound(({window:'wipe1',hall:'heel1',box:'lock',bath:'drop1'})[s.study],-.13,.58,.79,2740,.55);
 }
 s.seek=u;$('time').value=Math.round(u*300);
}
$('time').oninput=()=>{if(player()&&S.mode==='film'){S.help=false;moveFilm(+$('time').value/300);}};
function projectPrint(){
 const s=S,r=s.study,p=s.initial[r],u=s.seek,v=p.view;
 const a=ease((u-.53)/.41),b=ease((.475-u)/.4);
 const q={...v,look:[v.look[0]+b*13,v.look[1]-b*9],time:p.t+3*(u-.5)};
 if(r==='window'){q.water=a;q.wipe=b*.66;}
 if(r==='bath'){q.water=a;q.torch=b*.52;}
 if(r==='hall'){q.swing=.21*a;q.inside=1;q.on=1-b*.74;q.water=a*.7;q.leak=0;q.lever=ease((u-.56)/.25)*(1-ease((u-.81)/.17));}
 if(r==='box'){q.swing=(1-b*.29)*(1-a*.91);q.spot=1-.78*a;q.beam=[-144*a,-36+271*a];q.detail=a>.55?1:0;}
 space.draw(q);
 $('offset').textContent='1204　'+names[r]+'　'+(u<.5?'−':u>.5?'+':'')+Math.abs((u-.5)*3).toFixed(2)+' 秒';
 $('black').style.opacity=0;$('focus').hidden=$('sub').hidden=true;
}
function keepPrint(){
 const s=S,r=s.study;
 projectPrint();
 const data={u:s.seek,room:r,pass:0,t:s.initial[r].t,label:names[r]+' · 留印',src:space.shot()};
 s.saved[r]=data;sound('release',.11,.57,1.05);s.cool=s.t+.43;
 const k=Object.keys(s.saved);
 if(k.length===2){
    s.chosen=k[0];s.other=k[1];s.photos.push(...Object.values(s.saved));
    enter('landing','leave');
 }else loadPrint(s.order.find(id=>!s.saved[id]));
}
function beginPrints(){
 const s=S;
 s.order=Array.from(new Set(s.path)).sort((a,b)=>Number(s.tests[b])-Number(s.tests[a]));
 s.saved={};s.tick=-10;s.exposed={};
 loadPrint(s.order[0]);
}
function syncPrints(){
 // The moving frame has leaked into the old still. Keep its original available for comparison.
 const s=S;
 for(const r of Object.keys(s.saved)){
   const p=s.initial[r];p.original=p.src;space.pair(...pairs[r]);
   s.study=r;s.seek=s.saved[r].u>.78?.04:.99;projectPrint();p.src=space.shot();
 }
 space.pair(...pairs.stairs);
}
function shot(label,room=scene(),initial=false){
 const p={label,room,t:S.t,src:space.shot(),pass:S.pass};
 if(S.photos.length>=48){
   const i=S.photos.findIndex(item=>!Object.values(S.initial).includes(item)&&!item.original&&!item.label.includes('留印'));
   if(i>=0)S.photos.splice(i,1);
 }
 S.photos.push(p);if(initial){p.view=structuredClone(space.view);S.initial[room]=p;}
 S.flash=S.t;S.cool=S.t+.86;sound('release',.12,.62,1.32,7000,.13);return p;
}
function cue(id,time,fn){
 if(S.age>=time&&!S.fired[id]){S.fired[id]=true;fn();}
}
function whisper(line,len=3.5){S.line=line;S.until=S.t+len;}
function set(m){
 drag=null;const s=S;
 s.mode=m;s.age=0;s.fired={};s.auto=null;s.goal=null;s.drive=0;s.panX=0;s.panY=0;
 s.key='';s.help=false;s.cool=Math.max(s.cool,s.t+.18);s.gaze=0;s.aimed=false;
 if(m==='compare'||m==='exposure'){
    s.negative=false;s.checkedPrint=false;
    s.split=.48;s.left=.48;s.right=.48;s.frozenLook=[s.x,s.y];$('reference').src=m==='compare'?s.initial[s.room].src:s.saved[s.room].src;
    $('split').querySelector('b').textContent=m==='compare'?'十二楼':'留印';
    $('split').querySelector('em').textContent='现场';
 }
 if(m==='stairs'){s.distance=0;s.walking=false;s.steps=0;s.rested=false;}
 if(m==='open'){s.angle=0;s.beam=[-90,115];s.trace=[];}
 if(m==='inspect'){s.aim=0;s.beam=[-104,170];}
 if(m==='echo'){s.far=0;s.lean=false;s.scanned=0;}
 if(m==='light'){s.sign=0;}
 if(m==='respond')s.darkAt=0;
 if(m==='sill'){s.clean=0;s.wiped=[];pen.clearRect(0,0,836,471);space.trace(canvas);}
 if(m==='tap'){s.pattern=[];}
 if(m==='trail'){s.track=0;s.wet=.17;s.torch=0;}
 if(m==='search'){s.wet=0;s.beam=[-116,112];s.glassLamp=1;}
 if(m==='morse'){s.windows=[];s.beam=[0,0];}
 if(m==='answerGlass'){s.wet=0;s.glassLamp=0;s.glassEnd=2.53+clamp(s.windows[2]-s.windows[1],.34,2.15)+clamp(s.windows[1]-s.windows[0],.34,2.15);}
 if(m==='drain'){s.hold=false;s.dry=0;s.wet=1;}
 if(m==='pool'){s.wet=.02;s.dry=1;sound('gurgle',-.09,.52,1.09,2100,.55);}
 if(m==='light'&&s.pass===2)s.wet=.17;
 if(m==='find'){s.aim=0;s.beam=[0,120];}
 if(m==='drip')s.listenCount=0;
 if(m==='portal'){s.z=495;s.inside=0;s.angle=0;s.doorGlow=1;}
 if(m==='entry')s.angle=0;
 if(m==='recall'){s.response=[];s.attempt=0;}
 if(m==='choice')s.response=[];
 $('split').hidden=!['compare','exposure'].includes(m);$('reel').hidden=m!=='film';
 if(m==='key')sound('brass',.29,.64);
 if(m==='find'||m==='inspect')s.beam=[-111,145];
 if(m==='sill')s.wet=0;
 controls();
}
const nextAfter=r=>(S.pass===2?{window:'search',hall:'light',bath:'drain',box:'open'}:{window:'sill',hall:'light',bath:'find',box:'open'})[r];
function enter(r,m){
 const s=S;s.room=r;s.glassLamp=1;space.pair(...pairs[r]);s.x=0;s.y=20;s.zoom=1;s.z=r==='box'?495:0;s.angle=0;s.splash=-10;
 s.inside=1;s.beam=[0,70];s.flash=-9;s.leak=0;s.shadow=-260;s.quiet=1;s.torch=0;s.wet=0;s.line='';
 s.changeAt=s.t;s.actor=0;s.second=1;s.far=0;s.spot=0;s.scan=0;
 if(r==='window')s.wet=0;
 if(r==='bath')s.wet=s.pass===2?1:0;
 if(r==='hall'&&s.pass===2)s.wet=.18+.18*count();
 if(r==='landing'&&s.pass===1)s.wet=1;
 if(r==='box')s.leak=s.gate?.84:0;
 if(s.pass===2&&areas.includes(r)&&!s.gate){
   if(r===s.chosen)sound('gurgle',-.15,.66,.81,2300,.61);
   else if(r===s.other)sound('drop1',.51,.69,.72,1800,.69);
 }
 if((!m||m==='seam')&&s.pass===2&&s.saved?.[r]&&!s.exposed[r])m='exposure';
 set(m||nextAfter(r));render(0);
}
function travel(r,m,d=4.7,cb){
 const s=S;
 s.from=s.room;s.to=r;s.dest=m;s.travelTime=d;s.arrive=cb;s.prevZ=s.z;s.departZoom=s.zoom;
 s.startX=s.x;s.startY=s.y;s.transit=true;s.until=0;set('move');
}
function goto(r){
 if(!player()||S.t<S.cool)return;
 if(S.mode==='film'){if(r!=='out')loadPrint(r);return;}
 if(!canRoam())return;
 const s=S;
 if(r===s.room&&s.mode!=='compare'&&s.mode!=='saved')return;
 if(r==='out'){
   if(s.pass<2&&!all()){openPage('log');return;}
   if(s.pass===2&&!s.gate){openPage('log');return;}
   if(s.pass===2){r='box';}else{
     s.afterClose=()=>travel('landing','leave',5.2,()=>note(s.pass+1,s.pass===1?beginPrints:null));
     if(s.angle>.006){set('close');door(0);}else s.afterClose();
     return;
   }
 }
 const transfer=()=>{
     const target=s.pass===2&&r==='box'&&s.gate?'seam':null;
     travel(r,target,s.room==='hall'||r==='hall'?4.32:5.9);
 };
 s.afterClose=transfer;
 if(s.angle>.006){set('close');door(0);}else transfer();
}
function canRoam(){return ['light','sill','find','inspect','open','shut','ready','saved','compare','probe','drip','glass','trail','retake','record','search','morse','answerGlass','drain','pool','tracks'].includes(S.mode);}
function arrived(){
 const s=S,r=s.room;
 if(s.pass===0){
   shot(names[r],r,true);s.path.push(r);
   if(r==='box'){s.original=s.trace.slice();s.afterClose=()=>set('saved');set('shut');}
   else set('saved');
 }else if(s.pass===1){
    set('compare');
 }else{
   shot(names[r]+' · 回看');s.found[r]=true;
   if(['window','bath','hall'].every(x=>s.found[x]))s.gate=true;
   if(r==='box'){s.afterClose=()=>set('saved');set('shut');}else set('saved');
 }
}
function verdict(flag){
 const s=S,r=s.room;
 s.tests[r]=flag;
 
 shot(names[r]+(flag?' · 有别':' · 相同'));
 if(r==='box'){s.afterClose=()=>set('saved');set('shut');}else set('saved');
}
function show(title,hint,a='',b='',c='',enable=true){
 const s=S,k=[title,hint,a,b,c,enable,s.mode,s.room,muted].join('|');if(k===s.key)return;s.key=k;
 $('section').textContent=title;$('task').textContent=hint;
 for(const [el,l] of [[primary,a],[aux,b],[alt,c]]){el.hidden=!l;el.textContent=l}
 primary.disabled=!enable;
 const film=s.mode==='film',nav=canRoam()||film;$('route').classList.toggle('frame',film);
 const msg=s.room==='stairs'?'楼梯间':(s.pass===1?'1104':'1204')+'　'+names[s.room];
 $('address').textContent=film?'十二楼　动态照片':msg;
 for(const el of $('route').children){
   const r=el.dataset.r;el.hidden=!nav;
   const current=r===(film?s.study:s.room);
   if(film){el.classList.toggle('selected',current);el.classList.toggle('visited',!!s.saved[r]);el.disabled=r==='out'||current;if(r==='out')el.textContent=Object.keys(s.saved).length+' / 2';continue;}
   el.classList.toggle('selected',current);el.classList.toggle('visited',r!=='out'&&done(r));
   el.disabled=current&&!['compare','saved'].includes(s.mode);
   if(r==='out')el.textContent=s.pass===2?(s.gate?'管井门':'进度'):all()?(s.pass?'上楼':'下楼'):'进度';
 }
 $('route').classList.toggle('empty',!nav);
 E.style.cursor=({compare:'ew-resize',sill:'grab',open:'grab',inspect:'crosshair',find:'crosshair',portal:'grab',tap:'pointer',glass:'grab',shut:'grab',echo:'pointer'})[s.mode]||'default';
}
function controls(){
 if(!S)return;
 const s=S,m=s.mode,r=s.room,n=names[r],t=s.age,p=s.pass,lit=s.lamp,go=s.t>s.cool;
 const action=(a,b='',c='',hint='',title=n,enabled=true)=>show(title,hint,a,b,c,enabled&&go);
 const hint=()=>count()===4?'四处已齐':areas.filter(x=>!done(x)).map(x=>names[x]).join('、');
 switch(m){
 case 'film':{
     const seen=s.earliest<.24&&s.latest>.76;
     return action(seen?'留这一帧':s.help?'播放中':'播放动态照片',seen?'再放一次':'',seen?'回到快门':'','拖动时间轴，选两处各留一张',names[s.study],!s.help);
 }
 case 'close':return show(n,'');
 case 'tap':return action('敲门','','','敲三下　'+s.pattern.length+' / 3','1204');
 case 'key':return action('用长钥匙','再敲一次','','','1204');
 case 'entry':return show(s.pass===1?'1104':'1204','','');
 case 'move':return show(names[s.to]||'走道','','');
 case 'light':
   if(p===2)return action(lit?'关灯':'开灯',lit?'照地面':'','','沿着地上的水往里找',n);
   if(p===1)return action(lit?'关灯':'开灯',s.sign&&!s.relay?'调出原照':'','','看清门框和地面');
   return action(lit?'关灯':'开灯',lit&&s.sign?'拍走道':!lit&&!s.sign?'拍暗处':'','','明、暗各留一张');
 case 'trail':return action('照向下一块砖','退回开关','','在地面移动光束',n,s.t>=s.stepUntil);
 case 'tracks':return action('拍下脚印','退回开关','','',n,t>1.75);
 case 'search':return action(s.help?'对焦中':'对焦','看相册','','在楼群里找一扇亮灯的窗',n,!s.help);
 case 'morse':return action('敲玻璃','再看远处','','试着敲三下　'+s.windows.length+' / 3',n);
 case 'answerGlass':return action('拍下玻璃','再敲一次','','',n,t>s.glassEnd+1.75);
 case 'drain':return action(s.help?'按住了':'按住地漏','凑近听','','按住水中的蓝胶带',n,!s.help);
 case 'pool':return action('拍下水面','再按一次','','',n,t>3.75);
 case 'exposure':return action(!s.checkedPrint?'调出相册':'看现场',s.checkedPrint?s.negative?'看留印':'看相册':'',s.checkedPrint?'看原片':'','拖动分界线核对照片',n);
 case 'sill':return action(s.help?'擦拭中':'擦玻璃','','','在玻璃上来回擦去水雾',n,!s.help);
 case 'glass':return action('贴近看','再擦一次','','',n,t>(p===1?2.15:1.2));
 case 'find':case 'inspect':{
   const he=m==='find',part=he?['水龙头','地漏']:['进线管','锁扣'];
   return action(s.help?'观察中':(he?'贴近':'照向')+part[s.aim],he?'':'合上','','移动'+(he?'视线':'手电')+'，检查'+part[s.aim],n,!s.help);
 }
 case 'drip':return action(s.listening?'移开耳朵':'贴近听',s.listenCount?'看地漏':'','','',n,t>.4);
 case 'probe':return action('敲管子',s.pattern.length>=3?'收起手电':'','','试试管壁的回声　'+s.pattern.length+' / 3',n);
 case 'open':case 'portal':return action(s.auto!==null?'停下':'推门',s.angle>.04?'合上':'敲门','','拖动门把手',n);
 case 'shut':return action(s.auto!==null?'停下':'合上门','看照片','','向左拖动门扇',n);
 case 'ready':return action(p===1?'对照原照':'拍照','再看一遍','','',n,t>.58);
 case 'record':return action('拍照','回看照片','','',n,t>1.1);
 case 'compare':{
   const checked=s.left<.27&&s.right>.73;
   return action(checked?'记为有别':'来回对照',checked?'记为相同':'',checked?'再看':'','拖动分界线看两侧',n,!s.help);
 }
 case 'saved':return action(p===2?s.gate?'去管井':'打开相册':all()?p?'回楼上':'去楼下':'打开相册',p===1?'重新比对':'再检查','',''+(p===2?(s.gate?'管井门':'再查 '+['hall','window','bath'].filter(x=>!done(x)).map(x=>names[x]).join('、')):all()?(p?'可以上楼了':'可以下楼了'):'还差 '+hint()),n);
 case 'leave':return action(p?'上楼':'下楼','看相册','','',p?'1104':'1204');
 case 'stairs':return action(s.walking?'停步':s.distance===1?'走出楼梯间':s.distance>0?'继续走':p===1?'上楼':'下楼',s.walking?'':'听水管','','',n);
 case 'pipe':return action('离开水管','再听一次','','',n,t>2);
 case 'low':return action('俯身看门缝','敲门','','','1104');
 case 'crack':return action('用短钥匙','敲门','','','1104',t>3);
 case 'backdoor':return action('开门','贴门听','','先去'+names[s.chosen]+'核对留印','1204');
 case 'entranceListen':return action('退开','敲门','','','1204',t>1.5);
 case 'seam':return action('贴门听','敲门','','',n,t>1.35);
 case 'recall':return action('敲门',t>2.2?'再听一次':'',t>6?'试把手':'','',n,t>1.6);
 case 'echo':return action(s.lean?'退一步':'探身看','敲门框',s.scanned>=2?'照向深处':'','',n,t>.96);
 case 'repeat':case 'approach':case 'closing':case 'end':return show('','','');
 case 'answer':return action('拉住门','后退','','',n,t>1.8);
 case 'final':return action('关灯','看相册','','','走道');
 case 'last':return action('开灯','','','','',t>1.25);
 case 'return':return show('','','');
 case 'choice':return action('把门锁上','再敲三下','','','1204',t>1.5);
 case 'knockout':return action('敲门','','','','1204');
 case 'listenEnd':return action('离开','','','','',t>6.2);
 }
}
function door(v){
 const s=S;if(s.angle<.018&&v){s.latch=s.t;sound('unlock',-.33,.74,.94);}
 s.auto=v;s.goal=null;
}
function tap(list){
 const s=S;if(s.t<s.cool)return;
 let i=list.length;sound('tap'+i%3,-.14,.82,1-i%3*.046,11300,.41);
 list.push(s.t);s.cool=s.t+.33;s.bump=s.t;
}
function knock(){
 const s=S;
 if(s.t<s.cool)return;
 if(s.mode==='morse'){tap(s.windows);s.glassLamp=0;if(s.windows.length===3)set('answerGlass');return;}
 if(s.mode==='tap'){tap(s.pattern);if(s.pattern.length>=3){s.taps=s.pattern.slice();set('key');}return;}
 if(s.mode==='probe'){tap(s.pattern);if(s.pattern.length>=3){s.pipeRhythm=s.pattern.slice();set('ready');}return;}
 if(s.mode==='recall'||s.mode==='knockout'){
   tap(s.response);if(s.response.length===3){
      const ref=s.taps;
      s.match=[1,2].every(i=>Math.abs(clamp(s.response[i]-s.response[i-1],.32,2.2)-clamp(ref[i]-ref[i-1],.32,2.2))<.43);
      if(s.mode==='knockout'){s.reply=true;set('listenEnd');}else set('portal');
   }return;
 }
 tap([]);s.responseAt=s.t+(s.pass?.95:1.9);
}
function light(){
 const s=S;
 s.lamp=1-s.lamp;s.cool=s.t+.78;
 sound(s.lamp?'sw1':'sw0',.76,.78,.97);
 if(s.mode==='final'){set('last');return;}
 if(s.mode==='last'){set('return');return;}
 if(s.pass===1){s.sign++;s.relay=s.t+1.37;}
 if(s.pass===2){s.sign++;if(!s.lamp)startTrail();}
}
function startTrail(){
 const s=S;set('trail');s.stepUntil=s.t+.38;s.beam=[0,45];s.wet=.15;
}
function follow(){
 const s=S;if(s.t<s.stepUntil)return;
 s.track++;s.stepUntil=s.t+1.07;s.cool=s.stepUntil;
 s.beam=space.project(s.track%2===1?-32:28,309,1190*309/(763+s.track*38-443));
 sound('drop'+s.track%2,s.track%2===1?-.29:.26,.71,.96,5530,.48);
 audio.foot(s.track,true,.66);
 if(s.track===4){set('tracks');}
}
function openFront(){set('entry');sound('insert',-.33,.76,.94);}
function closeto(){
 const s=S;set('close');s.afterClose=()=>set('open');door(0);
}
function startStairs(){
 const s=S;s.direction=s.pass===0?1:-1;travel('stairs','stairs',3.4);
}
function climbOut(){
 const s=S;s.pass=s.direction>0?1:2;s.lamp=s.pass===2?1:0;s.light=s.lamp;
 travel('landing',s.pass===1?'low':'backdoor',3.8);
}
function act(){
 if(!player()||primary.disabled||primary.hidden)return;
 const s=S,m=s.mode;
 switch(m){
 case 'film':
   if(s.earliest<.24&&s.latest>.76)keepPrint();
   else{s.help=true;s.autoAt=s.age;}
   break;
 case 'tap':case 'knockout':case 'recall':case 'probe':knock();break;
 case 'key':case 'crack':case 'backdoor':openFront();break;
 case 'light':case 'last':case 'final':light();break;
 case 'trail':follow();break;
 case 'tracks':case 'answerGlass':case 'pool':arrived();break;
 case 'morse':knock();break;
 case 'exposure':if(!s.checkedPrint)negative(true);else {s.exposed[s.room]=true;enter(s.room,s.room==='box'&&s.gate?'seam':null);}break;
 case 'search':case 'drain':s.help=true;break;
 case 'sill':case 'find':case 'inspect':case 'compare':
   if(m==='compare'&&s.left<.27&&s.right>.73)verdict(true);
   else{s.help=true;s.autoAt=s.age;}
   break;
 case 'glass':set('ready');break;
 case 'drip':s.listening=!s.listening;if(s.listening){s.listenStart=s.age;sound('conduit',.14,.68,1.06,2390,.61);}break;
 case 'open':case 'portal':case 'shut':if(s.auto!==null)s.auto=null;else door(m==='shut'?0:1);break;
 case 'ready':case 'record':arrived();break;
 case 'saved':if(s.pass===2?s.gate:all())goto('out');else openPage('log');break;
 case 'leave':startStairs();break;
 case 'stairs':
   if(s.distance===1)climbOut();
   else {s.walking=!s.walking;if(!s.walking)sound('shoe1',.23,.31,.92);}
   break;
 case 'pipe':{let d=s.distance,k=s.steps;set('stairs');s.distance=d;s.steps=k;s.rested=true;break;}
 case 'low':set('crack');break;
 case 'entranceListen':set('backdoor');break;
 case 'seam':set('recall');break;
 case 'echo':
    s.lean=!s.lean;if(s.lean&&!s.seen){s.seen=true;set('repeat');s.lean=true;}break;
 case 'answer':s.back=false;set('closing');door(0);break;
 case 'choice':s.reply=false;set('listenEnd');sound('insert',-.18,.78,.88);break;
 case 'listenEnd':shot('门外');set('end');break;
 }
 controls();
}
function other(){
 if(!player()||aux.hidden||S.t<S.cool)return;
 const s=S;
 switch(s.mode){
 case 'film':s.help=true;s.autoAt=s.age;break;
 case 'key':set('tap');break;
 case 'light':
   if(s.pass===2){startTrail();break;}
   if(s.pass===0&&!s.lamp){shot('走道 · 暗');s.sign++;s.darkAt=s.t;}
   else if(s.pass===0||s.pass===1)arrived();
   break;
 case 'trail':case 'tracks':s.lamp=1;sound('sw1',.75,.68);set('light');break;
 case 'search':openPage('log');break;
 case 'exposure':negative(!s.negative);break;
 case 'morse':set('search');break;
 case 'answerGlass':set('morse');s.glassLamp=1;s.wet=0;break;
 case 'drain':sound('conduit',.09,.7,.83,2600,.67);s.cool=s.t+2.68;break;
 case 'pool':set('drain');break;
 case 'glass':set('sill');break;
 case 'inspect':closeto();break;
 case 'drip':s.listening=false;set('ready');break;
 case 'open':case 'portal':if(s.angle>.04)door(0);else knock();break;
 case 'shut':case 'record':case 'leave':case 'final':openPage('log');break;
 case 'ready':case 'saved':if(s.room==='box'&&s.angle>.01)set('inspect');else enter(s.room);break;
 case 'compare':verdict(false);break;
 case 'stairs':set('pipe');break;
 case 'pipe':set('pipe');break;
 case 'low':case 'crack':case 'seam':case 'entranceListen':knock();break;
 case 'backdoor':set('entranceListen');break;
 case 'recall':set('recall');break;
 case 'echo':
    tap([]);s.knocks++;s.echoAt=s.t+1.32;
    if(!s.tried){s.tried=true;s.scanned++;}
    break;
 case 'answer':s.back=true;sound('shoe2',-.26,.71,.93);set('closing');door(0);break;
 case 'choice':set('knockout');break;
 }
 controls();
}
function negative(on,original=false){
 const s=S,p=s.initial[s.room];
 s.negative=on;s.checkedPrint=true;
 $('reference').src=original?p.original:on?p.src:s.saved[s.room].src;
 $('split').querySelector('b').textContent=original?'快门原片':on?'相册':'留印';
 s.split=.87;s.cool=s.t+.6;
 sound('catch',-.15,.29,.88,2800,.22);
}
function third(){
 if(!player()||alt.hidden)return;
 if(S.mode==='exposure'){negative(true,true);controls();}
 else if(S.mode==='film'){S.help=false;moveFilm(.5);}
 else if(S.mode==='compare'){S.left=S.right=S.split=.48;}
 else if(S.mode==='recall')set('portal');
 else if(S.mode==='echo')set('approach');
}
function coords(e){
 const b=E.getBoundingClientRect();
 return [((e.clientX-b.left)/b.width-.5)*space.w,((e.clientY-b.top)/b.height-.5)*space.h];
}
function plateXY(pt){
 return [(pt[0]+S.x)*S.zoom+837,(pt[1]+S.y)*S.zoom+443];
}
function onDoor(x,y){
 const a=space.project(-132,-264),b=space.project(133,306);
 return x>a[0]-30&&x<b[0]+30&&y>a[1]-20&&y<b[1]+25;
}
function wipeAt(x,y){
 const s=S;if(x<300||x>1370||y>895||y<0)return;
 if(s.t-s.rub>.69){s.rub=s.t;sound(x>810?'wipe0':'wipe1',clamp((x-837)/700,-.7,.7),.64,1.25,5300,.16);}
 const p=pen.createRadialGradient(x/2,y/2,21,x/2,y/2,56);p.addColorStop(0,'white');p.addColorStop(.6,'#fff8');p.addColorStop(1,'#fff0');
 pen.fillStyle=p;pen.fillRect(x/2-57,y/2-57,115,115);
 if(!s.wiped.some(([a,b])=>Math.hypot(a-x,b-y)<43))s.wiped.push([x,y]);
 s.clean=clamp(s.wiped.length/18);space.trace(canvas);
}
function slide(v){
 const s=S;s.split=clamp(v,.012,.988);s.left=Math.min(s.left,s.split);s.right=Math.max(s.right,s.split);
 if(s.left<.27&&s.right>.73)s.help=false;
}
E.onpointerdown=e=>{
 if(!player()||drag||e.button!==0)return;
 const [x,y]=coords(e),s=S,m=s.mode;E.setPointerCapture(e.pointerId);
 let type='pan';
 if(m==='film'){s.help=false;type='seek';moveFilm(.5+x/space.w);}
 else if(m==='compare'||m==='exposure'){s.help=false;type='slide';slide(.5+x/space.w);}
 else if(m==='sill'){s.help=false;type='wipe';wipeAt(...plateXY([x,y]));}
 else if(m==='drain'&&Math.hypot(...plateXY([x,y]).map((p,i)=>p-[975,667][i]))<114){type='plug';s.hold=true;}
 else if(m==='trail'){s.beam=[x,y];type='track';}
 else if(['inspect','find','search'].includes(m)){type='aim';s.help=false;s.beam=[x,y];}
 else if(['open','portal','shut'].includes(m)&&onDoor(x,y)){
   type='swing';s.auto=null;s.drive=0;
   if(s.angle<.03){s.latch=s.t;sound('unlock',-.26,.74,.93);}
 }else if(['tap','recall','knockout','probe','morse'].includes(m)&&s.t>=s.cool && !primary.disabled){knock();return;}
 else if(['light','last','final'].includes(m)&&s.t>=s.cool&&Math.abs(x-space.project(165,14,293)[0])<70&&Math.abs(y-space.project(165,14,293)[1])<83){act();return;}
 else if(m==='echo'){s.beam=[x,y];type='torch';}
 drag={id:e.pointerId,type,x,y,ox:s.panX,oy:s.panY,angle:s.angle,move:false};
};
E.onpointermove=e=>{
 if(!player())return;
 const [x,y]=coords(e),s=S;
 if(!drag){
   if(['inspect','find','echo','search','trail'].includes(s.mode)&&!s.help&&e.pointerType==='mouse')s.beam=[x,y];return;
 }
 if(drag.id!==e.pointerId)return;
 const dx=x-drag.x,dy=y-drag.y;
 if(Math.hypot(dx,dy)>6)drag.move=true;
 if(drag.type==='seek')moveFilm(.5+x/space.w);
 else if(drag.type==='wipe')wipeAt(...plateXY([x,y]));
 else if(drag.type==='slide')slide(x/space.w+.5);
 else if(drag.type==='swing')s.goal=clamp(drag.angle+(dx-.25*dy)/Math.min(space.w*.54,350));
 else if(drag.type==='pan'){s.panX=drag.ox-dx;s.panY=drag.oy-dy;}
 else s.beam=[x,y];
};
E.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id||!player())return;
 const d=drag;drag=null;
 if(d.type==='plug')S.hold=false;
 if(d.type==='track'&&S.mode==='trail'&&d.y>0&&!d.move)follow();
 if(d.type==='swing'){
   const k=S.goal;S.goal=null;
   S.auto=!d.move||k===null?(S.mode==='shut'?0:1):k>.94?1:k<.06?0:k;
 }else if(d.type==='torch'&&!d.move)act();
 if(d.type==='pan'){
   if(!d.move&&S.room==='hall'&&canRoam()&&onDoor(d.x,d.y))goto('box');
   if(!d.move&&S.room==='landing'&&S.mode==='key')act();
   S.panX=S.panY=0;
 }
};
E.oncontextmenu=e=>e.preventDefault();
E.onpointercancel=()=>{drag=null;if(S){S.panX=S.panY=0;S.goal=null;S.hold=false;}};
function replayKnock(t,ref,pan,level=1,cut=1540,id='ans'){
 let delay=t;
 for(let i=0;i<3;i++){
    if(i)delay+=clamp(ref[i]-ref[i-1],.34,2.15);
    cue(id+i,delay,()=>{sound('tap'+i,pan,level,.81-i*.023,cut,.78);S.bump=S.t;});
 }
}
function driveDoor(dt){
 const s=S,goal=s.goal??s.auto;
 if(goal===null||s.t-s.latch<.3){s.drive=0;audio.swing(0,0);return;}
 const top=s.mode==='closing'?1.27:s.goal!==null?1.18:.424;
 const prev=s.angle;
 s.drive=damp(s.drive,clamp(6*(goal-s.angle),-top,top),10.9,dt);
 s.angle=clamp(s.angle+dt*s.drive);
 if(s.mode==='open'&&(!s.trace.length||s.t-s.trace.at(-1)[0]>.05)){s.trace.push([s.t,s.angle]);if(s.trace.length>280)s.trace.shift();}
 audio.swing(s.drive,s.angle);
 if(Math.abs(goal-s.angle)>.005&&(goal-prev)*(goal-s.angle)>0)return;
 s.angle=goal;s.auto=null;s.drive=0;
 if(goal===0){
    if(prev>0){sound(s.mode==='closing'?'slam':'lock',-.21,.82,.94);s.bump=s.t;}
    if(s.mode==='close'||s.mode==='shut'){const cb=s.afterClose;s.afterClose=null;cb?.();}
 }else if(goal===1){
    if(s.mode==='open'){s.trace.push([s.t,1]);set('inspect');}
    else if(s.mode==='portal'){s.seen=false;s.tried=false;set('echo');}
 }
}
function replayDoor(u){
 const k=S.original;if(!k||k.length<2)return ease(u);
 const at=k[0][0]+clamp(u)*(k.at(-1)[0]-k[0][0]);
 const i=k.findIndex(v=>v[0]>=at);if(i<0)return 1;if(i===0)return k[0][1];
 const [a,x]=k[i-1],[b,y]=k[i];
 return x+(y-x)*clamp((at-a)/Math.max(.002,b-a));
}
function target(){
 const s=S;
 if(s.room==='window')return [(1122-837)/s.zoom-s.x,(510-443)/s.zoom-s.y];
 if(s.room==='bath'){
    const q=s.aim===0?[377,224]:[911,630];
    return [(q[0]-837)/s.zoom-s.x,(q[1]-443)/s.zoom-s.y];
 }
 return space.project(s.aim===0?0:48,s.aim===0?-121:12,1443);
}
function guide(dt){
 const s=S,t=s.age,p=s.pass,q=target();
 const dist=Math.hypot(q[0]-s.beam[0],q[1]-s.beam[1]),bath=s.mode==='find';
 if(s.help) s.beam=s.beam.map((c,i)=>damp(c,q[i],3.3,dt));
 s.gaze=clamp(s.gaze+dt*(dist<(bath?99:78)?.46:-.95));
 if(dist<150&&bath&&s.t>s.nextDrip){
    sound(s.aim?'wet':'cloth',s.aim?.13:-.61,p===0?.26:.64,s.aim?.94:1.24,2260,.64);s.nextDrip=s.t+4;
 }
 if(s.gaze<1)return;
 if(s.mode==='search'){sound('catch',.34,.37,.98);set('morse');return;}
 sound(bath?'catch':'release',0,.35,1.25,4800,.22);
 if(s.aim===0){
   s.aim=1;s.help=false;s.gaze=0;s.cool=s.t+.45;
 }else if(bath){s.listening=false;set('drip');}
 else if(p===0){s.pattern=[];set('probe');}
 else set('ready');
}
function travelUpdate(t){
 const s=S,d=s.travelTime;
 const k=clamp(t/d);
 const n=Math.max(4,Math.round(d/.83));
 for(let i=0;i<n;i++){
    cue('step'+i,(i+.43)*d/n,()=>audio.foot((i+s.turns)%7,s.to==='hall'));
 }
 if(s.pass===0&&count()>=2&&!s.extra)cue('heel',d-.14,()=>{s.extra=true;sound('heel1',-.38,.28,.78,1130,.88);});
 if(k>.46&&!s.crossed){
    s.crossed=true;s.room=s.to;space.pair(...pairs[s.to]);
    s.light=s.lamp;s.angle=0;s.z=s.to==='box'?135:s.to==='hall'&&s.from==='box'?276:0;
    s.wet=s.to==='landing'&&s.pass===1||s.room==='bath'&&s.pass===2?1:0;
    s.inside=1;s.leak=0;s.spot=0;s.actor=0;s.far=0;s.x=0;s.y=25;s.zoom=1;s.shadow=-212;
 }
 if(!s.crossed){
    if(s.from==='box')s.z=s.prevZ*(1-.58*ease(k/.5));
    if(s.from==='hall'&&s.to==='box')s.z=142*ease(k/.5);
 }else{
    const u=ease((k-.46)/.54);
    if(s.to==='box')s.z=135+u*360;
    if(s.to==='hall'&&s.from==='box')s.z=276*(1-u);
 }
 if(k>=1){
    const cb=s.arrive;s.crossed=false;s.transit=false;s.turns++;s.arrive=null;
    enter(s.to,s.dest);cb?.();
 }
}
function update(dt){
 const s=S;s.t+=dt;s.age+=dt;
 const t=s.age,m=s.mode,p=s.pass,r=s.room;
 if(s.responseAt&&s.t>=s.responseAt){
   s.responseAt=0;if(p){sound('tap0',-.22,.71,.72,960,.9);s.bump=s.t;}
 }
 if(m==='film'&&s.help){
   const v=clamp((t-s.autoAt)/5.2);moveFilm(ease(v));if(v>=1)s.help=false;
 }
 if(m==='move'){travelUpdate(t);}
 if(m==='entry'){
    cue('key',.88,()=>sound('turn',-.38,.73,.97));
    cue('latch',1.24,()=>sound('hinge',.38,.195,.62,1900));
    cue('walk',2.15,()=>audio.foot(1));cue('walk2',3.18,()=>audio.foot(0));
    if(t>3.78){s.lamp=p===1?0:1;s.light=s.lamp;if(p===2)enter(s.chosen,'exposure');else enter('hall');sound('lock',-.62,.73,.88,4300);}
 }
 if(m==='sill'){
   if(s.help){
     const u=clamp((t-s.autoAt)/4.6);
     const dx=Math.sin(u*5*Math.PI)*Math.min(space.w*.37,344);
     wipeAt(802+dx,219+u*464);
   }
   if(s.clean>=1||s.help&&t-s.autoAt>4.7){set('glass');}
 }
 if(m==='glass'&&p===1){
    s.wet=ease((t-.61)/2.38)*.86;
    cue('glass',1.6,()=>sound('cloth',-.18,.45,.54,1830,.68));
 }
 if(m==='glass'&&p===2)replayKnock(1.02,s.taps,-.22,.58,2160);
 if(m==='find'||m==='inspect'||m==='search')guide(dt);
 if(m==='morse')s.glassLamp=damp(s.glassLamp,1,7,dt);
 if(m==='answerGlass'){
    let delay=1.29,lamp=0;
    for(let i=0;i<3;i++){
       if(i)delay+=clamp(s.windows[i]-s.windows[i-1],.34,2.15);
       lamp=Math.max(lamp,ease((t-delay)/.07)*(1-ease((t-delay-.19)/.16)));
       cue('glass'+i,delay,()=>sound('tap'+i,.37,.53,.71,1250,.84));
    }
    s.glassLamp=lamp;
    s.wet=ease((t-s.glassEnd+.7)/2.24);
    cue('smear',s.glassEnd+.17,()=>sound('wipe1',-.47,.84,.67,1450,.76));
 }
 if(m==='drain'){
    if((s.hold||s.help)&&!s.dry)sound('gurgle',.21,.64,1.15,2570,.57);
    s.dry=clamp(s.dry+dt*(s.hold||s.help?.306:-.48));s.wet=1-ease(s.dry);
    if(s.dry===1)set('pool');
 }
 if(r==='bath'&&s.wet>.59&&s.t-s.splash>4.7&&m!=='move'&&m!=='drain'){
    sound('drop'+(Math.floor(s.t)%2),.19,.44,.91,4530,.65);
 }
 if(m==='pool'){
    s.wet=ease((t-1.46)/2.75);
    cue('burst',1.31,()=>sound('drop0',-.29,.94,.85,4000,.31));
    cue('rise',2.35,()=>sound('conduit',.27,.68,.91,3100,.49));
    replayKnock(3.06,s.pipeRhythm,.34,.64,1350);
 }
 if(m==='drip'&&s.listening){
    cue('drop',s.listenStart+.73,()=>sound('drop1',.25,.68,.98,4940,.54));
    if(t-s.listenStart>2.25){s.listenCount=1;}
    if(p===1){s.wet=ease((t-s.listenStart)/3.37);replayKnock(s.listenStart+1,s.pipeRhythm||s.taps,.33,.57,1240);}
    if(p===2)replayKnock(s.listenStart+.62,s.taps,.17,.76,2140);
    if(t-s.listenStart>5.8)s.listening=false;
 }
 if(r==='bath'&&p===1&&['ready','compare','saved'].includes(m))s.wet=damp(s.wet,1,2,dt);
 if(r==='window'&&p===1&&['ready','compare','saved'].includes(m))s.wet=damp(s.wet,1,1.35,dt);
 if(m==='ready'&&r==='box'&&p>0)replayKnock(.74,s.pipeRhythm||s.taps,.31,.54,1130);
 if(s.relay&&s.t>=s.relay){s.relay=0;if(p===1&&r==='hall'){s.lamp=1-s.lamp;sound('sw1',-.67,.58,.82,1700,.77);}}
 if(m==='trail'||m==='tracks'){
    s.wet=damp(s.wet,.17+s.track*.194,5.52,dt);
    if(m==='trail'&&drag?.type==='track'&&s.beam[1]>45)follow();
    if(m==='tracks')cue('last',1.17,()=>audio.foot(2,false,.3));
 }
 if(m==='stairs'&&s.walking){
    s.distance=clamp(s.distance+dt/(s.direction>0?13.2:15.3));
    if(s.distance*18>s.steps){
       audio.foot(s.steps,s.direction<0,.33);s.steps++;
       if(s.steps===10&&!s.rested){s.walking=false;s.rested=true;whisper(p?'楼道的灯灭了。':'管子一直通到下面。');sound('gurgle',.67,.65,.92,1900,.78);}
    }
    if(s.distance===1)s.walking=false;
 }
 if(m==='stairs'&&p===1&&s.steps>=8&&!s.synced){s.synced=true;syncPrints();sound('sw0',-.76,.61,.81,2100,.56);}
 if(m==='stairs'&&p===1&&s.rested&&!s.walking&&s.distance<1&&!s.tail){s.tail=s.t;}
 if(m==='stairs'&&s.tail&&!s.walking&&s.t-s.tail>1.02&&s.t-s.tail<4.1)replayKnock(s.tail-s.t+t+1.08,s.pipeRhythm||s.taps,-.58,.72,1130,'tail');
 if(m==='pipe'){cue('run',.06,()=>sound('conduit',.55,.92,.93,2850,.77));replayKnock(2.32,p?s.taps:s.pipeRhythm||s.taps,.58,.64,1130);}
 if(m==='crack'){
    s.shadow=-207+410*ease((t-.6)/3.1);
    cue('shoe',1.52,()=>audio.foot(4,true,.74));
    cue('cloth',2.02,()=>sound('cloth',.25,.35,.83,1310,.61));
 }
 if(m==='entranceListen'){replayKnock(1.03,s.taps,-.26,.67,1180);}
 if(m==='seam'||m==='recall'){
   s.leak=.9;s.shadow=-227+458*ease((t-1.03)/3.45);
   if(m==='recall')replayKnock(.56,s.taps,-.23,.87,1750);
 }
 if(m==='portal'){
    s.leak=(1-ease(t/.59))*.77;s.lamp=0;
    cue('click',.4,()=>sound('sw0',.55,.75));
 }
 if(m==='echo'||m==='repeat'){
    if(s.echoAt&&s.t>s.echoAt){s.echoAt=0;sound('tap0',.02,.68,.73,1900,.85);s.bump=s.t;}
    s.z=damp(s.z,s.lean?790:584,soft?1.15:1.68,dt);
    if(m==='echo'&&t>6&&s.scanned<2)whisper(s.seen?'敲一敲门框。':'可以探身看清里面。',.32);
 }
 if(m==='repeat'){
   const u=t-3.28;
   for(let i=0;i<4;i++)cue('step'+i,.42+i*.72,()=>audio.foot(i,true,.96-i*.13));
   cue('latch',3.28,()=>sound('unlock',.1,.53,.92,1830,.83));
   cue('hinge',3.83,()=>sound('hinge',.07,.13,.84,1280,.68));
   s.far=replayDoor((u-.44)/2.61)*(1-ease((u-4.86)/1.9));
   s.scan=ease((u-2.98)/.93)*(1-ease((u-4.13)/.48));
   cue('cam',7.29,()=>sound('release',.09,.62,1.21,2670,.74));
   cue('lock',9.8,()=>sound('lock',.02,.59,.82,2060,.9));
   if(t>10.72){const n=s.scanned;set('echo');s.scanned=n+1;s.lean=true;}
 }
 if(m==='approach'){
    replayKnock(.33,s.taps,.02,.83,1710);
    s.second=1-ease((t-4.7)/1.74);
    cue('black',4.78,()=>sound('sw0',.17,.74,.81,1310,.95));
    if(t>6.48&&s.t>60){s.actor=1;sound('wet',-.15,.77,.82,3200,.4);set('answer');}
 }
 if(m==='answer'){
   s.z=damp(s.z,738,1.36,dt);cue('heel',4.2,()=>audio.foot(4,true,.08));
 }
 if(m==='closing'){
   if(s.back)s.z=damp(s.z,467,2.3,dt);
   if(t>1.71&&s.angle===0){s.actor=0;s.lamp=1;sound('sw1',.58,.71,.92);travel('hall','final',6.3);}
 }
 if(m==='last'){
   cue('cloth',.51,()=>sound('cloth',-.11,.7,.73,4900));
   cue('wet',2.64,()=>sound('wet',.55,.51,.88,4500));
   if(t>=6.9)light();
 }
 if(m==='return'){
   cue('shut',3.13,()=>{s.lamp=0;sound('sw0',.72,.82,.91);});
   cue('turn',3.54,()=>sound('cloth',-.57,.87,.77,4800));
   cue('tap',5.37,()=>sound('tap1',-.83,.74,.68,3400,.6));
   if(t>6.54){shot('离开前');travel('landing','choice',4.22,()=>note(3));}
 }
 if(m==='listenEnd'){
    if(s.reply){
      replayKnock(.73,s.match?s.taps:s.pipeRhythm,-.64,.65,1360);
      cue('inside',3.53,()=>{sound('unlock',-.31,.73,.78,2170,.58);s.lamp=1;});
      cue('insideOpen',4.13,()=>sound('hinge',.25,.19,.65,2170,.64));
    }else{
      s.shadow=-193+420*ease((t-2.67)/2.62);
      cue('insideHeel',4.25,()=>audio.foot(4,true,.83));
    }
    if(!s.reply)cue('turn',1.33,()=>sound('turn',-.07,.53,.84,1300,.76));
    if(!s.reply)cue('key',3.3,()=>sound('unlock',-.14,.71,.68,1300,.88));
 }
 if(m==='end'){
   cue('feet',.61,()=>audio.foot(2,true,.23));cue('heels',1.51,()=>audio.foot(1,true,.43));
   if(s.reply)cue('catch',3.07,()=>sound('lock',-.37,.47,.83,1330,.84));
   if(t>4.5){openPage('done');return;}}
 s.light=damp(s.light,s.lamp,soft?5.3:13,dt);
 s.spot=damp(s.spot,r==='box'&&s.angle>.93&&s.inside?1:0,3.7,dt);
 if(s.mode===m)driveDoor(dt);
 let depth=r==='window'?0:r==='bath'?.81:r==='stairs'?.34:clamp(s.z/861);
 let q=({pipe:.26,drip:s.listening?.26:.78,seam:.36,recall:.08,echo:.47,repeat:.46,approach:.096,answer:.046,last:.018,return:t<2?.52:.03,end:0,entranceListen:.17,crack:.32})[m]??(p===1?.61:.94);
 s.quiet=damp(s.quiet,q,3.6,dt);
 audio.mix(muted,soft,depth,s.light,s.angle,s.quiet,s.t);
 controls();render(dt);
}
function render(dt){
 const s=S,p=s.pass,r=s.room,m=s.mode,t=s.age;
 if(m==='film'){projectPrint();return;}
 const w=space.w,h=space.h,still=soft?0:1;
 let x=0,y=25,z=1,detail=0,night=0,torch=0,foam=0,fade=1,dim=0;
 const since=s.t-s.bump,kick=Math.exp(-since*8)*Math.sin(since*26)*still;
 let bob=0,turn=0;
 if(m==='move'){
    const u=t/s.travelTime;
    dim=ease((u-.235)/.212)*(1-ease((u-.52)/.26));
    bob=Math.sin(u*Math.PI)*still;turn=(s.to==='window'?-1:1)*Math.sin(u*Math.PI)*(s.crossed?-1:1)*still;
 }
 if(m==='entry'){z=1-.27*ease(t/2.8);detail=.5+.5*ease((t-1.24)/2.21);dim=ease((t-2.26)/1.25);}
 if(r==='landing'){
   night=p===2?.82:p===0?.12:0;
   if(m==='crack'){z=.64;y=620;}
   if(m==='entranceListen'){z=.49;y=-95;}
   if(m==='listenEnd'){z=.84-.13*ease(t/5.5);if(s.reply){detail=.5+.29*ease((t-3.82)/2.52);night=.86-.63*ease((t-3.82)/2.52);}else y=98*ease((t-1.82)/3.1);}
   if(m==='choice'||m==='knockout')night=.86;
   if(m==='end'&&s.reply){detail=.79;night=.23;z=.71;}
 }
 if(r==='stairs'){
   const u=s.distance??0;
   z=1-.38*u;y=100+63*u;x=62*u;
   night=p===1&&s.synced?.94:.22+.54*(s.direction>0?u:1-u);
   if(s.walking)bob=still*.88;
   if(m==='pipe'){z=.55;x=385;y=-33;torch=.62;}
 }
 if(r==='hall'){
   y=p===2&&!['last','return','final'].includes(m)?155:45;
   if(m==='light'&&p!==2&&w<1460&&!s.sign&&s.lamp)x=Math.min(667-w*.19,(1632-w)/2);
   if(m==='trail'||m==='tracks'){y=289;torch=1.1;if(m==='tracks')s.beam=[0,208];}
   if(m==='final'&&w<1430)x=Math.min(667-w*.2,(1632-w)/2);
   if(m==='return'||m==='last')y=12;
 }
 if(r==='window'){
   foam=m==='sill'?.85:m==='glass'?.85*(1-ease(t/1.56)):0;
   if(m==='glass'){z=1-.13*ease(t/2.3);x=-55;}
   if(m==='search'){z=.84;x=165/z;y=54/z;}
   if(m==='morse'||m==='answerGlass'){
     const k=m==='morse'?0:ease((t-s.glassEnd+.94)/2.13);
     z=.42+.47*k;x=(285-344*k)/z;y=(67-54*k)/z;
   }
   night=p===0?.07:p===1?.49:.75;
   y=25;
 }
 if(r==='bath'){
   y=116;night=p===0?0:p===1?.74:.61;
   if(m==='find'){
     z=.82;const q=s.aim===0?[377,224]:[911,630];x=(q[0]-837)/z;y=(q[1]-443)/z;
     torch=.77;
   }
   if(m==='drain'||m==='pool'){z=.53;x=93/z;y=192/z;}
   if(m==='drip'){z=s.listening?.47:.68;x=98/z;y=185/z;}
   if(m!=='find'&&m!=='move'){s.beam=[(911-837)/s.zoom-s.x,(630-443)/s.zoom-s.y];torch=p?.47:.063;}
 }
 if(r==='box'){
   y=49;detail=p===1||p===2&&!s.gate?1:0;
   if(m==='exposure'){s.angle=1;s.spot=1;s.beam=[0,-36];}
   if(['seam','recall','portal'].includes(m))y=240*(1-s.angle)+40;
   if(m==='inspect'&&s.aim===0)y=-45;
   if(['ready','compare','saved','probe'].includes(m))s.beam=[0,-36];
   if(m==='approach')torch=.34*(1-ease((t-2)/2.9));
 }
 if(m==='move'&&s.crossed&&s.to!=='box'&&s.to!=='hall')z*=.95+.05*ease((t/s.travelTime-.5)*2);
 if(m==='end')dim=ease(t/2.75);
 dim=Math.max(dim,clamp(1-(s.t-s.flash)/.31)*(soft?.26:.78),clamp(1-(s.t-s.changeAt)/.69));
 const speed=m==='compare'?8:soft?2.3:3.85;
 const a=dt?(1-Math.exp(-speed*dt)):1;
 s.zoom+=(z-s.zoom)*a;
 const isInside=rooms[r]===0, mx=(824/s.zoom-w*.5)+(isInside?s.z*.37:0);
 const left=-432/s.zoom+h*.5-(isInside?s.z*.46:0),right=487/s.zoom-h*.5+(isInside?s.z*.47:0);
 s.x+=(clamp(x+s.panX+turn*174,-mx,mx)-s.x)*a;
 s.y+=(clamp(y+s.panY,left,right)-s.y)*a;
 const camMotion=m==='compare'?0:still;
 const eye=[camMotion*1.41*Math.sin(.93*s.t)+bob*4.3*Math.sin(t*3.61)-clamp((s.z-492)/300)*21,
 camMotion*1.26*Math.cos(1.22*s.t)+bob*4.7*Math.cos(t*7.16)+1.32*kick,isInside?s.z:s.zoom];
 const look=[s.x+camMotion*1.34*Math.cos(s.t*.68)+bob*6*Math.sin(s.t*3.3),s.y+camMotion*2.15*Math.sin(s.t*.88)+kick*3.2+bob*6.7*Math.cos(t*7.77)];
 const latch=s.t-s.latch;
 const vis=s.t<60?0:m==='last'?1:m==='return'?(s.age<2.62?1:2):0;
 const tag=p===1?116:p===2?65:0;
 space.draw({time:s.t,room:rooms[r],eye,look,on:s.light,detail,water:s.wet,wipe:foam,torch,night,tag,pulse:r==='window'?1-s.glassLamp:r==='bath'?Math.max(0,s.t-s.splash):0,beam:s.beam,swing:s.angle,inside:s.inside,spot:s.spot,second:s.second,visitor:s.actor,lever:ease(latch/.2)*(1-ease((latch-.42)/.38)),leak:s.leak,fade,grain:soft?0:1,appearance:vis,remote:s.far,scan:s.scan,shadow:s.shadow});
 $('black').style.opacity=dim;
 const focus=$('focus');focus.hidden=!['inspect','find','search'].includes(m);
 if(!focus.hidden){
   focus.style.left=E.offsetLeft+E.clientWidth*(.5+s.beam[0]/w)+'px';
   focus.style.top=E.clientHeight*(.5+s.beam[1]/h)+'px';
   let d=45-23*s.gaze;focus.style.width=focus.style.height=d+'px';
 }
 if(m==='compare'||m==='exposure'){
   const b=$('split');b.style.left=E.offsetLeft+'px';b.style.width=E.clientWidth+'px';
   $('reference').style.clipPath='inset(0 '+(100-s.split*100)+'% 0 0)';
   $('blade').style.left=(s.split*100)+'%';
 }
 const show=s.t<s.until&&s.line;
 $('sub').hidden=!show;if(show&&$('sub').textContent!==s.line)$('sub').textContent=s.line;
}
function frame(now){
 if(!player())return;
 const dt=clamp((now-last)/1000,0,.2);last=now;
 if(S.mode==='compare'&&S.help){const k=S.age-S.autoAt;slide(.48-.46*Math.sin(k*1.5));}
 update(dt);if(player())raf=requestAnimationFrame(frame);
}
function resize(){if(S&&space){space.resize();render(0);}}
function cycle(){cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(frame);}
function showPhoto(i){
 const full=i>=0;
 for(const el of ['checks','miniPlan','photos'])$(el).hidden=full||el==='checks'&&page==='done';
 $('print').hidden=!full;$('panel').classList.toggle('enlarge',full);
 if(full){
   const p=S.photos[i];$('photo').src=p.src;$('photo').alt=p.label;
   $('old').hidden=!p.original;
   $('old').textContent='查看快门原片';
   $('old').onclick=()=>{let orig=$('photo').src===p.src;$('photo').src=orig?p.original:p.src;$('old').textContent=orig?'回到相册照片':'查看快门原片';};
   $('caption').textContent=p.label+'　'+timecode(p.t);
 }
 $('back').textContent=full?'返回相册':page==='done'?'再走一次':page==='note'?'收起留言':'回到现场';
 $('exit').textContent=page==='done'?'返回首页':'退出';
 $('logPane').scrollTop=0;
}
function openPage(name){
 if(!S||page||busy)return;
 const s=S;
 page=name;cancelAnimationFrame(raf);E.onpointercancel();
 if(name==='done'){audio?.stop();audio=null;}else audio.pause();
 $('field').inert=true;$('page').hidden=false;
 $('pausePane').hidden=name!=='pause';$('logPane').hidden=!['done','log'].includes(name);
 $('note').hidden=name!=='note';
 const msg=letters[s.note];$('pageTitle').textContent=name==='note'?msg[0]:name==='pause'?'返潮':name==='done'?'返潮　·　完':'相册';
 $('folio').textContent=(s.pass===1?'1104':'1204')+'　'+timecode(s.t);
 $('note').replaceChildren(msg[1]);const more=document.createElement('small');more.textContent=msg[2];$('note').append(more);
 $('miniPlan').textContent=name==='done'?('姐的留言\n'+(s.reply?'我就在门外。你开了条缝，怎么又关上了？':'你再开一下。短钥匙还插在十一楼，刚才从里面锁上了。')):(canRoam()?folder():s.photos.length?'照片按拍摄顺序排列。':'入户后拍摄的照片会保存在这里。');
 $('photos').replaceChildren();$('checks').replaceChildren();
 if(name!=='done'&&(s.photos.length||canRoam()))areas.forEach(r=>{
    const row=document.createElement('div'),button=document.createElement('button'),mark=document.createElement('span');
    button.textContent=names[r];button.disabled=!canRoam()||name==='done';
    button.onclick=()=>{goBack();S.cool=0;goto(r);};
    const a=s.initial[r]?'留照':'未拍',b=s.tests[r]===undefined?'待比对':s.tests[r]?'有别':'相同';
    mark.textContent=a+(s.pass>0?'　/　'+b:'')+(s.found[r]?'　/　已回看':'');row.append(button,mark);$('checks').append(row);
 });
 const album=s.photos.map((p,i)=>({p,i}));
 if(name==='done')album.reverse();
 for(const {p,i} of album){
   const b=document.createElement('button'),im=new Image();im.src=p.src;im.alt=p.label;
   b.append(im,(p.pass===1?'11楼 ':'12楼 ')+p.label+'　'+timecode(p.t));b.onclick=()=>showPhoto(i);$('photos').append(b);
 }
 showPhoto(-1);$('note').scrollTop=0;$('back').focus({preventScroll:true});
}
function goBack(){
 if(!$('print').hidden){showPhoto(-1);return;}
 const prev=page;page='';$('page').hidden=true;$('field').inert=false;
 if(prev==='done'){reset();begin();return;}
 audio.resume();
 if(prev==='note'&&S.readCallback){let cb=S.readCallback;S.readCallback=null;cb();}
 cycle();
}
function reset(){
 cancelAnimationFrame(raf);drag=null;audio?.stop();audio=null;S=null;page='';busy=false;
 $('photo').removeAttribute('src');$('reference').removeAttribute('src');$('photos').replaceChildren();
 $('field').inert=false;$('field').hidden=true;$('page').hidden=true;$('home').hidden=false;
 $('start').disabled=false;$('start').innerHTML='进入十二楼'+icon('arrow');
}
async function begin(){
 if(S||busy||!space)return;
 busy=true;$('start').disabled=true;audio=new RoomSound();
 try{await audio.start();}catch(e){reset();errorNote('无法开启声音，请检查浏览器后重试。');return;}
 $('home').hidden=true;$('field').hidden=false;
 S={mode:'',t:0,age:0,cool:0,pass:0,note:0,path:[],initial:{},photos:[],tests:{},found:{},taps:[],original:[],turns:0,knocks:0,
    lamp:1,light:1,angle:0,z:0,inside:1,actor:0,spot:0,beam:[0,0],wet:0,second:1,dragGoal:null,auto:null,quiet:1,leak:0,shadow:-212,panX:0,panY:0,
    x:0,y:25,latch:-9,bump:-9,rub:-9,flash:-9,until:0,nextDrip:0};
 space.resize();busy=false;enter('landing','tap');note(0);
}
function errorNote(txt){$('problem').hidden=false;$('problem').textContent=txt;}
primary.onclick=act;aux.onclick=other;alt.onclick=third;
for(const b of $('route').children)b.onclick=()=>goto(b.dataset.r);
$('hold').onclick=()=>openPage('pause');$('openLog').onclick=()=>openPage('log');$('letter').onclick=()=>openPage('note');
$('exit').onclick=$('leaveNow').onclick=reset;$('back').onclick=goBack;$('start').onclick=begin;
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&player())openPage('pause');});
window.addEventListener('pagehide',()=>{if(player())openPage('pause');});
window.addEventListener('keydown',e=>{
 if(!S||e.repeat)return;
 if(e.key==='Escape'){if(page==='done'){if(!$('print').hidden)showPhoto(-1);else reset();}else if(page)goBack();else openPage('pause');}
 if(e.key.toLowerCase()==='m')document.querySelector('.volume').click();
 if(!player())return;
 if(e.key===' '&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();act();}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   const right=e.key==='ArrowRight';
   if(S.mode==='compare'||S.mode==='exposure')slide(right?.94:.06);
   else if(['open','shut','portal'].includes(S.mode))door(right?1:0);
 }
});
settings();
(async()=>{
 try{
   rainyTitle().catch(e=>console.warn(e));
   space=new Space(E);await space.load();space.trace(canvas);space.pair('landing','lower');reset();
 }catch(e){console.error(e);errorNote('需要开启 WebGL 的浏览器，请用桌面 Chrome 重新打开完整的文件。');}
})();
