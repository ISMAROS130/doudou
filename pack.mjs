import fs from 'node:fs'
import {transform} from 'esbuild'
import {gzipSync} from 'node:zlib'
import {squeeze,reader,plain,text} from './tools/squeeze.mjs'

const read=p=>fs.readFileSync(p,'utf8')
const wasm=fs.readFileSync('build/doudou.wasm')
const mod=new WebAssembly.Module(wasm)
if(WebAssembly.Module.imports(mod).length) throw Error('unexpected imports')
let js=['lang','render','site','models','bears','crs','title','stuffing','gloves','draw','synth','sound','play'].map(n=>read('web/'+n+'.js')).join('\n').replace('/*TERRACE*/',()=>read('web/terrace.js'))
js=js.replace(/\/\/[^\n]*/g,'').replace(/\x60#version[^\x60]*\x60/g,m=>m.replace(/  +/g,' ').replace(/ *([,=+*;{}()<>]) */g,'$1'))
// PROBE=1 writes build/probe.html, where tests can look inside the module.
if(process.env.PROBE)js+='\nwindow.dev=s=>eval(s)'
const result=await transform(js,{minify:true,target:'es2022',format:'esm',legalComments:'none'})
const html=read('web/index.html').replace(/\n */g,'').replace('/*BUNDLE*/',()=>result.code)
const rifle=fs.readFileSync('assets/light/rifle.bin'),sky=fs.readFileSync('assets/light/sky.avif'),page=Buffer.from(html)
const heads=1+4*rifle[0]+48,streams=Array.from({length:12},(_,i)=>rifle.readUInt32LE(1+4*rifle[0]+4*i))
const sections=[wasm.length,1,heads,1,...streams.flatMap(n=>[n,2]),page.length,0]
const bytes=Buffer.concat([wasm,rifle,page]),small=squeeze(bytes,sections)
// The picture is already compressed: it travels as it is, in front.
const payload=Buffer.concat([sky,small])
const parts=`[a.subarray(0,${wasm.length}),a.subarray(${wasm.length},${wasm.length+rifle.length}),b.subarray(0,${sky.length})]`
// The byte order mark settles the encoding, whatever the server claims.
const single=`\ufeff<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><title>DOUDOU</title><link rel=icon href=data:,><body style="margin:24px;background:#fff;font:700 24px Helvetica Neue,Arial">Loading<script>try{if(localStorage.lang=='fr')document.body.firstChild.data='Chargement'}catch{}setTimeout(()=>{try{let b=(${plain})(\`${text(payload)}\`,${payload.length}),a=(${await reader()})(b.subarray(${sky.length}),[${sections}]);window.parts=${parts};document.open();document.write(new TextDecoder().decode(a.subarray(${wasm.length+rifle.length})));document.close()}catch(e){document.body.textContent=e.message}},50)</script>`
fs.writeFileSync(process.env.PROBE?'build/probe.html':process.env.PREVIEW?'build/preview.html':'dist/index.html',single)
console.log({wasm:wasm.length,source:bytes.length+sky.length,html:Buffer.byteLength(single),gzip:gzipSync(single,{level:9}).length})
