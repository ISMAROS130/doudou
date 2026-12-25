// Articulated gloves in rifle-local metres. Each ring follows a tangent and
// carries its own width, height and wear colour. Gloves flex between baked
// poses with identical topology. Hand pivots are independent of the sleeves.
const canvasTan=rgb(0xad956b), suede=rgb(0x877154), hide=rgb(0x544736)
const kevlar=rgb(0x323234), impact=rgb(0x242526), threadTan=rgb(0xdac6a0)
function sweep(rows,pole,tint,sides=14,mat=14){
 let last,u=pole
 for(let j=0;j<rows.length;j++){
  const p=rows[j].slice(0,3),[,,,w,h=w,shade=1]=rows[j]
  let a=rows[max(0,j-1)].slice(0,3),b=rows[min(rows.length-1,j+1)].slice(0,3)
  let t=unit(sub(b,a)),v=unit(cross(t,u))
  u=cross(v,t)
  const ring=[]
  for(let i=0;i<sides;i++){
   let f=TAU*i/sides,c=cos(f),s=sin(f)
   const pos=add(p,add(mul(u,c*w),mul(v,s*h)))
   let grad=0
   if(j===0)grad=-1.4
   else if(j===rows.length-1)grad=1.4
   else grad=(rows[j-1][3]-rows[j+1][3])/(hypot(...sub(b,a))+.00001)
   let normal=unit(add(add(mul(u,c),mul(v,w/h*s)),mul(t,grad)))
   ring.push([pos,normal,mul(tint,shade),mat,i/sides,j/(rows.length-1)])
  }
  if(last)for(let i=0;i<sides;i++){
   let k=(i+1)%sides
   for(let v of [last[i],last[k],ring[k],ring[k],ring[i],last[i]])vert(...v)
  }
  last=ring
 }
}
function leatherPad(p,s,col,axis=I,m=14){
 let rs=[]
 for(let j=0;j<=8;j++){
  let a=(j/8-.5)*PI,r=max(.005,cos(a)**.74),d=sin(a)*s[2]
  rs.push([...add(p,mul(axis[2],d)),s[0]*r,s[1]*r])
 }
 sweep(rs,axis[0],col,12,m)
}
function welt(p,q,r=.00065,col=threadTan){
 tube(p,q,r,col,14,5,r,false)
}
function stitch(p,q,n=10){
 for(let i=0;i<n;i++)welt(mix3(p,q,i/n),mix3(p,q,(i+.62)/n),.00054)
}
function finger(points,r,tipColor=kevlar,pole=Y){
 let rows=[]
 for(let i=0;i<points.length-1;i++){
  const a=points[i],b=points[i+1],f=1-i*.061
  for(let [t,k,lum] of [[0,.94,.64],[.18,1.05,1],[.65,1,1],[.86,.94,.81]]){
   let p=mix3(a,b,t)
   rows.push([...p,r*k*f,r*k*f*1.04,lum])
  }
 }
 let end=points.at(-1),dir=unit(sub(end,points.at(-2)))
 rows.push([...end,r*.73,r*.77],[...add(end,mul(dir,r*.38)),r*.61,r*.59],[...add(end,mul(dir,r*.61)),r*.24,r*.23],[...add(end,mul(dir,r*.65)),.0002,.0002])
 sweep(rows,pole,tipColor,12)
}
function guardPose(free){
 // Palm on the near side of the handguard, thumb riding the top.
 sweep([[-.115,-.152,-.089,.031,.034],[-.086,-.125,-.059,.035,.038],[-.063,-.105,-.027,.044,.032],[-.054,-.096,.006,.052,.025],[-.045,-.104,.042,.044,.021],[-.037,-.107,.059,.023,.013],[-.034,-.112,.064,.003,.003]],Y,suede,18)
 leatherPad([-.073,-.097,-.003],[.02,.042,.056],canvasTan,basis(.25,-.08,-.32))
 for(let i=0;i<4;i++){
  let z=.045-i*.026,y=-.111-i*.003
  let factor=1-.065*i
  let q=free*(1-i*.1)
  finger([[-.054,y,z],[-.035,-.133-q*.013,z+.004],[-.005,-.142-q*.026,z+.004],[.026,-.126-q*.053,z+.004],[.035,-.105-q*.092,z]],.014*factor,kevlar,Z)
  leatherPad([-.06,y-.004,z],[.017,.019,.012],hide,basis(.12,.07,-.73))
  leatherPad([-.067,y-.012,z],[.011,.013,.0095],impact,basis(0,0,-.7))
  for(let j=0;j<3;j++)welt([-.077+.002*j,y-.016-.003*j,z-.005],[-.077+.002*j,y-.016-.003*j,z+.005],.0009,steel)
 }
 finger([[-.081,-.099,-.044],[-.067,-.067,-.017],[-.048-free*.026,-.044,.013],[-.027-free*.047,-.033,.049],[-.005-free*.059,-.036,.061]],.018,hide,X)
 leatherPad([-.068-free*.013,-.052,-.001],[.016,.013,.034],canvasTan,basis(.51,.55))
 leatherPad([-.031-free*.044,-.031,.045],[.015,.012,.025],kevlar,basis(.56,.19))
 for(let i=0;i<4;i++){
  let z=-.032+i*.018
  leatherPad([-.088+.004*i,-.096,z],[.009,.023,.007],kevlar,basis(.26,0,-.26))
 }
 stitch([-.09,-.118,-.048],[-.073,-.112,.041],10)
 stitch([-.09,-.08,-.046],[-.073,-.073,.027],10)
}
function verticalGrip(free,right){
 // Local origin at the magazine centre or pistol grip. Symmetric base
 // with separate trigger-finger placement on the firing hand.
 const s=right?1:-1,z=right?.023:.036
 sweep([[s*.059,-.036,-.076,.029,.03],[s*.049,-.018,-.054,.04,.034],[s*.036,-.008,-.024,.048,.03],[s*.033,-.006,.002,.052,.024],[s*.033,-.006,z-.011,.049,.022],[s*.03,-.007,z+.002,.039,.017],[s*.028,-.005,z+.008,.003,.008]],Y,canvasTan,18)
 leatherPad([s*.041,-.005,-.029],[.024,.042,.043],suede,basis(-s*.36,0,-s*.13))
 for(let i=0;i<4;i++){
  let y=.031-i*.024,spread=free*(1-i*.073),r=.0142-i*.00036
  let dy=right&&!i?.011:0
  let endY=y+dy
  if(right&&!i){
   finger([[.038,.024,-.007],[.036,.031,.023],[.022,.032,.054-free*.007],[.001,.031,.06-free*.012],[-.015,.029,.054-free*.012]],r,kevlar)
  }else if(right){
   let a=.032-i*.006
   finger([[.035,y,-.002],[.026,y,a],[.004,y,a+.01],[-.019,y,a+.005],[-.025,y-.003,a-.018]],r,kevlar)
   leatherPad([-.023,y,a-.009],[.012,r*.99,.018],hide,basis(.27))
   welt([-.034,y-r*.41,a-.014],[-.034,y+r*.49,a-.015],.00067,suede)
  }else{
   finger([[s*.039,y,.002],[s*.032,y+.002,z],[s*(.014+spread*.018),endY,z+.014+spread*.022],[s*(-.007+spread*.041),endY,z+.015+spread*.043],[s*(-.022+spread*.066),y-.003,z-.009+spread*.085]],r,kevlar)
  }
  leatherPad([s*.049,y,z-.022],[.014,r*1.01,.025],hide,basis(-s*.12))
  leatherPad([s*.056,y,z-.021],[.009,r*.82,.019],impact,basis(-s*.12))
  for(let j=0;j<3;j++)welt([s*.0645,y-.006,z-.029+j*.006],[s*.0645,y+.006,z-.029+j*.006],.00083,steel)
 }
 if(right){
  leatherPad([-.004,-.003,-.039],[.039,.052,.034],suede,basis(-.11,.27))
  leatherPad([-.023,.006,-.036],[.025,.043,.023],hide,basis(.21,.46))
  finger([[.023,-.01,-.049],[.001,.011,-.049],[-.023,.024,-.04],[-.035,.037,-.016],[-.036,.041,.013]],.022,hide,Y)
  leatherPad([-.037,.04,.007],[.017,.017,.024],kevlar,basis(-.04,.04))
  leatherPad([-.043,.032,-.023],[.011,.014,.017],suede,basis(.24,.34))
  stitch([-.05,.024,-.031],[-.05,.036,.006],8)
  for(let i=0;i<3;i++)welt([-.049,.021+i*.004,-.038],[-.049,.011+i*.004,-.023],.0011,impact)
 }else finger([[s*.044,-.005,-.046],[s*.031,.022,-.051],[s*.006,.04,-.048],[-s*.02,.046+free*.018,-.035],[-s*.025,.041+free*.04,-.006+free*.007]],.0175,hide,Y)
 leatherPad([s*.014,.041,-.051],[.028,.012,.011],suede,basis(s*.31,0,-s*.4))
 leatherPad([s*.056,-.007,-.021],[.015,.043,.031],hide,basis(-s*.28))
 for(let i=0;i<4;i++)leatherPad([s*.067,.015-.015*i,-.022],[.006,.005,.021],kevlar,basis(-s*.28))
 stitch([s*.065,.028,-.035],[s*.065,-.047,-.026])
 stitch([s*.064,.029,-.015],[s*.064,-.048,-.008])
}
function rigPose(fn){
 fn(0);let closed=new Float32Array(buf);buf=[]
 fn(1);let open=new Float32Array(buf);buf=[]
 if(open.length!==closed.length)throw Error('Glove rig mismatch')
 let o=mesh(),data=new Float32Array(open.length),mix=-1
 o.count=data.length/12
 let pose=(p,m,v)=>{
  v=Math.round(v*45)/45
  if(mix!==v){
   mix=v
   if(v>0&&v<1)for(let i=0;i<data.length;i++)data[i]=closed[i]+v*(open[i]-closed[i])
   gl.bindBuffer(gl.ARRAY_BUFFER,o.bo)
   gl.bufferData(gl.ARRAY_BUFFER,v===0?closed:v===1?open:data,gl.DYNAMIC_DRAW)
  }
  draw(o,p,m)
 }
 pose.open=open
 return pose
}
const support=rigPose(guardPose)
const grabbing=rigPose(v=>verticalGrip(v,false))
const firing=rigPose(v=>verticalGrip(v,true))
// Match finger tips, knuckles and palm through the reach by interpolating
// the two open poses in a single wrist-relative coordinate frame.
const gripWrist=[-.059,-.036,-.076],guardWrist=[-.115,-.152,-.089]
const reaching=rigPose(t=>{
 let data=t?grabbing.open:support.open,w=t?gripWrist:guardWrist
 for(let i=0;i<data.length;i++)buf.push(data[i]-(w[i%12]||0))
})
// The distal part of each sleeve pivots on the tracked wrist.
sweep([[0,0,-.46,.089],[0,0,-.375,.083],[0,0,-.281,.076],[0,0,-.223,.071],[0,0,-.147,.064],[0,0,-.095,.06],[0,0,-.06,.049],[0,0,0,.038],[0,0,.027,.025],[0,0,.051,.003]],X,hide,24,15)
for(let i=0;i<8;i++){
 let z=-.32+i*.032,r=.079-i*.003
 sweep([[.004,0,z,r*.92,r,.65],[0,0,z+.009,r+.002,r+.004,1.12],[-.003,0,z+.017,r+.003,r,1],[0,0,z+.021,r*.97,r*.96,.82],[0,0,z+.035,r*.93,r*.9,.62]],X,suede,18,15)
}
for(let [z,r,d,c] of [[-.101,.063,.029,kevlar],[-.078,.056,.059,suede],[-.062,.056,.028,impact],[-.036,.049,.045,canvasTan],[-.026,.049,.012,hide]]){
 sweep([[0,0,z-.003,r*.84],[0,0,z,r],[0,0,z+d-.005,r-.004],[0,0,z+d,r*.79]],X,c,24)
}
for(let k=0;k<2;k++)tube([0,0,-.058+k*.019],[0,0,-.056+k*.019],.0565-k*.003,hide,14,32,.0565-k*.003,false)
block(0,.053,-.049,.054,.009,.034,kevlar,14)
for(let i=0;i<3;i++)block(-.01+.01*i,.058,-.049,.006,.002,.019,i===0?yellow:canvasTan,14,basis(.25))
const sleeve=mesh()
function forearm(wrist,side,roll){
 let axis=unit(sub(wrist,[side*.335,-.397,.092])),a=unit(cross(Y,axis)),b=cross(axis,a)
 draw(sleeve,wrist,mm([a,b,axis],basis(0,0,roll)))
}
// Bands distinguish the incoming magazine. Both retain their own transform
// while the empty one falls and the loaded one enters the field of view.
for(let k of [-1,1]){
 for(let i=0;i<4;i++)part(.0157*k,-.243,.404+.013*i,.002,.093,.003,gun,basis(0,-.074))
 part(0,-.298,.435,.035,.012,.077,rubber)
 part(k*.017,-.273,.431,.003,.007,.075,tan)
}
const magTrim=mesh()
part(0,-.292,.431,.036,.014,.078,rgb(0xcf8a2c))
part(0,-.288,.431,.037,.002,.079,rgb(0xffcc69))
for(let k of [-1,1])barrel(k*.005,-.13,.397,.005,.046,rgb(0xdfae68))
const freshMark=mesh()
