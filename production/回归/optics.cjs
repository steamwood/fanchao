// Mobile: test a non-centre dynamic frame in normal motion, then rotate while comparing.
const fs=require('node:fs'),path=require('node:path');
module.exports=async({js,screen,click,wait,assert,shot,timer,out,mode})=>{
 const data=[];
 for(const [w,h] of [[320,568],[844,390],[390,844]]){
   await screen(w,h,true);
   const ok=await js("['#home h1','#start','.comfort'].every(q=>{const a=document.querySelector(q).getBoundingClientRect();return a.width>0&&a.left>=0&&a.right<=innerWidth+.5&&a.bottom<=innerHeight})");
   assert(ok,'title '+w);await shot('home'+w)
 }
 await click('#start');await wait("page==='note'");await click('#back');await wait('player()');
 await js(`cancelAnimationFrame(raf);soft=false;S.t=76.3;S.lamp=S.light=1;S.pass=0;S.saved={};S.exposed={};S.gap=.79;S.flow=.23;S.shake=0;
 for(const r of areas){enter(r,'ready');if(r==='box'){S.angle=1;S.spot=1}S.age=3;render(0);shot(names[r],r,true);}
 S.t=245;S.pass=2;S.sealed=true;S.flow=S.gap=0;S.order=areas;
 window.matches=()=>JSON.stringify([space.view.look,space.view.eye])===JSON.stringify([S.referenceView.look,S.referenceView.eye]);`);
 for(const r of ['window','hall']){
   assert(await js(`loadPrint('${r}');moveFilm(.5);render(0);space.shot()===S.initial['${r}'].src`),'centre');
   await js(`moveFilm(.12);keepPrint()`);
 }
 assert(await js("S.mode==='send'&&Object.values(S.initial).every(p=>!p.original)"),'too early');
 await js("S.t=335;S.broken=true;syncPrints()");
 for(const r of ['window','hall']){
   await js(`enter('${r}','exposure');S.age=4;S.flash=S.changeAt=-1;S.cool=0;render(0)`);
   for(const [w,h] of [[390,844],[844,390],[390,844]]){
     await screen(w,h,true);await timer(100);
     const obs=await js(`(()=>{let r=S.room,x=space.view.span,y=S.referenceView.span;
       let cover=x[0]<=y[0]+.001&&x[1]<=y[1]+.001&&Math.min(Math.abs(x[0]-y[0]),Math.abs(x[1]-y[1]))<.001;
       let selected=matches()&&$('reference').src===S.saved[r].src;
       negative(true);render(0);let album=matches()&&$('reference').src===S.initial[r].src;
       negative(true,true);render(0);let original=matches()&&$('reference').src===S.initial[r].original;
       negative(false);render(0);return {r,cover,selected,album,original,gl:space.gl.getError()}})()`);
     assert(obs.cover&&obs.selected&&obs.album&&obs.original&&!obs.gl,JSON.stringify(obs));data.push({w,h,...obs});
   }
 }
 fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(data,null,2));await click('#leaveNow');
}
