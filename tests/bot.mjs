// Shared by the tests: places of the simulation's values, and a player that
// aims at the most pressing bear. aimbot also runs inside the page, so it
// must not use anything defined outside itself.
export const GI=32,SW=64,BS=16,NB=32,DOLL=576,DOLL_SIZE=198,ND=24,FLOATS=DOLL+ND*DOLL_SIZE
export function aimbot(g,noise=0){
 let best=1/0,yaw=0,pitch=0,fire=0
 const look=(x,y,z,bias)=>{
  const dx=x-g[0],dy=y-g[1],dz=z-g[2],d=Math.hypot(dx,dy,dz)
  if(d*bias<best){best=d*bias;yaw=Math.atan2(dx,dz)+noise*(Math.random()-.5);pitch=Math.asin(dy/d)+noise*(Math.random()-.5);fire=1}
 }
 for(let i=64;i<576;i+=16)if(g[i+3]>0&&g[i+14]<1)look(g[i],g[i+1],g[i+2],1)
 if(g[40]===3||g[40]===2)look(g[32],g[33]+1.2,g[34],.8)
 return [yaw,pitch,fire]
}
export const inject='window.aimbot='+aimbot
