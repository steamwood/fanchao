const fs=require('node:fs'),path=require('node:path');
module.exports=async({js,click,wait,shot,timer,screen,act,assert,mobile,out,mode})=>{
 const data={views:[],mobile};
 if(mobile)await click('#home .comfort');
 await click('#start');await wait("page==='note'");await click('#back');await wait("player()");
 await js("window.firstCtx=audio.ctx;window.meter=audio.ctx.createAnalyser();audio.master.connect(meter);window.vol=()=>{let b=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(b);return Math.max(...b.map(Math.abs))}");
 await timer(680);await click('.toolbar .volume',500);data.mute=await js('vol()');await click('.toolbar .volume',660);data.live=await js('vol()');
 assert(data.live>0&&data.mute<1e-5,'mute');
 await click('#hold');await wait("page==='pause'&&audio.ctx.state==='suspended'");const t=await js('S.t');
 for(let [w,h] of (mobile?[[320,568],[844,390],[390,844]]:[[1366,768]])){
   await screen(w,h,mobile);
   const sz=await js("(()=>{const e=$('pausePane'),p=$('panel').getBoundingClientRect();return [e.clientWidth,e.scrollWidth,[...$('panel').querySelectorAll('button')].filter(b=>b.clientWidth).every(b=>{let r=b.getBoundingClientRect();return r.x>=p.x&&r.right<=p.right&&r.bottom<=p.bottom})]})()");
   data.views.push([w,h,...sz]);await shot('pause'+w);
 }
 assert(await js("S.t==="+t),"pause");await click('#back');await wait("audio.ctx.state==='running'");
 // Fixture: prepopulate two user photographs, then click through the actual transition.
 await js(`S.t=301;S.pass=0;S.taps=[1,1.64,2.57];S.pipeRhythm=[1,1.53,2.48];S.saved={};S.exposed={};
 for(let r of ['bath','window']){enter(r);set('ready');render(0);const ph=shot(names[r],r,true);S.saved[r]={src:ph.src,u:.5};}
 S.pass=2;S.sealed=true;S.flow=0;S.gap=0;S.light=S.lamp=1;enter('hall','depart');
 window.obs={};window.evt=[];window.emitFx=audio.sound.bind(audio);
 audio.sound=(...a)=>{evt.push([S.mode,a[0],S.t]);return emitFx(...a)};
 primary.addEventListener('click',()=>{if(S.mode==='depart')window.lastImage=space.shot()},true);
 document.addEventListener('click',()=>{if(S?.mode==='darkExit'&&!obs.mode){
    obs.mode=S.mode;obs.room=space.view.room;obs.frameRestored=space.shot()===lastImage;
    obs.lastPhotoOnCanvas=space.shot()===S.initial.window.src;
    obs.archiveChanged=Object.keys(S.saved).every(r=>S.initial[r].original!==S.initial[r].src);
    openPage('pause');
 }})`);
 await timer(1230);await act(370);await wait("page==='pause'&&S.mode==='darkExit'");data.frame=await js("obs");await shot('pauseAtTransition');
 await click('#back');await wait("S.mode==='darkExit'&&!primary.disabled");await act(1310);await wait("S.mode==='litExit'");await shot('lit');
 data.events=await js("evt");data.gl=await js("space.gl.getError()");data.external=await js("performance.getEntriesByType('resource').filter(e=>!e.name.startsWith('data:')).length");
 await click('#leaveNow');await wait("!S&&!audio&&firstCtx.state==='closed'");
 await click('#start');await wait("page==='note'");data.restart=await js("audio.ctx!==firstCtx&&S.photos.length===0");await click('#exit');
 console.log(JSON.stringify(data));fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(data,null,2));
 assert(data.restart&&data.external===0&&data.gl===0&&data.frame.archiveChanged,'lifecycle');
 assert(data.events.filter(e=>e[0]==='darkExit').map(e=>e[1]).join()==='tap0,catch,tap1,catch,tap2,catch'&&data.events[7][0]==='litExit'&&data.events[7][1]==='sw1'&&data.events.filter(e=>e[1]==='sw1').length===1,'event order');
 assert(data.views.every(a=>a[2]===a[3]&&a[4])&&data.frame.frameRestored&&!data.frame.lastPhotoOnCanvas,'frame or overflow');
}
