const path=require('node:path'),fs=require('node:fs');
module.exports=async({shot,timer,screen,js,wait,status,point,box,click,act,state,mobile,assert,send,out,mode})=>{
 const wall=Date.now(),name=mode, stats=[];
 async function mark(id,ms=500){
   await timer(ms);
   const overflow=await js("Array.from(document.querySelectorAll('main:not([hidden]) .toolbar button,main:not([hidden]) .acts button,main:not([hidden]) #route button')).some(b=>{let r=b.getBoundingClientRect();return r.width>0&&(r.x<-.6||r.right>innerWidth+.6||r.bottom>innerHeight+.6)})");
   assert(!overflow,'controls outside screen at '+id);const st=await js('[S?.mode,S?.room,S?.pass,+S?.t.toFixed(2),audio?.count,page,primary.innerText]');console.log(id,st.join(' '));stats.push([id,...st]);fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(stats,null,1));await shot(id);
 }
 const at=async (n,ms=350,lim=23000)=>{await wait("S.mode==='"+n+"'",lim);await timer(ms)};
 const second=async(ms=550)=>{await wait("!aux.hidden&&S.t>=S.cool");await click('#aux',ms)};
 const action=async(ms=650)=>{await wait("!primary.hidden&&!primary.disabled && S.t>=S.cool");await click('#act',ms)};
 const nav=async r=>{await wait("S.t>=S.cool&&canRoam()");await click('[data-r='+r+']',300);};
 const sweep=async(first,last,y,dy=0,n=24,d=38)=>{
   const b=await box('#lens'),x=b.x-b.w/2,f=b.y-b.h/2;
   for(let i=0;i<=n;i++){let u=i/n;await point(x+(first+(last-first)*u)*b.w,f+(y+u*dy)*b.h,i?'move':'down');await timer(d);}
   await point(x+last*b.w,f+(y+dy)*b.h,'up');
 };
 const pause=async()=>{
   await click('#hold');const a=await js('[S.t,audio.ctx.state]');await timer(650);
   assert(await js('S.t==='+a[0]+'&&audio.ctx.state==="suspended"'),'pause');
   await click('#back');assert(await js('audio.ctx.state==="running"'),'resume');
 };
 if(mobile)await click('#home .comfort');await click('#start');await wait("page==='note'");await mark('letter');await click('#back');await at('tap',1150);
 await js("window.meter=audio.ctx.createAnalyser();audio.master.connect(meter);window.firstAudio=audio.ctx;window.values=[];window.faults=[];window.oldSound=audio.sound.bind(audio);window.soundLog=[];audio.sound=(...args)=>{soundLog.push([S.t,S.mode,args[0],S.sealed,S.broken]);return oldSound(...args)};window.measure=setInterval(()=>{if(!S||!audio)return;if(!S.broken&&(S.actor||S.room==='bath'&&S.wet>.01||S.room==='window'&&S.wet>.01||S.sealed&&S.flow>.01))faults.push([S.mode,S.t]);let d=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(d);values.push([S.t,S.mode,S.room,S.actor,S.angle,Math.max(...d.map(Math.abs)),muted,S.pass])},160)");
 await click('.toolbar .volume',520);assert(await js('values.at(-1)[5]<.00001'),'mute');
 await click('.toolbar .volume',630);assert(await js('values.at(-1)[5]>.00001'),'sound');await pause();
 await mark('first');
 for(let i of [550,1530,1160,1370])await action(i);await mark('key');
 const verify=async r=>{
   await at('exposure',850);
   await mark('exposure-'+r);await sweep(.41,.84,.5);await sweep(.84,.08,.5);
   await action(1100);await mark('album-'+r);
   await click('#alt',1100);await mark('original-'+r);await second(820);await action(900);
 };
 const room=async (r,p)=>{
  if(!await js("S.room==='"+r+"'&&(canRoam()||S.mode==='exposure')"))await nav(r);
  if(p===2&&await js("!!S.saved['"+r+"']&&!S.exposed['"+r+"']"))await verify(r);
  const tag=p+'-'+r;
  if(p===2){
    if(r==='hall'){
      await at('light',1000);if(await js('S.lamp'))await action(1700);else await second(1400);
      await at('trail');await mark('trail');for(let i=0;i<4;i++)await action(1330);
      await at('tracks');await mark('tracks');await action();
    }else if(r==='window'){
      await at('locked',1350);await mark('stillLocked');assert(await js('S.sealed&&space.view.gap===0'),'window latch moved');await action();await at('lockedTest',2050);await mark('ribbon',310);assert(await js('S.flow===0&&space.view.wind>1.5&&space.view.gap<.01'),'locked test');await at('search',1100);await mark('search');await action();await at('morse',1500);await mark('distant');
      for(let d of [1040,1770,750])await action(d);
      await at('answerGlass',1850);await mark('signal');await wait('S.age>S.glassEnd+2');await mark('print');await action();
    }else if(r==='bath'){
      await at('drain',1390);await second(3100);await mark('plug');
      if(mobile)await action();else {
        const center=await js("(()=>{let b=E.getBoundingClientRect();return [b.x+b.width*(.5+((976-837)/S.zoom-S.x)/space.w),b.y+b.height*(.5+((669-443)/S.zoom-S.y)/space.h)]})()");
        await point(...center,'down');await timer(1650);await point(...center,'up');await timer(1800);await point(...center,'down');await at('pool');await point(...center,'up');
      }
      await at('pool');await mark('dry',200);await mark('pool',4700);await action();
    }
    await at('saved',1100);await mark(tag+'-ok',100);return;
  }
  if(r==='hall'){
    await at('light',1150);await action(1440);await mark(tag+'-switch');
    if(!p){await second(1380);await action(1170);await second(1060);}
    if(p===1)await second();
    if(p===2){await at('trail');await action(1400);await mark('wet');await action();}
  }
  if(r==='window'){
    await at('sill',1100);await mark(tag+'-fog');
    if(!mobile){await sweep(.28,.72,.36,.19,25,66);if(await js("S.mode==='sill'"))await sweep(.69,.29,.68,-.05);}
    if(await js("S.mode==='sill'"))await action();
    await at('glass',2300);await mark(tag+'-glass');await action(1330);await action();
  }
  if(r==='bath'){
    await at('find',1000);await mark(tag+'-tap');await action();await wait("S.aim===1");await timer(1220);await action();
    await at('drip',1380);await action(2830);await mark(tag+'-drain');await second(1350);await action();
  }
  if(r==='box'){
    await at('open',1280);
    if(p===0){await sweep(.40,.50,.53,0,15,61);await mark(tag+'-partial',900);assert(await js('S.angle>.1&&S.angle<.87'),'partial');await pause();}
    await action();await at('inspect',900);await action();await wait("S.aim===1");await timer(500);await action();
    if(p===0){await at('probe');for(let d of [1320,560,1300])await action(d);}
    await at('ready',1160);await mark(tag+'-hatch');await action();
  }
  if(p===1){
    await at('compare',1150);await mark(tag+'-compare');
    if(mobile){await action();await wait('S.right>.73&&S.left<.27');}
    else {await sweep(.5,.10,.52);await sweep(.10,.94,.52);}
    await mark(tag+'-verdict');
    if(mobile||r==='hall')await second();else await action();
  }
  if(r==='box'){await at('shut',900);await action();}
  await at('saved',920);await mark(tag+'-ok',200);
 };
 const stair=async p=>{
    await nav('out');await wait("page==='note'");await mark('note'+p);await click('#back');
    await action();
    await at('stairs',1100);await action();await wait('S.rested&&!S.walking');await mark('stairs'+p);await second(3180);await action();await action();await wait("S.distance===1");await action();
    if(!p){await at('low',1480);await mark('1104');await action(2400);await mark('line');await action();}
    else{await at('backdoor');await second(3550);await action();await action();}
    await at(p?'draft':'light',1310);
 };
 for(let r of (mobile?['window','box','bath','hall']:['hall','window','bath','box']))await room(r,0);
 if(!mobile){
   await nav('window');await at('sill',1420);await nav('hall');await at('light',1500);
 }
 await click('#openLog');await mark('photos0');await click('#photos button');await mark('photo');await click('#back');await click('#back');
 await stair(0);
 for(let r of (mobile?['bath','hall','window','box']:['hall','box','window','bath']))await room(r,1);
 await stair(1);
 await mark('draft',1600);await action();await at('loose',2100);await mark('loose');
 assert(await js('S.flow>.23 && space.view.gap>.6'),'initial gap');
 if(mobile)await action(1070);else{
   const [x,y]=await js("(()=>{const b=E.getBoundingClientRect();return [b.x+b.width*(.5+((1411-837)/S.zoom-S.x)/space.w),b.y+b.height*(.5+((255-443)/S.zoom-S.y)/space.h)]})()");
   await point(x,y,'down');await at('held',1100);
 }
 await mark('tight');assert(await js('S.flow<.01&&space.view.gap<.01'),'wind persists while holding');
 if(mobile)await action();else await point(5,5,'up');
 await at('released',1900);await mark('free');assert(await js('S.flow>.24&&S.rattled===2'),'wind did not return');
 if(!mobile){await second(1400);await action();await at('released',1850);}
 await action();await at('tug',1150);await mark('seal');await pause();await action();
 await at('sill',820);await action();await at('glass',2100);await action();await at('tidy',840);await mark('clean');
 for(const r of (mobile?['hall','bath']:['bath','hall'])){
   if(r==='hall'&&mobile)await second();else await action();
   await at(r==='hall'?'leaf':'floor',1250);await mark('normal-'+r);await action();await mark('checking-'+r,1030);await at('checked',1500);await mark('ok-'+r);
 }
 assert(await js('S.normal.hall&&S.normal.bath&&!S.broken&&S.wet===0&&S.flow===0'),'not quiet');
 await action();
     {
       await at('film',740);await mark('reel');
       for(let rr of (mobile?['window','box']:['bath','hall'])){
         if(await js("S.study!=='"+rr+"'"))await click('[data-r='+rr+']',710);
         if(mobile){await action();await wait('!S.help');}
         else {await sweep(.5,.03,.4);await mark('pre-'+rr);await sweep(.03,.96,.38,0,46,58);}
         await mark('post-'+rr);if(rr==='hall'||rr==='window')await click('#alt',700);await action(1100);
       }
       await at('send');
    }

 await mark('packed');assert(await js("Object.keys(S.saved).every(r=>!S.initial[r].original)"),'archive altered too early');
 await action();await wait("page==='note'");await mark('message');assert(await js("document.querySelectorAll('.sentPhotos img').length===2"),'two pictures');await click('#back');
 await at('keys',1320);await action(1350);await mark('depart');
 assert(await js('S.sealed&&!S.broken&&S.flow===0&&S.lamp===1'),'premature');
 await action();await at('darkExit',1170);await mark('returnNoise');await wait('S.age>S.lastBeat+.7');await action();await at('litExit',1400);await mark('relit');
 if(mobile)await second();else await click('#alt',450);
 await wait("S.mode==='exposure'");
 
 for(let r of (mobile?['window','bath','hall']:['bath','hall','window']))await room(r,2);
 await nav('out');if(mobile)await verify('box');await at('seam',2300);await mark('seam');await action();await at('recall',3650);
 if(mobile){await wait('!alt.hidden');await click('#alt');}else for(let d of [595,1415,850])await action(d);
 await at('portal',1220);await action();await at('echo',1730);await mark('breach');await second(1830);await action(5460);await mark('echo');await at('echo',1420);await wait("!alt.hidden");await click('#alt');await at('answer',2240);await mark('visitor');await pause();
 if(mobile)await second();else await action();
 await at('final',1600);await mark('empty');await action(2400);await mark('last');if(mobile)await action();
 await at('return',4370);await mark('turn');await wait("page==='note'&&S.mode==='choice'",20000);await mark('old-letter');await click('#back');await at('choice',1830);
 if(mobile)await action();else {await second();for(const ms of [680,1250,780])await action(ms);}
 await at('listenEnd',5900);await mark('latch');await action();await wait("page==='done'");await mark('end');assert(await js("firstAudio.state==='closed' && values.every(a=>a[0]>=60||!a[3])"),'close or early');
 const report=await js("clearInterval(measure);({path:S.path,chosen:S.chosen,marks:S.tests,found:S.found,test:navigator.userAgent,url:location.protocol,webgl:space.gl.getError(),elapsed:S.t,quietSeconds:S.breakTime-S.sealTime,anomalies:faults,quietNoise:soundLog.filter(x=>x[3]&&!x[4]&&['tap0','tap1','tap2','gurgle','drop1','drop0','conduit'].includes(x[2])),beats:soundLog.filter(x=>x[1]==='darkExit'),taps:S.taps,saved:Object.keys(S.saved),changed:Object.keys(S.saved).every(r=>S.initial[r].original!==S.initial[r].src),soft,reply:S.reply,photos:S.photos.length,peak:Math.max(...values.map(a=>a[5])),states:[...new Set(values.map(a=>a[1]))]})");
 report.wall=(Date.now()-wall)/1000;assert(!report.anomalies.length&&!report.quietNoise.length&&report.beats.length===6,'escalation timing '+JSON.stringify([report.anomalies.slice(0,3),report.quietNoise,report.beats]));assert(report.changed&&report.webgl===0&&report.url==='file:','changed or gl or url');
 await click('#back');await wait("page==='note'");assert(await js("!S.photos.length&&audio.ctx!==firstAudio"),'restart');await click('#exit');assert(await js("!audio&&!S&&!$('home').hidden"),'exit');
 report.tests=['wind-open-hold-release','lock','quiet','departure','recur','pause','resume','mute','unmute','album','partial-door','reopen','scrub','memory','exit','audio-close','restart'];
 fs.writeFileSync(path.join(out,name+'-report.json'),JSON.stringify(report,null,1));console.log(report);
}

