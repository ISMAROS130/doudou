// Mixing desk. World sounds go through a filter that closes in slow motion,
// and send a share of themselves to the echo of the street.
let ac,master,air,echo,limit,mix,muted=false,ends=[],sirenAt=14
const bank={},room=[],jobs=[()=>room.push(street(1)),()=>room.push(street(-1))]
for(const k in recipes){bank[k]=[];for(let n={shot:4,step:4,pouic:2,plush:2,clatter:3,rip:2}[k]||1;n--;)jobs.push(()=>{
 const a=recipes[k]();bank[k].push(a);if(k==='rain')return
 const p=a.reduce((m,v)=>max(m,abs(v)),0);for(let i=0;i<a.length;i++)a[i]*=.92/p
})}
// Sounds are computed one at a time behind the menu, so that it shows at once.
const prepare=()=>{if(jobs.length){jobs.pop()();setTimeout(prepare,20)}};setTimeout(prepare,300)
const wrap=(rate,...sides)=>{const k=SR/rate,b=ac.createBuffer(sides.length,sides[0].length/k|0,rate);sides.forEach((a,i)=>{const o=b.getChannelData(i);for(let j=0;j<o.length;j++)o[j]=a[j*k|0]});return b}
function soundOn(){
 if(ac){ac.resume();return}
 while(jobs.length)jobs.pop()()
 ac=new AudioContext()
 master=ac.createGain();master.gain.value=muted?0:.8
 const wet=ac.createConvolver();limit=ac.createDynamicsCompressor();limit.threshold.value=-15;limit.ratio.value=4;limit.attack.value=.003;limit.release.value=.14
 // Nothing useful under 40 Hz, and a soft ceiling instead of hard clipping.
 const cut=ac.createBiquadFilter(),ceiling=ac.createWaveShaper();cut.type='highpass';cut.frequency.value=45
 const shelf=ac.createBiquadFilter();shelf.type='lowshelf';shelf.frequency.value=130;shelf.gain.value=-7
 ceiling.curve=Float32Array.from({length:2049},(_,i)=>{const x=i/1024-1,a=abs(x);return a<.5?x:Math.sign(x)*(.5+.45*tanh((a-.5)/.45))})
 air=ac.createBiquadFilter();air.type='lowpass';air.frequency.value=19000
 echo=ac.createGain();wet.normalize=false;wet.buffer=wrap(ac.sampleRate,...room);echo.connect(wet);wet.connect(air)
 mix=cut;air.connect(cut);cut.connect(shelf);shelf.connect(limit);limit.connect(ceiling);ceiling.connect(master);master.connect(ac.destination)
 for(const k in bank)bank[k]=bank[k].map(a=>wrap(SR,a))
 const rain=ac.createBufferSource(),level=ac.createGain();rain.buffer=bank.rain[0];rain.loop=true;level.gain.value=.55
 // The same loop on both sides, three seconds apart: wide, never obvious.
 const right=ac.createDelay(3);right.delayTime.value=2.7;const join=ac.createChannelMerger(2);rain.connect(join,0,0);rain.connect(right);right.connect(join,0,1);join.connect(level);level.connect(air);rain.start()
}
// v level, rate pitch, wet share sent to the street, own true for sounds of
// the interface, which slow motion leaves alone.
function play(name,v=1,pan=0,rate=1,wet=.12,delay=0,own){
 if(!ac||muted||v<.012)return
 while(ends.length&&ends[0]<ac.currentTime)ends.shift()
 if(ends.length>46)return
 const s=ac.createBufferSource(),level=ac.createGain(),side=ac.createStereoPanner(),set=bank[name],at=ac.currentTime+delay
 s.buffer=set[floor(random()*set.length)];s.playbackRate.value=rate*(own?1:.62+.38*pace)
 level.gain.value=v;side.pan.value=pan;s.connect(level);level.connect(side);side.connect(own?mix:air)
 if(wet){const send=ac.createGain();send.gain.value=wet;side.connect(send);send.connect(echo)}
 s.start(at);ends.push(at+s.buffer.duration/s.playbackRate.value);ends.sort((a,b)=>a-b)
}
const vary=(k=.07)=>1+(random()*2-1)*k
// Fades with distance, kept audible up close.
const near=(p,r=5)=>r/(r+hypot(p[0]-g[0],p[2]-g[2]))
function rifleShot(){
 play('shot',.78,.05,vary(.035),.5);play('shell',.11,.4,vary(.12),.05,.34+random()*.12)
}
function reloadSound(before,after){
 // Release catch, empty magazine on the setts, fresh one seated, palm, bolt.
 // Every click is tied to the motion itself, even during slow motion.
 for(const [t,name,v,rate] of [[.055,'out',.42,1],[.40,'mag',.20,1],[.545,'seat',.62,1],[.59,'plush',.3,1.5],[.735,'bolt',.55,1]]){
  const at=(1-t)*reloadSeconds
  if(before>at&&after<=at)play(name,v,.08,rate*vary(.03),.07,0,name!=='mag')
 }
}
function cinematicHit(p,giant){
 const pan=panOf(p)
 play('rip',.55,pan,vary(.1),.2);play('plush',.72,pan,.85,.25);play('dive',.42,0,giant?.8:1,.2,0,true)
 if(!giant)play('squeal',.26,pan,vary(.14),.3,.03)
}
function hearSlow(){
 if(!ac)return
 air.frequency.setTargetAtTime(state===1?1300+17700*pace**1.4:19000,ac.currentTime,.04)
 if(state===1&&elapsed>sirenAt){sirenAt=elapsed+32+random()*30;play('siren',.05,random()*1.6-.8,1,.16)}
}
function bodyThud(k,pan){play('plush',.18+.62*k,pan,1.1-.35*k,.15)}
function clatter(k,heavy,pan){play('clatter',.12+.5*k,pan,(heavy?.5:1)*vary(.12),.16)}
$('volume').onclick=()=>{
 muted=!muted
 if(master)master.gain.value=muted?0:.8
 $('waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')
 $('volume').ariaLabel=$('volume').title=muted?W.unmute:W.mute
}
