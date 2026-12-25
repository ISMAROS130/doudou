// Renders every sound effect outside the browser: levels, brightness and a
// sheet of spectrograms in build/sons, plus one .wav each to listen to.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const out='build/sons';fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true})
const src=fs.readFileSync('web/synth.js','utf8')
const {recipes,street}=new Function(`const {sin,cos,sqrt,PI,abs,max,min,random}=Math,TAU=2*PI,rr=(a,b)=>a+random()*(b-a),ease0=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};${src};return {recipes,street}`)()
recipes.street=()=>street(1)
const names=[];let total=0
for(const [name,make] of Object.entries(recipes)){
 const t=performance.now(),a=make(),ms=performance.now()-t;total+=ms
 let peak=0,sum=0,cross=0,dc=0;a.forEach((v,i)=>{if(!Number.isFinite(v))throw Error(name+' is broken');peak=Math.max(peak,Math.abs(v));sum+=v*v;dc+=v;if(i&&v*a[i-1]<0)cross++})
 const pcm=new Int16Array(a.length+4410);a.forEach((v,i)=>pcm[i]=Math.max(-1,Math.min(1,v))*32767)
 const h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(36+pcm.byteLength,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(44100,24);h.writeUInt32LE(88200,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.byteLength,40)
 fs.writeFileSync(`${out}/${name}.wav`,Buffer.concat([h,Buffer.from(pcm.buffer)]))
 console.log(name.padEnd(8),(a.length/44100).toFixed(2)+' s','peak',peak.toFixed(2),'rms',Math.sqrt(sum/a.length).toFixed(3),'zero crossings/s',Math.round(cross/a.length*44100),'dc',(dc/a.length).toFixed(3),ms.toFixed(0)+' ms')
 names.push(name)
}
console.log('All in',total.toFixed(0),'ms')
if(process.argv[2]){
 names.forEach(n=>execFileSync('ffmpeg',['-loglevel','error','-y','-i',`${out}/${n}.wav`,'-lavfi','showspectrumpic=s=360x200:legend=0:scale=log:fscale=log:start=40:stop=16000:drange=70',`${out}/${n}.png`]))
 fs.writeFileSync(out+'/l.txt',names.map(n=>`file '${n}.png'`).join('\n'))
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i',out+'/l.txt','-vf',`tile=5x${Math.ceil(names.length/5)}`,'-frames:v','1',out+'/sheet.png'])
}
