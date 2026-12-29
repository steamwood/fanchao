// A water film refracts the city rather than drawing white particles on top.
async function rainyTitle(){
 const c=$('glass'),g=c.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
 if(!g)return;
 const im=new Image();im.src=media.window;await im.decode();
 const frag=`precision highp float;
 uniform vec2 size,wind;
 uniform sampler2D pane;
 uniform float t;
 float noise(vec2 s){return fract(sin(dot(mod(s,82.),vec2(91.63,41.71)))*14921.7);}
 vec3 fall(vec2 p,float density,float rate){
   vec2 grid=vec2(density,density*.165);
   p*=grid;float k=noise(vec2(floor(p.x),9.5));
   float move=t*rate*(.28+.78*k);
   p.y+=k*21.-move;
   vec2 c=floor(p);
   float rnd=noise(c);
   vec2 d=fract(p)-.5;
   float shift=sin(move*3.1+c.x+.31*sin(move))*.046;
   d.x+=.47*(rnd-.5)+shift;
   d.y+=.22*(rnd-.5)+.042*cos(move*5.+c.x);
   vec2 oval=d*vec2(1.,4.33);
   float n=length(oval);float radius=.048+.144*rnd*rnd;
   float drop=1.-smoothstep(radius*.68,radius,n);
   float tail=(1.-smoothstep(.004,radius*.54,abs(d.x)))*smoothstep(-.47,-.08,d.y)*(1.-step(0.,d.y));
   return vec3(oval*drop+.32*tail*vec2(d.x,0.),drop+tail*.26);
 }
 void main(){
    vec2 p=gl_FragCoord.xy/size;p.y=1.-p.y;
    vec2 aspect=vec2(size.x/size.y,1.);
    vec2 cov=vec2(min(1.,aspect.x*.56),min(1.,1.78/aspect.x));
    vec2 q=.5+(p-.5)*cov*.946+wind*.008;
    vec3 a=fall(p*aspect,14.,.30)+.64*fall(p*aspect+3.3,28.,.55)+.37*fall(p*aspect+.61,68.,.081);
    vec2 uv=q-a.xy*.066;
    vec3 color=texture2D(pane,uv).rgb;
    vec2 off=vec2(.002,.0032);
    vec3 blurred=(texture2D(pane,uv+off).rgb+texture2D(pane,uv-off).rgb+texture2D(pane,uv+vec2(off.x,-off.y)).rgb+texture2D(pane,uv-vec2(off.x,-off.y)).rgb)*.25;
    color=mix(blurred,color,.24+.7*min(1.,a.z));
    color*=vec3(.54,.605,.65)*(.91-.52*dot(p-.5,p-.5));
    color+=.045*a.z+.72*a.y;
    gl_FragColor=vec4(color,1.);
 }`;
 const pg=g.createProgram();
 for(const [type,source] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,frag]]){
    const s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s);
    if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
    g.attachShader(pg,s);
 }
 g.linkProgram(pg);g.useProgram(pg);
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,-1,3,3,-1]),g.STATIC_DRAW);
 const p=g.getAttribLocation(pg,'p');g.enableVertexAttribArray(p);g.vertexAttribPointer(p,2,g.FLOAT,false,0,0);
 g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
 for(const a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,a,g.CLAMP_TO_EDGE);
 const t=g.getUniformLocation(pg,'t'),size=g.getUniformLocation(pg,'size'),wind=g.getUniformLocation(pg,'wind');
 let target=[0,0],x=0,y=0,before=0;
 $('home').onpointermove=e=>target=[e.clientX/innerWidth-.5,e.clientY/innerHeight-.5];
 function rain(now){
   if($('home').hidden){setTimeout(()=>requestAnimationFrame(rain),380);return;}
   requestAnimationFrame(rain);if(now-before<40)return;before=now;
   const w=Math.round(c.clientWidth*Math.min(devicePixelRatio,1.5,1620/c.clientWidth)),h=Math.round(c.clientHeight*w/c.clientWidth);
   if(c.width!==w||c.height!==h){c.width=w;c.height=h;g.viewport(0,0,w,h);}
   x+=(target[0]-x)*.08;y+=(target[1]-y)*.08;
   g.uniform2f(wind,soft?0:x,soft?0:y);g.uniform1f(t,soft?1:now*.001);g.uniform2f(size,w,h);g.drawArrays(g.TRIANGLES,0,3);
 }
 requestAnimationFrame(rain);
}
