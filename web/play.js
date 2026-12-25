const bytes=window.parts[0]
const wasm=(await WebAssembly.instantiate(bytes,{})).instance.exports
wasm.__wasm_call_ctors()
const address=wasm.blood_alloc(wasm.fps_size(),16),g=new Float32Array(wasm.memory.buffer,address,DOLL+ND*DOLL_SIZE)
const menu=$('menu'),hud=$('hud'),ui=hud.getContext('2d'),start=$('start'),touch=$('touch')
const reloadSeconds=1.2
let arrive=1,lookX=0,lookY=0,leanX=0,leanY=0,lockAt=0,magCount=0,drama=0,killAge=9,pace=1
// Slow motion. A kill only sets a goal. The speed of the world follows it on
// a damped spring, in octaves, so it never jumps: not on the impact, not on
// the way back, not when a second bear falls during the first shot.
let warp=0,warpSpeed=0,shotDeep=.13,shotFloat=.27,shotHold=0
function slowDown(deep,float,hold){
 if(hold<shotHold-killAge)return
 shotDeep=deep;shotFloat=float;shotHold=hold;killAge=0
}
function tempo(h){
 if(killAge<shotHold&&killAge+h>=shotHold&&shotHold>.6)play('rise',.3,0,1,.1,0,true)
 killAge+=h
 const goal=killAge<shotHold?Math.log(killAge<.32?shotDeep:shotFloat):0,w=goal<warp-.02?11.5:killAge<shotHold?5:4.4
 warpSpeed=max(-8.4,warpSpeed+(w*w*(goal-warp)-2*w*warpSpeed)*h);warp=min(0,warp+warpSpeed*h)
 pace=Math.exp(warp);drama=min(1,ease((1-pace)/.8))
}
// Every image advances by exactly the time that passed since the last one,
// in equal steps near 1/120 s. Nothing beats against the screen refresh.
function advance(dt){
 const n=max(1,min(14,Math.round(dt*120))),h=dt/n
 for(let i=0;i<n&&state===1;i++){
  tempo(h)
  elapsed+=h*pace
  sim(h*pace,h)
 }
}
let mobile=matchMedia('(pointer:coarse)').matches
let state=0,yaw=0,pitch=.08,aim=0,bob=0,sway=0,kick=0,recoil=0,step=0,elapsed=0,shake=0,hurt=0,hit=0,killed=false,announce=0
let keys={},pressed=0,stickX=0,stickY=0,particles=[],dynamic,streak=[],rain=[],last=0,wasMode=0,tearAt=0,banner='',giantStep=0,beatAt=0,mouseX=0,mouseY=0,tap=0
for(let i=0;i<300;i++)rain.push([rr(-16,16),rr(0,14),rr(-16,16)])
function reset(){
 wasm.fps_init(address)
 for(let a of walls)wasm.fps_wall(address,...a)
 magCount=drama=warp=warpSpeed=shotHold=wasMode=tearAt=beatAt=0;sirenAt=elapsed+14;killAge=9;pace=1
 fallen.length=0;fluff.fill(0);resetProps()
 yaw=0;pitch=.04;aim=kick=recoil=step=shake=hurt=hit=sway=bob=0
 announce=1.86;banner=W.WAVE+1;particles=[];streak=[];shells=[]
}
function clear(){
 keys={};pressed=tap=0;fingers.clear();rest()
}
function figures(list){$('best').innerHTML=list.map(([v,k])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')}
// What the menu says is asked again when the language changes.
let caption
function write(){const [title,copy,button,list]=caption();$('title').textContent=title;$('action').textContent=button;$('copy').textContent=copy;figures(list)}
function showMenu(words){
 clear()
 menu.className=state===2?'paused':'';menu.hidden=false;touch.hidden=true;hud.hidden=true;$('help').className=''
 caption=words;write()
 if(document.pointerLockElement)document.exitPointerLock()
 if(ac)ac.suspend()
}
function record(){try{const r=(localStorage.getItem('doudou')||localStorage.getItem('barrage')||'0 0').split(' ').map(Number);return r[1]>=0?r:[0,0]}catch{return [0,0]}}
function pause(){
 if(state!==1)return
 state=2
 showMenu(()=>[W.paused,'',W.resume,[[g[11],W.wave],[g[12],W.left],[Math.ceil(g[3]),W.health]]])
}
function end(){
 state=3
 let time=Math.floor(g[10]),best=record(),better=g[11]>best[0]||g[11]===best[0]&&g[13]>best[1]
 if(better)try{localStorage.setItem('doudou',g[11]+' '+g[13])}catch{}
 showMenu(()=>[W.WAVE+g[11],better?W.better:W.best(...best),W.again,[[g[13],W.beaten],[floor(time/60)+':'+String(time%60).padStart(2,'0'),W.time],[Math.round(100*g[23]/max(1,g[22])),W.hits]]])
}
function begin(){
 if(state===1)return
 if(state!==2)reset()
 if(blown<0){blown=arrive=0;if(mobile&&document.fullscreenEnabled&&!document.fullscreenElement)$('full').click()}
 state=1;clear();menu.hidden=true;hud.hidden=false;touch.hidden=!mobile&&!!canvas.requestPointerLock;fit()
 if(!mobile)lockMouse()
 if(window.AudioContext) soundOn()
 last=performance.now()
}
function lockMouse(){
 if(!canvas.requestPointerLock)return
 try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
}
function turn(dx,dy){
 let speed=.0021*Number($('sensitivity').value)*(1-aim*.3)
 yaw+=dx*speed;pitch=max(-1.45,min(1.47,pitch-dy*speed))
 sway=max(-.023,min(.023,sway-dx*.00009))
}
start.onclick=begin
$('pause').onclick=pause
$('controls').onclick=()=>$('help').className='open'
$('back').onclick=()=>$('help').className=''
onpointermove=e=>{if(state===0){lookX=2*e.clientX/innerWidth-1;lookY=2*e.clientY/innerHeight-1}}
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})
onblur=pause
document.onvisibilitychange=()=>{if(document.hidden)pause()}
document.onpointerlockchange=()=>{lockAt=performance.now();if(!document.pointerLockElement&&!mobile)pause()}
oncontextmenu=e=>e.preventDefault()
onkeydown=e=>{
 let code=e.code
 if(code==='Escape'&&$('help').className){$('back').click();return}
 if(state!==1){
  if(e.target.tagName!=='BUTTON'&&!$('help').className&&(code==='Enter'||state===2&&code==='KeyP')&&!e.repeat)begin()
  return
 }
 if(code==='Escape'||code==='KeyP'){pause();return}
 if(code==='KeyR'&&!e.repeat)tap|=2
 if(code==='Space')e.preventDefault()
 keys[code]=1
}
onkeyup=e=>keys[e.code]=0
onmousemove=e=>{
 if(state===1&&!mobile&&(document.pointerLockElement||e.target===canvas)&&performance.now()-lockAt>140&&hypot(e.movementX,e.movementY)<330)turn(e.movementX,e.movementY)
}
canvas.onmousedown=e=>{
 if(state!==1||mobile)return
 if(!document.pointerLockElement)lockMouse()
 if(e.button===0){pressed|=1;tap|=1}
 if(e.button===2)pressed|=16
}
onmouseup=e=>pressed&=~(e.button===0?1:e.button===2?16:0)
// Fingers. The first one on the left walks, with a stick that appears under
// the thumb. All the others turn the camera, even those that rest on a
// button: firing never holds the view still.
const fingers=new Map
let moveId=null,origin=[0,0],home=[0,0],run=0,calm=1,safe=[0,0,0,0]
function fit(){
 const r=touch.getBoundingClientRect(),s=$('stick')
 safe=r.width?[r.left,r.top,innerWidth-r.right,innerHeight-r.bottom]:[0,0,0,0]
 home=[r.left+s.offsetLeft+s.offsetWidth/2,r.top+s.offsetTop+s.offsetHeight/2]
}
function press(e,bit){
 if(e.pointerType==='mouse'&&!bit||state!==1)return
 if(e.pointerType!=='mouse'&&(!mobile||touch.hidden)){mobile=true;touch.hidden=false;fit()}
 e.currentTarget.setPointerCapture(e.pointerId)
 if(!bit&&moveId===null&&e.clientX<innerWidth*.45){
  moveId=e.pointerId;origin=[e.clientX,e.clientY];walk(e);return
 }
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp,bit,still:!!bit})
 if(bit===16)pressed^=16
 else if(bit){tap|=bit;if(bit!==2)pressed|=bit}
}
function walk(e){
 let x=e.clientX-origin[0],y=e.clientY-origin[1],l=hypot(x,y)||1,far=max(0,l-74)/l
 // The stick follows a thumb that slides away, so turning back is instant.
 origin[0]+=x*far;origin[1]+=y*far
 const k=max(0,min(1,(l-5)/37))/l
 stickX=x*k;stickY=-y*k;run=l>60&&stickY>.6?4:0
 $('stick').style.transform='translate('+(origin[0]-home[0])+'px,'+(origin[1]-home[1])+'px)'
 $('nub').style.transform='translate('+stickX*36+'px,'+-stickY*36+'px)';$('nub').className=run?'on':''
}
function drag(e){
 if(state!==1)return
 if(e.pointerId===moveId)return walk(e)
 const f=fingers.get(e.pointerId);if(!f)return
 const x=e.clientX-f.x,y=e.clientY-f.y,l=hypot(x,y)
 if(f.still&&l<6)return // a tap on a button must not move the sight
 // Slow is precise, a quick swipe turns further.
 if(!f.still){const k=(1.8+1.9*min(1,max(0,l/max(6,e.timeStamp-f.t)-.25)))*calm;turn(x*k,y*k*.82)}
 f.still=false;f.x=e.clientX;f.y=e.clientY;f.t=e.timeStamp
}
function lift(e){
 if(e.pointerId===moveId)rest()
 const f=fingers.get(e.pointerId);if(!f)return
 fingers.delete(e.pointerId)
 if(f.bit&&f.bit!==16&&![...fingers.values()].some(o=>o.bit===f.bit))pressed&=~f.bit
}
function rest(){
 moveId=null;stickX=stickY=run=0
 $('stick').style.transform=$('nub').style.transform=$('nub').className=''
}
for(const [id,bit] of [['scene',0],['fire',1],['fire2',1],['jump',8],['load',2],['aim',16]]){
 const b=$(id)
 b.onpointerdown=e=>press(e,bit);b.onpointermove=drag;b.onpointerup=b.onpointercancel=lift
 // Safari would otherwise go back a page from the edge or show its loupe.
 b.addEventListener('touchstart',e=>{if(state===1)e.preventDefault()},{passive:false})
}
function thumbs(){if(mobile)W.thumbs.forEach((a,i)=>{const k=$('keys').children[i];k.firstChild.textContent=a;if(i===1)k.lastChild.textContent=W.slide;if(i===6)k.lastChild.textContent=W.look})}
thumbs()
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{speak(b.dataset.lang);try{localStorage.setItem('lang',tongue)}catch{}thumbs();write();if(muted)$('volume').ariaLabel=$('volume').title=W.unmute})
// A thumb is less precise than a mouse. Near a target in plain sight the
// camera turns slower, and while firing it leans gently toward it.
function assist(dt){
 calm=1
 if(!mobile)return
 let near=.115,u=0,v=0
 const see=(x,y,z,r)=>{
  x-=g[0];y-=g[1];z-=g[2]
  const d=hypot(x,z);if(d<.5||d>45)return
  const a=atan2(x,z)-yaw,s=atan2(sin(a),cos(a)),t=atan2(y,d)-pitch-kick,off=max(0,hypot(s,t)-r/d)
  if(off>=near||walls.some(([a,b,c,w,h,e])=>{
   let from=0,to=.98
   for(const [m,n,q] of [[a-g[0],w,x],[b-g[1],h,y],[c-g[2],e,z]]){const i=1/(q||1e-6),k=abs(n*i/2);from=max(from,m*i-k);to=min(to,m*i+k)}
   return from<to
  }))return
  near=off;u=s;v=t
 }
 for(let i=SW;i<SW+NB*BS;i+=BS)if(g[i+3]>0&&g[i+14]<1)see(g[i],g[i+1],g[i+2],.12)
 if(g[GI+8]>1&&g[GI+8]<4){see(g[GI],g[GI+1]+1.4,g[GI+2],.25);see(g[GI],g[GI+1]+.9,g[GI+2],.36)}
 if(near===.115)return
 const k=1-near/.115;calm=1-.45*k
 if(pressed&1){const m=min(1,dt*5*k);yaw+=u*m;pitch+=v*m}
}
function burst(p,big){
 for(let i=0;i<(big?46:10);i++){
  let v=mul([random()-.5,random()-.31,random()-.5],big?6:3.2)
  particles.push({p,v,life:(.25+random()*.75)*(big?.54:.24),sz:(.43+random())*(big?.0032:.0021)})
 }
}
const panOf=p=>max(-1,min(1,((p[0]-g[0])*cos(yaw)-(p[2]-g[2])*sin(yaw))*.14))
// dt follows the world. real follows the player's own hands and eyes.
function sim(dt,real=dt){
 let axis=(a,b)=>Number(!!keys['Key'+a])-Number(!!keys['Key'+b])
 let flags=pressed|tap|run|(keys.ShiftLeft||keys.ShiftRight?4:0)|(keys.Space?8:0)
 let old=g[8],wave=g[11]
 if(!mobile&&!document.pointerLockElement){
  let h=real*1.93
  turn(h*470*(Number(!!keys.ArrowRight)-Number(!!keys.ArrowLeft)),h*470*(Number(!!keys.ArrowDown)-Number(!!keys.ArrowUp)))
 }
 let angle=pitch+kick
 g[24]=1/pace
 wasm.fps_tick(address,dt,yaw,angle,axis('D','A')+stickX,axis('W','S')+stickY,flags)
 tap=0
 if(old&&!g[8])magCount++
 if(!old&&g[8])reloadSound(0)
 if(old)reloadSound(old,g[8])
 if(wave!==g[11]){announce=2.2;banner=W.WAVE+g[11];play('brass',.3,0,1,.3)}
 let speed=hypot(g[4],g[6]),before=step
 step+=speed*dt*1.86
 if(floor(before/PI)!==floor(step/PI)&&g[1]<1.66)play('step',.16+.035*speed,sin(step)*.12,vary(.08),.1)
 if(g[3]<34&&g[10]>beatAt){beatAt=g[10]+.95;play('heart',.5,0,1,0,0,true)}
 bob+=(sin(step*2)*speed*.00083*(1-.79*aim)-bob)*dt*13
 aim+=(((flags&16)&&!g[8]?1:0)-aim)*real*15
 sway*=1-dt*9;recoil*=1-dt*19;kick*=1-dt*9;shake*=1-dt*18
 hurt=max(0,hurt-dt*1.65);hit=max(0,hit-dt);announce=max(0,announce-dt)
 for(let sh of shells)sh.age+=dt
 shells=shells.filter(sh=>sh.age<.51)
 if(g[16]){
  shells.push({age:0,p:[.10-.056*aim,-.13+.065*aim,.411]})
  let basisShot=basis(yaw,angle),p=add([g[0],g[1],g[2]],mul(basisShot[2],g[17]))
  rifleShot();shootProps([g[0],g[1],g[2]],basisShot[2],g[17])
  streak.push({p,start:add([g[0],g[1],g[2]],rot(basisShot,[.155*(1-aim),-.10-.10*(1-aim),.95])),life:.042})
  if(g[17]<100)burst(p,g[18]===2)
  const onGiant=g[GI+12]>.099
  if(g[18]===1)play('plush',.34,panOf(p),vary(.12)*1.2,.1)
  if(g[18]===1)puff(p,onGiant?16:9,onGiant?2.4:1.5,mul(basisShot[2],-.5),onGiant?1.5:1)
  fell(p,basisShot[2])
  if(g[26]>0){
   const hole=add([g[0],g[1],g[2]],mul(basisShot[2],g[26]))
   puff(hole,30,2.6,mul(basisShot[2],.6),1.15,1.2);tear(g[27],hole,basisShot[2]);bodyThud(.55,panOf(hole))
  }
  recoil=.67;kick+=aim>.5?.005:.011;shake=.0028
  if(g[18]){
   hit=.16;killed=g[18]>1;play(killed?'kill':'tick',killed?.2:.16,0,1,0,0,true)
   if(g[18]===3){slowDown(.09,.22,2.5);cinematicHit(p,true);play('roar',.7,0,.8,.4);play('slam',.55,0,1,.4,.1);shake=.05}
   else if(g[GI+21]){g[GI+21]=0;if(pace>.93&&g[10]>tearAt){tearAt=g[10]+1.6;slowDown(.24,.36,.55)}play('rip',.5,panOf(p),vary(.1),.2);play('squeal',.2,panOf(p),vary(.15),.2)}
   else if(killed){
    // Shots get shorter as the crowd grows, except the one that ends a wave.
    slowDown(.13,.27,g[12]>0?max(.5,1.02-.05*g[11]):1.75);cinematicHit(p)
   }
  }
 }
 giantMoves(dt)
 if(g[19]){hurt=1;shake=.031;play('hurt',.8,0,vary(.05),.08)}
 for(let i=SW;i<SW+NB*BS;i+=BS){
  if(g[i+3]<=0||g[i+14]>0)continue
  let pan=max(-1,min(1,((g[i]-g[0])*cos(yaw)-(g[i+2]-g[2])*sin(yaw))*.14))
  if(g[i+7]<=dt&&g[i+7]>0&&g[i+13]===0){
   play('pouic',.3,pan,.8,.2);play('turn',.75*near([g[i],0,g[i+2]],9),pan,vary(.12),.25,.1)
  }
  // The toys squeak now and then as they waddle closer.
  if(g[i+7]<0&&g[i+12]<-.5&&g[i+13]===0&&random()<dt*.32){const k=near([g[i],0,g[i+2]],3);play('pouic',.22*k,pan,vary(.2)*1.05,.3)}
  let drop=g[i+12],attack=g[i+11]
  if(attack<=1.28&&attack>1.28-dt){play('snarl',.6,pan,vary(.14)*1.12,.2);play('whoosh',.26,pan,1.2,.1)}
  if((drop<=0&&drop> -dt)||(attack<=.32&&attack>.32-dt)){
   const k=near([g[i],0,g[i+2]],8);play('plush',.6*k,pan,.8,.3);play('step',.3*k,pan,.8,.2)
   for(let j=0;j<20;j++){
    let a=random()*TAU,r=.48+random()*.83
    particles.push({p:[g[i],.023,g[i+2]],v:[r*sin(a),.24+random()*1.63,r*cos(a)],sz:.005,life:.46,water:true})
   }
  }
 }
 for(let a of particles){
  a.life-=dt;a.p=add(a.p,mul(a.v,dt));a.v[1]-=11*dt
 }
 stepDolls(dt);stepFluff(dt);stepProps(dt)
 particles=particles.filter(a=>a.life>0&&a.p[1]>0)
 for(let a of streak)a.life-=dt
 streak=streak.filter(a=>a.life>0)
 if(g[15])end()
}
// Bodies handed over by the simulation during this tick. A marker holds the
// number of the bear whose last pose they take.
function fell(p,dir){
 pose0=null
 const eye=[g[0],g[1]+bob,g[2]];let n=0
 for(let d=0;d<ND;d++){
  const o=DOLL+d*DOLL_SIZE;if(g[o+4]>=0)continue
  const src=-g[o+4]-1,q=SW+BS*src,big=g[q+13]>0&&g[q+14]>=1;g[o+4]=0
  limp(d,livePose(src,eye),g[q+10],p,dir)
  const b=boneAt(d,0),at=big?[g[b],g[b+1],g[b+2]]:p
  if(n<4)eruption(at,dir,mul(candy[g[o+2]%8],.86),big?.6:1);else puff(at,40,3.4,mul(dir,.4),1.2,1.4)
  n++
 }
}
function giantMoves(dt){
 const mode=g[GI+8],x=g[GI],z=g[GI+2],p=[x,.4,z],pan=panOf(p),far=hypot(x-g[0],z-g[2])
 if(mode!==wasMode){
  if(mode===1){announce=3;banner=W.JOIN;play('whistle',.3,pan,1,.6);play('brass',.36,0,.84,.4,.35)}
  if(mode===2){announce=2.4;banner=W.GIANT;play('roar',.85,pan,1,.5,.25);for(let i=0;i<3;i++)play('tac',.55,pan,vary(.03),.6,.95+i*.24);shake=.03}
  if(mode===3)giantStep=g[GI+6]
  if(mode===4){for(let i=0;i<3;i++)puff([x,.5+.5*i,z],60,4.6,O,1.7,1.8)}
  wasMode=mode
 }
 if(mode===2)shake=max(shake,.012)
 if(mode!==3)return
 if(floor(g[GI+6]/PI)!==floor(giantStep/PI)){const k=max(0,1-far/16);play('heavy',.2+.42*k,pan,vary(.06),.25);shake=max(shake,.007*k)}
 giantStep=g[GI+6]
 const a=g[GI+10],move=g[GI+11],length=[0,1.05,1.75,1.2][move]
 if(a>0&&a>length-dt*1.5&&a<=length)play('snarl',.7,pan,.62,.35)
 if(move===1&&a<=.62&&a>.62-dt)play('whoosh',.6,pan,.85,.2)
 if(move===3&&a<=.7&&a>.7-dt)play('squeal',.3,pan,1.1,.3)
 if(g[GI+20]){
  shake=max(shake,.055*max(.2,1-far/14));play('slam',.75,pan,1,.45)
  puff([x,.1,z],70,5.5,O,1.3,.9)
  for(let j=0;j<90;j++){const t=random()*TAU,r=2.5+random()*3.5;particles.push({p:[x+.4*sin(t),.03,z+.4*cos(t)],v:[r*sin(t),.6+random()*2.4,r*cos(t)],sz:.007,life:.6,water:true})}
 }
}
function glow(p,r,c,cam){
 let a=mul(cam[0],r),b=mul(cam[1],r)
 quad(sub(sub(p,a),b),sub(add(p,a),b),add(add(p,a),b),add(sub(p,a),b),c,9,Y)
}
function beam(a,b,r,c,cam){
 let u=mul(unit(cross(sub(a,b),cam[2])),r)
 quad(sub(a,u),add(a,u),add(b,u),sub(b,u),c,7,Y)
}
function effects(eye,cam,preview){
 titleGlow(cam)
 if(!preview){
  drawFluff(eye,cam)
  for(let a of particles){
   if(a.water){beam(a.p,sub(a.p,mul(a.v,.022)),a.sz,[.42,.49,.5],cam);continue}
   let k=min(1,a.life*4.8)
   let tail=sub(a.p,mul(a.v,.023*k)),width=mul(unit(cross(a.v,cam[2])),a.sz*k)
   tri(add(a.p,width),sub(a.p,width),tail,[1.55,.65,.16],7,Y)
   glow(a.p,a.sz*11*k,[.95,.27,.026],cam)
  }
  for(let a of streak)beam(a.start,a.p,.004,[.54,.34,.16],cam)
 }
 for(let l of lights){
  const d=hypot(l[0]-eye[0],l[2]-eye[2]),k=Math.exp(-d*.022);if(k<.12)continue
  glow(l,1.5,mul([.20,.145,.09],k),cam);glow(l,.42,mul([.60,.45,.27],k),cam)
 }
 for(let [x,y,z,k] of beacons){
  const on=(elapsed*2.1+k*.25+z)%1;if((on+1)%1>.42)continue
  const f=Math.exp(-hypot(x-eye[0],z-eye[2])*.014);glow([x,y,z],1.9,mul([.03,.10,.55],f),cam);glow([x,y,z],.4,mul([.3,.5,1.5],f),cam)
 }
 for(let [x,y,z] of rain){
  let p=[x+eye[0],((y+14-(elapsed*10)%14)%14),z+eye[2]]
  beam(p,add(p,[.022,.30,0]),.0035,[.07,.078,.078],cam)
 }
 dynamic=mesh(dynamic)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)
 draw(dynamic);gl.depthMask(true);gl.disable(gl.BLEND)
}
function overlay(cam,flash){
 let w=innerWidth,h=innerHeight,k=canvas.width/w
 if(hud.width!==canvas.width||hud.height!==canvas.height){hud.width=canvas.width;hud.height=canvas.height}
 ui.setTransform(k,0,0,k,0,0);ui.clearRect(0,0,w,h)
 if(state===0)return
 let orange='#ff4f00',white='#ffffff',x=w*.5,y=h*.5
 let scale=min(1.3,max(mobile?.9:.75,w/1280)),[left,top,right,bottom]=safe
 ui.shadowBlur=6;ui.shadowColor='#080c11cc';ui.shadowOffsetY=1
 function text(s,x,y,size,align='left',color=white,weight=700){
  ui.fillStyle=color;ui.font=weight+' '+size+'px Helvetica Neue, Arial, sans-serif';ui.textAlign=align;ui.fillText(s,x,y)
 }
 function box(x,y,w,h,c=white){ui.fillStyle=c;ui.fillRect(x,y,w,h)}
 if(drama>0){
  ui.save()
  ui.globalAlpha=drama
  let f=ui.createRadialGradient(x,y,h*.34,x,y,h*1.02)
  f.addColorStop(0,'#0b142500');f.addColorStop(1,'#0b142588')
  box(0,0,w,h,f)
  let bar=h*.058*drama
  box(0,0,w,bar,'#040506');box(0,h-bar,w,bar,'#040506')
  ui.restore()
 }
 if(hurt){
  let f=ui.createRadialGradient(x,y,h*.21,x,y,max(x,y)*1.23)
  f.addColorStop(0,'#ff150000');f.addColorStop(1,'rgba(221,36,2,'+hurt*.81+')')
  box(0,0,w,h,f)
 }
 if(hurt>.53){
  ui.save()
  ui.globalAlpha=(hurt-.53)*.76
  ui.translate(x,y)
  ui.rotate(.34+atan2(g[20],g[21])-yaw)
  for(let i=-1;i<=1;i++){
   ui.fillStyle='#ff3e1a'
   ui.beginPath()
   ui.moveTo(-.21*h,(-.32+.045*i)*h)
   ui.quadraticCurveTo(.04*h,(-.24+.043*i)*h,.26*h,(-.026+.034*i)*h)
   ui.quadraticCurveTo(.019*h,(-.22+.043*i)*h,-.21*h,(-.32+.045*i)*h)
   ui.fill()
  }
  ui.restore()
 }
 ui.save();ui.translate(x,y)
 if(!g[8]){
  if(aim<.78){
   let gap=7+recoil*12
   ui.globalAlpha=1-aim
   for(let i=0;i<4;i++){box(-1,gap,2,6);ui.rotate(PI/2)}
   ui.globalAlpha=1
  }
  // Once the sight is up, its own reticle takes over.
  ui.globalAlpha=max(0,1-aim*2.2);ui.beginPath();ui.arc(0,0,1.55,0,TAU);ui.fillStyle=white;ui.fill();ui.globalAlpha=1
 }
 if(hit>0){
  ui.rotate(PI/4)
  for(let i=0;i<4;i++){box(-1.25,8,2.5,killed?11:7,killed?orange:white);ui.rotate(PI/2)}
 }
 ui.restore()
 function arrow(angle,r,c){
  ui.save();ui.translate(x,y);ui.rotate(angle);ui.translate(0,-r)
  ui.fillStyle=c;ui.beginPath();ui.moveTo(0,-8);ui.lineTo(-7,5);ui.lineTo(0,2);ui.lineTo(7,5);ui.fill();ui.restore()
 }
 if(hurt)arrow(atan2(g[20],g[21])-yaw,min(w,h)*.18,orange)
 const edge0=cos(Math.atan((.65-.17*aim)*(w<h?1.3:1)*w/h)),mark=(px,pz,c,r)=>{const a=atan2(px-g[0],pz-g[2])-yaw;if(cos(a)<edge0)arrow(a,min(w,h)*r,c)}
 // Off-screen bears, nearest first when there are many.
 const near=[];for(let i=SW;i<SW+NB*BS;i+=BS)if(g[i+3]>0&&g[i+13]===0)near.push([hypot(g[i]-g[0],g[i+2]-g[2]),i])
 near.sort((a,b)=>a[0]-b[0]);for(const [,i] of near.slice(0,8))mark(g[i],g[i+2],g[i+10]>.25?orange:'#ffffffad',.36)
 if(g[GI+8]>0&&g[GI+8]<4)mark(g[GI],g[GI+2],'#ff2a12',.31)
 ui.save();ui.translate(left+28*scale,top+32*scale);ui.scale(scale,scale)
 box(0,-11,4,36,orange)
 text(W.WAVE+g[11],15,2,16)
 text(W.LEFT(g[12]),15,23,11)
 ui.restore()
 ui.save();ui.translate(left+29*scale,h-bottom-31*scale);ui.scale(scale,scale)
 box(0,-18,19,6);box(6.5,-24.5,6,19)
 text(Math.ceil(g[3]),29,-2,32,'left',g[3]<30?orange:white)
 for(let j=0;j<10;j++){box(j*15,6,13,4,'#ffffff48');box(j*15,6,13*max(0,min(1,g[3]/10-j)),4,g[3]<30?orange:white)}
 ui.restore()
 ui.save();ui.translate(w-right-31*scale,mobile?top+45*scale:h-27*scale);ui.scale(scale,scale)
 if(mobile)ui.translate(-75,0)
 text(String(g[7]).padStart(2,'0'),-45,0,42,'right',g[7]<7?orange:white)
 text('/ 30',0,-2,17,'right')
 for(let j=0;j<30;j++)box(j*4-119,7,2.7,6,j<g[7]?white:'#ffffff45')
 ui.restore()
 if(g[8]){
  let right=mobile?x+53:w-31*scale,top=mobile?y+58:h-72*scale
  text(W.RELOADING,right,top,11,'right')
  box(right-106,top+7,106,2,'#ffffff55');box(right-106,top+7,106*(1-g[8]/reloadSeconds),2,orange)
 }else if(g[7]<7&&!mobile)text(W.R,x,y+60,12,'center')
 if(g[GI+8]===2||g[GI+8]===3){ // the giant's strength
  const l=min(420,w*.46),k=g[GI+8]===2?min(1,g[GI+9]/1.1):g[GI+3]/g[GI+4],top=max(mobile?30+safe[1]:34*scale,h*.066*drama+16)
  text(W.GIANT,x,top,12*scale+1,'center')
  box(x-l/2,top+9,l,5,'#ffffff3c');box(x-l/2,top+9,l*k,5,g[GI+12]>0?white:orange)
 }
 if(announce>0||g[14]>0){
  let waiting=g[14]>0,next=(g[11]+1)%3===0
  ui.globalAlpha=(waiting?1:min(1,announce*2))*(1-drama)
  // Black on white, as in the menu: the sky behind is too bright for white.
  const line=waiting?(next?W.GIANT:W.WAVE+(g[11]+1))+W.IN+Math.ceil(g[14])+' S':banner,size=(waiting?17:26)*scale,alert=waiting?next:banner===W.JOIN||banner===W.GIANT
  ui.shadowColor='#0000';ui.font='700 '+size+'px Helvetica Neue, Arial, sans-serif';const wide=ui.measureText(line).width+size*1.3
  box(x-wide/2,h*.16,wide,size*1.62,alert?'#ff4f00':white);text(line,x,h*.16+size*1.16,size,'center','#000')
  ui.globalAlpha=1
 }
}
let sized=''
function loop(ms){
 // Safari on a phone resizes the page without always saying so.
 const size=innerWidth+' '+innerHeight
 if(size!==sized){sized=size;resize();fit()}
 let dt=min(.1,max(0,(ms-last)/1000));last=ms
 if(state===1&&g[10]>1){
  slow=dt>1/36?slow+1:max(0,slow-1)
  if(slow>35&&quality>.61){quality*=.83;slow=0;resize()}
 }
 let preview=state===0
 hearSlow()
 if((state===2||state===3)&&hud.width===canvas.width&&hud.height===canvas.height&&frame%25!==0){
  frame++;requestAnimationFrame(loop);return
 }
 if(state===1){assist(dt);advance(dt);$('aim').className=pressed&16?'on':'';$('load').className=g[7]<8&&!g[8]?'on':''}
 if(preview)elapsed+=dt
 if(state!==1&&arrive<1&&state)arrive=1
 if(blown>=0){const was=blown;blown+=dt*(state===1?1:0);for(let i=0;i<7;i++)if(was-.78-i*.075<0&&blown-.78-i*.075>=0)clatter(.75,true,(i-3)*.2)}
 signShadow(blown<.3)
 arrive=preview?0:min(1,arrive+(state===1?dt/1.25:0))
 leanX+=(lookX-leanX)*min(1,dt*3);leanY+=(lookY-leanY)*min(1,dt*3);heat+=((start.matches(':hover,:focus-visible')?1:0)-heat)*min(1,dt*6)
 let eye=[g[0],g[1]+bob,g[2]]
 let cam=basis(yaw+(random()-.5)*shake,pitch+kick+(random()-.5)*shake,-g[4]*.0017)
 let narrow=innerWidth<innerHeight
 let v=(.65-.17*aim)*(narrow?1.3:1)*(1-.2*drama)
 if(arrive<1){ // from the poster to the eyes of the player
  const [ex,ey,ez,p,z]=narrow?[0,.95,-10.6,-.02,.60]:innerHeight<520?[0,.62,-9.75,.012,.53]:[0,.62,-9.75,.035,max(.54,5.05*innerHeight/innerWidth/5.2)],k=ease(arrive),home=basis(.035*leanX+.006*sin(elapsed*.3),p-.012*leanY)
  eye=mix3([ex+.22*leanX,ey+.004*sin(elapsed*.7),ez],eye,k);cam=mix3(home[2],cam[2],k);cam=basis(atan2(cam[0],cam[2]),Math.asin(unit(cam)[1]));v=z*(1-k)+v*k
 }
 let lens=[v*canvas.width/canvas.height,v]
 let flash=max(0,(recoil-.23)*2.22)
 gl.useProgram(world.id)
 gl.uniform1f(world.time,elapsed)
 gl.uniform3fv(world.localSun,transposeVector(cam,sun))
 gl.uniformMatrix3fv(world.toWorld,false,cam.flat())
 gl.uniform3fv(world.origin,eye)
 pack(eye,cam,preview)
 environment(eye,cam,lens,flash)
 effects(eye,cam,preview)
 if(arrive)weapon(0,aim,g[8]/reloadSeconds,recoil,bob+sin(elapsed*1.9)*.0019*(1-aim),sway+.003*sin(step),-.003*g[4]-.034*drama,flash)
 overlay(cam,flash)
 requestAnimationFrame(loop)
}
caption=()=>['DOUDOU',W.intro,W.play,record()[0]?[[record()[0],W.top]]:[]]
reset();arrive=0;write();start.disabled=false
requestAnimationFrame(loop)
