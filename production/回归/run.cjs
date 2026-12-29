const fs=require('node:fs'),path=require('node:path'),url=require('node:url'),cp=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const out=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'fanchao-'));
console.log('本次结果',out);
const timer=n=>new Promise(r=>setTimeout(r,n)),mode=process.argv[2]||'release';
const edge=mode.includes('edge'),mobile=mode.includes('phone');
const browser=cp.spawn(edge?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':'C:/Program Files/Google/Chrome/Application/chrome.exe',
 ['--headless=new','--remote-debugging-pipe','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-extensions','--disable-sync','--mute-audio','--window-size=1366,768','--user-data-dir='+path.join(out,'profile-'+mode),'about:blank'],{stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true});
let seq=0,sessionId,buf='',calls={},err=[],done=false,warning='';
browser.stderr.on('data',d=>{warning+=String(d).slice(0,450)});
browser.on('exit',c=>{if(!done){console.error('Browser exited',c,warning.slice(-750));process.exit(1)}});
browser.stdio[4].on('data',d=>{
 buf+=d.toString();
 for(let n;(n=buf.indexOf('\0'))>=0;){
  const j=JSON.parse(buf.slice(0,n));buf=buf.slice(n+1);
  if(j.id&&calls[j.id]){let [r,x]=calls[j.id];delete calls[j.id];if(j.error)x(new Error(j.error.message));else r(j.result)}
  if(j.method==='Runtime.exceptionThrown'||(j.method==='Runtime.consoleAPICalled'&&j.params.type==='error')||(j.method==='Log.entryAdded'&&j.params.entry.level==='error')){
   let e=JSON.stringify(j.params).slice(0,440);err.push(e);console.error(e);
  }
 }
});
const send=(method,params={},sid=sessionId)=>new Promise((r,x)=>{
 let id=++seq;calls[id]=[r,x];browser.stdio[3].write(JSON.stringify({id,method,params,sessionId:sid})+'\0');
 setTimeout(()=>{if(calls[id]){delete calls[id];x(Error('timeout '+method));}},35000).unref();
});
const js=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
const screen=async(width,height,touch=mobile)=>{await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:touch});if(touch)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});await timer(270)};
const shot=async(name)=>{const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:88,fromSurface:true});fs.writeFileSync(path.join(out,mode+'-'+name+'.jpg'),Buffer.from(data,'base64'))};
const wait=async(exp,timeout=15000)=>{const now=Date.now();while(Date.now()-now<timeout){if(await js(exp))return;await timer(85)}throw Error('timeout: '+exp+' '+JSON.stringify(await status()))};
const status=()=>js("({state:S?.mode,t:S?.t?.toFixed(2),age:S?.age.toFixed(2),angle:S?.angle.toFixed(3),page,context:audio?.ctx?.state,sources:audio?.sources.size,events:audio?.count,light:S?.light.toFixed(2),act:primary.innerText,can:!primary.disabled,photos:S?.photos.length,notes:$('problem').innerText})");
const box=sel=>js("(()=>{const e=document.querySelector("+JSON.stringify(sel)+"),b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height}})()");
const point=async(x,y,kind='click')=>{
 if(mobile){if(['click','down','move'].includes(kind))await send('Input.dispatchTouchEvent',{type:kind==='move'?'touchMove':'touchStart',touchPoints:[{x,y,id:0}]});if(['up','click'].includes(kind))await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 else{if(['click','down','move'].includes(kind))await send('Input.dispatchMouseEvent',{type:kind==='move'?'mouseMoved':'mousePressed',button:'left',buttons:1,x,y,clickCount:1});if(['click','up'].includes(kind))await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,x,y,clickCount:1})}
};
const click=async(sel='#act',ms=210)=>{let b=await box(sel);if(b.w<1||b.h<1)throw Error('hidden '+sel);await point(b.x,b.y);await timer(ms)};
const act=async(ms=285)=>{await wait('!primary.disabled && !primary.hidden');await click('#act',ms)};
const state=async(m,dt=0,timeout=20000)=>{await wait("S?.mode==='"+m+"'&&S.age>="+dt,timeout);console.log(await status())};
const assert=(b,reason)=>{if(!b)throw Error(reason)};
(async()=>{try{
 let {targetInfos}=await send('Target.getTargets');sessionId=(await send('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true})).sessionId;
 for(const m of ['Page.enable','Runtime.enable','Log.enable'])await send(m);
 await screen(mobile?390:1366,mobile?844:768);
 const entry=process.argv[3]?path.resolve(process.argv[3]):path.join(root,'index.html');
 await send('Page.navigate',{url:url.pathToFileURL(entry).href});
 await wait("!!document.getElementById('start') && (!document.getElementById('start').disabled || !document.getElementById('problem').hidden)");
 console.log(await js("[navigator.userAgent,document.getElementById('problem').textContent,document.getElementById('start').innerText]"));
 await timer(420);await shot('home');
 if(await js("$('start').disabled"))throw Error('start disabled');
 await require('./'+mode.replace('edge','').replace('phone','')+'.cjs')({shot,timer,screen,wait,status,js,point,box,click,act,state,assert,send,mobile,out,mode});
 assert(!err.length,'Console errors: '+err.length);
 console.log('PASS',mode);
 }catch(e){console.error(e);process.exitCode=1}
 finally{done=true;await send('Browser.close',{},null).catch(()=>{});browser.stdio[3].end()}
})();


