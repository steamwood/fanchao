// Reproduce the time of the first phone run without changing weather(), S.rattled or audio.
const fs=require('node:fs'),path=require('node:path');
module.exports=async({js,wait,click,act,assert,out,mode,timer})=>{
 await click('#home .comfort');await click('#start');await wait("page==='note'");await click('#back');await wait('player()');
 await js(`S.t=271.8;S.pass=2;S.nextGust=272.25;enter('window','loose');S.age=3;S.cool=0;S.sealed=false;
 window.fx=[];window.sendSound=audio.sound.bind(audio);audio.sound=(...a)=>{if(S?.mode==='released')fx.push([S.age,S.t,S.gustAt,S.flow,S.rattled,a[0]]);return sendSound(...a)};
 window.timeline=[];window.probeTimer=setInterval(()=>{if(S?.mode==='released')timeline.push([S.age,S.t,S.gustAt,S.flow,S.rattled])},30)`);
 await act(1000);await wait("S.mode==='held'&&S.flow<.01&&S.gap<.01");
 await js("S.t=273.295;last=performance.now()");await act(650);await wait("S.mode==='released'&&S.age>=4.1");
 let result=await js("clearInterval(probeTimer);({fx,timeline})");
 console.log(result.fx);
 let first=result.fx.filter(v=>v[2]===result.fx[0][2]);
 assert(first.map(v=>v[5]).join()==='tap0,catch'&&first[1][4]===2&&first[1][3]>.24,'wind did not return');
 assert(result.timeline.some(v=>v[0]>1.55&&v[0]<2.3&&v[3]>.24&&v[4]===2),'first pair');
 fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(result,null,1));await click('#leaveNow');
}
