// WebGL 2, one static shadow atlas, planar water reflection and forward shading.
const $=id=>document.getElementById(id), canvas=$('scene'), gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
if(!gl)throw Error('WebGL 2 est nécessaire. Activez l’accélération graphique.')
const {sin,cos,sqrt,PI,abs,max,min,hypot,floor,atan2,random}=Math, TAU=2*PI
let seed=832
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), rr=(a,b)=>a+rnd()*(b-a)
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s),unit=a=>mul(a,1/(hypot(...a)||1)),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0],I=[X,Y,Z]
const rot=(m,[x,y,z])=>[0,1,2].map(j=>x*m[0][j]+y*m[1][j]+z*m[2][j])
const basis=(yaw=0,pitch=0,roll=0)=>{
 let a=[cos(yaw),0,-sin(yaw)],c=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)],b=cross(c,a)
 return [add(mul(a,cos(roll)),mul(b,sin(roll))),add(mul(b,cos(roll)),mul(a,-sin(roll))),c]
}
// Low evening sun, just right of the tower at the end of the street.
const sun=unit([.0875,.335,1]),LX=unit(cross(Y,sun)),LY=cross(sun,LX)
const transposeVector=(m,v)=>m.map(a=>a.reduce((s,n,i)=>s+n*v[i],0))
// Centre and half extents of the shadow volume, seen from the sun.
const vertex=`#version 300 es
#define SC vec3(0,11.4,9)
#define SE vec3(50,24.5,-100)
layout(location=0)in vec3 p;
layout(location=1)in vec3 n;
layout(location=2)in vec3 color;
layout(location=3)in vec3 data;
layout(location=4)in vec4 at;
layout(location=5)in vec4 spin;
layout(location=6)in vec4 tone;
layout(location=7)in vec4 ma;
layout(location=8)in vec4 mb;
layout(location=9)in vec4 mc;
layout(location=10)in vec4 coat;
layout(location=11)in vec4 state;
uniform vec3 eye,pos;
uniform mat3 cam,model,light;
uniform vec2 lens;
uniform highp int pass;
out vec3 P,N,C,L,R,Q;
out vec2 uv;
flat out float M,lit;
flat out vec4 dye,fuzz;
vec3 turn(vec3 v){vec3 t=2.*cross(spin.xyz,v);return v+spin.w*t+cross(spin.xyz,t);}
void main(){
 Q=p; M=data.x; uv=data.yz; lit=tone.a; dye=coat; fuzz=state;
 if(M==12.||M==13.){ // one ellipsoid of a bear, any number per draw
  mat3 m=mat3(ma.xyz,mb.xyz,mc.xyz);
  P=m*p+vec3(ma.w,mb.w,mc.w); N=m*(n/vec3(dot(ma.xyz,ma.xyz),dot(mb.xyz,mb.xyz),dot(mc.xyz,mc.xyz))); C=color;
 }else{
  P=model*turn(p*at.w)+pos+at.xyz; N=model*turn(n);
  // Negative colours and glass ignore the tint of their copy.
  C=color.r<0.?-color:M==3.?color:color+tone.rgb;
 }
 L=light*(P-SC)/SE;
 vec3 v=cam*(P-eye);
 if(pass==3){v=P;v.xy*=vec2(1./lens.x*lens.y,1.)*1.72;}
 else v.xy/=lens;
 gl_Position=vec4(v.xy,v.z*1.00004-.085,v.z);
 if(pass==1)gl_Position=vec4(L,1);
 if(pass==4){gl_Position=vec4(p.xy,1,1);R=(vec3(p.xy*lens,1)*cam);}
}`
const common=`#version 300 es
#define SC vec3(0,11.4,9)
#define SE vec3(50,24.5,-100)
precision highp float;
precision highp sampler2DShadow;
in vec3 P,N,C,L,R,Q;
in vec2 uv;
flat in float M,lit;
flat in vec4 dye,fuzz;
uniform vec3 eye,sun,origin,localSun;
uniform mat3 toWorld,light;
uniform sampler2D gravel,grit,cement,pores,skyMap;
uniform sampler2D noiseMap,reflectMap,paint,ao,fir;
uniform sampler2DShadow depthMap;
uniform highp int pass;
uniform vec2 screen;
uniform float time,flash;
out vec4 outColor;
#define sat(a) clamp(a,0.,1.)
vec4 fb(vec2 a){return texture(noiseMap,a);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 pano(vec3 d){
 vec2 st=vec2(atan(d.x,d.z)*.15915494+.586,.99-asin(clamp(d.y,0.,.999))*.63);
 // The photograph stops at the horizon. Wet paving fills the lower half.
 return mix(texture(skyMap,st).rgb,vec3(.31,.285,.26),smoothstep(.0,-.12,d.y));
}
vec3 sky(vec3 d){
 float s=max(0.,dot(d,sun)),h=max(.001,d.y);
 vec3 c=pano(normalize(vec3(d.x,(d.y-.046)*.91,d.z)));
 c=mix(c*vec3(.75,.78,.85),vec3(.74,.798,.816),.6*pow(1.-h,5.));
 return c+vec3(1.,.66,.35)*(.29*pow(s,6.)+.54*pow(s,51.)+2.25*pow(s,1540.));
}
vec3 grade(vec3 c){
 vec2 v=gl_FragCoord.xy/screen-.5;
 float g=hash(gl_FragCoord.xy);
 c=max(c,vec3(0));
 c=c*(1.12-.13*c)+.011;
 c=mix(c,vec3(1),smoothstep(.88,1.45,c));
 return (c-.34)*1.11+.333-c*dot(v,v)*.59+(g-.5)*.019;
}
`
const fragment=common+`
vec3 lamps(vec3 n){
 // Warm pools under the street lamps, spill from the shop windows.
 vec3 l=vec3(sign(P.x)*5.2,4.15,floor((P.z+33.)/14.)*14.-26.)-P;
 float k=dot(l,l),face=sat(dot(n,normalize(l))*.8+.2);
 vec3 c=vec3(1.,.60,.27)*face*7./(2.+k)*step(abs(P.x),10.6);
 float d=min(10.-abs(P.x),30.);
 float shops=step(0.,d+.1)*step(P.z,4.)+step(0.,d+.1)*step(0.,P.x)*step(16.,P.z);
 c+=vec3(1.,.63,.30)*shops*exp(-max(d,0.)*.62)*exp(-max(0.,P.y-2.2)*1.6)*(.35+.4*fb(vec2(P.z*.043,.3)).g);
 return c;
}
float shade(vec3 n){
 vec3 q=L*.5+.5;
 if(max(abs(L.x),abs(L.y))>.997)return 1.;
 q.z-=.00024+.00045*(1.-max(0.,dot(n,sun)));
 vec2 o=vec2(.000245,.000148);
 return .25*(texture(depthMap,q+vec3(o,0))+texture(depthMap,q-vec3(o,0))
 +texture(depthMap,q+vec3(-o.y,o.x,0))+texture(depthMap,q+vec3(o.y,-o.x,0)));
}
void main(){
 if(pass==2&&P.y<0.)discard;
 vec3 n=normalize(N),d=pass==3?normalize(P):normalize(P-eye);
 float dist=pass==3?0.:distance(P,eye);
 vec3 c=C;
 float spec=.0,cover=1.;
 vec3 glow=vec3(0);
 float occ=1.;
 float height=P.y;
 vec3 a=abs(n);
 vec2 t=a.y>.65?P.xz:(a.x>a.z?P.zy:P.xy);
 if(M==14.||M==15.){
   vec3 surf=toWorld*n;
   vec2 st=a.y>.65?Q.xz:(a.x>a.z?Q.zy:Q.xy);
   vec4 fibers=fb(st*6.4);
   float thread=sin(st.x*2310.)*sin(st.y*1940.)*.065;
   float wear=texture(cement,st*3.).r;
   float grazing=pow(sat(1.-abs(dot(n,d))),2.);
   if(M==15.)c=mix(c*vec3(.69,.75,.68),vec3(.24,.24,.186),smoothstep(.37,.58,fb(st*2.7).g));
   c*=.78+thread+.31*fibers.r+.59*(wear-.39);
   float lightDir=sat(dot(n,localSun));
   vec3 fill=vec3(.86,.95,1.06)*(.60+surf.y*.2)+vec3(1.,.79,.52)*lightDir*.73;
   float glint=pow(sat(dot(normalize(vec3(-.6,.7,-.3)),n)),14.);
   c=c*fill+vec3(.135,.15,.16)*grazing+.094*glint;
   c+=vec3(.78,.32,.045)*flash*smoothstep(.22,.75,P.z);
   outColor=vec4(grade(c),1);return;
 }else if(M==12.||M==13.){
   vec3 tint=dye.rgb;
   float lightDir=sat(dot(n,sun));
   float rim=pow(sat(1.-abs(dot(n,d))),2.);
   float key=shade(n);
   vec3 furLight=vec3(.92,.93,1.)*(.72+.28*n.y+.13*dot(n,normalize(vec3(-.72,.46,-.5))))+vec3(1.,.78,.53)*key*(.06+.55*lightDir);
   if(dye.w>4.5){ // the giant: pieces of a dozen bears under coarse stitches
    float id=dye.r*7.+dye.b*3.,seam=9.,run=0.;
    for(int i=0;i<4;i++){
     float k=float(i)*2.4+dye.g*5.+.7;
     vec3 cut=normalize(vec3(sin(k*1.7),.75*cos(k*2.3),cos(k)+.12));
     float e=dot(Q,cut)-.30*sin(k*3.1);
     id+=e>0.?exp2(float(i)):0.;
     if(abs(e)<abs(seam)){seam=e;run=dot(Q,normalize(cross(cut,vec3(.3,1,.2))));}
    }
    vec3 cloth=.66+.19*cos(6.2832*(fract(id*.381)+vec3(0.,.38,.68)));
    tint=mix(tint,cloth*vec3(.86,.70,.73),.80);
    float thread=step(.52,fract(run*7.))*smoothstep(.048,.038,abs(seam));
    tint*=1.-.62*smoothstep(.022,.006,abs(seam));
    tint=mix(tint,vec3(.05,.035,.05),thread*.92);
   }
   if(dye.w==1.||dye.w>4.5){
    vec2 fiber=vec2(Q.x*.47+Q.z*.12,Q.y*.43+Q.z*.09);
    vec4 strand=fb(fiber),pile=fb(fiber*.21);
    tint*=C*(.68+strand.r*.32+.35*pile.g);
    tint+=vec3(.83,.71,.64)*rim*(.104+.49*key*lightDir);
    furLight+=vec3(1.7,1.19,.68)*rim*rim*(.35+key)*pow(sat(dot(d,sun)),2.);
    tint*=mix(1.,.45,(1.-smoothstep(.0,.029,abs(P.y-fuzz.z))) *sin(fuzz.x*3.14159));
   }
   c=tint*furLight;
   if(dye.w==2.)c=tint*.62+.25*pano(reflect(d,n))+pow(sat(dot(reflect(d,n),sun)),14.);
   if(dye.w==3.)c=tint;
   c*=.64+.36*smoothstep(.0,.099,P.y);
   c+=vec3(.63,.34,.27)*fuzz.y;
   c+=vec3(.9,.43,.15)*flash*sat(1.-dist*.22);
   c=mix(c,vec3(.66,.718,.76),sat(1.-exp(-dist*.012)));
   if(fuzz.w>.35&&hash(gl_FragCoord.xy)<(fuzz.w-.35)*1.54)discard;
   outColor=vec4(grade(c),1);return;
 }else if(M==16.){ // polyester filling and torn cloth
   if(dot(n,d)>0.)n=-n;
   float key=shade(n),wrap=sat(dot(n,sun)*.5+.5),edge=1.-abs(dot(n,d));
   float through=pow(sat(dot(d,sun)),3.);
   vec4 pile=fb(Q.xy*.41+Q.z*.23);
   c=C*(.78+.24*pile.r)*(vec3(.90,.93,.99)*(.82+.16*n.y)+vec3(1.,.82,.60)*through*edge*.26
     +vec3(1.,.79,.53)*key*(.05+.23*wrap+through*(.16+.34*edge)));
   c+=vec3(1.,.55,.2)*flash*sat(1.-dist*.25)*.5;
   c=mix(c,vec3(.66,.718,.76),sat(1.-exp(-dist*.012)));
   outColor=vec4(pass==2?c:grade(c),1);return;
 }else if(M==11.){ // holographic window, reticle collimated on the line of fire
   vec2 g=abs(uv-.5)*2.;
   float rim=pow(sat(max(g.x,g.y)),9.);
   vec3 reflection=pano(toWorld*reflect(d,vec3(0,.21,-.978)));
   vec2 ray=P.xy/P.z;
   float l=length(ray),w=fwidth(l)*.75;
   float ring=1.-smoothstep(.0009,.0009+w,abs(l-.0315));
   float tick=(1.-smoothstep(.0009,.0009+w,min(abs(ray.x),abs(ray.y))))*step(.0315,l)*step(l,.0405);
   float dot1=1.-smoothstep(.0021,.0021+w,l);
   float lit=max(max(ring,tick)*.88,dot1);
   float halo=.30*exp(-abs(l-.0315)*330.)+.42*exp(-l*250.);
   vec3 film=mix(vec3(.05,.13,.17),reflection*vec3(.62,.86,1.),.25+.6*rim);
   float body=.05+.20*rim;
   outColor=vec4(mix(film*body,vec3(1.,.15,.06),lit)+vec3(1.,.10,.03)*halo*(1.-lit),max(body,lit));
   return;
 }else if(M==10.){ // wrought iron above, foliage below
   vec4 f=texture(fir,uv);
   float e=(f.a-.42)/max(fwidth(f.a),.08)+.5;
   if(e<.12)discard;
   cover=sat(e);
   if(uv.y<.5){c*=.6+f.g*.7;spec=.12;}
   else{
    c*=.34+f.g*1.05;n=normalize(n+vec3(0,.5,0));
    glow=C*f.g*vec3(1.5,1.12,.42)*(pow(sat(dot(d,sun)),2.)*1.1+.16)*shade(sun);
   }
 }else if(M==8.) { // painted letters and posters
   vec4 sign=texture(paint,uv);
   if(sign.a<.45)discard;
   c*=sign.rgb*(.86+.18*fb(t*.41).r);
   glow=c*lit;
 }else if(M==1.){ // limestone, coursed like a Haussmann front
   vec4 f=fb(t*.19),w=fb(t*vec2(.075,.019));
   vec2 q=t/vec2(1.24,.52);q.x+=.5*mod(floor(q.y),2.);
   vec2 edge=min(fract(q),1.-fract(q))*vec2(1.24,.52);
   float joint=smoothstep(.002,.013,min(edge.x,edge.y)),stone=hash(floor(q));
   if(a.y>.65)joint=1.;
   c*=.84+f.r*.09+(f.g-.5)*.26+.10*stone;
   c*=.72+.28*joint;
   // Rain streaks under the ledges, soot near the pavement.
   c*=1.-.26*smoothstep(.42,.86,w.b*.7+w.g*.6)*(1.-a.y);
   c*=mix(vec3(.62,.60,.58),vec3(1),smoothstep(-.3,1.9,P.y+f.g));
   vec3 chips=texture(cement,t*.37).rgb;
   c*=.64+chips*.80;
   vec2 dn=(texture(pores,t*.41).rg-.5)*.8;
   n=normalize(n+(a.y>.65?vec3(dn.x,0,dn.y):(a.x>a.z?vec3(0,dn.y,dn.x):vec3(dn,0))));
   spec=.03;
 }else if(M==17.){ // car paint, enamel and varnished wood
   vec3 r=reflect(d,n);
   float fres=pow(1.-abs(dot(n,d)),4.);
   c*=.86+.2*fb(t*.3).g;
   glow=mix(vec3(.19,.17,.15),sky(vec3(r.x,abs(r.y),r.z)),smoothstep(.02,.4,r.y))*(.07+.55*fres);
   spec=.6;
 }else if(M==20.){ // awning canvas, lit from behind
   if(dot(n,d)>0.)n=-n;
   c=mix(c,vec3(.86,.82,.73),step(.5,fract(uv.x*5.)))*(.82+.25*fb(t*.6).r);
   glow=c*vec3(1.,.72,.42)*.32*shade(sun);
 }else if(M==2.||M==3.||M==6.){ // painted metal, glass and weapon
   vec4 f=fb(t*.25);
   if(M==6.){
     vec2 st=a.y>.65?Q.xz:(a.x>a.z?Q.zy:Q.xy);
     f=fb(st*3.9);
     vec4 pat=fb(st*vec2(7.,.94));
     vec3 env=toWorld*reflect(d,n);
     float scrape=smoothstep(.746,.88,pat.b*.65+f.g*.56);
     float rim=pow(1.-abs(dot(n,d)),3.);
     float rough=fb(st*1.35).g;
     n=normalize(n+(vec3(f.r,pat.r,f.b)-.5)*.081);
     float rubbed=smoothstep(.33,.86,rim+scrape*.42);
     vec3 ref=pano(env);
     vec3 q=light*(origin+toWorld*P-SC)/SE;
     float sunlit=texture(depthMap,q*.5+.5-vec3(0.,0.,.0004));
     float direct=sat(dot(localSun,n))*sunlit;
     float ambient=.49+.28*(toWorld*n).y;
     float glint=pow(sat(dot(reflect(d,n),localSun)),38.)*sunlit;
     float ao1=.7+.3*smoothstep(.0,.07,abs(Q.z-.36));
     ao1*=.62+.38*smoothstep(-.097,-.02,Q.y);
     c*=.68+f.r*.25+rough*.25+pat.b*.18;
     float etch=smoothstep(.72,.93,fb(st*vec2(.4,14.)).b)*pat.r;
     c+=scrape*.137+.036*rubbed+etch*.085;
     c*=.81+.36*texture(cement,st*4.3).r;
     c=c*(vec3(.77,.91,1.07)*ambient+vec3(1.13,.91,.69)*direct);
     c+=ref*(.086+.34*rim+.07*rough)*sat(1.+env.y);
     c+=vec3(1.,.74,.44)*(.65*glint+.16*direct*rough);
     c+=vec3(1.,.48,.06)*flash*smoothstep(.26,.86,Q.z);
     outColor=vec4(grade(c*ao1),1);return;
   }
   if(M==2.){
     c*=.84+.18*f.r+.16*f.g;spec=.19;
     c*=.80+.3*texture(cement,t*.32).r;
     n=normalize(n+vec3(f.r-.5,f.b-.5,f.g-.5)*.04);
   }else{ // window panes: a dim room, curtains or a lamp, then the street in reflection
     float side=abs(uv.x-.5)*2.,fold=.5+.5*sin(uv.x*95.+3.*sin(uv.y*2.));
     vec3 room=mix(vec3(.035,.04,.05),vec3(.42,.40,.36)*(.55+.45*fold),smoothstep(.45,.62,side+.12*sin(uv.y*3.))*.75);
     vec3 lamp=vec3(1.25,.70,.27)*(.42+.58*exp(-3.*length((uv-vec2(.5,.68))*vec2(1.,1.3))))*(1.-.35*smoothstep(.45,.62,side)*fold);
     c=mix(room*.62,lamp,lit)+C;
     vec3 r=reflect(d,n);
     float fres=.09+.80*pow(1.-abs(dot(n,d)),3.);
     vec3 street=mix(vec3(.33,.285,.235),sky(vec3(r.x,abs(r.y),r.z)),smoothstep(.10,.42,r.y+.05*f.g));
     glow=c+street*fres;c=vec3(0);spec=.5;
   }
 }else if(M==4.){ // the street: setts, kerbs, pavements and the sandy square
   vec4 f=fb(t*.146),b=fb(t*.048),k=fb(t*.5);
   vec2 r=vec2(abs(P.x)-4.2,abs(P.z-10.)-3.);
   float road=min(r.x,r.y);
   if(r.x>0.&&r.y>0.&&max(r.x,r.y)<2.6)road=2.6-length(2.6-r);
   float square=step(P.x,-12.6)*step(18.6,P.z)*step(P.z,56.);
   float along=step(r.x,0.);
   vec2 q=along>.5?t:t.yx;
   vec4 sett=texture(grit,q/2.24);
   vec3 tar=texture(gravel,t*.29).rgb;
   float wet=smoothstep(.44,.555,b.g*.61+f.g*.36+k.g*.09);
   vec3 flatN=vec3(0,1,0);
   vec2 tilt=vec2(0);
   if(road<0.){
    vec3 granite=mix(vec3(.30,.31,.33),vec3(.47,.44,.41),sett.a);
    c=granite*(.60+.62*tar.r)*(.38+.72*sett.b)*(.86+.34*f.g);
    tilt=(along>.5?sett.rg:sett.gr)*2.-1.;
    wet=max(wet,.9*smoothstep(-.75,-.12,road)*step(.35,f.g));
    // Crossings on both sides of the junction.
    float zebra=step(abs(P.z-1.9),1.35)+step(abs(P.z-18.2),1.35);
    zebra*=step(.5,fract(P.x*.98+.25))*step(abs(P.x),4.);
    zebra+=(step(abs(P.x-6.),1.35)+step(abs(P.x+6.),1.35))*step(.5,fract(P.z*.98))*step(abs(P.z-10.),2.9);
    c=mix(c,vec3(.80,.78,.73)*(.55+.5*sett.b),sat(zebra)*smoothstep(.22,.56,f.g*.7+k.r*.4+.3*sett.b)*.85);
   }else if(road<.30){
    float s=along>.5||r.y>2.6?P.z:P.x;if(r.x>r.y)s=P.x;
    c=vec3(.50,.49,.47)*(.62+.6*tar.r)*(.85+.25*hash(vec2(floor(s*.9),3.)));
    {float q=abs(fract(s*.9)-.5),e=fwidth(s)*1.4;c*=mix(1.,.45+.55*smoothstep(0.,.012+e,q),clamp(.02/(.012+e),0.,1.));}
    c*=(.55+.45*smoothstep(0.,.05,road))*(.7+.3*smoothstep(.30,.27,road));
    wet*=.55;
   }else if(square>.5){
    c=vec3(.60,.51,.38)*(.72+.38*tar.r)*(.80+.40*f.g)*(.92+.16*k.r);wet*=.75;
   }else{
    c=mix(vec3(.36,.355,.35),vec3(.43,.42,.40),b.g)*(.55+.78*tar.r)*(.84+.32*f.g);
    // Granite band against the fronts.
    float front=min(abs(abs(P.x)-9.6),abs(abs(P.z-10.)-5.6));
    if(front<.4&&max(r.x,r.y)>2.){vec2 g=fract(t*1.1);c=vec3(.45,.43,.40)*(.62+.6*tar.r)*(.75+.25*smoothstep(.0,.02,min(g.x,g.y)));}
    wet*=.8;
   }
   float gr=(k.r-.5)*.14;
   c*=.95+gr;
   c*=1.-wet*.38;
   occ=texture(ao,(P.xz+vec2(48,40))/96.).r;
   vec2 rip=tilt*(.62-.42*wet*(1.-sett.b*.5));
   vec2 drop=fract(t*1.94)-.5;
   float x=fract(hash(floor(t*1.94))+time*.87);
   rip+=drop*sin((length(drop)-x)*58.)*(1.-smoothstep(.0,.42,length(drop)))*.022*wet;
   n=normalize(n+vec3(rip.x,0,rip.y));
   vec2 offset=(vec2(f.g,b.b)-.5)*.022+(k.rg-.5)*.008+tilt*.017;
   vec2 st=gl_FragCoord.xy/screen;
   vec3 refl=texture(reflectMap,vec2(st.x,1.-st.y)+offset).rgb;
   float fres=pow(max(0.,1.+d.y),3.);
   float key=shade(vec3(0,1,0));
   vec3 base=c;
   c*=vec3(.50,.58,.70)+vec3(1.10,.82,.50)*key*(.55+1.5*sat(dot(n,sun)));
   c=mix(c,refl,(.07+.55*wet)*(.36+.64*fres));
   vec3 half1=reflect(d,n);
   c+=vec3(1.,.76,.45)*pow(sat(dot(half1,sun)),90.)*(.22+wet)*key;
   c+=vec3(1.,.67,.37)*pow(sat(dot(half1,sun)),14.)*key*.13;
   c*=occ;
   if(pass!=3)c+=base*lamps(vec3(0,1,0))*(1.+wet);
 }else if(M==5.){ // the tower and the far roofs, seen through the evening haze
   float s=max(0.,dot(d,sun));
   c*=.42+.42*sat(dot(n,sun)*.5+.5)+.25*n.y;
   vec3 air=mix(vec3(.60,.68,.76),vec3(1.,.83,.61),pow(s,5.));
   c=mix(c,air,lit>0.?lit:mix(.74,.40,smoothstep(0.,130.,P.y)));
   c+=vec3(1.,.70,.41)*.26*pow(s,60.);
   outColor=vec4(pass==2?c:grade(c),1);return;
 }else if(M==18.){ // soft shadow under a bear, multiplied over the street
   vec2 v=uv-vec2(.5,.32);
   vec2 u=(uv-vec2(.5,.58))*vec2(1.9,1.2);
   float k=.76*exp(-dot(v,v)*46.)+.42*exp(-dot(u,u)*19.)*mix(.35,1.,shade(vec3(0,1,0)));
   outColor=vec4(vec3(1.-lit*k*smoothstep(.5,.36,max(abs(uv.x-.5),abs(uv.y-.5)))),1);return;
 }else if(M==19.){ // clear polycarbonate: visor and shield of the giant
   if(dot(n,d)>0.)n=-n;
   float f=C.b*(.21+.87*pow(1.-abs(dot(n,d)),3.)),scratch=smoothstep(.70,.92,fb(Q.xy*vec2(3.1,.7)).b);
   vec3 r=pano(reflect(d,n))*f+vec3(1.,.82,.55)*(.22*scratch+.8*pow(sat(dot(d,sun)),24.))+C*.10;
   outColor=vec4(r,sat(f*.8+C.b*.13+.16*scratch));return;
 }else if(M==9.){ // additive sprite
   float r=length(uv-.5)*2.;
   outColor=vec4(C*(pow(max(0.,1.-r),3.)+.23*max(0.,1.-r)),1);
   return;
 }
 if(M!=4.&&M!=7.){
   float diff=max(0.,dot(n,sun));
   float direct=pass==3?1.:shade(n);
   float hemi=.46+.22*n.y;
   float gloss=pow(max(dot(reflect(d,n),sun),0.),25.);
   float rim=pow(1.-abs(dot(n,d)),3.);
   vec3 lighting=vec3(.73,.88,1.08)*hemi + vec3(1.16,.93,.69)*direct*(diff+.065);
   {
     lighting*=.72+.28*smoothstep(0.,1.4,height);
     if(height<1.6)lighting*=mix(texture(ao,(P.xz+vec2(48,40))/96.).r,1.,smoothstep(0.,1.6,height));
   }
   vec3 base=c;
   c=(c*lighting+spec*(vec3(.98,.82,.59)*direct*gloss*(pass==3?.94:2.4)+vec3(.62,.75,.91)*rim*.6))*occ+glow;
   if(pass!=3)c+=base*lamps(n);
 }
 float s=max(0.,dot(d,sun));
 vec3 haze=mix(vec3(.62,.72,.79),vec3(1.,.845,.65),pow(s,4.));
 float fog=1.-exp(-dist*.0104*(1.+.33*exp(-abs(P.y)*.21)));
 if(M==10.)fog=min(fog,.66);
 c=mix(c,haze,fog);
 if(pass!=3){
    float air=0.;
    if(s>.66&&pass==0){
     for(int i=0;i<7;i++){
      float r=(float(i)+hash(gl_FragCoord.xy))/7.;
      vec3 sampleAt=eye+d*r*min(42.,dist);
      vec3 lp=light*(sampleAt-SC)/SE;
      air+=texture(depthMap,lp*.5+.5)*.14285;
     }
    }
    c+=vec3(1.,.70,.41)*(.14*pow(s,11.)+.41*pow(s,98.)+.14*air*pow(s,10.))*min(1.,dist*.05);
    c+=flash*vec3(1.,.56,.19)*max(0.,1.-dist*.22)*.42;
 }
 outColor=vec4(pass==2?c:grade(c),cover);
}`
const skyFrag=common+`void main(){outColor=vec4(grade(sky(normalize(R))),1);}`
const shader=(type,src)=>{
 let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 return s
}
const vs=shader(gl.VERTEX_SHADER,vertex)
function program(src){
 const id=gl.createProgram()
 gl.attachShader(id,vs);gl.attachShader(id,shader(gl.FRAGMENT_SHADER,src));gl.linkProgram(id)
 if(!gl.getProgramParameter(id,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(id))
 gl.useProgram(id)
 const u={}
 for(let key of 'eye pos cam model light lens pass sun screen time flash localSun toWorld origin'.split(' '))u[key]=gl.getUniformLocation(id,key)
 ;['noiseMap','reflectMap','paint','ao','depthMap','fir','gravel','grit','cement','pores','skyMap'].forEach((k,i)=>gl.uniform1i(gl.getUniformLocation(id,k),i))
 gl.uniform3fv(u.sun,sun)
 gl.uniformMatrix3fv(u.light,false,transpose([LX,LY,sun]))
 return {id,...u}
}
const transpose=m=>[0,1,2].flatMap(j=>m.map(a=>a[j]))
const world=program(fragment),sky=program(skyFrag),depth=program('#version 300 es\nprecision highp float;uniform sampler2D fir;in vec2 uv;flat in float M;void main(){if(M==10.&&texture(fir,uv).a<.42)discard;}')
const T=gl.TEXTURE_2D,F=gl.FRAMEBUFFER
function texture(i,clamp=false){
 let t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(T,t)
 gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 if(clamp)for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,k,gl.CLAMP_TO_EDGE)
 return t
}
const shadow=gl.createFramebuffer(),mirror=gl.createFramebuffer(),S=3072
gl.bindFramebuffer(F,shadow)
gl.framebufferTexture2D(F,gl.DEPTH_ATTACHMENT,T,texture(4,true),0)
gl.texImage2D(T,0,gl.DEPTH_COMPONENT24,S,S,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
gl.texParameteri(T,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
gl.texParameteri(T,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)
gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
gl.bindFramebuffer(F,mirror)
let ref=texture(1,true),rb=gl.createRenderbuffer(),rw=1,rh=1
gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,ref,0)
gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.framebufferRenderbuffer(F,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)
gl.bindFramebuffer(F,null)
let quality=1,slow=0
function resize(){
 let scale=quality*min(devicePixelRatio,1.65,Math.sqrt(2350000/(innerWidth*innerHeight)))
 canvas.width=floor(innerWidth*scale);canvas.height=floor(innerHeight*scale)
 rw=canvas.width>>1;rh=canvas.height>>1
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(T,ref)
 gl.texImage2D(T,0,gl.RGBA,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,rw,rh)
}
resize()
function noise(){
 let n=512,a=new Float32Array(n*n),b=new Uint8Array(n*n*4)
 for(let i=0;i<a.length;i++)a[i]=rnd()
 function sample(x,y,s,h=s){
   let i=x/s|0,j=y/h|0,u=x/s-i,v=y/h-j,w=n/s-1,k=n/h-1
   u*=u*(3-2*u);v*=v*(3-2*v)
   return ((1-u)*a[i+j*n]+u*a[((i+1)&w)+j*n])*(1-v)+v*((1-u)*a[i+((j+1)&k)*n]+u*a[((i+1)&w)+((j+1)&k)*n])
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let j=(y*n+x)*4
  b[j]=255*rnd()
  b[j+1]=255*(.35*sample(x,y,128)+.25*sample(x,y,64)+.16*sample(x,y,32)+.11*sample(x,y,16)+.07*sample(x,y,8)+.04*sample(x,y,4)+.02*sample(x,y,2))
  b[j+2]=255*(.49*sample(x,y,16,128)+.28*sample(x,y,4,64)+.23*sample(x,y,2,32))
  b[j+3]=255
 }
 texture(0);gl.texImage2D(T,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,b)
 mip()
}
function mip(){gl.generateMipmap(T);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
noise()
const ext=gl.getExtension('EXT_texture_filter_anisotropic')
// One photograph is left, the sky on unit 10. The other surfaces are grown
// here: 6 asphalt, 7 setts, 8 cast stone, 9 the relief of that stone.
{
 const map=await createImageBitmap(new Blob([window.parts[2]],{type:'image/avif'}))
 texture(10);gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map);mip();gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);map.close()
}
const ease0=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
function keep(i,n,out,k=6){
 texture(i);gl.texImage2D(T,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,out);mip()
 if(ext)gl.texParameterf(T,ext.TEXTURE_MAX_ANISOTROPY_EXT,k)
}
function grounds(){
 const kept=seed
 const n=1024,out=new Uint8Array(n*n*4).fill(255),h=new Float32Array(n*n)
 // Smooth random field that repeats, k cells across, laid out over all pixels.
 const field=k=>{
  const a=Float32Array.from({length:k*k},rnd),f=new Float32Array(n*n),row=new Float32Array(k)
  const at=new Int32Array(n),mix=new Float32Array(n);for(let x=0;x<n;x++){at[x]=x*k/n|0;mix[x]=ease0(x*k/n%1)}
  for(let y=0,o=0;y<n;y++){
   const p=at[y]*k,q=(at[y]+1)%k*k,v=mix[y];for(let i=0;i<k;i++)row[i]=a[p+i]*(1-v)+a[q+i]*v
   for(let x=0;x<n;x++){const i=at[x],l=row[i];f[o++]=l+(row[i+1<k?i+1:0]-l)*mix[x]}
  }
  return f
 }
 const each=f=>{for(let y=0,o=0;y<n;y++)for(let x=0;x<n;x++,o++)f(o*4,x,y,o)}
 const wide=field(6),mid=field(28),fine=field(110),grain=field(420),chip=field(300)
 each((o,x,y,i)=>{
  const crack=abs(x-150-60*mid[(y*.6|0)*n+40]-14*fine[y*n+9]),v=94+26*(wide[i]-.5)+20*(mid[i]-.5)+58*(grain[i]-.5)+150*max(0,chip[i]-.72)
  out[o]=out[o+1]=out[o+2]=v*(1-.6*max(0,1-crack/(2+5*fine[y*n+99])))
 })
 keep(6,n,out)
 for(let k=0;k<420;k++){ // air bubbles, in clusters
  const cx=rnd()*n|0,cy=rnd()*n|0,r=1.4+4*rnd()**4;if(k%3&&mid[cy*n+cx]<.55)continue
  for(let y=-8;y<9;y++)for(let x=-8;x<9;x++){const d=1-(x*x+y*y)/r/r;if(d>0)h[((cy+y+n)%n)*n+(cx+x+n)%n]-=d*.9}
 }
 each((o,x,y,i)=>{const j=abs((y+6*wide[3*n+x])%146-73);h[i]-=(j<2.2?(1-j/2.2)*max(0,mid[(y>>4)*n+x]*2-.75)*.7:0)+.05*fine[i]})
 each((o,x,y,i)=>{
  const patch=ease0((wide[i]*.5+mid[i]*.36+fine[i]*.14-.585)/.035),v=(1-.13*patch+.09*(mid[i]-.5)+.07*(fine[i]-.5)+.05*(grain[i]-.5))*(1+.62*min(0,h[i]))
  out[o]=137*v+4*patch;out[o+1]=127*v+4*patch;out[o+2]=106*v+6*patch
 })
 keep(8,n,out)
 const w=n-1,tone=v=>128+max(-120,min(120,v*110))
 each((o,x,y,i)=>{const r=y*n;out[o]=tone(h[r+(x-1&w)]-h[r+(x+1&w)]);out[o+1]=tone(h[(y+1&w)*n+x]-h[(y-1&w)*n+x]);out[o+2]=250})
 keep(9,n,out);seed=kept
}
grounds()
// Granite setts, 2.24 m of street. Slope in red and green, height in blue,
// one shade per stone in alpha.
function setts(){
 const n=1024,rows=14,h=new Float32Array(n*n),tone=new Float32Array(n*n),out=new Uint8Array(n*n*4),cuts=[]
 for(let j=0;j<rows;j++){
  const c=[],m=9+(j*5%3);let x=rnd()*.1
  for(let i=0;i<m;i++)c.push([(i+x+rr(-.13,.13))/m,rnd(),rr(-.12,.12),rr(-.12,.12)])
  cuts.push(c)
 }
 for(let y=0;y<n;y++){
  const v=y/n*rows,j=v|0,c=cuts[j],m=c.length,b=v-j
  for(let x=0;x<n;x++){
   const wob=.006*sin(y*.061+x*.017)+.004*sin(x*.093)
   let u=x/n+wob*.3,i=m-1
   while(i>=0&&c[i][0]>u)i--
   const s=c[(i+m)%m],a=i<0?s[0]-1:s[0],e=i>=m-1?c[0][0]+1:c[i+1][0]
   const px=min(u-a,e-u)*2.24,py=min(b+wob,1-b-wob)*.16,r=.034
   const qx=max(0,r-px),qy=max(0,r-py),d=(r-hypot(qx,qy))/r
   const lift=ease0((d-.12)/.8)
   h[y*n+x]=lift*(.86+(u-a)/(e-a)*s[2]+b*s[3])+.05*rnd()*lift
   tone[y*n+x]=s[1]
  }
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const o=(y*n+x)*4,g=(i,j)=>h[((j+n)%n)*n+(i+n)%n]
  out[o]=128+max(-127,min(127,(g(x-2,y)-g(x+2,y))*190));out[o+1]=128+max(-127,min(127,(g(x,y-2)-g(x,y+2))*190))
  out[o+2]=255*min(1,h[y*n+x]);out[o+3]=255*tone[y*n+x]
 }
 keep(7,n,out,8)
}
setts()
function sheet(w,h=w){
 let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
function upload(i,ctx){
 const t=texture(i,true);gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ctx.canvas);mip()
 return t
}
let buf=[],ptr=0
function vert(p,n,c,m,u=0,v=0){buf.push(...p,...n,...c,m,u,v)}
function tri(a,b,c,col,m=0,n=unit(cross(sub(b,a),sub(c,a)))){
 vert(a,n,col,m);vert(b,n,col,m);vert(c,n,col,m)
}
function quad(a,b,c,d,col,m=0,n=unit(cross(sub(b,a),sub(c,a))),y=0,h=1){
 vert(a,n,col,m,0,y);vert(b,n,col,m,1,y);vert(c,n,col,m,1,y+h)
 vert(c,n,col,m,1,y+h);vert(d,n,col,m,0,y+h);vert(a,n,col,m,0,y)
}
function mesh(reuse){
 let vao=reuse?.vao||gl.createVertexArray(),bo=reuse?.bo||gl.createBuffer()
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,bo)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(buf),reuse?gl.DYNAMIC_DRAW:gl.STATIC_DRAW)
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,12*i)}
 let count=buf.length/12;buf=[]
 return {vao,bo,count}
}
// Instanced copies of one mesh. Three vec4 per copy: position and scale,
// orientation, colour. Meshes drawn alone read the neutral defaults.
function flock(o){
 let vao=gl.createVertexArray(),bo=gl.createBuffer()
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,o.bo)
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,12*i)}
 gl.bindBuffer(gl.ARRAY_BUFFER,bo)
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(4+i);gl.vertexAttribPointer(4+i,4,gl.FLOAT,false,48,16*i);gl.vertexAttribDivisor(4+i,1)}
 return {vao,bo,count:o.count}
}
function drawMany(o,data,n){
 if(!n)return
 gl.uniform3fv(active.pos,O);gl.uniformMatrix3fv(active.model,false,I.flat())
 gl.bindVertexArray(o.vao);gl.bindBuffer(gl.ARRAY_BUFFER,o.bo)
 gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,n*12),gl.DYNAMIC_DRAW)
 gl.drawArraysInstanced(gl.TRIANGLES,0,o.count,n)
}
let active
function camera(program,pass,eye=O,cam=I,lens=[1,1]){
 active=program;gl.useProgram(active.id)
 gl.uniform1i(active.pass,pass);gl.uniform3fv(active.eye,eye);gl.uniformMatrix3fv(active.cam,false,transpose(cam))
 gl.uniform2fv(active.lens,lens);gl.uniform2f(active.screen,pass==2?rw:canvas.width,pass==2?rh:canvas.height)
}
function draw(o,p=O,m=I){
 gl.uniform3fv(active.pos,p);gl.uniformMatrix3fv(active.model,false,m.flat())
 gl.bindVertexArray(o.vao);gl.drawArrays(gl.TRIANGLES,0,o.count)
}
// Crowds of bears. One draw per kind of part, five vec4 per copy: a scaled
// frame with its position, then the dye and the state of the fur.
const CROWD=6000
function crowd(shapes){
 const bo=gl.createBuffer(),data=new Float32Array(CROWD*20)
 const vaos=shapes.map(o=>{
  let vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,o.bo)
  for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,12*i)}
  gl.bindBuffer(gl.ARRAY_BUFFER,bo)
  for(let i=0;i<5;i++){gl.enableVertexAttribArray(7+i);gl.vertexAttribPointer(7+i,4,gl.FLOAT,false,80,16*i);gl.vertexAttribDivisor(7+i,1)}
  return {vao,count:o.count}
 })
 return {bo,data,vaos,n:0}
}
quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],X)
const plane=mesh()
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
