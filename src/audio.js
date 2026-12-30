// [source, in, length, level]. Heads trimmed against actual transients, times in seconds.
const cues={
 draft:['rain',2.8,10.5,11],
 drop0:['drop',.26,.86,14],drop1:['drop',4.10,.94,12],
 conduit:['pipe',.08,6.7,30],gurgle:['pipe',8.4,5.3,30],
 wipe0:['cloth2',4.45,.94,10],wipe1:['cloth2',5.64,1.34,12],
 brass:['keys',.15,.89,.54],keyring:['keys',2.1,.52,.55],insert:['keys',2.68,.97,.62],turn:['keys',3.9,1.08,.52],
 air:['air',1.7,19.6,12],rain:['rain',1.3,13.8,11],
 sw0:['hand',.759,.55,1.35],sw1:['hand',2.25,.5,1.6],
 tap0:['hand',3.776,.62,1.48],tap1:['hand',5.49,.6,1.64],tap2:['hand',7.056,.68,1.24],tap3:['hand',8.766,.56,1.43],
 unlock:['door',.31,.8,4.1],lock:['door',3.75,.92,4.7],try:['door',6.59,.99,4.35],slam:['door',9.83,1.15,2.96],
 shoe0:['shoe',1.07,.85,3.3],shoe1:['shoe',2.04,.84,3.9],shoe2:['shoe',3.12,.73,2.2],shoe3:['shoe',4.07,.75,3.6],
 shoe4:['shoe',5.07,.85,3.05],shoe5:['shoe',6.10,.82,3.24],shoe6:['shoe',7.15,.73,2.7],
 heel0:['walk',.63,.56,9.3],heel1:['walk',4.01,.58,9.8],heel2:['walk',5.18,.7,7.25],heel3:['walk',6.25,.6,10.2],
 cloth:['coat',.28,2.22,7.4],wet:['coat',4.32,4.14,8.28],hinge:['hinge',.55,4.44,.48],rub:['hinge',3.09,1.83,.61],
 release:['door',.692,.29,2.33],catch:['door',7.25,.34,4.1]
};
function binary(name){
 const s=atob(media[name].split(',')[1]),b=new Uint8Array(s.length);
 for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
 return b.buffer;
}
class RoomSound{
 constructor(){this.clips={};this.tones={};this.sources=new Set();this.count=0;}
 async start(){
    const C=window.AudioContext||window.webkitAudioContext;
    const a=this.ctx=new C();
    const awake=a.resume();
    this.master=a.createGain();this.master.gain.value=0;
    const limiter=a.createDynamicsCompressor();
    limiter.threshold.value=-12;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.18;
    this.master.connect(limiter).connect(a.destination);
    this.fx=a.createGain();this.fx.connect(this.master);
    this.room=a.createGain();
    // Three early reflections followed by short diffuse plaster & tile decay.
    const con=a.createConvolver(),ir=a.createBuffer(2,Math.ceil(a.sampleRate*.83),a.sampleRate);
    let seed=284;
    for(let s=0;s<2;s++){
       let ch=ir.getChannelData(s);
       for(let i=0;i<ch.length;i++){
         seed=(seed*16807)%2147483647;
         const t=i/a.sampleRate;
         if(t>.022)ch[i]=.037*(seed/1073741824-1)*Math.exp(-9.3*t);
       }
       for(const t of [.014+s*.005,.031-s*.003,.064+s*.004])ch[Math.round(t*a.sampleRate)]=.35;
    }
    con.normalize=false;con.buffer=ir;this.room.connect(con).connect(this.fx);
    await Promise.all([awake,...['air','rain','walk','door','hand','hinge','shoe','coat','drop','pipe','cloth2','keys'].map(async name=>{
        this.clips[name]=await a.decodeAudioData(binary(name));
    })]);
    if(a.state==='closed')return;
    this.bed('air',-.21);this.bed('rain',-.72);this.bed('draft',.45);
 }
 bed(k,pan){
   const a=this.ctx;
   const [name,off,len,mul]=cues[k],raw=this.clips[name];
   const rate=raw.sampleRate,cross=Math.round(.83*rate),n=Math.round(len*rate),start=Math.round(off*rate);
   const loop=a.createBuffer(2,n,rate);
   for(let c=0;c<2;c++){
      const x=raw.getChannelData(c),y=loop.getChannelData(c);
      y.set(x.subarray(start,start+n));
      for(let t=0;t<cross;t++){
         const w=t/cross*Math.PI/2;
         y[n-cross+t]=y[n-cross+t]*Math.cos(w)+x[start-cross+t]*Math.sin(w);
      }
   }
   const src=a.createBufferSource();src.buffer=loop;src.loop=true;
   const level=a.createGain(),filter=a.createBiquadFilter(),p=a.createStereoPanner();
   level.gain.value=0;filter.type='lowpass';filter.frequency.value=4000;p.pan.value=pan;
   src.connect(filter).connect(p).connect(level).connect(this.master);src.start();
   this.tones[k]={level,filter,p,mul};
 }
 draft(force,soft){
    const ch=this.tones.draft,t=this.ctx.currentTime;
    ch.filter.type='bandpass';ch.filter.Q.value=1.48;
    ch.filter.frequency.setTargetAtTime(380+force*450,t,.08);
    ch.level.gain.setTargetAtTime(force*ch.mul*(soft?.71:1.29),t,.068);
 }
 mix(mute,soft,depth,light,open,quiet,phase){
    const a=this.ctx;if(!a||a.state==='closed')return;
    const t=a.currentTime;
    this.master.gain.setTargetAtTime(mute?0:1.36,t,.014);
    this.fx.gain.setTargetAtTime(soft?.53:1,t,.15);
    for(const [key,v] of Object.entries(this.tones)){
       if(key==='draft')continue;const air=key==='air';
       const level=air ? (1-.43*depth)*(.79+.21*light) : (1-.76*depth+.25*open);
       v.level.gain.setTargetAtTime(v.mul*level*quiet*(1+.08*Math.sin(phase/(air?2.7:1.8))),t,quiet<.1?.07:.32);
       v.filter.frequency.setTargetAtTime(air?900+light*850+open*1140:7600-depth*4200,t,.18);
       v.p.pan.setTargetAtTime(air?-.19+.4*open:-.68+.31*depth,t,.33);
    }
 }
 sound(k,pan=0,vol=1,speed=1,cut=13000,send=.28){
   const a=this.ctx;if(!a||a.state==='closed'||!cues[k])return;
   const [name,off,len,g]=cues[k];
   if(!this.clips[name])return;
   const src=a.createBufferSource(),p=a.createStereoPanner(),f=a.createBiquadFilter(),v=a.createGain(),bus=a.createGain();
   f.type='lowpass';f.Q.value=-.8;f.frequency.value=cut;
   p.pan.value=pan;src.buffer=this.clips[name];src.playbackRate.value=speed;
   const t=a.currentTime,d=len/speed;
   v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(vol*g,t+.009);v.gain.setValueAtTime(vol*g,t+d*.76);v.gain.linearRampToValueAtTime(0,t+d);
   bus.gain.value=send;
   src.connect(f).connect(v).connect(p);p.connect(this.fx);p.connect(bus).connect(this.room);
   src.onended=()=>{this.sources.delete(src);src.disconnect();bus.disconnect();p.disconnect();};
   src.start(t,off,len);this.sources.add(src);this.count++;
   return {src,v,g:vol*g};
 }
 foot(i,back=false,far=0){
   const side=(i%2===1?.2:-.2)*(back?-1:1);
   this.sound('shoe'+i%7,side,.72-.34*far,1+.037*Math.sin(2*i)+(back?-.108:0),9800-far*8650,.35+.6*far);
   this.sound('heel'+i%4,side*.42,.38+.14*far,back?.74:.85,1200-far*540,.41);
 }
 swing(v,angle){
   const a=this.ctx;if(!a||a.state==='closed')return;
   const motion=Math.abs(v)>.023;
   if(motion && (!this.h||!this.sources.has(this.h.src))){
      this.h=this.sound(angle>.28?'rub':'hinge',.32,angle>.28?.37:.23,.53,2800,.39);
   }
   const h=this.h;
   if(h && this.sources.has(h.src)){
     h.src.playbackRate.setTargetAtTime(.35+Math.min(1,Math.abs(v))*.5,a.currentTime,.13);
     h.v.gain.cancelScheduledValues(a.currentTime);
     h.v.gain.setTargetAtTime(motion?h.g*Math.min(1,.5+Math.abs(v)):0,a.currentTime,.065);
     if(!motion){h.src.stop(a.currentTime+.32);this.h=null;}
   }
 }
 silence(mute){if(this.ctx)this.master.gain.setTargetAtTime(mute?0:1.36,this.ctx.currentTime,.012);}
 pause(){if(this.ctx?.state==='running')this.ctx.suspend().catch(()=>{});}
 resume(){if(this.ctx && this.ctx.state!=='running')this.ctx.resume().catch(()=>{});}
 stop(){if(this.ctx && this.ctx.state!=='closed'){this.master.disconnect();this.ctx.close().catch(()=>{});}this.sources.clear();}
}
