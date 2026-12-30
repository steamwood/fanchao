module.exports=async({js,wait,click,shot,screen,send,timer,mobile})=>{
await click('#start');await wait("page==='note'");await click('#back');await wait("player()");
await js(`cancelAnimationFrame(raf);soft=true;S.t=99;S.lamp=S.light=1;S.pass=0;S.saved={};S.exposed={};S.gap=.72;S.flow=.26;S.shake=0;enter('hall','ready');S.flash=S.changeAt=-1;S.age=5;S.cool=0;controls();render(0);
window.check=()=>{let g=space.gl,w=E.width,h=E.height,data=new Uint8Array(h*5*4);g.readPixels((w>>1)-2,0,5,h,g.RGBA,g.UNSIGNED_BYTE,data);let diff=0,top=0;for(let i=0;i<h;i++){let x=i*20+9;let y=Math.abs(data[x]-(data[x-4]+data[x+4])/2);if(i<h*.1)diff+=y;if(i>.94*h)top+=y}return [w,h,Math.round(diff*10/h),Math.round(top*16/h)]}`);
for(let [w,h,d] of (mobile?[...Array(21)].map((_,i)=>[375+5*i,Math.round((375+5*i)*2048/945),945/(375+5*i)]):[1365,1367,1279,1281,1199,1283,1023,1025,1441].map(w=>[w,768,1]))){
await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:d,mobile});await timer(110);let res=await js("resize();check()");console.log(w,h,d,res);if(res[3]>20)await shot('line'+w);
}
}
