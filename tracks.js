'use strict'
// Circuits. Each is a loop of corners rounded off, painted onto a 1024 x 1024 floor.
;(()=>{
const {S,clamp,rgb,mix,rng}=LK
const M=LK.MAP=1024, STEP=4
LK.TRACKS=[
  {name:'WELLINGTON WOBBLE',theme:'park',w:[[0, 56], [0.16, 62], [0.3, 34], [0.44, 58], [0.58, 40], [0.74, 66], [0.88, 38]],isles:[0.74],mark:'obelisk',r:75,pts:[[760,880],[200,880],[120,760],[120,480],[330,400],[330,180],[620,130],[700,330],[560,480],[620,640],[880,600],[900,820]],bins:3},
  {name:'COBBLE AND SQUEAK',theme:'temple',w:[[0, 50], [0.14, 30], [0.3, 56], [0.45, 28], [0.6, 60], [0.78, 34], [0.9, 48]],isles:[0.6],mark:'lamp',r:52,pts:[[860,840],[560,840],[560,660],[380,660],[380,860],[140,860],[140,420],[340,420],[340,180],[600,180],[600,420],[860,420]],bins:3},
  {name:'BULL ISLAND BLOWOUT',theme:'strand',w:[[0, 64], [0.2, 72], [0.38, 44], [0.52, 72], [0.7, 36], [0.85, 66]],isles:[0.2, 0.52],mark:'martello',r:110,pts:[[880,780],[640,900],[300,860],[120,680],[200,440],[440,520],[560,380],[380,200],[620,110],[860,200],[900,460]],bins:2},
  {name:'LIFFEY LOOP',theme:'quays',w:[[0, 56], [0.18, 64], [0.36, 38], [0.55, 60], [0.72, 34], [0.88, 54]],isles:[0.55],mark:'bandstand',r:68,pts:[[120,360],[880,360],[880,660],[620,660],[620,860],[360,860],[360,660],[120,660]],bins:3,jumps:1},
  {name:'PIGEON HOUSE PELT',theme:'poolbeg',w:[[0, 54], [0.15, 36], [0.32, 62], [0.5, 32], [0.66, 62], [0.84, 40]],isles:[0.32],mark:'chimney',r:64,pts:[[860,300],[860,860],[640,860],[640,560],[460,560],[460,860],[160,860],[160,420],[420,360],[420,150],[700,150]],bins:3},
  {name:'DEER PARK DASH',theme:'park',w:[[0, 60], [0.18, 36], [0.34, 64], [0.5, 66], [0.68, 34], [0.85, 60]],isles:[0.5],mark:'tree',r:80,pts:[[180,860],[180,440],[420,420],[420,160],[860,150],[880,420],[640,440],[660,660],[880,700],[860,880]],bins:4},
  {name:'LAST ORDERS',theme:'temple',w:[[0, 48], [0.18, 60], [0.36, 28], [0.52, 52], [0.68, 28], [0.84, 56]],isles:[0.18],mark:'lamp',r:48,pts:[[240,200],[760,200],[760,520],[590,520],[590,370],[410,370],[410,690],[640,690],[640,870],[240,870]],bins:4},
  {name:'DOLLYMOUNT DRIFT',theme:'strand',w:[[0, 66], [0.16, 40], [0.33, 74], [0.5, 44], [0.66, 72], [0.84, 42]],isles:[0.33, 0.66],mark:'martello',r:100,pts:[[140,300],[420,130],[760,150],[900,340],[780,520],[520,400],[380,560],[640,720],[720,880],[260,860],[130,640]],bins:3},
  {name:'MIND THE GAP',theme:'quays',w:[[0, 54], [0.17, 36], [0.35, 60], [0.52, 34], [0.68, 58], [0.86, 36]],isles:[0.35],mark:'bandstand',r:60,pts:[[820,200],[240,200],[240,440],[600,440],[600,660],[300,660],[300,870],[820,870]],bins:3,jumps:3},
  {name:'TWIN STACKS',theme:'poolbeg',w:[[0, 58], [0.16, 64], [0.33, 34], [0.5, 62], [0.66, 36], [0.84, 64]],isles:[0.16, 0.84],mark:'chimney',r:70,pts:[[160,820],[160,200],[380,140],[480,420],[640,430],[720,140],[900,220],[880,560],[620,640],[640,860]],bins:4},
  {name:'MOORE STREET',theme:'market',tune:'park',w:[[0,52],[.24,39],[.5,54],[.73,36]],isles:[],r:65,pts:[[140,840],[840,840],[840,520],[630,520],[630,670],[375,670],[375,380],[850,380],[850,145],[140,145]]},
  {name:'LIFFEY BOARDWALK',theme:'boards',tune:'quays',w:[[0,50],[.35,47],[.6,52],[.86,45]],isles:[],r:60,pts:[[112,155],[900,155],[900,850],[560,850],[560,560],[342,560],[342,810],[112,810]]},
  {name:"O'CONNELL STREET DASH",theme:'dash',tune:'temple',w:[[0,58],[.25,44],[.42,55],[.66,47],[.86,58]],isles:[],r:80,pts:[[120,870],[900,870],[900,160],[620,160],[620,600],[380,600],[380,240],[120,240]]},
  {name:'TRINITY TROT',theme:'college',tune:'park',w:[[0,60],[.22,38],[.53,54],[.74,35]],isles:[],r:60,pts:[[145,870],[865,870],[865,580],[630,580],[630,140],[365,140],[365,450],[145,450]]},
  {name:"ST STEPHEN'S GREEN",theme:'green',tune:'park',w:[[0,49],[.18,34],[.39,46],[.6,32],[.82,47]],isles:[],r:92,pts:[[210,890],[720,890],[940,690],[670,470],[900,220],[640,95],[440,310],[210,110],[80,360],[315,565],[110,715]]},
  {name:'HOWTH HEAD',theme:'cliff',tune:'strand',drop:true,w:[[0,53],[.18,40],[.38,51],[.6,39],[.83,55]],isles:[],r:128,pts:[[100,880],[930,880],[770,440],[490,60],[110,415],[320,585]]},
  {name:'PORT TUNNEL',theme:'tunnel',tune:'poolbeg',w:[[0,60],[.28,48],[.5,65],[.74,47]],isles:[],r:116,pts:[[95,810],[716,108],[945,130],[920,310],[340,930],[110,940]]},
  {name:'POOLBEG PIER',theme:'pier',tune:'quays',drop:true,w:[[0,38],[.19,42],[.37,34],[.54,44],[.71,34],[.9,42]],isles:[],r:110,pts:[[110,915],[880,915],[880,130],[535,130],[535,375],[665,495],[665,705],[110,705]]},
  {name:'DUBLIN CASTLE',theme:'castle',tune:'temple',w:[[0,47],[.16,33],[.4,43],[.6,32],[.78,45]],isles:[],r:52,pts:[[115,880],[905,880],[905,140],[730,140],[730,440],[590,440],[590,140],[405,140],[405,620],[115,620]]},
  {name:'M50 AT RUSH HOUR',theme:'skyway',tune:'temple',drop:true,w:[[0,46],[.2,38],[.36,44],[.48,33],[.62,46],[.79,37],[.94,43]],isles:[],r:107,pts:[[105,870],[900,870],[900,590],[570,290],[910,100],[330,100],[95,345],[420,640],[105,640]]}]
LK.CUPS=[{name:'NORTHSIDE CUP',tracks:[0,1,2,3,4]},{name:'SOUTHSIDE CUP',tracks:[5,6,7,8,9]},{name:'THE 39A CUP',tracks:[10,13,11,14,12]},{name:"THE AH HERE CUP",tracks:[15,16,17,18,19]}]
LK.THEMES={
  park:{road:['#83868f','#7b7e87','#8c8f98'],kerb:['#f4ecd0','#3a62c4'],rough:['#6cc04a','#5fb23f','#7acb57'],deep:['#3f9438','#348530','#4ca341'],wall:['#357a3e','#317439','#f0a8c0'],line:'#f4ecd0',half:37,shoulder:21,fence:86},
  temple:{road:['#6d6886','#565270','#7f7a98'],kerb:['#fff0c8','#f08028'],rough:['#8a7a88','#7c6c7a','#948492'],deep:['#8a7a88','#7c6c7a','#948492'],wall:['#3a2a5c','#40306a','#48386e'],line:'#ffe28a',half:36,shoulder:14,fence:50},
  strand:{road:['#ecd592','#e4cb84','#f4e0a4'],kerb:['#fff8e0','#3a7ad0'],rough:['#d4ae62','#c8a056','#deba70'],deep:['#a8ac50','#989c44','#b8bc60'],wall:['#8a9444','#858e40','#d4ae62'],line:'#fff4d0',half:42,shoulder:24,fence:92},
  quays:{road:['#757a86','#6d727e','#7d828e'],kerb:['#f8f4e8','#3058b8'],rough:['#b8b2a4','#aaa496','#c4beb0'],deep:['#b8b2a4','#aaa496','#c4beb0'],wall:['#8c5a48','#74483a','#f0d890'],line:'#f4f0e0',half:38,shoulder:10,fence:49},
  poolbeg:{road:['#8c929c','#848a94','#959ba5'],kerb:['#fff8e8','#f08028'],rough:['#6e665c','#625a50','#7a7268'],deep:['#574f48','#4c453e','#645b52'],wall:['#7c746c','#746c64','#6c645c'],line:'#f0c040',half:37,shoulder:18,fence:58}}
LK.THEMES.market={...LK.THEMES.temple,road:['#99918a','#4d4344','#efe5d2'],kerb:['#fff4d8','#28559c'],deep:['#94736a','#825749','#986457'],rough:['#bfada0','#a88c81','#cfb899'],wall:['#9c6654','#925e50','#d09068']}
LK.THEMES.boards={...LK.THEMES.quays,road:['#c88a50','#724228','#ffc884'],shoulder:0,kerb:['#fff8df','#3c3042']}
LK.THEMES.dash={...LK.THEMES.temple,deep:['#23213b','#39375b','#272344'],rough:['#595474','#524c6a','#787289'],wall:['#252038','#211c34','#605389'],road:['#444863','#394064','#8392b0'],kerb:['#ffe9ae','#226fb0']}
const T=LK.THEMES
T.college={...T.park,road:['#a99581','#574744','#efe4ca'],shoulder:8}
T.green={...T.park,road:['#d9b677','#9a744e','#fff4cc'],kerb:['#fff8df','#463657']}
T.cliff={...T.park,rough:['#94ac54','#807538','#abd664'],shoulder:10}
T.tunnel={...T.dash,road:['#373950','#272942','#575c72'],kerb:['#ffd151','#151c31'],shoulder:6}
T.pier={...T.boards,road:['#a69383','#493f46','#eee8cc']}
T.castle={...T.market,road:['#83768a','#43324e','#c1bec5'],wall:['#50425e','#645979','#887589']}
T.skyway={...T.dash,road:['#534b80','#382f63','#675987'],kerb:['#70ecff','#302858'],line:'#fbfcff'}
const cache=[]
function outline(def){
  // Straights joined by true arcs, then resampled every STEP pixels.
  const p=def.pts,n=p.length,raw=[]
  for(let i=0;i<n;i++){
    const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n]
    let ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-b[0],vy=c[1]-b[1]
    const la=Math.hypot(ux,uy),lb=Math.hypot(vx,vy);ux/=la;uy/=la;vx/=lb;vy/=lb
    const turn=Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy),half=Math.tan(Math.abs(turn)/2)
    const t=Math.min(def.r*half,la*.48,lb*.48),r=t/half,side=Math.sign(turn)
    const cx=b[0]-ux*t-uy*r*side,cy=b[1]-uy*t+ux*r*side,from=Math.atan2(b[1]-uy*t-cy,b[0]-ux*t-cx)
    for(let k=0;k<=24;k++){const g=from+turn*k/24;raw.push([cx+Math.cos(g)*r,cy+Math.sin(g)*r])}
  }
  raw.push(raw[0])
  const at=[0];for(let i=1;i<raw.length;i++)at.push(at[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]))
  // The line sits a little past the middle of the opening straight.
  const len=at[at.length-1],N=Math.round(len/STEP),start=at[24]+(at[25]-at[24])*.62
  const x=new Float32Array(N),y=new Float32Array(N),a=new Float32Array(N)
  for(let i=0,k=0;i<N;i++){
    const d=(start+i*len/N)%len
    if(d<at[k])k=0
    while(at[k+1]<d)k++
    const f=(d-at[k])/(at[k+1]-at[k]||1)
    x[i]=raw[k][0]+(raw[k+1][0]-raw[k][0])*f;y[i]=raw[k][1]+(raw[k+1][1]-raw[k][1])*f
  }
  for(let i=0;i<N;i++){const b=(i+1)%N,c=(i+N-1)%N;a[i]=Math.atan2(y[b]-y[c],x[b]-x[c])}
  return {x,y,a,N,len,step:len/N}
}
function build(def,number){
  const c=outline(def),{x:cx,y:cy,a:ca,N}=c,th=LK.THEMES[def.theme],rand=rng(number*7919+77)
  // +1 when the middle of the loop is on the + side of the road.
  const inner=Math.sign(def.pts.reduce((s,p,i)=>{const b=def.pts[(i+1)%def.pts.length];return s+p[0]*b[1]-b[0]*p[1]},0))
  const bend=new Float32Array(N)
  for(let i=0;i<N;i++)bend[i]=LK.wrap(ca[(i+4)%N]-ca[(i+N-4)%N])/(8*c.step)
  // Half width at each step: smooth between the widths listed for the track.
  const hw=new Float32Array(N)
  for(let i=0;i<N;i++){
    const f=i/N,K=def.w;let q=K.length-1;for(let j=0;j<K.length;j++)if(K[j][0]<=f)q=j
    const a=K[q],b=K[(q+1)%K.length],span=(b[0]-a[0]+1)%1||1,e=(f-a[0])/span
    const v=a[1]+(b[1]-a[1])*(.5-.5*Math.cos(Math.PI*e));hw[i]=v+Math.max(0,v-36)*.22
  }
  // Distance, sideways offset and distance along for every pixel near the road.
  const dist=new Float32Array(M*M).fill(999),side=new Float32Array(M*M),along=new Float32Array(M*M),R=128,wide=new Float32Array(M*M).fill(40)
  for(let i=0;i<N;i++){
    const tx=Math.cos(ca[i]),ty=Math.sin(ca[i]),x0=Math.max(0,Math.ceil(cx[i]-R)),x1=Math.min(M-1,cx[i]+R)
    for(let y=Math.max(0,Math.ceil(cy[i]-R)),y1=Math.min(M-1,cy[i]+R);y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=x-cx[i],dy=y-cy[i],d=dx*dx+dy*dy,k=y*M+x
      if(d<R*R&&d<dist[k]*dist[k]){dist[k]=Math.sqrt(d);side[k]=dy*tx-dx*ty;along[k]=i*c.step+dx*tx+dy*ty;wide[k]=hw[i]}
    }
  }
  const inside=(x,y)=>{
    let odd=false
    for(let i=0,j=Math.floor((N-1)/3)*3;i<N;j=i,i+=3)if(cy[i]>y!==cy[j]>y&&x<(cx[j]-cx[i])*(y-cy[i])/(cy[j]-cy[i])+cx[i])odd=!odd
    return odd
  }
  // Straight stretches, longest first, for jumps.
  const runs=[]
  for(let i=20,s=-1;i<N;i++){
    const flat=Math.abs(bend[i])<.0015
    if(flat&&s<0)s=i
    if((!flat||i===N-1)&&s>=0){if(i-s>14)runs.push({from:s,to:i,len:i-s});s=-1}
  }
  const track={def,number,name:def.name,theme:def.theme,th,...c,bend,hw,isles:[],coins:[],posts:[],panels:[],vents:[],slicks:[],movers:[],jumps:[],features:[]}
  const feats=track.features,used=[]
  const free=(i,pad)=>used.every(u=>Math.min((i-u.i+N)%N,(u.i-i+N)%N)>pad+u.pad)
  const claim=(i,pad)=>used.push({i:(i+N)%N,pad})
  claim(N-14,24)
  for(const f of def.isles){const i=Math.round(f*N);claim(i,18);track.isles.push({i,len:13,w:13,mark:def.mark,x:cx[i],y:cy[i]})}
  const spot=(i,off)=>{i=(i%N+N)%N;return {x:cx[i]-Math.sin(ca[i])*off,y:cy[i]+Math.cos(ca[i])*off,i,off}}
  const seek=(want,pad,straight=true)=>{
    for(let k=0;k<N/2;k++)for(const s of [k,-k]){
      const i=(Math.round(want)+s+N*2)%N
      if(free(i,pad)&&(!straight||[-8,0,8].every(q=>Math.abs(bend[(i+q+N)%N])<.004))){claim(i,pad);return i}
    }
    return Math.round(want)%N
  }
  const market=def.theme==='market',boards=def.theme==='boards',dash=def.theme==='dash'
  const theme=def.theme,skyway=theme==='skyway',pier=theme==='pier',cliff=theme==='cliff',college=theme==='college',green=theme==='green',castle=theme==='castle',tunnel=theme==='tunnel'
  track.zones=[]
  if(number>=13){
    // Put crossings and blind-side dangers well down straights.
    const stretches=runs.map(q=>({...q,len:Math.min(q.to,N-58)-q.from})).filter(q=>q.len>=(green?18:30)).sort((a,b)=>b.len-a.len)
    for(const [j,run] of stretches.slice(0,skyway?3:4).entries()){
      const i=run.from+Math.floor(run.len*.54),side=j%2?1:-1
      claim(i,16)
      if(skyway){
        track.holes??=[]
        const hole={t:'hole',i,side,u:i*c.step,len:46}
        track.holes.push(hole);feats.push(hole)
      }else if(college||green){
        const kind=(college?['student','tourist']:['duck','swan'])[j%2]
        track.movers.push({kind,...spot(i,0),a:ca[i],phase:j*107,span:hw[i]+6})
      }else if(!tunnel){
        const kind=castle?'gate':pier?'wave':'wind'
        track.zones.push({kind,i,side,phase:j*83,a:ca[i],...spot(i,0)})
        if(!cliff)feats.push({t:'stripes',side,u:i*c.step,len:16})
      }
    }
    if(tunnel||skyway)for(let j=0;j<(tunnel?5:7);j++){
      const i=Math.floor((j+.5)*N/(tunnel?5:7))
      track.movers.push({kind:tunnel?'lorry':'car',traffic:true,...spot(i,0),start:i,a:ca[i],side:j%2?1:-1})
    }
  }
  if(boards){
    track.holes=[]
    // Only on long straights. Leave the opposite half intact, including the racing line.
    for(const [i,side,enclosed] of [[35,1,false],[162,1,false],[624,-1,true]]){
      claim(i,25)
      const hole={t:'hole',i,side,u:i*c.step,len:56,enclosed}
      track.holes.push(hole);feats.push(hole)
    }
  }
  if(market||dash){
    const hazards=market?['trolley','fruit','trolley','fruit','fruit','trolley']:['bus','stranded']
    hazards.forEach((kind,k)=>{
      const i=seek(k?N*(k/hazards.length+.04):30,dash?17:9)
      track.posts.push({...spot(i,(k%2?1:-1)*hw[i]*.37),kind,large:dash,wob:0})
    })
  }
  const byLen=[...runs].sort((a,b)=>b.len-a.len)
  for(let k=0;k<(def.jumps||0);k++){
    const run=byLen[k%byLen.length],i=seek(run.from+run.len*.30,24)
    track.jumps.push(i)
    feats.push({t:'jump',u:i*c.step,len:12},{t:'gap',u:i*c.step+17,len:30})
  }
  for(let k=0;k<2;k++){
    const i=seek(N*(.24+.5*k),9)
    for(const off of hw[i]<46?[-.62,0,.62]:[-.72,-.24,.24,.72])track.panels.push({...spot(i,off*hw[i]),on:true,back:0})
  }
  const zips=tunnel?3:def.theme==='poolbeg'||def.theme==='quays'?2:1
  for(let k=0;k<zips;k++){const i=seek(N*((green?.93:pier?.165:.42)+.45*k),8),off=number>=13&&!tunnel?0:(rand()<.5?-1:1)*hw[i]*.5;feats.push({t:'boost',u:i*c.step,len:22,off})}
  if(number<10&&def.theme!=='quays'){const i=seek(N*.62,8);feats.push({t:'jumpbar',u:i*c.step,len:10})}
  if(number<10)for(let k=0;k<2;k++){const i=seek(N*(.33+.36*k+rand()*.05),7,false),off=(rand()-.5)*hw[i];feats.push({t:def.theme==='poolbeg'?'puddle':'oil',u:i*c.step,len:18,off});if(def.theme!=='poolbeg')track.slicks.push(spot(i,off))}
  for(let k=0;k<def.bins;k++){const i=seek(N*(.15+.8*k/def.bins),8,false),off=(k%2?1:-1)*(.2+rand()*.4)*hw[i];track.posts.push({...spot(i,off),kind:def.theme==='quays'||def.theme==='temple'?'bin':def.theme==='strand'?'bucket':'bollard',wob:0})}
  if(def.theme==='poolbeg')for(let k=0;k<3;k++){const i=seek(N*(.12+.3*k),8,false);track.vents.push({...spot(i,(k-1)*14),phase:k*70});feats.push({t:'puddle',u:((i+20)%N)*c.step,len:26,off:(k-1)*-20})}
  if(def.theme==='strand')for(const f of [.2,.66])feats.push({t:'tide',u:f*N*c.step,len:300})
  // Coins come in short lines across the racing road.
  for(let k=0;k<7;k++){
    const i=seek(N*(k+.5)/7,5,false),off=(rand()-.5)*1.2*hw[i],lean=(rand()-.5)*5
    for(let q=0;q<6;q++)track.coins.push({...spot(i+q*4-10,off+(q-2.5)*lean*.5),on:true})
  }
  const mk={park:'deer',temple:'keg',strand:'crab',dash:'bike'}[def.theme]
  if(mk)for(let k=0,m=mk==='crab'?4:2;k<m;k++){const i=seek(N*(.18+.7*k/m),8,false);track.movers.push({kind:mk,...spot(i,0),a:ca[i],phase:rand()*300,span:hw[i]+(mk==='deer'?26:4)})}

  if(def.theme==='quays'||number===1){const i=seek(N*.8,10);track.movers.push({kind:'tram',...spot(i,0),a:ca[i],phase:number*90,span:hw[i]+95});feats.push({t:'rails',u:i*c.step-7,len:14})}
  // The charger: a blue lane on the outside of the road, off the quick line. Placed last so nothing else moves.
  {const i=seek(N*.1,11),off=-inner*hw[i]*.52;track.charger={i,off};feats.push({t:'charge',u:((i-11+N)%N)*c.step,len:88,off})}
  const surf=new Uint8Array(M*M),pix=new Uint8Array(M*M),pal=new Uint32Array(256)
  let next=0
  const own=h=>{pal[next]=typeof h==='string'?rgb(h):h;return next++}
  const known=new Map(),col=h=>{if(!known.has(h))known.set(h,own(h));return known.get(h)}
  const seas=skyway?['#100f2a','#13112f','#352450','#ffd48c']:boards?['#155979','#195f80','#26829d','#76c5cf']:def.theme==='quays'?['#1d5f66','#226a70','#2f7c80','#6cb0a8']:['#2c86c4','#3492d0','#49a6dc','#8ad4ec']
  const water=seas.map(own),tide=['#ecd592','#e4cb84','#f4e0a4'].map(own),zip=['#ffd23c','#ff8a1c','#fff2b0'].map(own)
  track.anim={water,tide,zip}
  const soft=k=>th[k].map((h,i)=>i?own(mix(rgb(th[k][0]),rgb(h),.28)):col(h)),fleck=(x,y)=>{const v=((x>>2)*7+(y>>1)*13+((x>>4)^(y>>3))*5)%23;return v===0?1:v===9?2:0}
  const C=k=>k==='kerb'||k==='wall'?th[k].map(col):soft(k),road=C('road'),kerb=C('kerb'),rough=C('rough'),deep=C('deep'),wall=C('wall'),line=col(th.line)
  const ink=col('#20222c'),white=col('#fcfcf4'),oil=col('#2a2438'),oil2=col('#6a5a9c'),pud=col('#5a7e9c'),pud2=col('#a8cce0'),orange=col('#f07820'),dusk=col('#30224e')
  const panelOn=['#ffe030','#1c38d0','#ffffff'].map(own),panelOff=['#8a7c58','#6c6046','#a09270'].map(own)
  const bricks=['#4c3c70','#54427a','#483a6a','#504078','#4a3a6e'].map(h=>[col(h),own(mix(rgb(h),0xff301828,.35)),own(mix(rgb(h),0xffffffff,.4))])
  const roofs=['#8a6a60','#846660','#8e6e62'].map(col),slate=col('#7c5e56')
  const planks=['#b97d47','#c88c54','#c58850','#ce945a','#a0683f','#e5ac70'].map(col)
  const warning=col('#ffcc30'),volt=col('#2468d8'),steel=col('#b0c9e2'),shine=col('#535c78')
  const city=['#100f2a','#211940','#302457','#735680','#da9a68'].map(col)
  const L=N*c.step
  for(let y=0;y<M;y++)for(let x=0;x<M;x++){
    const k=y*M+x,d=dist[k],s=side[k],u=(along[k]+L)%L,bx=x&7,by=y&7,h=wide[k],fence=h+th.fence-th.half,noise=(x*7+y*13+(x>>3)*5+(y>>3)*11)&15
    let f=S.ROAD,p
    if(d<=h){
      p=road[fleck(x,y)]
      if(def.theme==='strand')f=S.SAND
      if(def.theme==='poolbeg')f=S.WET
      if(def.theme==='temple'||market||college||castle){const o=(y>>2&1)*4;f=market||college||castle?S.COBBLE:S.WETCOBBLE;p=road[(y&3)===3||((x+o)&7)===7?1:((x+o)&7)===0||(y&3)===0?2:0]}
      if(boards){
        f=S.BOARD
        const row=u/11|0,joint=(s+180+row*37)%86
        p=u%11<1||joint<1?planks[4]:u%11<2?planks[5]:planks[(row+(joint<30&&noise<2?1:0))%4]
      }
      if(pier)p=u%15<1||(s+160+(u/15&1)*14)%28<1?road[1]:u%15<2?road[2]:road[0]
      if((skyway||tunnel)&&Math.abs(s)<1.4&&u%45<20)p=line
      if(dash){
        f=S.WET
        const rail=Math.abs(d-13)
        if(rail<3.5){f=S.RAIL;p=rail<1.6?steel:ink}
        else if((u|0)%17<2&&noise<9||d>27&&d<34&&noise<6)p=shine
      }
      if(d>h-6)p=d>h-1.6?line:kerb[(u/18|0)&1]
      else if(def.theme==='quays'&&Math.abs(s)<1.6&&(u%48)<22)p=line
      else if(def.theme==='poolbeg'&&d>h-8&&d<h-6)p=line
      else if(def.theme==='park'&&Math.abs(s)<1.6&&(u%56)<20)p=line
      const v=u>L/2?u-L:u
      if(v>=-1&&v<11&&d<h-6)p=((v>>2)+((s+80)>>2))&1?ink:white
    }else if(skyway||pier||cliff&&(d>=128?!inside(x,y):s*inner<0)||green&&((x-478)/191)**2+((y-516)/160)**2<1){
      f=S.WATER;p=water[by===3&&((x+y*17)&31)<7?2:(y>>5)&1]
      if(skyway){
        // Lit city blocks well below the motorway.
        const u=(x+(y>>2))&31,v=y&31
        p=city[u<5||v<4?(u===2&&by===2||v===2&&bx===4?4:0):u<8||v<7?noise<3?3:2:1]
      }
    }else if(boards){
      f=S.WATER;p=water[by===3&&((x+y*17)&31)<7?2:(y>>5)&1]
    }else if(d<=h+th.shoulder){
      f=S.ROUGH;p=rough[fleck(x,y)]
      if(def.theme==='quays'||def.theme==='temple')p=rough[bx===7||by===7?1:bx===0?2:0]
      if(def.theme==='quays'&&d>h+th.shoulder-3)p=white
    }else{
      const mid=def.theme==='quays'||def.theme==='strand'?inside(x,y):false
      if(def.theme==='quays'&&mid){f=S.WATER;p=water[(y&31)===9&&((x+(y>>5)*37)&63)<14?2:(y>>5)&1?1:0]}
      else if(def.theme==='strand'&&!mid&&d>h+th.shoulder+14){const w=(x+(y>>3)*3)&15;f=S.WATER;p=water[d<h+th.shoulder+17||(by===3&&w<6)?3:w>12&&by===5?2:(y>>5)&1?1:0]}
      else if(def.theme==='strand'&&!mid){f=S.TIDE;p=tide[noise===0?1:noise===7?2:0]}
      else if(d<fence){f=S.DEEP;p=deep[fleck(x,y)]}
      else{
        f=S.WALL;const g=(x>>4)+(y>>4),ex=x&15,ey=y&15
        if(def.theme==='park')p=ex===15||ey===15?wall[1]:ey===7?wall[1]:wall[0]
        else if(def.theme==='strand')p=((x>>3)+(y>>3))&1?wall[1]:wall[0]
        else if(def.theme==='temple'){const b=bricks[((x>>4)*3+(y>>4)*5)%5];p=b[0];if(d>fence+34)p=((x>>5)+(y>>5))&1?wall[0]:dusk}
        else if(def.theme==='quays'&&d>=fence+16){const rx=x&63,ry=y&63,c=((x>>6)+(y>>6)*3)%3;p=rx>60||ry>60?slate:ry>29&&ry<32?slate:roofs[c]}
        else if(def.theme==='quays')p=d<fence+5?wall[2]:ey===15||((x+(ey>7?8:0))&15)===0||ey===7?wall[1]:wall[0]
        else p=d<fence+12?((x+y)>>3&1?wall[0]:wall[1]):deep[((x>>5)+(y>>5))&1]
      }
    }
    if((x<10||y<10||x>M-11||y>M-11)&&f!==S.WATER)f=S.WALL
    if(d<=h+th.shoulder)for(const q of feats){
      let v=u-q.u;if(v>L/2)v-=L;if(v<-L/2)v+=L
      if(v<-20||v>q.len+20)continue
      const w=s-(q.off||0),on=v>=0&&v<q.len
      if(q.t==='stripes'){
        if(v>=-12&&v<12&&s*q.side>5&&d<h-6&&(v<-7||v>7))p=((s+v+90)>>2)&1?ink:warning
      }else if(q.t==='hole'){
        const lateral=s*q.side,edge=3+((v+24)>>3)%3*3,outer=q.enclosed?h-14:h+10
        if(v<0&&v>=-16&&lateral>3&&lateral<outer)p=((s+v+90)>>3)&1?ink:warning
        else if(on&&lateral>edge&&lateral<outer){f=S.WATER;p=v<3||v>q.len-3?white:water[by===3&&bx<5?3:0]}
        else if(v>=-16&&v<q.len+5&&lateral>edge-5&&lateral<outer+4)p=((s+v+90)>>3)&1?ink:warning
      }
      else if(q.t==='gap'){if(on){f=S.WATER;p=v<3||v>q.len-3?white:water[by===2&&bx>1&&bx<6?3:0]}}
      else if(d>h&&q.t!=='tide')continue
      else if(q.t==='jump'||q.t==='jumpbar'){if(on){f=S.JUMP;p=v<2||v>q.len-2?ink:((s+80)>>3)&1?orange:white}}
      else if(q.t==='rails'){if(on&&(v<2||v>q.len-2))p=ink;else if(on)p=road[1]}
      else if(q.t==='boost'){if(on&&Math.abs(w)<10){f=S.BOOST;const z=(v-Math.abs(w)*.8+40)%11;p=Math.abs(w)>8.5?ink:zip[z<4?0:z<8?1:2]}}
      else if(q.t==='charge'){if(on&&Math.abs(w)<12&&f!==S.WATER&&f!==S.WALL){f=S.CHARGE;const z=v%22,a=Math.abs(w);p=a>10?white:z>6&&z<16&&a<1.8||z>9&&z<13&&a<5?white:volt}}
      else if(q.t==='oil'){const e=(v/11)**2+(w/9)**2;if(e<1){f=S.OIL;p=e>.35&&e<.5&&v<w?oil2:oil}}
      else if(q.t==='puddle'){const e=(v/17)**2+(w/12)**2+.12*Math.sin(v)*Math.cos(w*.7);if(e<1){f=S.PUDDLE;p=e>.78||(((v|0)+(w|0)*2)%13===0)?pud2:pud}}
      else if(q.t==='tide'&&on){const edge=6+Math.sin(v*.05)*5+34*(1-Math.sin(Math.PI*v/q.len));if(-s*inner>edge){f=S.TIDE;p=tide[noise===0?1:noise===7?2:0]}}
    }
    // Islands: a kerbed lozenge in the middle of the road, so you pick a side.
    if(d<20)for(const q of track.isles){let v=u-q.i*c.step;if(v>L/2)v-=L;if(v<-L/2)v+=L;const r=1-Math.abs(v)/(q.len*c.step);if(r>0){const e=q.w*Math.min(1,r*2.2);if(d<e){f=S.WALL;p=d>e-3.5?((u>>3)&1?ink:orange):def.theme==='park'||def.theme==='strand'?deep[(bx+by*2)%7?0:1]:rough[(bx&by)===7?1:0]}}}
    surf[k]=f;pix[k]=p
  }
  const put=(x,y,p)=>{pix[Math.round(y)*M+Math.round(x)]=p}
  track.grid=[]
  for(let n=0;n<8;n++){
    const g=spot(-6-n*6,(n%2?.38:-.38)*hw[(N-6-n*6)%N]),a=ca[g.i];track.grid.push({...g,a})
    for(let q=-9;q<=9;q+=.5)for(let e=0;e<2;e++)put(g.x+Math.cos(a)*(9+e)-Math.sin(a)*q,g.y+Math.sin(a)*(9+e)+Math.cos(a)*q,white)
  }
  // Our own item panel: a parcel with a shamrock on it.
  const art=['1111111111111111','1000000000000001','1022000110000201','1020001111000001','1000001111000001','1001101111011001','1011110110111101','1011111111111101','1011111111111101','1001110110111001','1000000110000001','1000000110000001','1000001100000001','1000011100000001','1000000000000001','1111111111111111']
  track.paintPanel=q=>{const c2=q.on?panelOn:panelOff;for(let y=0;y<26;y++)for(let x=0;x<26;x++)pix[(Math.round(q.y)-13+y)*M+Math.round(q.x)-13+x]=c2[+art[y*16/26|0][x*16/26|0]];track.dirty?.push([Math.round(q.x)-15,Math.round(q.y)-15])}
  track.panels.forEach(track.paintPanel)
  // Dublin beside the road. Each one sits on its own small solid patch.
  // A landmark, a clear gap, then the next: never a crowd.
  const STUFF={college:['gpo','bellTower','sign','georgian','lamp'],green:['tree','bandstand','tree','sign','tree'],castle:['turret','lamp','sign','turret'],tunnel:['sign','lamp','lamp'],cliff:[],pier:[],skyway:[],market:['fruitstall','shop','flowers','sign','shop'],dash:['lamp','gpo','sign','lamp','georgian','busstop'],boards:[],park:['tree','sign','tree','busstop','tree'],temple:['pub','lamp','georgian','sign','lamp'],strand:['van','sign','martello','lamp'],quays:['georgian','busstop','pub','sign','georgian','van'],poolbeg:['chimney','sign','lock','chimney']}[def.theme]
  track.scenery=[];track.arches=[]
  for(let i=20,n=0;STUFF.length&&i<N-24;i+=market?14:number>=13?26:38,n++){
    let kind=STUFF[(n+number)%STUFF.length]
    if(college&&kind==='bellTower'&&n>5)kind='georgian'
    if(dash&&n>3&&kind==='gpo')kind='georgian'
    const big=!['sign','bin','bucket','bollard','busstop','deerling','lamp','tree'].includes(kind)
    for(const s of n&1?[1,-1]:[-1,1]){
      const off=s*(hw[i]+(market?22:Math.min(th.shoulder,14)+(big?20:8))),q=spot(i,off),x=q.x|0,y=q.y|0,r=big?9:5
      if(x<20||y<20||x>M-20||y>M-20)continue
      const f=surf[y*M+x],clear=Math.abs(dist[y*M+x]-Math.abs(off))<4&&dist[y*M+x]>wide[y*M+x]+(big?18:7)
      if(!clear||f===S.WATER||f===S.TIDE)continue
      for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++)if(a*a+b*b<=r*r&&dist[(y+b)*M+x+a]>wide[(y+b)*M+x+a]+4)surf[(y+b)*M+x+a]=S.WALL
      track.scenery.push({kind:green&&kind==='bandstand'&&n>4?'tree':kind,...q,a:ca[i]+(market?s*.38:0),text:castle&&n%8===4?23:college&&n%10===9?21:green&&n%10===9?22:number>=13?number-1:dash?7+(n/6|0)%3:market?7+(n/5|0)%3:n+number});break
    }
  }
  const beside=(kind,i,s,gap,text)=>{
    i=(i+N)%N
    const q=spot(i,s*(hw[i]+gap)),k=(q.y|0)*M+(q.x|0)
    if(dist[k]>wide[k]+2)track.scenery.push({kind,...q,a:ca[i],text})
  }
  for(const z of track.zones){
    if(cliff)beside('sign',z.i-24,z.side,10,z.side>0?19:20)
    if(castle)beside('turret',z.i,z.side,15)
  }
  if(green){
    for(let i=8;i<N;i+=14)beside('tree',i,-inner,22+i%37)
    for(const [x,y,kind] of [[455,455,'swan'],[487,448,'duck'],[505,459,'duck'],[530,525,'swan']])
      track.scenery.push({kind,x,y,i:0,a:1.2})
  }
  if(college)for(const i of [36,321,498])track.arches.push({...spot(i,0),a:ca[i],w:hw[i]+8})
  if(cliff||pier||skyway){
    beside('sign',18,-1,12,number-1)
    for(let i=40;i<N;i+=52){
      if(cliff){beside(i%104===40?'seal':'boat',i,-inner,25);beside('tree',i,inner,17)}
      if(pier&&i%104===40)beside('boat',i,inner,58)
    }
    if(pier)beside('beacon',Math.round(N*.33),-inner,24)
    if(skyway)for(const q of track.holes){
      beside('sign',q.i-20,q.side,10,q===track.holes[0]?24:18)
      beside('sign',q.i-5,q.side,7,q.side>0?10:11)
    }
  }
  if(dash)track.scenery.push({kind:'spire',...spot(54,-112),a:ca[54]})
  if(boards)for(const q of track.holes){
    const i=q.i-4
    track.scenery.push({kind:'sign',...spot(i,q.side*(hw[i]+5)),text:q.side>0?10:11})
  }
  // The white iron bridge crosses the long eastern straight on the Boardwalk.
  if(number<10||boards||college){const i=boards?track.holes[1].i+47:Math.round(N*.965);track.arches.push({...spot(i,0),a:ca[i],w:hw[i]+8})}
  if(def.theme==='quays'||def.theme==='park'){const i=Math.round(N*.4);for(const s of [1,-1]){const q=spot(i,s*(hw[i]+26)),k=(q.y|0)*M+(q.x|0);if(surf[k]!==S.WATER&&dist[k]>wide[k]+18){track.scenery.push({kind:'spire',...q,a:ca[i]});break}}}
  Object.assign(track,{surf,pix,pal,base:pal.slice(),colours:next})
  racingLine(track)
  return track
}
LK.loadTrack=n=>cache[n]||(cache[n]=build(LK.TRACKS[n],n))
function racingLine(t){
  const {N,x,y,a}=t,o=new Float32Array(N),{hw}=t,lim=i=>t.def.drop?12:t.theme==='boards'?15:hw[i]-(t.theme==='quays'?19:13)
  const blocks=[...t.posts,...t.vents,...t.slicks],keep=17
  const px=i=>x[i]-Math.sin(a[i])*o[i],py=i=>y[i]+Math.cos(a[i])*o[i]
  for(let pass=0;pass<900;pass++){
    const gap=pass<450?10:4
    for(let i=0;i<N;i++){
      const b=(i+gap)%N,c=(i+N-gap)%N,mx=(px(b)+px(c))/2-px(i),my=(py(b)+py(c))/2-py(i)
      o[i]=clamp(o[i]+(-Math.sin(a[i])*mx+Math.cos(a[i])*my)*.5,-lim(i),lim(i))
    }
    if(pass%10===9)for(const q of blocks)for(let k=-9;k<=9;k++){
      const i=(q.i+k+N)%N,w=(q.large?26:keep)*(1-Math.abs(k)/22)
      q.way??=q.off>0?-1:1
      if((o[i]-q.off)*q.way<w)o[i]=clamp(q.off+q.way*w,-lim(i)-3,lim(i)+3)
    }
    if(t.holes)for(const q of t.holes)for(let k=-6;k<=20;k++)o[q.i+k]=-q.side*15
    // One way round each island; the computer drivers use both.
    if(pass>120&&pass%5===4)for(const q of t.isles)for(let k=-q.len-2;k<=q.len+2;k++){
      const i=(q.i+k+N)%N;q.way??=o[q.i]<0?-1:1
      const need=13+q.w*Math.min(1,Math.max(0,(1-Math.abs(k)/(q.len+2))*2.2));if(o[i]*q.way<need)o[i]=q.way*need
    }
  }
  t.lx=new Float32Array(N);t.ly=new Float32Array(N);t.lo=o;t.lb=new Float32Array(N)
  for(let i=0;i<N;i++){t.lx[i]=px(i);t.ly[i]=py(i)}
  for(let i=0;i<N;i++){const g=6,b=(i+g)%N,c=(i+N-g)%N,h1=Math.atan2(t.ly[b]-t.ly[i],t.lx[b]-t.lx[i]),h0=Math.atan2(t.ly[i]-t.ly[c],t.lx[i]-t.lx[c]);t.lb[i]=LK.wrap(h1-h0)/(g*t.step)}
}
// Moving colours: water sparkle, boost strips and the tide washing in and out.
LK.tideIn=f=>clamp(Math.sin(f/60*LK.TAU/16)*1.6+.3,0,1)
const wet=['#5cb4dc','#7cc8e8','#c4ecf8'].map(rgb)
LK.animate=(t,f)=>{
  const {pal,base,anim}=t,q=(f>>3)%3,z=anim.zip,w=anim.water
  for(let i=0;i<3;i++)pal[z[i]]=base[z[(i+q)%3]]
  pal[w[2]]=base[w[(f>>4)&1?2:1]];pal[w[3]]=base[w[(f>>4)&1?3:2]]
  if(t.theme==='strand'){const k=LK.tideIn(f);anim.tide.forEach((e,i)=>{pal[e]=mix(base[e],wet[i],k*.95)})}
}
})()
