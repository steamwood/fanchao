const fs=require('node:fs'),path=require('node:path');
module.exports=async({js,click,screen,point,wait,status,assert,timer,shot,send,out,mode,mobile})=>{
 await click('#start');await wait("page==='note'");await click('#back');await wait('player()');
 const proof=await js(`(()=>{
   cancelAnimationFrame(raf);S.t=233;
   for(let r of areas){enter(r);if(r==='box'){S.angle=1;S.spot=1;}set('ready');render(0);shot(names[r],r,true);S.path.push(r)}
   S.pass=1;enter('landing','leave');beginPrints();
   const out=[];
   for(const u of [.03,.5,.99]){
     for(const r of areas)S.saved[r]={u};
     syncPrints();out.push([u,...areas.map(r=>S.initial[r].src!==S.initial[r].original)]);
     for(const r of areas)S.initial[r].src=S.initial[r].original;
   }
   while(S.photos.length<48)S.photos.push(S.photos[S.photos.length%4]);
   S.pass=2;enter('landing','choice');openPage('log');return out;
 })()`);
 console.log(proof);assert(proof.every(a=>a.slice(1).every(Boolean)),'all evidence must shift');
 const checks=[];
 for(let [w,h] of [[1366,768],[390,844],[844,390],[320,568],[375,667],[667,375]]){
   await screen(w,h,mobile);await timer(240);
   const b=await js("(()=>{const a=$('back').getBoundingClientRect(),b=$('logPane');return [Math.round(a.bottom),b.clientHeight,b.scrollHeight,b.clientWidth,b.scrollWidth]})()");
   assert(b[0]<h&&b[1]>50&&b[2]>b[1]&&b[3]>=b[4]-1,'offscreen '+w+' '+b);checks.push([w,h,...b]);await shot('grid'+w);
   await js("$('photos').firstChild.scrollIntoView({block:'center'})");await timer(180);
   await click('#photos button');assert(await js("!$('print').hidden"),'print');await shot('full'+w);await click('#back');assert(await js("$('print').hidden"),'grid');
 }
 await click('#back');await wait('player()');await js("set('end');openPage('done')");await timer(520);await shot('done');
 await click('#back');await wait("page==='note'");await click('#exit');assert(await js("!audio&&!S&&!$('home').hidden"),'exit');
 fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify({proof,checks},null,1));console.log(checks);
}
