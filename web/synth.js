// Sound effects, computed sample by sample at start-up. Three building blocks:
// filtered noise, struck objects as decaying modes, and a throat.
const SR=44100,{exp,tanh}=Math
const take=(dur,f)=>{const n=dur*SR|0,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=f(i/SR)*min(1,i/12,(n-i)/400);return a}
const hiss=()=>random()*2-1
// Resonant filter whose cutoff may move on every sample. k: 0 low, 1 band, 2 high.
const filter=()=>{let a=0,b=0;return (x,f,q,k)=>{
 const g=Math.tan(PI*min(f,19000)/SR),h=(x-(q+g)*a-b)/(1+g*(g+q)),p=g*h+a;a=p+g*h
 const l=g*p+b;b=l+g*p;return k?k>1?h:p*q:l
}}
const struck=(t,modes)=>{let s=0;if(t>=0)for(const [f,d,v] of modes)s+=v*sin(TAU*f*t)*exp(-t/d);return s}
const thud=(t,from,to,fall,decay)=>sin(TAU*(to*t+(from-to)/fall*(1-exp(-fall*t))))*exp(-decay*t)
const bump=(t,at,w)=>exp(-(((t-at)/w)**2))
// A throat: a train of glottal pulses with a rough, uneven beat, shaped by
// three moving resonances. pitch and mouth are functions of time.
function throat(dur,pitch,mouth,rough,air,env){
 const a=filter(),b=filter(),c=filter(),d=filter();let p=0,odd=1,wander=0,loud=1
 return take(dur,t=>{
  wander+=.02*(hiss()*.6-wander);p+=pitch(t)*(1+wander*.5)/SR
  if(p>1){p-=1;odd=-odd;loud=1-rough*(.35*(odd>0)+.35*random())}
  const pulse=(p<.62?sin(PI*p/.62)**2*(1-p)*2.2:0)-.42,[f1,f2]=mouth(t)
  const growl=1-rough*.55*(.5+.5*sin(TAU*27*t+3*wander)),x=(pulse*loud+hiss()*air)*growl
  return tanh(3.2*env(t)*(a(x,f1,.2,1)*2.3+b(x,f2,.16,1)*2.6+c(x,2900,.24,1)*1.5+d(x,210,1,0)*.26))*.85
 })
}
const recipes={
 shot:()=>{const a=filter(),b=filter(),c=filter(),k=rr(.85,1.15);return take(.62,t=>{
  const n=hiss();return tanh(2.3*(a(n,2400,.9,2)*exp(-t*170)*1.5+b(n,300+2600*k*exp(-t*42),.75,0)*(2.7*exp(-t*26)+.34*exp(-t*7.5))
   +c(n,760*k,.5,1)*exp(-t*30)*1.6+thud(t,185,47,36,14)*1.35))*.9+struck(t-.052,[[2330,.012,.10],[3870,.009,.08],[5480,.006,.06]])})},
 shell:()=>take(.5,t=>[0,.13,.215,.265].reduce((s,at,i)=>s+struck(t-at,[[5230,.045,.4],[7310,.03,.3],[9720,.018,.22],[3140,.008,.25]])*.62**i,0)),
 step:()=>{const a=filter(),b=filter(),k=rr(.85,1.2);return take(.24,t=>{
  const n=hiss(),toe=max(0,t-.062);return thud(t,130*k,62,40,42)*.8+a(n,1500*k+1300*exp(-t*50),.9,1)*(exp(-t*75)*.9+(toe?exp(-toe*80)*.5:0))+b(n,5200,1,2)*.22*min(1,t*60)*exp(-t*26)})},
 tick:()=>take(.07,t=>struck(t,[[1720,.007,.6],[2590,.005,.35],[430,.006,.3]])),
 kill:()=>take(.3,t=>struck(t,[[622,.05,.5],[933,.045,.35],[1866,.02,.12]])+struck(t-.055,[[932,.07,.42],[1398,.05,.25]])),
 plush:()=>{const a=filter(),b=filter();return take(.3,t=>{const n=hiss();return tanh(2*(a(n,190+900*exp(-t*45),.8,0)*exp(-t*22)*2.2+thud(t,150,58,30,24)*.8+b(n,4300,.6,1)*exp(-t*28)*.16))*.8})},
 rip:()=>{const a=filter(),b=filter();let at=0,last=0;return take(.62,t=>{
  if(t>at){last=t;at=t+(.55+.9*random())/(34+190*t)}
  const n=hiss();return tanh(2.2*(a(n,1700+3600*t,.5,1)*(.25+exp(-(t-last)*150))*1.5+b(n,650,.7,1)*.35)*min(1,t*40)*exp(-((t/.4)**4)))*.75})},
 pouic:()=>{const a=filter(),b=filter();let p=0;return take(.2,t=>{const u=t/.2;p+=(690+760*sin(PI*u**.7)*(1-.35*u))*(1+.02*sin(TAU*31*t))/SR
  return (a(tanh(3.2*sin(TAU*p)+.8*sin(2*TAU*p)),2500,.55,1)*.8+b(hiss(),3600,.7,1)*.12)*sin(PI*u)**.6})},
 squeal:()=>{const a=filter();let p=0;return take(.42,t=>{const u=t/.42;p+=(1240-820*u**.6+60*sin(TAU*24*t))/SR
  return (a(tanh(3.5*sin(TAU*p))+.18*hiss(),2100-900*u,.5,1)*.85)*(1-u)**.8*(.75+.25*Math.sign(sin(TAU*(17+20*u)*t)))})},
 turn:()=>throat(1.15,t=>300-215*ease0(t/.6)+14*sin(23*t),t=>[340+430*ease0(t/.7),1900-800*ease0(t/.7)],.95,.35,t=>(.25+.75*ease0(t/.75))*(1-ease0((t-.9)/.25))),
 snarl:()=>throat(.55,t=>112+95*bump(t,.16,.13),t=>[560+330*bump(t,.17,.14),1250+350*bump(t,.17,.14)],.8,.5,t=>min(1,t*22)*(1-ease0((t-.24)/.3))),
 roar:()=>{const v=[1,1.49,.503].map((k,i)=>throat(2.3,t=>k*(66+34*bump(t,.55,.5)+3*sin(17*t+i)),t=>[400+470*bump(t,.7,.55),860+420*bump(t,.7,.55)],.9,.55,t=>ease0(t/.18)*(1-ease0((t-1.35)/.9))))
  return take(2.3,t=>{const i=t*SR|0;return tanh(1.5*(v[0][i]+.6*v[1][i]+.8*v[2][i]))*.9})},
 heavy:()=>{const a=filter(),b=filter();return take(.55,t=>{const n=hiss();return tanh(2*(thud(t,86,36,17,8)*1.2+a(n,150+1500*exp(-t*30),.8,0)*exp(-t*14)*2.6+b(n,1900,.4,1)*(random()<.02+.3*exp(-t*30)?1:0)*exp(-t*13)*.8))*.85})},
 slam:()=>{const a=filter(),b=filter();let k=0;return take(1.7,t=>{const n=hiss();if(random()<.0016*exp(-t*1.8))k=1;k*=.988
  return tanh(2.2*(thud(t,74,27,7,3.1)*1.25+a(n,85+2300*exp(-t*9),.8,0)*(exp(-t*5)*1.7+exp(-t*28)*1.4)+b(n,1500,.3,1)*k*.9*exp(-t*1.5)))*.9})},
 whoosh:()=>{const a=filter();return take(.42,t=>{const u=sin(PI*t/.42)**2;return a(hiss(),260+1500*u,.45,1)*u*1.4})},
 hurt:()=>{const a=filter();return take(.5,t=>tanh(2.4*(a(hiss(),170+1300*exp(-t*36),.7,0)*exp(-t*17)*2+thud(t,120,46,24,11)))*.85+.035*sin(TAU*3140*t)*exp(-t*7))},
 heart:()=>take(.42,t=>thud(t,78,43,30,20)*.9+(t>.17?thud(t-.17,68,40,30,22)*.65:0)),
 brass:()=>{const f=[55,55.35,82.4,110.4,164.6],p=f.map(()=>random()),a=filter(),b=filter();return take(2.4,t=>{
  let s=0;f.forEach((h,i)=>{p[i]=(p[i]+h/SR)%1;s+=(2*p[i]-1)*[1,1,.7,.55,.3][i]})
  return tanh(1.5*(a(s,140+1350*exp(-t*1.9)*min(1,t*14),.6,0)*min(1,t*30)*(1-ease0((t-.7)/1.7))*.85+thud(t,110,44,18,5)+b(hiss(),240+900*exp(-t*40),.8,0)*exp(-t*13)*.9))*.8})},
 whistle:()=>{const a=filter();let p=0,q=0;return take(1.05,t=>{const on=t<.17?ease0(t/.02)*(1-ease0((t-.13)/.04)):t>.26?ease0((t-.26)/.02)*(1-ease0((t-.85)/.2)):0,w=sin(TAU*41*t)
  p+=(2790+70*w)/SR;q+=(3060+85*w)/SR;return (sin(TAU*p)*.4+sin(TAU*q)*.34+a(hiss(),3000,.4,1)*.5)*on*(.68+.32*w)})},
 tac:()=>{const a=filter();return take(.2,t=>struck(t,[[205,.034,.8],[470,.028,.5],[1090,.017,.42],[1870,.011,.3]])+a(hiss(),2600,.8,1)*exp(-t*240)*.9)},
 clatter:()=>{const m=[[310,.026,.5],[735,.024,.42],[1490,.016,.33],[2630,.010,.25]].map(([f,d,v])=>[f*rr(.9,1.1),d,v]),a=filter();return take(.42,t=>[0,.075,.128,.2].reduce((s,at,i)=>s+struck(t-at,m)*[.8,.6,.42,.2][i],0)+a(hiss(),1800,.8,1)*exp(-t*70)*.5)},
 out:()=>{const a=filter();return take(.2,t=>struck(t,[[1930,.010,.5],[3120,.008,.4],[720,.012,.35]])+a(hiss(),800+9000*t,.35,1)*bump(t,.075,.04)*.75)},
 seat:()=>{const a=filter();return take(.24,t=>struck(t,[[235,.026,.9],[610,.022,.6],[1420,.012,.5],[2880,.009,.35]])+a(hiss(),1500,.9,1)*exp(-t*120)*.8)},
 bolt:()=>{const a=filter();return take(.26,t=>a(hiss(),2500,.5,1)*bump(t,.018,.014)*.6+struck(t-.038,[[1640,.016,.6],[2710,.018,.45],[4290,.013,.34],[6080,.009,.24],[420,.014,.5]]))},
 mag:()=>take(.45,t=>[0,.12,.19].reduce((s,at,i)=>s+struck(t-at,[[860,.018,.5],[1910,.016,.4],[3330,.012,.3],[330,.02,.4]])*[.8,.45,.25][i],0)),
 dive:()=>{const a=filter(),b=filter();return take(1.9,t=>{const n=hiss();return tanh(2*(thud(t,150,31,3.8,1.7)*.9+a(n,80+1500*exp(-t*9),.8,0)*exp(-t*3)*1.7+b(n,620*exp(-t*.9)+90,.35,1)*exp(-t*2)*.5))*.85})},
 rise:()=>{const a=filter();return take(.75,t=>{const u=t/.75;return a(hiss(),240+1500*u*u,.5,1)*u*u*(1-ease0((u-.86)/.14))*1.5})},
 click:()=>take(.05,t=>struck(t,[[1180,.006,.5],[2210,.004,.35]])),
 siren:()=>{const a=filter();let p=0;return take(5.2,t=>{p+=((t/.52|0)%2?580:435)/SR;return a(tanh(2.4*sin(TAU*p)),900,1,0)*ease0(t/1.6)*(1-ease0((t-3.4)/1.8))*.6})},
 // Steady rain on stone with single drops close by, over the hum of the city.
 rain:()=>{const a=filter(),b=filter(),c=filter();let k=0,f=3000;const s=take(6.4,()=>{const n=hiss();if(random()<.0011){k=rr(.2,1);f=rr(1700,5200)}k*=.990;return a(n,2300,1,2)*.085+b(n,f,.16,1)*k*.30+c(n,105,.9,0)*.55})
  return s.map((v,i)=>i<SR*.4?v*sqrt(i/SR/.4)+s[i+6*SR]*sqrt(1-i/SR/.4):v).subarray(0,6*SR)}
}
// The street answers: a few hard echoes from the fronts, then a soft tail.
// No lows in it, and unit energy: a share of 1 is as loud as the sound itself.
function street(side){
 const taps=[.031,.054,.083,.127,.181].map((t,i)=>[t*(1+side*.09*(i%2?1:-1)),.5*.72**i]),a=filter(),b=filter(),r=take(1.7,t=>b(a(hiss(),6200*exp(-t*2.6)+500,1,0),240,1.2,2)*(.10*exp(-t*3.7)*min(1,t*22)+taps.reduce((s,[at,v])=>s+(t>at?v*exp(-(t-at)*150):0),0)))
 const k=1/sqrt(r.reduce((s,v)=>s+v*v,0));return r.map(v=>v*k)
}
