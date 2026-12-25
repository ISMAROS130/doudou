// The title is a real sign: letters on frames, lined with bulbs, standing on
// the wet street in front of the tower. When the game starts the bulbs blow
// and the letters go down like dominoes. They stay there.
const curve=(cx,cy,rx,ry,a,b,n=7)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*PI/180;return [cx+rx*cos(t),cy+ry*sin(t)]})
const stem=[[.1,0],[.1,1]],glyphs={ // width, then the centre lines of the strokes
 D:[.65,stem,[[.1,.9],...curve(.27,.64,.28,.26,90,0,6),...curve(.27,.36,.28,.26,0,-90,6),[.1,.1]]],
 O:[.66,[[.55,.5],...curve(.33,.66,.22,.24,0,180,9),...curve(.33,.34,.22,.24,180,360,9),[.55,.5]]],
 U:[.64,[[.1,1],...curve(.32,.34,.22,.24,180,360,9),[.54,1]]]
}
const orange=[1.05,.21,.03],creamy3=rgb(0xf2e4c8)
function ribbon(P,w,z0,z1,face,side,y0,y1){
 const at=P.map((p,i)=>{
  const u=i?unit(sub(p,P[i-1])):unit(sub(P[1],p)),v=i<P.length-1?unit(sub(P[i+1],p)):u,n=unit([-u[1]-v[1],u[0]+v[0]]),k=w/2/max(.45,n[0]*-u[1]+n[1]*u[0])
  return [1,-1].map(s=>[p[0]+n[0]*k*s,min(y1,max(y0,p[1]+n[1]*k*s))])
 })
 const v3=(p,z)=>[p[0],p[1],z]
 for(let i=1;i<at.length;i++){
  const [a,b]=at[i-1],[c,d]=at[i];quad(v3(a,z0),v3(c,z0),v3(d,z0),v3(b,z0),face,17,[0,0,-1])
  if(side)for(const [p,q,s] of [[a,c,1],[b,d,-1]]){const e=sub(q,p);quad(v3(p,z0),v3(q,z0),v3(q,z1),v3(p,z1),side,2,unit([-e[1]*s,e[0]*s,0]))}
 }
 if(side)for(const i of [0,at.length-1]){const [a,b]=at[i],e=sub(P[i],P[i?i-1:1]);quad(v3(a,z0),v3(b,z0),v3(b,z1),v3(a,z1),side,2,unit([e[0],e[1],0]))}
}
const letters={}
for(const k in glyphs){
 const [width,...lines]=glyphs[k],bulbs=[]
 for(const l of lines){
  ribbon(l,.2,-.07,.07,creamy3,rgb(0x8d6a3a),0,1);ribbon(l,.145,-.085,0,orange,0,.028,.972)
  let rest=.045,last=l[0];for(const p of l.slice(1)){const d=hypot(p[0]-last[0],p[1]-last[1]);while(rest<d){const q=mix2(last,p,rest/d);if(q[1]>.05&&q[1]<.96&&!bulbs.some(b=>hypot(b[0]-q[0],b[1]-q[1])<.062))bulbs.push(q);rest+=.0835}rest-=d;last=p}
 }
 // Two struts behind, as on a stage flat.
 for(const x of [.12,width-.12])tube([x,.62,.07],[x,0,.36],.018,iron,2,5)
 letters[k]={width,bulbs,lines,mesh:mesh()}
}
lathe(0,0,0,[[0,-1],[.7,-.7],[1,0],[.7,.7],[0,1]],O,7,7)
const bulb=flock(mesh()),bulbData=new Float32Array(420*12),floorAt=-4.5
let bulbCount=0,blown=-1,down=[],heat=0
const upright=()=>innerWidth<innerHeight
function plan(){ // place of each letter: name, x, height, scale
 if(blown>=0&&down.length)return down
 const row=(word,h,y,shift=0)=>{let w=-.075;for(const c of word)w+=letters[c].width+.075;let x=shift-w*h/2;return [...word].map(c=>{const a=[c,x,y,h];x+=(letters[c].width+.075)*h;return a})}
 return upright()?[...row('DOU',1.12,1.17),...row('DOU',1.12,0)]:row('DOUDOU',1.62,0,-.88)
}
// Falls backwards about the foot of the frame, with one small bounce.
function tilt(i){
 const t=blown<0?0:blown-.16-i*.075;if(t<=0)return 0
 const hit=.62;return t<hit?PI/2*(t/hit)**2.4:PI/2-.13*max(0,sin(PI*(t-hit)/.26))*(t<hit+.26)
}
function drawTitle(){
 down=plan();bulbCount=0
 const dead=-min(1,max(0,blown)*2.5);gl.vertexAttrib4f(6,.42*dead,.30*dead,.26*dead,0)
 let id=0
 down.forEach(([c,x,y,h],i)=>{
  const a=tilt(i%7),L=letters[c],flat=1-.8*(a/PI*2)**3,m=[X,[0,cos(a),sin(a)],[0,-sin(a)*flat,cos(a)*flat]],o=[x,.07*h*sin(a)*flat,floorAt],at=v=>add(o,rot(m,v))
  L.at=[at([0,y,0]),m.map(v=>mul(v,h))]
  draw(L.mesh,...L.at)
  for(const b of L.bulbs){
   id++
   const on=ease((elapsed-.25-i*.13)*5),wave=.62+.38*(((id-elapsed*(9+22*heat))%5+5)%5<1.6),tired=i===4&&id%23===0?(sin(elapsed*31)+sin(elapsed*13.7)>.7):1
   const v=blown<0?on*wave*tired:max(0,(blown<.09?2.4:1)*(1-(blown-.09-(id*7%11)*.02)*9)),k=(bulbCount++)*12,p=at([b[0]*h,y+b[1]*h,-.10*h])
   bulbData.set([p[0],p[1],p[2],.0205*h,0,0,0,1,.30+1.75*v,.22+1.30*v,.16+.62*v,0],k)
  }
 })
 gl.vertexAttrib4f(6,0,0,0,0);drawMany(bulb,bulbData,bulbCount)
}
function titleGlow(cam){
 for(let i=0;i<bulbCount;i++){
  const k=i*12,v=(bulbData[k+8]-.3)/1.75;if(v<.02)continue
  const p=[bulbData[k],bulbData[k+1],bulbData[k+2]-.02],s=bulbData[k+3]
  glow(p,s*4.6,mul([.62,.34,.11],v),cam);if(i%3===0)glow(p,s*15,mul([.13,.05,.012],v),cam)
 }
}
// Shadow of the standing sign on the setts, painted into the contact map.
const cleanFloor=contact.getImageData(0,0,1536,1536)
let shaded=''
function signShadow(on){
 const key=on?String(upright()):'';if(key===shaded)return
 shaded=key;contact.putImageData(cleanFloor,0,0)
 if(on){
  const s=sheet(1536);s.lineCap='butt';s.strokeStyle='#000'
  for(const [c,x,y,h] of plan())for(const l of letters[c].lines){
   s.lineWidth=3.6*h;s.beginPath()
   for(const [u,v] of l){const w=y+max(0,v)*h;s.lineTo(768+16*(x+u*h-sun[0]/sun[1]*w),640+16*(floorAt-sun[2]/sun[1]*w))}
   s.stroke()
  }
  contact.globalAlpha=.55;contact.filter='blur(1.2px)';contact.drawImage(s.canvas,0,0);contact.globalAlpha=1;contact.filter='none'
 }
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(T,floorMap);gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,contact.canvas);gl.generateMipmap(T)
}
// Who poses around it: place, colour, turn, phase, cursed.
const CAST=[[[-2.75,0,-5.75],0,.25,.7,0],[[-1.72,0,-6.35],2,-.1,3.8,0],[[1.25,0,-6.2],1,-.3,1.56,1],[[2.28,0,-5.6],4,-.2,5.1,0],[[-3.84,1.59,-4.47],5,.15,2.2,0]],
 CAST2=[[[-.72,0,-5.7],0,.2,.7,0],[[.66,0,-5.95],1,-.25,1.56,1],[[-.78,2.27,-4.45],5,.1,2.2,0]]
function pose(eye){
 // On the first shot of the game they all leap back into the sky.
 let n=0;const leap=([x,y,z])=>[x,y+34*max(0,blown-.05*n++)**2,z]
 const t=elapsed,face=p=>atan2(p[0]-eye[0],p[2]-eye[2]),up=upright()
 for(const [p,id,turn,phase,cursed] of up?CAST2:CAST){
  const q=leap(p),rage=cursed?ease((sin(t*.8-1)+.14)*1.35):0
  teddy(skeleton(q,face(p)+turn,t,phase,t,0,rage,0,eye),id,t,phase,rage,0,eye);if(!p[1])shadow0(p[0],q[1],p[2],.95)
 }
 const p=up?[.95,0,-3.3]:[3.5,0,-4.8],q=leap(p),G=skeleton(q,face(p)+(up?-.05:.16),t,1.7,0,0,1,0,eye,-1,giantSize)
 teddy(G,3,t,1.7,1,0,eye,-1,0,{swell:1,burst:0,wear:1});dress(G,1,0);shadow0(p[0],q[1],p[2],3.2)
}
