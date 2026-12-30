// Calibrated camera projection. One unit = 1 pixel on the far wall at the entry camera.
// +Z into the hallway. Door width 266, axis (133, 1190). Y is measured down.
const vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fs=`
precision highp float;
uniform sampler2D lit,unlit,store,ending,lookPlate;
uniform sampler2D frameA,frameB,wiping;
uniform float gap,handle,wind,downstairs;
uniform float room,detail,water,wipe,torch,night,pulse,tag;
uniform vec2 screen,span,look,beam;
uniform vec3 eye;
uniform float time,on,swing,inside,spot,second,visitor,lever,leak,fade,grain,appearance,remote,scan,shadow;
const vec2 base=vec2(837.,443.);
const vec2 dim=vec2(1672.,941.);
const float f=1190.;
float sat(float n){return clamp(n,0.,1.);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 plate(vec2 p,float power,float person){
 // Lift the free end of the real tape on the jamb. Leave the adhesive edge in place.
 if(wind>.0 && p.x>678. && p.x<707. && p.y>322. && p.y<360.){
    float tip=smoothstep(686.,706.,p.x);
    p.y+=tip*wind*(5.7+3.1*sin(14.*time));
 }
 // The blue mark shifts while out of sight. Keep the casing grain continuous.
 if(tag>.0 && p.x>684. && p.x<707.){
    if(p.y>331. && p.y<355.)p.y-=33.;
    else if(p.y>331.+tag && p.y<355.+tag)p.y-=tag;
 }
 vec2 u=clamp(p/dim,vec2(.0006),vec2(.9994));
 vec3 d=texture2D(unlit,u).rgb;
 if(person>0.) {
   vec3 back=texture2D(ending,u).rgb;
   if(person>1. && p.y<275. && p.x>760. && p.x<933.)
      back=mix(back,texture2D(lookPlate,u).rgb,1.-smoothstep(244.,275.,p.y));
   d=mix(d,back,min(1.,person));
 }
 vec3 b=texture2D(lit,u).rgb;
 if(downstairs>.5){
   // In 1104 keep the tenant's own joinery and furniture when the lamps go out.
   float daylight=1.-smoothstep(120.,805.,p.x);
   vec2 c=(p-vec2(838.,121.))*vec2(.65,1.);
   vec2 n=(p-vec2(841.,22.))*vec2(.56,1.);
   float fixture=1.-smoothstep(4.,14.,min(length(c),length(n)));
   d=mix(b,vec3(.37,.33,.28),fixture)*mix(vec3(.195,.286,.417),vec3(.62,.73,.81),daylight);
 }
 if(p.x<169. && p.y>192. && p.y<630.){
   vec2 g=p*vec2(.38,.011);
   float seed=hash(vec2(floor(g.x),9.));
   float run=fract(g.y-seed*28.-time*(.04+.3*seed));
   float drop=smoothstep(.32,.495,abs(fract(g.x)-.5))*(1.-smoothstep(.0,.23,run))*step(.66,seed);
   b+=.081*drop;d+=.08*drop;
 }
 if(room<.5 && water>0. && p.y>754. && abs(p.x-838.)<87.){
   float strength=smoothstep(754.,762.,p.y)*smoothstep(0.,.115,water-(p.y-754.)/235.)*(1.-smoothstep(67.,87.,abs(p.x-838.)));
   vec3 wet=texture2D(frameA,u).rgb;
   d*=mix(vec3(1.),clamp(wet/max(b,vec3(.025)),vec3(.23),vec3(2.3)),strength);
   b=mix(b,wet,strength);
 }
 return mix(d,b,power);
}
// Rays parallel to a slab never reach that wall. sign(0) used to collapse
// the centre column to distance zero when the drawing buffer had odd width.
vec2 exitDistance(vec2 r,vec2 origin,vec2 halfSize){
 vec2 side=step(vec2(0.),r)*2.-1.;
 vec2 run=halfSize-side*origin;
 return mix(vec2(1.e6),run/max(abs(r),vec2(1.e-7)),step(vec2(1.e-7),abs(r)));
}
// Project a camera ray onto the wall, skirting and floor. Parallax changes with depth.
vec3 hall(vec3 e,vec2 r,float power,float person,out vec3 hit){
 vec2 limits=exitDistance(r,e.xy-vec2(0.,12.),vec2(165.,297.));
 float dz=max(0.,min(f-e.z,min(limits.x,limits.y)));
 hit=e+vec3(r,1.)*dz;
 if(e.z<-.1 && hit.z<789.){
   // Beyond the near edge of the survey photograph, extend the inner hall
   // in world space. Tile the photographed material, never divide by z=0.
   float travel=789.-hit.z;
   float slice=789.+286.-abs(mod(travel,572.)-286.);
   vec2 p=base+hit.xy*f/slice;
   float proximity=1.-smoothstep(0.,789.,hit.z);
   vec3 c=plate(p,power,0.);
   if(hit.y>308.8){
      float line=1.-smoothstep(.0,1.12,abs(mod(hit.z+107.,286.)-143.));
      c*=1.-.15*line;
      c*=1.-.18*smoothstep(125.,164.,abs(hit.x));
   }else if(hit.y< -284.8){
      vec2 ceilingUV=vec2(base.x+hit.x*1.508,13.15*exp(-travel*.033));
      c=mix(plate(ceilingUV,power,0.),plate(vec2(772.,48.),power,0.),smoothstep(0.,146.,travel));
   }else{
      vec2 plaster=vec2(837.+sign(hit.x)*245.,443.+hit.y*1.32);
      c=mix(c,plate(plaster,power,0.),smoothstep(0.,242.,travel)*(1.-smoothstep(240.,291.,hit.y)));
   }
   return c*(1.-proximity*.39);
 }
 if(hit.x< -164.8 && hit.z<617.){
   // Open side of the living room. The forward return occupies the near face.
   float d=617.-e.z;
   vec2 q=base+(e.xy+d*r)*f/617.;
   if(q.x<347.) {q.x+=e.x*.22;q.y+=e.y*.15;}
   return plate(q,power,person);
 }
 vec2 sheet=base+hit.xy*f/max(1.,hit.z);
 return plate(sheet,power,person);
}
// Second hinged door, behind the aperture. Replays the recorded first opening.
vec3 replayLeaf(vec2 r,vec2 p){
   float a=remote*1.53;
   float k=(133.-p.x)/max(.0001,cos(a)+r.x*sin(a));
   float y=p.y+k*sin(a)*r.y;
   if(k<266. && y> -265. && y<307.){
      return plate(base+vec2(133.-k,y),second,0.)*(1.-.6*sin(a));
   }
   vec2 border=exitDistance(r,p-vec2(0.,22.),vec2(132.,284.));
   float dist=max(0.,min(253.,min(border.x,border.y)));
   vec2 q=base+(p+dist*r)*f/(f+dist);
   vec3 textureColor=texture2D(store,clamp(q,vec2(705.5,179.),vec2(969.,752.))/dim).rgb;
   float light=exp(-dot(q-base,q-base)/8100.)*scan;
   return textureColor*(.38+.74*light)*smoothstep(.0,.6,remote);
}
vec3 recess(vec2 r,vec2 panel,vec2 pixel){
 float rim=min(min(panel.x+132.,133.-panel.x),min(panel.y+265.,310.-panel.y));
 vec3 c;
 if(inside<.5){
   vec3 h;
   vec3 local=vec3(eye.xy,eye.z-f);
   c=hall(local,r,second,visitor,h);
   vec2 farDoor=local.xy+(f-local.z)*r;
   if(remote>0. && farDoor.x>=-132.&&farDoor.x<133.&&farDoor.y>=-265.&&farDoor.y<310.) c=replayLeaf(r,farDoor);
   c*=vec3(.83,.87,.91)*(1.-.08*smoothstep(100.,370.,abs(panel.y)));
 }else{
   // Rear of the closet, 253 units behind frame, including a feathered inspection torch.
   float d=253.;
   vec2 side=exitDistance(r,panel-vec2(0.,22.),vec2(132.,284.));
   float z=max(.0,min(d,min(side.x,side.y)));
   vec2 st=base+(panel+z*r)*f/(f+z);
   if(detail>.5 && st.x>775. && st.x<899. && st.y>390. && st.y<516.)st.x=1674.-st.x;
   vec3 tex=texture2D(store,clamp(st,vec2(705.5,179.),vec2(969.,752.))/dim).rgb;
   float dist=length(pixel-beam);
   float beamDisk=(.69*exp(-dist*dist/52000.)+.31*(1.-smoothstep(90.,204.,dist)));
   float shade=sat(.14+swing*.44+panel.x*-.0008);
   vec3 ambient=mix(vec3(.122,.16,.197),vec3(shade),on);
   c=tex*(ambient+spot*beamDisk*vec3(1.02,1.13,1.27));
   c*=.24+.76*smoothstep(-.1,1.28,swing*1.4);
 }
 return c*(.32+.68*smoothstep(.0,10.,rim));
}
void main(){
 vec2 uv=gl_FragCoord.xy/screen;uv.y=1.-uv.y;
 vec2 pixel=(uv-.5)*span;
 vec2 r=(pixel+look)/f;
 if(room>.5){
    vec2 loc=base+(pixel+look)*eye.z;
    // The right aluminium stile and its lever use the original window texture.
    // A gap reveals the recessed rubber weatherstrip behind it.
    vec2 wp=loc;
    float seal=0.;
    if(room<1.5 && wp.x>1110.){
       float shift=gap*16.;
       wp.x+=shift*smoothstep(1110.,1300.,wp.x)*(1.-smoothstep(1446.,1550.,wp.x));
       if(wp.x>1372. && wp.x<1372.+shift)seal=1.;
    }
    vec2 coord=wp/dim;
    float beamDist=distance(pixel,beam);
    float bright=exp(-beamDist*beamDist/46500.);
    float wav=0.;
    if(room>1.5 && room<2.5 && water>.01){
      vec2 d=(loc-vec2(887.,615.))*vec2(1.,1.91);
      float rr=length(d);
      float radial=rr-pulse*133.;
      wav=exp(-abs(radial)*.019)*sin(radial*.26)*water*(1.-smoothstep(214.,361.,rr));
      coord+=normalize(d+vec2(.01))*wav*.0016;
    }
    vec3 image=mix(texture2D(frameA,coord).rgb,texture2D(frameB,coord).rgb,water);
    if(room<1.5 && loc.x>319. && loc.x<1365. && loc.y<870.){
       vec2 lightArea=abs(loc-vec2(1122.,511.));
       float lamp=1.-smoothstep(8.,18.,max(lightArea.x,lightArea.y));
       if(downstairs>.5)lamp=0.;
       if(pulse>0.)image=mix(image,texture2D(frameA,coord+vec2(0.,.057)).rgb,lamp*pulse);
       else image+=vec3(.22,.139,.043)*lamp;
       float finger=texture2D(wiping,coord).r;
       float fog=.84*wipe*(1.-finger);
       // Condensation is behind the pot on the downstairs sill.
       float glass=1.;
       if(downstairs>.5 && loc.y>732.){
          float rim=45.+.23*clamp(loc.y-743.,0.,133.);
          glass=1.-(1.-smoothstep(rim-3.,rim+2.,abs(loc.x-654.)))*smoothstep(737.,746.,loc.y);
          fog*=glass;
       }
       float lines=hash(floor(loc*.39));
       vec2 cell=loc*vec2(.21,.0042);
       float seed=hash(vec2(floor(cell.x),3.));
       float streak=smoothstep(.37,.499,abs(fract(cell.x)-.5))*(1.-smoothstep(.0,.39,fract(cell.y-seed*27.-time*(.08+.47*seed))))*step(.59,seed);
       vec3 blur=(texture2D(frameA,coord+.006).rgb+texture2D(frameA,coord-.007).rgb)*.5;
       image=mix(image,mix(blur,vec3(.71,.764,.79)+.066*(lines-.5),.8),fog)+.17*streak*glass;
    }
    if(room<1.5 && wp.x>1280.){
       if(seal>.5){
          float z=wp.x-1372.;
          image=vec3(.032,.041,.043)+vec3(.18)*exp(-z*.76)+.021*hash(floor(loc));
       }
       vec2 a=wp-vec2(1427.,250.);
       if(length(a)<112. && handle>.001){
          float theta=1.52*handle;
          vec2 back=mat2(cos(theta),-sin(theta),sin(theta),cos(theta))*a;
          if(a.y>10.&&a.y<102.&&abs(a.x)<12.)
             image=texture2D(frameA,vec2(wp.x>1430.?wp.x+11.:wp.x,wp.x>1430.?wp.y:379.+.16*a.y)/dim).rgb;
          float outline=max(abs(back.x)-9.,abs(back.y-41.)-55.);
          if(outline<1.5)image=mix(image,texture2D(frameA,(vec2(1427.,250.)+back)/dim).rgb,1.-smoothstep(.0,1.5,outline));
       }
       // Ribbon pinned to the rail. Its tip bends with local airflow.
       vec2 d=wp-vec2(1391.,403.);
       float bend=wind>1.?wind*1.15:wind*(1.15+.17*sin(time*12.));
       vec2 v=mat2(cos(bend),-sin(bend),sin(bend),cos(bend))*d;
       v.x+=wind*.061*v.y*sin(time*17.+v.y*.06);
       float rim=max(abs(v.x)-9.,abs(v.y-46.)-53.);
       if(rim<1.){
          float hi=.67+.16*cos(v.y*.087+2.6*wind)+.22*hash(floor(wp));
          image=mix(image,vec3(.054,.31,.54)*hi,1.-smoothstep(-.6,.9,rim));
       }
    }
    if(room>2.5 && room<3.5){
      float edge=smoothstep(821.,826.,loc.y)*(1.-smoothstep(832.,894.,loc.y));
      float breath=smoothstep(15.,43.,abs(loc.x-837.-shadow));
      image*=1.-.83*edge*(1.-breath);
      if(detail>.5 && loc.y>156. && loc.y<823. && abs(loc.x-838.)<155.){
         float width=detail*1.2-0.6;
         float x=loc.x-683.;
         if(x<width*290.){
           vec3 point;
           image=hall(vec3(0.,-7.,-372.),(loc-vec2(837.,466.))/490.,on,0.,point)*.74;
           image*=.36+.64*smoothstep(.0,15.,min(x,width*290.-x));
         }
         else image=mix(texture2D(frameA,vec2(993.-(309.-x)/max(.05,1.-width),loc.y)/dim).rgb,texture2D(frameB,vec2(993.-(309.-x)/max(.05,1.-width),loc.y)/dim).rgb,water)*(.98-.52*width);
      }
    }
    image*=mix(vec3(1.),vec3(.26,.34,.41),night);
    image+=bright*torch*vec3(.37,.385,.40)*(image+.21);
    image+=.03*wav;
    gl_FragColor=vec4((image*(1.-.36*dot(uv-.5,uv-.5))+grain*(hash(gl_FragCoord.xy+mod(floor(time*17.),300.))-.5)/96.)*fade,1.);return;
 }
 
 vec2 panel=eye.xy+(f-eye.z)*r;
 vec3 hit;
 vec3 col=hall(eye,r,on,appearance,hit);
 float a=swing*1.53;
 float sn=sin(a),cs=cos(a);
 if(appearance<.5&&panel.x>=-132.&&panel.x<133.&&panel.y>=-265.&&panel.y<310.){
   float k=(133.-panel.x)/max(.0001,cs+r.x*sn);
   float y=panel.y+k*sn*r.y;
   bool wood=k>=0. && k<266. && y> -265. && y<307.;
   if(wood){
      vec2 q=base+vec2(133.-k,y);
      vec2 v=q-vec2(723.,489.);
      if(lever>.001 && v.x> -11.&&v.x<49.&&v.y> -12. && v.y<46.&&length(v)<48.){
         float angle=-.38*lever;
         vec2 turned=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*v;
         if(turned.x> -10.&&turned.x<39.&&abs(turned.y)<31.)q=turned+vec2(723.,489.);
         else if(v.x>0.&&v.x<40.&&v.y> -6.&&v.y<29.)q.x+=51.;
      }
      col=plate(q,on,0.);
      float latch=1.-smoothstep(0.,3.,266.-k);
      col*=mix(1.,.37,sn)*(.99-.46*latch*sn);
      col*=1.-sn*.12*smoothstep(48.,255.,k);
      if(spot>0.)col+=.17*spot*exp(-dot(pixel-beam,pixel-beam)/23000.);
   }else{
      // Solid timber edge behind the front face.
      float gap=(133.-panel.x)-266.*(cs+r.x*sn);
      if(gap>0. && gap<(sn-r.x*cs)*12. && y> -265.&&y<307.){
        col=plate(vec2(711.+gap*.44,y+443.),on,0.)*.45;
        if(abs(y-46.)<15.)col*=.44;
      }else{
        col=recess(r,panel,pixel);
        if(panel.y>306.&&swing<.025)col=mix(vec3(.02,.015,.013),col,swing*40.);
      }
   }
   if(panel.y>306.5)col+=leak*vec3(.96,.79,.55)*(.83+.17*cos(panel.x*.026))*(.15+.85*smoothstep(17.,39.,abs(panel.x-shadow)));
 }
 if(hit.y>308.8 && hit.z<f-.1){
    float d=f-hit.z;
    float along=exp(-d*.008)*(1.-smoothstep(117.,140.,abs(hit.x)));
    float shade=1.-smoothstep(0.,19.,hit.x+132.-swing*263.);
    col*=1.-along*.33*shade*sn;
    col+=vec3(.88,.67,.43)*along*leak*(.46+.1*cos(hit.x*.036))*(.48+.52*smoothstep(15.,57.,abs(hit.x-shadow)));
    if(inside<.5)col+=sn*along*vec3(.145,.136,.119)*second;
 }
 if(torch>.01)col+=exp(-dot(pixel-beam,pixel-beam)/55000.)*torch*(plate(base+panel,1.,0.)*.42);
 if(pulse>.0)col*=1.-pulse*.33;
 float b=dot(uv-.5,uv-.5);
 col*=1.-b*.22;
 col+=grain*(hash(gl_FragCoord.xy+mod(floor(time*17.),300.))-.5)/89.;
 gl_FragColor=vec4(col*fade,1.);
}`;
class Space{
 constructor(canvas){
   this.c=canvas;
   const gl=this.gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
   if(!gl)throw Error('浏览器未开启 WebGL，请换用支持 WebGL 的浏览器。');
   const program=gl.createProgram();this.loc={};
   for(const [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
   }
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
      const key=gl.getActiveUniform(program,i).name;this.loc[key]=gl.getUniformLocation(program,key);
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,3,-1,-1,3,-1]),gl.STATIC_DRAW);
   const a=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 }
 async load(){
   const gl=this.gl;
   this.frames={};await Promise.all(['lit','unlit','store','end','look','window','print','bath','flood','landing','lower','stairs','wet','hall11','shaft11','pane11','bath11'].map(async(name,i)=>{
     const im=new Image();im.src=media[name];await im.decode();
     gl.activeTexture(gl.TEXTURE0+Math.min(i,5));gl.bindTexture(gl.TEXTURE_2D,this.frames[name]=gl.createTexture());
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
     for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
     if(i<5)gl.uniform1i(this.loc[name==='end'?'ending':name==='look'?'lookPlate':name],i);
   }));
 }
 // Reuse the original sampler slots. Switching floors is atomic with room entry.
 suite(low){
    if(this.low===low)return;
    const g=this.gl;
    const textures=low?['hall11','hall11','shaft11']:['lit','unlit','store'];
    textures.forEach((key,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,this.frames[key]);});
    g.uniform1f(this.loc.downstairs,low?1:0);
    this.low=low;
 }
 pair(a,b=a){
    const g=this.gl;
    [a,b].forEach((key,i)=>{g.activeTexture(g.TEXTURE0+5+i);g.bindTexture(g.TEXTURE_2D,this.frames[key]);g.uniform1i(this.loc[i?'frameB':'frameA'],5+i)});
 }
 trace(c){
    const g=this.gl;
    if(!this.pen)this.pen=g.createTexture();
    g.activeTexture(g.TEXTURE0+7);g.bindTexture(g.TEXTURE_2D,this.pen);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
    for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);
    g.uniform1i(this.loc.wiping,7);
 }
 resize(){
    const box=this.c.parentNode.getBoundingClientRect();
    const w=Math.min(box.width,box.height*2.65),h=box.height;
    const d=Math.min(devicePixelRatio||1,2,1920/w,1320/h);
    this.c.style.width=w+'px';this.c.style.left=(box.width-w)/2+'px';
    this.c.width=Math.max(1,Math.round(w*d));this.c.height=Math.max(1,Math.round(h*d));
    this.gl.viewport(0,0,this.c.width,this.c.height);
    this.h=Math.min(900,1572*h/w);this.w=this.h*w/h;
 }
 draw(params,framing=null){
    const g=this.gl;
    // Match the actual cover crop if the device turned between exposure and review.
    let span=[this.w,this.h];
    if(framing){
       const scale=Math.min(framing.span[0]/this.w,framing.span[1]/this.h);
       span=[this.w*scale,this.h*scale];
    }
    const v={...params,screen:[this.c.width,this.c.height],span};
    for(const key in v){
       const val=v[key];
       if(typeof val==='number')g.uniform1f(this.loc[key],val);
       else g['uniform'+val.length+'fv'](this.loc[key],val);
    }
    g.drawArrays(g.TRIANGLES,0,3);
    this.view=v;
 }
 project(x,y,z=1190){
    const {eye,look}=this.view;
    return [(x-eye[0])*1190/(z-eye[2])-look[0],(y-eye[1])*1190/(z-eye[2])-look[1]];
 }
 shot(){
    const snap=document.createElement('canvas');const scale=Math.min(1,1440/this.c.width,1300/this.c.height);
    snap.width=Math.round(this.c.width*scale);snap.height=Math.round(this.c.height*scale);
    snap.getContext('2d').drawImage(this.c,0,0,snap.width,snap.height);
    return snap.toDataURL('image/jpeg',.93);
 }
}
