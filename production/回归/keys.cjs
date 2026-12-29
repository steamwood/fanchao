const fs=require('node:fs'),path=require('node:path');
module.exports=async({js,click,wait,assert,timer,shot,send,out,mode})=>{
 const press=async (key,code,keyCode)=>{
   for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:keyCode});
   await timer(350);
 };
 const esc=()=>press('Escape','Escape',27);
 await click('#home .volume');await click('#start');await wait("page==='note'");await esc();
 await wait("S.mode==='tap'&&player()");await timer(650);
 assert(await js("muted&&audio.master.gain.value<.0001"),'start mute');await press('m','KeyM',77);
 assert(await js("!muted&&audio.master.gain.value>.8"),'sound on');await esc();await wait("page==='pause'&&audio.ctx.state==='suspended'");
 await press('m','KeyM',77);await esc();await wait("!page&&muted&&audio.ctx.state==='running'");
 await click('#letter');await wait("page==='note'");await esc();await wait("player()");
 await click('#openLog');await wait("page==='log'");await esc();await wait("player()");
 const pairs=await js(`(()=>{
   cancelAnimationFrame(raf);S.t=252;S.taps=[0,.64,1.62];S.pipeRhythm=[0,.61,1.79];
   for(let r of areas){enter(r);if(r==='box'){S.angle=1;S.spot=1;}set('ready');render(0);shot(names[r],r,true);S.path.push(r)}
   const a=[],photos=S.photos.slice();for(let one of areas)for(let two of areas)if(one!==two){
      S.pass=1;S.photos=photos.slice();S.tests={hall:false,window:false,bath:false,box:false,[one]:true};enter('landing','leave');beginPrints();
      if(S.study!==one)throw Error('dispute not prioritized');
      moveFilm(.02);moveFilm(.98);keepPrint();loadPrint(two);moveFilm(.99);moveFilm(.01);keepPrint();
      space.pair('stairs');syncPrints();S.pass=2;S.gate=false;
      for(const r of [one,two]){
        enter(r);if(S.mode!=='exposure')throw Error(r+' not exposed');negative(true);negative(true,true);S.cool=0;controls();act();if(S.mode!==nextAfter(r))throw Error(S.mode);
      }
      a.push([one,two]);for(const r of [one,two])S.initial[r].src=S.initial[r].original;
   }return a;
 })()`);
 assert(pairs.length===12,'orders');const gl=await js('space.gl.getError()');assert(!gl,'GL');
 await click('#leaveNow');await wait('!S&&!audio');console.log(pairs.length,'pairs, keys passed');
 fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify({pairs,gl,hotkeys:['M','Escape'],startMuted:true},null,1));
}

