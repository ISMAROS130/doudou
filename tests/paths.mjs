import fs from 'node:fs'
import {FLOATS,SW,BS} from './bot.mjs'
const {instance:{exports:w}}=await WebAssembly.instantiate(fs.readFileSync('build/doudou.wasm'))
const p=w.blood_alloc(w.fps_size(),16),g=new Float32Array(w.memory.buffer,p,FLOATS)
let failures=0
const walls=JSON.parse(fs.readFileSync('build/walls.json'))
console.log(walls.length,'obstacles')
if(walls.length>=256)throw Error('Too many obstacles for the simulation')
const seconds=100
function run(x,z,from){
 w.fps_init(p)
 for(const a of walls)w.fps_wall(p,...a)
 g[0]=x;g[2]=z
 const seen=new Set()
 for(let i=0;i<120*seconds;i++){
  w.fps_tick(p,1/120,0,0,0,0,0)
  g[3]=100
  // Bears on foot from given places, once the four of the wave have landed.
  if(from&&i===360)from.forEach(([x,z],k)=>{const o=SW+k*BS;g[o]=x;g[o+2]=z;g[o+4]=g[o+6]=0;seen.clear()})
  if(!from||i>360)for(let k=0;k<4;k++){const j=SW+k*BS;if(from&&k>=from.length||Math.hypot(g[j]-x,g[j+2]-z)<2.8)seen.add(j)}
  if(seen.size===4)return i/120
 }
 failures++
 console.log('stuck on the way to',x,z,[0,1,2,3].filter(k=>!seen.has(SW+k*BS)).map(k=>[from?.[k],g[SW+k*BS].toFixed(1),g[SW+k*BS+2].toFixed(1)]))
}
// Both ends of the street, all four corners, the side streets, the square,
// behind the merry-go-round, between parked cars, and among the café tables.
const spots=[[0,-8],[0,-26],[0,30],[0,41],[-30,8],[30,8],[-34,12],[34,12],[-15,20],[-34,42],[-24,41],[-33,31],[-14,31],[8.4,-12],[-8.4,-14],[8.4,30],[-9,42],[5,20],[7.6,-2.2],[7.5,-5.5],[-7.5,-15.5],[7.3,23.5],[7.2,27]]
let slowest=0
for(const [x,z] of spots)slowest=Math.max(slowest,run(x,z)||0)
console.log(spots.length,'pursuit destinations, slowest',slowest.toFixed(0),'s')
// Then from everywhere: a bear on foot every two metres of free ground.
const free=[],inside=(x,z,r=.3)=>walls.some(([a,b,c,d,e,f])=>Math.abs(x-a)<d/2+r&&Math.abs(z-c)<f/2+r)
for(let x=-37;x<38;x+=2)for(let z=-29;z<45;z+=2)if(!inside(x,z))free.push([x,z])
let late=0
for(let i=0;i<free.length;i+=4)late=Math.max(late,run(...[[0,-8],[-20,30],[20,9]][i/4%3],free.slice(i,i+4))||0)
console.log(free.length,'starting places, slowest',late.toFixed(0),'s')
if(failures)throw Error('Some approach routes are blocked')
console.log('Every bear finds its way')
