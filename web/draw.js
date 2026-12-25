let muzzle,shells=[]
// Offsets of the canted reload stance in view space.
const RELOAD={yaw:.19,pitch:.02,roll:.94,x:.045,y:.016,z:.05}
let frame=0
function environment(eye,cam,lens,light=0){
 let w=canvas.width,h=canvas.height
 if(frame++%2===0){
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(T,null)
   gl.bindFramebuffer(F,mirror)
   gl.viewport(0,0,rw,rh)
   gl.clear(gl.DEPTH_BUFFER_BIT)
   let rev=([x,y,z])=>[x,-y,z],v=cam.map(rev)
   v[1]=mul(v[1],-1)
   camera(sky,4,rev(eye),v,lens);draw(plane)
   camera(world,2,rev(eye),v,lens);draw(site);draw(scenery);drawKit(rev(eye),v,lens,true);drawTitle();drawBears(true);drawGear();if(state)drawFluff(rev(eye),cam,true)
   gl.bindFramebuffer(F,null);gl.bindTexture(T,ref)
 }
 gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT)
 camera(sky,4,eye,cam,lens);draw(plane)
 camera(world,0,eye,cam,lens);gl.uniform1f(world.flash,light)
 draw(site);draw(road)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);gl.depthMask(false)
 drawMany(shade0,shadeData,shades)
 gl.depthMask(true);gl.disable(gl.BLEND)
 gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);drawKit(eye,cam,lens);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
 drawTitle();drawBears();drawGear();draw(scenery);drawGear(true)
}
function weapon(yawOffset,aim,reload,recoil,bob,sway,tilt,flash){
 gl.clear(gl.DEPTH_BUFFER_BIT)
 camera(world,3,O,I,[canvas.width/canvas.height,1])
 gl.uniform1f(world.flash,flash)
 let hip=1-aim,t=reload?1-reload:0
 const ramp=(a,b)=>ease((t-a)/(b-a))
 // The rifle stays low. It cants so the magazine well meets the left hand,
 // takes the slap of the fresh magazine, and rolls back level.
 let raise=ramp(0,.17)*(1-ramp(.76,1)),speed=hypot(g[4],g[6]),run=ease((speed-5.3)/3)*hip*(1-raise)
 let cycle=sin(step)*min(1,speed*.18)
 let breath=.0016*sin(elapsed*2)
 let grip=[0,-.178,.305],well=[0,-.224,.429],guard=[0,-.017*aim,.616]
 let slam=ramp(.535,.575)*(1-ramp(.575,.70)),snap=ramp(.735,.765)*(1-ramp(.765,.86)),drop=ramp(.03,.085)*(1-ramp(.085,.22))
 let m=basis(-.018*hip-RELOAD.yaw*raise+yawOffset-.27*run,.022*hip+.118*recoil+RELOAD.pitch*raise+.06*run*cycle+.045*slam-.03*snap-.022*drop,
   -.035*hip-RELOAD.roll*raise+tilt+cycle*.031*hip-.25*run+.05*slam-.035*snap)
 let p=[(.172+sway+cycle*.009)*hip+RELOAD.x*raise,-viewY-.128*hip+bob+breath*hip-.041*run+RELOAD.y*raise+.008*slam-.006*snap,.13*hip-.055*aim-.078*recoil+RELOAD.z*raise-.012*snap]
 p[1]-=.34*(1-arrive)
 let move=v=>add(p,rot(m,v))
 for(let a of receiver)draw(a,p,m)
 // Locked back while the well is empty, released by the last gesture.
 const lock=t?ramp(.04,.09)*(1-ramp(.735,.758)):0
 for(let a of bolt)draw(a,move([0,0,-.068*recoil-.047*lock]),m)
 draw(rifle,p,m)
 // The right hand keeps the firing grip throughout.
 firing(move(grip),m,min(1,recoil*2.7))
 forearm(move(add(grip,[.059,-.036,-.076])),1,.59)
 function mag(c,axes,marked){
  let q=sub(c,rot(axes,well))
  for(let a of magazine)draw(a,q,axes)
  draw(magTrim,q,axes)
  if(marked)draw(freshMark,q,axes)
 }
 // The empty magazine slides out of the well, then simply falls.
 const fall=max(0,t-.065)*reloadSeconds,slide=min(1,fall/.07)
 if(t<.42)mag(add(move(add(well,[0,-.105*slide*slide,0])),[-.10*max(0,fall-.05),-3.6*max(0,fall-.05)**2-.35*max(0,fall-.05),-.05*fall]),
  mm(m,basis(.5*max(0,fall-.05),1.9*max(0,fall-.05),-1.1*max(0,fall-.05))),magCount%2===1)
 // The left hand dives to the vest, brings the next one up and drives it in.
 const rise=ramp(.235,.475),seat=ramp(.475,.555),loose=ramp(.60,.66)
 const pouch=[-.20,-.47,.30]
 let spare=mix3(pouch,move(add(well,[0,-.095*(1-seat),.012*(1-seat)])),rise)
 spare[0]-=.035*sin(PI*rise)
 const spareAxes=mm(m,basis(.42*(1-rise),-.55*(1-rise),-.38*(1-rise)))
 if(t>.22)mag(spare,spareAxes,magCount%2===0)
 const away=ramp(.02,.225),back=ramp(.665,.865),rest=add(guard,guardWrist)
 let wrist
 if(t<.225){
  wrist=mix3(move(rest),add(pouch,[-.06,-.04,-.08]),away)
  wrist[1]-=.05*sin(PI*away)
  if(away===0)support(move(guard),m,ramp(0,.02))
  else reaching(wrist,m,away)
 }else if(t<.665){
  wrist=add(spare,rot(spareAxes,gripWrist))
  grabbing(spare,spareAxes,loose)
 }else{
  wrist=mix3(add(spare,rot(spareAxes,gripWrist)),move(rest),back)
  wrist[0]-=.030*sin(PI*back);wrist[1]-=.028*sin(PI*back)
  if(back===1)support(move(guard),m,1-ramp(.865,.93))
  else reaching(wrist,m,1-back)
 }
 forearm(wrist,-1,-.7+.61*(t<.225?away:t<.665?1:1-back))
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 draw(optic,p,m)
 if(flash>.01){
  gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)
  const tip=move([0,-.072,.96])
  glow(tip,.24*flash,[1.34,.4,.06],I)
  for(let i=0;i<8;i++){
   let a=random()*TAU
   let end=add(tip,[.15*cos(a)*flash,.15*sin(a)*flash,.17])
   beam(tip,end,.008*flash,[.97,.46,.12],I)
  }
  muzzle=mesh(muzzle)
  draw(muzzle)
  gl.depthMask(true)
 }
 gl.disable(gl.BLEND)
 for(let shell of shells){
   let a=shell.age
   draw(brass,add(shell.p,[a*.82,a*.87-3.1*a*a,-.14*a]),basis(a*20,a*9,a*13))
 }
}
