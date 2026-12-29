const fs=require('node:fs'),path=require('node:path');
module.exports=async({js,click,screen,point,wait,status,assert,timer,shot,send,out,mode})=>{
 const results={};
 await js("window.createCompressor=AudioContext.prototype.createDynamicsCompressor;AudioContext.prototype.createDynamicsCompressor=function(){window.outputNode=createCompressor.call(this);return outputNode}");
 await click('#start');await wait("page==='note'");await click('#back');await wait('player()');
 await js("window.mixes=audio.ctx.createMediaStreamDestination();outputNode.connect(mixes);window.rec=new MediaRecorder(mixes.stream);window.blobs=[];rec.ondataavailable=e=>blobs.push(e.data);rec.start(400);window.initial=audio.ctx;window.samples=[];window.realSound=audio.sound.bind(audio);audio.sound=(...args)=>{samples.push([S.t,S.room,...args]);return realSound(...args)}");
 for(let delay of [1140,510,1860,360]){await timer(delay);await click('#act');}
 await wait("S.mode==='light'");await timer(830);await click('#act',1300);
 await click('[data-r=bath]');await wait("S.mode==='find'");await timer(930);
 for(const aim of [0,1]){
   let [px,py]=await js("(()=>{let b=E.getBoundingClientRect(),p=target();return [b.x+b.width*(.5+p[0]/space.w),b.y+b.height*(.5+p[1]/space.h)]})()");
   await point(px,py);await wait(aim?"S.mode==='drip'":"S.aim===1");await timer(1250);
 }
 await click('#act',3700);await click('#aux');await wait("S.mode==='ready'&&!primary.disabled");await click('#act',980);await wait("S.mode==='saved'");
 await click('[data-r=box]');await wait("S.mode==='open'");await timer(980);await click('#act',1440);await click('#act',630);
 let m=await js("S.angle");assert(m>.08&&m<.98,'stop door');results.doorAngle=m;
 await click('#aux');await wait('S.angle===0');await timer(530);
 await click('#hold');await wait("page==='pause'");await click('#pausePane .comfort');await click('#back');await wait("player()&&soft");
 await click('#openLog');await wait("page==='log'");await click('#checks div:nth-child(2) button');await wait("S.mode==='sill'");
 await timer(580);await click('#act');await wait("S.mode==='glass'");await timer(1300);
 const file=await js("new Promise(r=>{rec.onstop=()=>{const reader=new FileReader();reader.onload=()=>r(reader.result.split(',')[1]); reader.readAsDataURL(new Blob(blobs))};rec.stop()})");
 fs.writeFileSync(path.join(out,mode+'.webm'),Buffer.from(file,'base64'));
 results.sounds=await js("samples");
 results.privacy=await js("performance.getEntriesByType('resource').filter(e=>!e.name.startsWith('data:')).map(e=>e.name.slice(0,60))");
 assert(!results.privacy.length,'external resources');
 await screen(844,390,true);await shot('wide');await click('#hold');await shot('widepause');await click('#back');
 await screen(320,568,true);await shot('tiny');await click('#openLog');await shot('tinylog');await click('#back');
 await click('#leaveNow');await wait("!S&&initial.state==='closed'");results.exit=true;
 fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(results,null,1));console.log('events',results.sounds.length);
}

