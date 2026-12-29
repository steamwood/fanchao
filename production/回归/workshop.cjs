module.exports=async({js,wait,shot,timer,click,status,screen,mobile,assert,point,box})=>{
 await click('#start');await wait('page==="note"');await click('#back');
 const view=async(r,m,props={},time=1.7)=>{
   await js(`cancelAnimationFrame(raf);Object.assign(S,{pass:2,t:413,taps:[1,1.8,3.2],pipeRhythm:[1,2,2.6],saved:{},gate:true,chosen:'hall',original:[[0,0],[2,1]]});enter('${r}','${m}');Object.assign(S,${JSON.stringify(props)});S.changeAt=-8;S.t+=${time};S.age=${time};render(0)`);
   await timer(150);await shot(m);
 };
 await view('hall','tracks',{wet:1,lamp:0,light:0,track:4});
 await view('window','morse');
 await view('bath','drain');
 await view('box','seam',{leak:.88,shadow:12});
 await view('box','echo',{z:747,angle:1,inside:0,light:0,second:1});
 await view('box','answer',{z:738,angle:1,inside:0,light:0,second:0,actor:1});
 await view('hall','last',{light:0});
 await view('hall','return',{light:0},4.1);
 await view('landing','choice',{light:0});
 await view('hall','light',{lamp:1,light:1});
 await js("S.pass=0;for(let r of areas){enter(r);if(r==='box'){S.angle=1;S.spot=1;}set('ready');render(0);shot(names[r],r,true);S.path.push(r)}S.pass=1;enter('landing','leave');beginPrints()");
 for (const r of ['hall','box','window','bath']){
   await js("loadPrint('"+r+"');moveFilm(.98);render(0)");await timer(280);await shot('prints-'+r);
 }
 await screen(mobile?320:844,mobile?568:390,true);await js('render(0)');await shot('small');
 await js("S.room='hall'");for(let m of ['film','compare','echo','search','stairs','recall','knockout','ready','saved','seam']){
    const bounds=await js(`(()=>{set('${m}');S.age=12;S.left=0;S.right=1;S.scanned=2;controls();return Array.from(document.querySelectorAll('#field button, #task')).filter(b=>b.clientWidth).filter(b=>{let r=b.getBoundingClientRect();return r.x<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5}).map(b=>b.innerText)})()`);if(bounds.length)console.log(m,bounds);
 }
 console.log('errors',await js('space.gl.getError()'));
}

