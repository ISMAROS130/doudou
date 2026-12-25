import fs from 'node:fs'
import assert from 'node:assert/strict'
import {aimbot,FLOATS,GI,SW,BS,NB} from './bot.mjs'
const {instance:{exports:w}}=await WebAssembly.instantiate(fs.readFileSync('build/doudou.wasm'))
const p=w.blood_alloc(w.fps_size(),16),g=new Float32Array(w.memory.buffer,p,FLOATS)
const walls=fs.existsSync('build/walls.json')?JSON.parse(fs.readFileSync('build/walls.json')):[]
const init=()=>{w.fps_init(p);for(const a of walls)w.fps_wall(p,...a)}
const tick=(a=0,b=0,c=0,d=0,e=0)=>w.fps_tick(p,1/120,a,b,c,d,e)
init()
assert.equal(g[3],100);assert.equal(g[12],4)
for(let i=0;i<120*90&&!g[15];i++)tick()
console.log('Idle',g[10].toFixed(1),'s, HP',g[3])
assert.equal(g[15],2)

// Twelve waves with a player who never dies. Every bear must be reachable,
// every third wave must bring a giant, and the counts must add up.
init()
let wave=0,start=0,giants=[],most=0,rows=[],mode=0,seen=new Set()
const close=()=>{if(wave)rows.push([wave,(g[10]-start).toFixed(0)+' s',most+' together',seen.size?'giant':''].join('  '))}
for(let i=0;i<120*60*30&&g[11]<=12;i++){
 g[3]=100
 if(g[11]!==wave){close();wave=g[11];start=g[10];most=0;seen=new Set()}
 let n=0;for(let j=0;j<NB;j++)if(g[SW+BS*j+3]>0)n++
 most=Math.max(most,n)
 if(g[GI+8]!==mode){mode=g[GI+8];if(mode)seen.add(mode);if(mode===4)giants.push(wave)}
 const [yaw,pitch,fire]=aimbot(g)
 tick(yaw,pitch,0,0,fire)
 for(let j=0;j<36;j++)if(!Number.isFinite(g[j])&&j!==30)throw Error('value '+j+' is broken in wave '+wave)
}
console.log(rows.join('\n'))
console.log('Bears',g[13],'in',(g[10]/60).toFixed(1),'min')
assert.equal(g[11],13)
assert.deepEqual(giants,[3,6,9,12])
assert.equal(g[15],0)

init()
for(let i=0;i<350;i++)tick(0,0,0,0,1)
assert.ok(g[8]>0)
for(let i=0;i<260;i++)tick()
assert.equal(g[7],30)
console.log('Endless waves, giants and reload OK')
