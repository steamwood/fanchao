// Wind is local to the scene. The same driveshaft moves the latch, ribbon and sound.
function weather(dt){
 const s=S,m=s.mode,r=s.room,t=s.age;
 const testing=m==='loose'||m==='held'||m==='released'||m==='fasten';
 const forced=m==='held'||m==='fasten'||s.sealed;
 const strength=forced?0:s.pass===0?.26+.08*count():s.pass===1?.73:1;
 const gust=clamp(.57+.31*Math.sin(s.t*1.46)+.18*Math.sin(s.t*3.51));
 s.flow=damp(s.flow,strength*(.42+.58*gust),forced?11:4,dt);
 const local=r==='window'?1:r==='stairs'?.38:r==='bath'?.27:.57;
 audio.draft(s.flow*local*(s.pass===1?.56:1),soft);
 // The latch chatters in pairs, never the player's three-knock rhythm.
 if(!forced&&!s.broken&&s.t>=s.nextGust&&r!=='landing'&&m!=='move'&&m!=='entry'){
    s.gustAt=s.t;s.nextGust=s.t+(testing?2.88:s.pass===0?8.2:4.6)+.58*Math.sin(s.t);
    s.rattled=0;
 }
 if(!forced&&s.t-s.gustAt<1.3){
   const i=s.rattled;
   if(i<2&&s.t-s.gustAt>=[0,.49][i]){
      s.rattled++;s.tickAt=s.t;
      const vol=testing?.83:s.pass===0?.39+.05*count():.67;
      sound(i?'catch':'tap0',r==='window'?.63:r==='bath'?-.58:.21,vol,i?1.03:.84,testing?5700:1700,.58);
      if(!i&&(r==='hall'||r==='box'))sound('try',.08,.28,.86,1380,.58);
   }
 }
 const k=s.t-s.tickAt;
 s.shake=forced?0:Math.exp(-6*k)*Math.sin(19*k);
 s.gap=damp(s.gap,forced?0:.76+.19*gust,9,dt);
 if(m==='held'&&s.unpress&&t>.78)releaseSash();
 if(m==='fasten'){
   cue('snap',.39,()=>sound('lock',.42,.61,1.17));
   if(t>.92){s.sealed=true;s.flow=s.gap=0;s.sealTime=s.t;set('tug');}
 }
 if(m==='testCatch'||m==='lockedTest'){
    cue('tug',.19,()=>sound('try',.5,.49,1.08,3800));
    if(m==='lockedTest'){
       cue('tin',1.22,()=>sound('catch',.63,.69,1.03,5700,.58));
       cue('glass',1.71,()=>sound('tap0',.63,.65,.84,5700,.58));
    }
    if(t>(m==='testCatch'?1.39:3.94)){
       if(m==='testCatch'){set('sill');s.polish=true;}
       else{set('search');}
    }
 }
 if(m==='testLeaf'){
   s.angle=.21*ease(t/.84)*(1-ease((t-1.03)/1.14));
   cue('creak',.21,()=>sound('rub',.23,.13,.88));
   cue('click',2.12,()=>sound('lock',.23,.57,1.04));
   if(t>2.82){s.angle=0;set('checked');s.normal.hall=true;controls();}
 }
 if(m==='testDrain'){
   if(t>2.85){s.normal.bath=true;set('checked');}
 }
 if(m==='darkExit'){
    const second=clamp(s.taps[1]-s.taps[0],.34,2.15);
    const third=second+clamp(s.taps[2]-s.taps[1],.34,2.15);
    s.lastBeat=third+1.11;
    for(const [i,u] of [0,second,third].entries()){
       cue('beat'+i,.93+u,()=>{
           s.impact=s.t;
           sound('tap'+i,.05,.76,.81-i*.02,1950,.72);
           sound('catch',.07,.42,1.03,2200,.39);
       });
    }
    s.wet=.17*ease((t-third-.88)/.66);
 }
 if(m==='litExit'){
    cue('floor',.97,()=>sound('drop0',.11,.57,.87,3720));
 }
}
function pressSash(){
 const s=S;s.unpress=false;s.gustAt=-50;s.tickAt=-50;
 sound('catch',.52,.38,1.09);set('held');
}
function releaseSash(){
 const s=S;s.unpress=false;s.nextGust=s.t+.51;
 sound('rub',.62,.14,1.22);set('released');
}
function pullSash(){
 const s=S;if(s.mode==='tug'||s.mode==='locked')set(s.mode==='tug'?'testCatch':'lockedTest');
}
function tidyCheck(room){
 travel(room,room==='hall'?'leaf':'floor',4.54);
}
function tidyActions(action){
 const s=S,t=s.age,m=s.mode,b=s.normal.bath,h=s.normal.hall;
 switch(m){
 case 'draft':return action('去窗边','再听听','','',names.hall,t>1.49);
 case 'loose':return action('推紧窗户','','','按住窗把手试试','窗边',t>1.3);
 case 'held':return action('松手','','','','窗边',t>.78);
 case 'released':return action('扣上窗锁','再推一次','','','窗边',t>1.43);
 case 'fasten':case 'testCatch':case 'lockedTest':case 'testLeaf':case 'testDrain':return show(names[s.room],'');
 case 'tug':case 'locked':return action('拉一下窗把手','','','','窗边',t>.65);
 case 'tidy':case 'checked':
    if(b&&h)return action('挑照片','再听水管','再试门','给姐挑两张照片',names[s.room]);
    if(b)return action('去走道','再听一次','','试试管井门',names[s.room]);
    if(h)return action('去卫生间','再试一次','','听听水管',names[s.room]);
    return action('去卫生间','去走道','','再查一下水管和管井门','窗边');
 case 'leaf':return action('推一下门','','','松手看门还动不动','走道',t>.65);
 case 'floor':return action('贴近听','','','看看地漏旁边有没有水','卫生间',t>.65);
 case 'send':return action('发给姐','看照片','','照片选好了','走道');
 case 'keys':return action('拿钥匙','看照片','','','走道');
 case 'depart':return action('关灯','看照片','','','走道');
 case 'darkExit':return action('开灯','','','','走道',t>s.lastBeat+.4);
 case 'litExit':return action('看地上','去窗边','去卫生间','','走道',t>1.04);
 }
}
function breakQuiet(){
 const s=S;s.broken=true;s.breakTime=s.t;s.lamp=0;s.impact=-40;s.wet=0;s.lastBeat=10;
 sound('sw0',.76,.73,.97);set('darkExit');
 // Album exposures share the visible canvas. Restore the same camera before any pause.
 const sceneFrame=space.view;
 syncPrints();
 space.draw(sceneFrame);
}
function tidyAct(){
 const s=S,b=s.normal.bath,h=s.normal.hall;
 switch(s.mode){
 case 'draft':travel('window','loose',4.72);break;
 case 'loose':pressSash();break;
 case 'held':releaseSash();break;
 case 'released':set('fasten');break;
 case 'tug':case 'locked':pullSash();break;
 case 'tidy':case 'checked':
    if(h&&b){s.packAt=s.room;beginPrints();}else tidyCheck(b?'hall':'bath');break;
 case 'leaf':set('testLeaf');break;
 case 'floor':set('testDrain');break;
 case 'send':note(4);set('keys');break;
 case 'keys':sound('brass',-.22,.77,.93);set('depart');s.cool=s.t+1.04;break;
 case 'depart':breakQuiet();break;
 case 'darkExit':s.lamp=1;s.wet=.17;set('litExit');sound('sw1',.71,.72,.99);break;
 case 'litExit':enter('hall');break;
 }
}
function tidyOther(){
 const s=S;
 switch(s.mode){
 case 'draft':s.nextGust=s.t+.11;break;
 case 'released':pressSash();break;
 case 'tidy':case 'checked':tidyCheck(s.normal.bath?'bath':'hall');break;
 case 'send':case 'keys':case 'depart':openPage('log');break;
 case 'litExit':if(s.age>1.04)travel('window',null,4.7);break;
 }
}
