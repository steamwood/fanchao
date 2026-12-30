const fs=require('node:fs'), path=require('node:path');
module.exports=async({js,send,mobile,timer,wait,point,box,click,shot,assert,out,mode})=>{
 const metrics=mobile?{width:425,height:921,deviceScaleFactor:945/425,mobile:true}:{width:1281,height:768,deviceScaleFactor:1,mobile:false};
 await send('Emulation.setDeviceMetricsOverride',metrics);await timer(500);
 const old=await js("document.title==='返潮'");const tag=old?'before':'after';
 await shot(tag+'-title');
 await click('#start');await wait("page==='note'");await shot(tag+'-letter');await click('#back');await wait('player()');
 await js(`cancelAnimationFrame(raf);soft=true;S.t=99;S.lamp=S.light=1;S.pass=0;S.saved={};S.exposed={};S.gap=.72;S.flow=.26;S.shake=0;
 window.readMid=()=>{
 let g=space.gl,w=E.width,h=E.height,data=new Uint8Array(h*5*4);g.readPixels((w>>1)-2,0,5,h,g.RGBA,g.UNSIGNED_BYTE,data);
 const part=(a,b)=>{let diff=0,count=0;for(let i=Math.floor(a*h);i<b*h;i++){let x=i*20+9;diff+=Math.abs(data[x]-(data[x-4]+data[x+4])/2);count++}return +(diff/count).toFixed(2)};
 return [w,h,part(.015,.12),part(.92,.99)]};
 window.present=()=>{S.flash=S.changeAt=-1;S.age=5;S.cool=0;controls();render(0)};
 window.takes={};for(let r of areas){enter(r,'ready');if(r==='box'){S.angle=1;S.spot=1}present();let p=shot(names[r],r,true);takes[r]=p.src;S.saved[r]={room:r,pass:0,u:.5,src:p.src}}
 S.pass=1;S.t=210;`);
 let data={tag,metrics,tests:[],evidence:{}};
 if(!old){
   data.centre=await js(`(()=>{let ok={};for(const r of areas){loadPrint(r);moveFilm(.5);projectPrint();ok[r]=space.shot()===takes[r];}return ok})()`);
   assert(Object.values(data.centre).every(Boolean),'centre frame '+JSON.stringify(data.centre));
 }
 for(let step of ['compare','exposure']){
 if(step==='exposure')await js("S.t=333;S.pass=2;S.sealed=true;S.gap=0;S.flow=0;S.broken=true;syncPrints();S.exposed={}");
 for(let r of ['hall','bath','box','window']){
 let key=step+'-'+r;
 let sample=await js(`(()=>{let r='${r}';enter(r,'${step}');if(r==='box'){S.angle=1;S.spot=1}present();return {mid:readMid(),reference:$('reference').src===takes[r],floor:S.pass,pose:space.view.look,gl:space.gl.getError()}})()`);
 data.evidence[key]=sample;assert(!sample.gl&&sample.reference,key);
 if(!old){
   const state=await js(`(()=>{const gl=space.gl,sv=gl.getParameter(gl.ACTIVE_TEXTURE);
   const actual=[0,1,2,5,6].map(i=>{gl.activeTexture(gl.TEXTURE0+i);let t=gl.getParameter(gl.TEXTURE_BINDING_2D);return Object.keys(space.frames).find(id=>space.frames[id]===t)});gl.activeTexture(sv);
   const aligned=['eye','look','span'].every(k=>JSON.stringify(space.view[k])===JSON.stringify(S.initial[S.room].view[k]));
   return {actual,aligned};})()`);
   const low=step==='compare',frame=low?{bath:['bath11','bath11'],window:['pane11','pane11']}:{bath:['bath','flood'],window:['window','print']};
   const expected=[...(low?['hall11','hall11','shaft11']:['lit','unlit','store']),...(frame[r]||(low?['hall11','hall11']:['wet','wet']))];
   assert(state.aligned&&expected.join()===state.actual.join(),JSON.stringify(state));
   if(r==='hall'&&mobile)assert(sample.mid[2]<3&&sample.mid[3]<3,'axial seam');
   Object.assign(sample,state);
 }
 await js("$('reference').decode()");await timer(120);
 const b=await box('#lens');let first=true;
 for(let frac of [.25,.50,.75,.72]){
   let y=b.y;await point(b.x+(frac-.5)*b.w,y,first?'down':'move');first=false;await timer(65);await js("render(0)");await timer(60);
   let res=await js(`[S.split,document.querySelectorAll('#blade').length,($('blade').getBoundingClientRect().x-E.getBoundingClientRect().x)/E.clientWidth]`);
   assert(Math.abs(res[0]-frac)<.006&&Math.abs(res[2]-frac)<.006&&res[1]===1,key+JSON.stringify(res));
   data.tests.push([key,frac,...res]);if(frac!=.72||r==='hall')await shot(tag+'-'+key+'-'+Math.round(frac*100));
 }
 await point(b.x+b.w*.22,b.y,'up');
 if(step==='compare'){
   let ok=await js(`(()=>{const snap=space.shot();verdict(true);let p=S.photos.at(-1);return p.pass===1&&p.room==='${r}'&&p.src===snap&&S.initial[p.room].src===takes[p.room]})()`);assert(ok,'11 floor album');
 }else{
   assert(await js(`(()=>{let r=S.room;negative(true);let good=$('reference').src===S.initial[r].src&&S.initial[r].src!==takes[r];negative(true,true);return good&&$('reference').src===takes[r]})()`),'original');
 }
 }
 }
 data.gl=await js("space.gl.getError()");assert(data.gl===0,'WebGL');
 console.log(JSON.stringify(data.evidence));fs.writeFileSync(path.join(out,mode+'-'+tag+'.json'),JSON.stringify(data,null,2));await click('#leaveNow');
};
