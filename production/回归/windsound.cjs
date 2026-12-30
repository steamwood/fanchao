const path=require('node:path'),fs=require('node:fs');
module.exports=async({js,wait,shot,timer,click,act,assert,screen,out,mode})=>{
 await js("window.mk=AudioContext.prototype.createDynamicsCompressor;AudioContext.prototype.createDynamicsCompressor=function(){window.fxBus=mk.call(this);return fxBus}");
 await click('#start');await wait("page==='note'");await click('#back');await wait('player()');
 await js(`S.t=231;S.pass=2;S.nextGust=232;enter('window','loose');
 window.ctx=audio.ctx;window.dst=ctx.createMediaStreamDestination();fxBus.connect(dst);
 window.rec=new MediaRecorder(dst.stream);window.chunks=[];rec.ondataavailable=e=>chunks.push(e.data);rec.start(500);
 window.trace=[];window.k=setInterval(()=>trace.push([+S.t.toFixed(2),S.mode,+S.flow.toFixed(3),+space.view.gap.toFixed(3),+audio.tones.draft.level.gain.value.toFixed(4),audio.count]),100)`);
 await timer(4400);await act(3470);await act(4400);await act(3850);
 await wait("S.mode==='tug'");await act(1910);await wait("S.mode==='sill'");await act();await wait("S.mode==='glass'");await act();await wait("S.mode==='tidy'");
 const a=await js('audio.count');await timer(15500);
 assert(await js("!S.broken&&S.sealed&&S.flow===0&&S.mode==='tidy'&&audio.count==="+a),'spontaneous cue');
 const f=await js("new Promise(r=>{rec.onstop=()=>{const b=new FileReader();b.onload=()=>r(b.result.split(',')[1]);b.readAsDataURL(new Blob(chunks))};rec.stop()})");
 fs.writeFileSync(path.join(out,mode+'.webm'),Buffer.from(f,'base64'));
 const track=await js("clearInterval(k);trace");fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(track));console.log(track.length,track.at(-1));
 await screen(320,568,true);await shot('small');await click('#hold');await shot('pause');await click('#exit');await wait('!S&&!audio');
}
