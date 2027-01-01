'use strict'
// The race itself: 60 fixed steps a second, no drawing and no sound. Things worth hearing go in race.ev.
;(()=>{
const {S,clamp,wrap,CLASSES,DRIVERS,LAPS,MAP:M}=LK
const G=.13, HOP=1.05, LEAP=2.5, GO=230
LK.GO=GO
Object.assign(LK.POPS,{student:'LATE AGAIN!',tourist:'SAY CHEESE!',duck:'QUACK!',swan:'HISS!',wave:'DRENCHED!',gate:'CLANG!',car:'BEEP!',lorry:'HONK!'})
// One clock for the artwork and the contact test. The opposite lane stays clear.
LK.cycle=(z,f)=>{
  const u=(f+z.phase)%240
  return z.kind==='wave'?clamp((100-Math.abs(u-120))/85,0,1):clamp(Math.min((u-78)/42,(212-u)/50),0,1)
}
const blank=()=>({gas:false,brake:false,steer:0,hop:false,held:false,item:false,up:false,down:false})
LK.blankInput=blank

LK.newRace=o=>{
  // o: track, cls, drivers [ids in grid order], humans {driverIndex:player}, solo, seed, rivals
  const track=LK.loadTrack(o.track),rand=LK.rng(o.seed||1)
  const r={track,cls:o.cls,C:CLASSES[o.cls],rand,frame:0,karts:[],ents:[],ev:[],humans:[],over:false,solo:!!o.solo,laps:o.laps||LAPS,done:0,seedSlots:0}
  for(const c of track.coins)c.on=true
  for(const q of track.panels)if(!q.on){q.on=true;q.back=0;track.paintPanel(q)}
  for(const p of track.posts)p.wob=0
  let slot=0
  o.drivers.forEach((d,n)=>{
    const g=track.grid[n],p=o.humans?.[d]
    const k={n,d,stat:DRIVERS[d].stat,player:p??-1,x:g.x,y:g.y,z:0,vz:0,a:g.a,t:g.a,v:0,s:0,kx:0,ky:0,slide:0,slideT:0,over:0,ease:0,spin:0,safe:0,fall:0,fx:0,fy:0,
      boost:0,money:0,bye:0,small:0,slow:0,skid:0,coins:5,item:null,roul:0,idx:g.i,prog:g.i-track.N,best:g.i-track.N,rank:n+1,lap:0,lapAt:0,times:[],finish:0,early:0,held:0,stall:0,bumpT:0,wrong:0,cool:400+rand()*400,inp:blank(),auto:p===undefined,lane:0,hopped:0,view:0,slip:0,surf:0,hits:0,rescues:0,power:100,wrecks:0,flat:0,calm:0,puffed:0,daze:0,door:0,doorSide:1}
    r.karts.push(k)
    if(p!==undefined)r.humans[p]=k;else k.slot=slot++
  })
  // Two named rivals lead the chain; the rest string out behind them.
  const cpu=r.karts.filter(k=>k.auto),riv=(o.rivals||[]).map(d=>cpu.find(k=>k.d===d)).filter(Boolean)
  const rest=cpu.filter(k=>!riv.includes(k));[...riv,...rest].forEach((k,i)=>{k.slot=i;k.lane=((i*5)%7-3)/3})
  return r
}
const at=(t,x,y)=>x<0||y<0||x>=M||y>=M?S.WALL:t.surf[(y|0)*M+(x|0)]
const say=(r,t,k,x)=>r.ev.push({t,k,x})
LK.surfaceAt=at

function follow(r,k){
  const t=r.track,N=t.N
  let best=1e9,bi=k.idx
  for(let q=-24;q<=24;q++){const i=(k.idx+q+N)%N,d=(t.x[i]-k.x)**2+(t.y[i]-k.y)**2;if(d<best){best=d;bi=i}}
  if(best>150*150){
    // Strayed: look everywhere, but never hand out a big shortcut.
    for(let i=0;i<N;i+=2){const d=(t.x[i]-k.x)**2+(t.y[i]-k.y)**2;if(d<best*.5){const jump=((i-k.idx+N*1.5)%N)-N/2;if(jump<N*.12){best=d;bi=i}}}
  }
  let step=bi-k.idx;if(step>N/2)step-=N;if(step<-N/2)step+=N
  k.idx=bi;k.prog+=step
  const lap=Math.floor(k.prog/N)+1
  if(k.prog>k.best){
    k.best=k.prog;k.wrong=0
    if(lap>k.lap&&!k.finish){
      const now=r.frame-GO
      if(k.lap>0){k.times.push(now-k.lapAt);k.lapAt=now}
      k.lap=lap
      if(lap>r.laps){k.finish=now;k.place=++r.done;say(r,'finish',k)}
      else if(lap>1)say(r,lap===r.laps?'last':'lap',k)
    }
  }
  const facing=Math.cos(wrap(k.t-t.a[bi]))
  if(facing<-.35&&k.v>.4&&!k.spin)k.wrong++;else if(facing>0)k.wrong=0
}
// Power: coins and the blue lane fill it, knocks and boosts empty it. Run out and you are towed.
const P=LK.POWER
const juice=(k,n)=>{k.power=Math.min(P.max,k.power+n)}
const coin=(r,k,n=1)=>{k.coins=Math.min(99,k.coins+n);juice(k,n*P.coin);say(r,'coin',k)}
function drain(r,k,n){
  if(k.player<0||k.finish||k.money||k.fall)return
  const was=k.power;k.power-=n
  if(was>25&&k.power<=25&&k.power>0)k.pop={text:'LOW POWER!',from:r.frame}
  if(k.power<=0){k.spin=0;k.view=0;k.item=null;k.roul=0;k.wrecks++;rescue(r,k,'splash');k.power=60;k.pop={text:'BANJAXED!',from:r.frame}}
}
LK.zap=(r,k)=>{
  if(k.fall||k.spin||k.roul||k.boost||k.finish||r.frame<=GO)return
  if(k.power<=P.boost){if(!k.flat){k.flat=60;k.pop={text:'NO POWER!',from:r.frame}}return}
  k.power-=P.boost;k.boost=62;say(r,'zip',k)
}
LK.hurt=(r,k,why)=>{
  if(k.spin||k.safe||k.money||k.fall||k.bye)return false
  k.pop={text:LK.POPS[why]||'OUCH!',from:r.frame};k.hold=null;k.spin=58;k.slide=0;k.slideT=0;k.boost=0;k.hits++
  const lost=Math.min(k.coins,k.player>=0?2:0);k.coins-=lost
  say(r,'spin',k,{why,lost});drain(r,k,P.hit[r.cls]);return true
}
function rescue(r,k,why){
  if(k.fall)return
  k.fall=1;k.fx=k.x;k.fy=k.y;k.slide=0;k.boost=0;k.v=0;k.kx=k.ky=0;k.rescues++
  const t=r.track,i=k.idx
  if(k.auto&&(t.theme==='quays'||t.theme==='strand')){
    const side=Math.sign((k.y-t.y[i])*Math.cos(t.a[i])-(k.x-t.x[i])*Math.sin(t.a[i]))
    k.missed={i,side}
  }
  say(r,why,k)
}
function lifted(r,k){
  const t=r.track,N=t.N
  k.fall++
  if(k.fall===2){
    let i=k.idx
    for(const j of t.jumps){const past=(i-j+N)%N;if(past<22||past>N-6)i=(j-36+N)%N}
    k.back=i
  }
  const w=clamp((k.fall-50)/80,0,1),e=w*w*(3-2*w),i=k.back??k.idx
  if(k.fall<50)k.z=-Math.min(12,k.fall*.5)
  else{k.x=k.fx+(t.lx[i]-k.fx)*e;k.y=k.fy+(t.ly[i]-k.fy)*e;k.z=8+30*Math.sin(Math.min(1,w*1.6)*Math.PI/2);k.a+=wrap(t.a[i]-k.a)*.1;k.t=k.a}
  if(k.fall>=140){
    let step=i-k.idx;if(step>N/2)step-=N;if(step<-N/2)step+=N
    k.idx=i;k.prog+=step;k.fall=0;k.z=30;k.vz=0;k.v=0;k.s=0;k.safe=90;k.spin=0
    if(k.player>=0)k.coins=Math.max(0,k.coins-2)
    say(r,'back',k)
  }
}
function wallNormal(t,x,y){
  let nx=0,ny=0
  for(let j=-6;j<=6;j+=2)for(let i=-6;i<=6;i+=2)if(at(t,x+i,y+j)===S.WALL){nx-=i;ny-=j}
  const l=Math.hypot(nx,ny);return l?[nx/l,ny/l]:null
}
function move(r,k){
  const t=r.track,vx=Math.cos(k.t)*k.v+k.kx,vy=Math.sin(k.t)*k.v+k.ky,nx=k.x+vx,ny=k.y+vy
  if(k.z<16&&at(t,nx,ny)===S.WALL){
    const n=wallNormal(t,nx,ny)||[-Math.cos(k.t),-Math.sin(k.t)],hit=-(vx*n[0]+vy*n[1])
    if(hit>0){
      const push=hit*1.35+.25
      k.kx=k.kx*.4+n[0]*push;k.ky=k.ky*.4+n[1]*push
      k.v*=clamp(1-hit*.32,.35,1)
      if(hit>.5){k.slide=0;say(r,'wall',k,hit);if(!k.scrape){k.scrape=25;drain(r,k,P.wall[r.cls]*Math.min(1.6,hit))}}
    }
    if(at(t,k.x+n[0]*1.5,k.y+n[1]*1.5)!==S.WALL){k.x+=n[0]*1.5;k.y+=n[1]*1.5}
    else for(let q=2;q<14;q++)if(at(t,k.x+n[0]*q,k.y+n[1]*q)!==S.WALL){k.x+=n[0]*q;k.y+=n[1]*q;break}
  }else{k.x=clamp(nx,2,M-3);k.y=clamp(ny,2,M-3)}
  k.kx*=.88;k.ky*=.88
}
const PULL=.55   // how hard engines pull: lower means a stop costs more
function drive(r,k){
  const t=r.track,C=r.C,I=k.inp,st=k.stat,human=k.player>=0
  for(const f of ['safe','boost','money','bye','small','slow','skid','bumpT','stall','puffed','daze','door','flat','scrape'])if(k[f]>0)k[f]--
  if(k.fall){lifted(r,k);return}
  const air=k.z>0||k.vz>0,f=at(t,k.x,k.y)
  k.surf=f
  let road=LK.SURFACES[f]||LK.SURFACES[S.ROAD]
  if(st.wet&&road.spray)road={grip:(1+road.grip)/2,drag:road.drag/2}
  if(k.spin){
    k.spin--;k.v*=.955;k.view+=.44
    if(!k.spin){k.view=0;k.safe=70;k.t=k.a}
  }else{
    // Steering eases in quickly so a tap is a nudge and a hold is a turn.
    {const q=Math.abs(I.steer)<Math.abs(k.s)||I.steer*k.s<0?.3:.13;k.s+=clamp(I.steer-k.s,-q,q)}   // eases in, straightens quickly
    const rate=(.0245+.0016*r.cls)*st.turn*clamp(k.v/(C.top*.32),0,1)*(k.small?1.1:1)
    if(I.hop&&!air&&!k.stall){k.vz=HOP;k.z=.01;k.hopped=1;say(r,'hop',k);if(k.slide&&Math.abs(I.steer)<.3)k.slide=0}
    if(k.slide){
      const into=k.s*k.slide
      k.a+=k.slide*rate*(into>0?.95+.8*into:.95+.75*into)
      k.slideT++;k.over=into>.6?k.over+1:Math.max(0,k.over-3)
      k.ease=(Math.abs(I.steer)<.2||into<-.5)&&!I.held?k.ease+1:0
      const flat=k.v<C.top*.5||f===S.DEEP
      if(k.over>st.grip&&!k.money){k.slide=0;k.over=0;k.spin=50;k.hits++;say(r,'spin',k,{why:'slide',lost:0})}
      else if(k.ease>5||flat){
        if(k.slideT>70&&!flat){k.boost=Math.max(k.boost,34);say(r,'kick',k)}
        k.slide=0;k.slideT=0;k.over=0
      }
    }else k.a+=k.s*rate*(air?1:road.steer||1)*(k.hopped&&air?1.35:1)
    k.a=wrap(k.a)
    let top=C.top*st.top*(1+.009*Math.min(10,human?k.coins:5))*(k.pace||1),acc=st.acc*PULL*(1+.08*r.cls)
    if(!air){
      if(f===S.ROUGH)top*=1-(1-C.rough)*(st.mud||1);else if(f===S.DEEP)top*=1-(1-C.deep)*(st.mud||1);else if(road.drag)top*=1-road.drag
      else if(f===S.TIDE)top*=1-.36*LK.tideIn(r.frame)
    }
    const smooth=k.boost||k.money
    if(k.small)top*=.74
    if(k.slow)top*=.5
    if(k.boost){top=Math.max(top,C.top)*1.34;acc=.13}else if(k.money){top=Math.max(top,C.top)*(human?1.24:1.1);acc=human?.12:.09}
    top*=k.slide?1-.02*Math.abs(k.s):1-.15*Math.max(0,Math.abs(k.s)-.4)/.6
    if(I.brake&&!air)k.v=Math.max(0,k.v-.055)
    else if(I.gas&&!k.stall&&!air){if(k.v<top)k.v=Math.min(top,k.v+acc*(1.12-k.v/top));else k.v-=Math.min(k.v-top,smooth?.02:.045+(k.v-top)*.04)}
    else if(!air)k.v=Math.max(0,k.v-.022-(k.v>top?.05:0))
    if(air&&k.hopped)k.t=wrap(k.t+wrap(k.a-k.t)*.10)
    if(!air){
      const hold=k.skid?.035:k.daze?.05:k.slide?.115:Math.min(.5,st.hold*(1+2.5*clamp((.9-k.v/C.top)/.25,0,1)))   // ease off and the tyres bite again
      k.t=wrap(k.t+wrap(k.a-k.t)*(k.skid||k.daze?hold:Math.max(.028,hold*road.grip*(k.slide?1:C.bite))))
      // Big angle at speed scrubs a little pace.
      k.slip=k.v>C.top*.5?wrap(k.a-k.t):0
      const loose=Math.abs(k.slip)
      if(!k.slide&&!k.money)k.v*=1-Math.min(.008,Math.max(0,loose-.14)*.035)
      if((loose>.14||k.slide)&&r.frame%9===0)say(r,'squeal',k)
    }
  }
  if(t.theme==='cliff'&&k.v>.2)for(const z of t.zones){
    const g=(k.idx-z.i+t.N)%t.N
    if(g<27||g>t.N-8){k.kx-=Math.sin(z.a)*z.side*.022;k.ky+=Math.cos(z.a)*z.side*.022}
  }
  move(r,k)
  // Up and down.
  const g=at(t,k.x,k.y)
  if(k.z>0||k.vz>0){
    k.z+=k.vz;k.vz-=G
    if(k.z<=0){
      k.z=0;k.vz=0
      if(g===S.WATER)rescue(r,k,'splash')
      else if(g===S.WALL)rescue(r,k,'stuck')
      else if(g!==S.WATER){
        if(k.hopped&&!k.spin&&Math.abs(I.steer)>.3&&k.v>C.top*.55&&g!==S.DEEP&&!k.slide){k.slide=Math.sign(I.steer);k.slideT=0;k.over=0;k.ease=0;say(r,'slide',k)}
        else if(!k.hopped)say(r,'land',k)
        if(k.stomp){say(r,'post',k);for(const q of r.karts)if(q!==k&&!q.finish&&(q.x-k.x)**2+(q.y-k.y)**2<70*70)LK.hurt(r,q,'stomp')}
      }
      k.hopped=0;k.stomp=0
    }
  }else{
    if(human&&!k.finish){if(g===S.CHARGE){if(!k.plug&&k.power<P.max)say(r,'kick',k);k.plug=8;juice(k,P.charge)}else if(k.plug>0)k.plug--}
    if(g===S.WATER)rescue(r,k,'splash')
    else if(g===S.JUMP&&k.v>.9){k.vz=LEAP;k.z=.01;k.hopped=0;say(r,'jump',k)}
    else if(g===S.BOOST){if(k.boost<30)say(r,'zip',k);k.boost=Math.max(k.boost,48)}
    else if(g===S.OIL&&!k.money&&!k.bye&&k.v>.8)LK.hurt(r,k,'oil')
    else if(g===S.PUDDLE&&!st.wet&&!k.money&&!k.bye&&k.v>1){if(!k.skid)say(r,'puddle',k);k.skid=16}
  }
  follow(r,k)
}
// A quick word in your ear: 0 when they get you, 1 when they pass you.
function heckle(r,h,by,kind){
  if(!by||h.player<0||by===h||h.finish||r.frame<(h.earful||0))return
  h.earful=r.frame+840;h.talk={d:by.d,text:DRIVERS[by.d].say[kind],from:r.frame};say(r,'heckle',h)
}
// Knocked off balance: the nose is turned and the tyres let go for a moment. Light karts get it worst.
function upset(r,k,side,force){
  if(k.money||k.safe||k.spin||k.fall||k.daze>8)return
  const e=clamp(force,.25,1.4)/k.stat.mass
  k.a=wrap(k.a+side*Math.min(.34,.17*e+.05));k.daze=Math.round(clamp(16+16*e,18,42));k.slide=0;k.slideT=0;k.v*=1-Math.min(.12,.06*e)
}
function shove(r,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
  if(d>5.5*((a.stat.size||1)+(b.stat.size||1))||d===0||Math.abs(a.z-b.z)>7||a.fall||b.fall||a.bye||b.bye)return
  const nx=dx/d,ny=dy/d,va=[Math.cos(a.t)*a.v+a.kx,Math.sin(a.t)*a.v+a.ky],vb=[Math.cos(b.t)*b.v+b.kx,Math.sin(b.t)*b.v+b.ky]
  const close=(va[0]-vb[0])*nx+(va[1]-vb[1])*ny
  for(const [p,q] of [[a,b],[b,a]])if((p.money&&!q.money)||(q.small&&!p.small&&a.z<4&&b.z<4)){LK.hurt(r,q,'rammed')}
  if(close<=0)return
  const ma=a.stat.mass*(a.small?.5:1),mb=b.stat.mass*(b.small?.5:1),j=(close*.9+.28)
  const fa=j*mb/(ma+mb)*1.25,fb=j*ma/(ma+mb)*1.25
  a.kx-=nx*fa*1.25;a.ky-=ny*fa*1.25;b.kx+=nx*fb*1.25;b.ky+=ny*fb*1.25
  if(!a.bumpT&&!b.bumpT){
    // Turned away from the side that was hit.
    upset(r,a,Math.sign(-Math.sin(a.a)*-nx+Math.cos(a.a)*-ny)||1,close*b.stat.mass);upset(r,b,Math.sign(-Math.sin(b.a)*nx+Math.cos(b.a)*ny)||1,close*a.stat.mass)
    say(r,'bump',a.player>=0?a:b)
    if(close>.7)for(const p of [a,b])if(p.player>=0&&!p.safe&&!p.money){if(p.coins>0){p.coins--;say(r,'lose',p);drain(r,p,4)}else LK.hurt(r,p,'broke')}
  }
  a.bumpT=b.bumpT=40
}
// ---- things on the road
LK.useItem=(r,k)=>{
  if(!k.item||k.fall||k.spin)return
  const it=k.item,I=k.inp;k.item=null;k.used=(k.used||0)+1
  if(it==='tea'||it==='teapot'){k.boost=92;juice(k,10);say(r,'tea',k);if(it==='teapot'){k.uses=(k.uses||3)-1;if(k.uses)k.item='teapot'}}
  if(it==='bob'){coin(r,k,5);say(r,'coin',k)}
  if(it==='spice'){k.money=430;juice(k,25);k.pop={text:'SPICY!',from:r.frame};say(r,'money',k)}
  if(it==='lep'){k.stomp=1;k.vz=3.9;k.z=.01;k.hopped=0;say(r,'lep',k)}
  if(it==='rain'){for(const q of r.karts)if(q!==k&&!q.money&&!q.bye&&!q.finish){q.small=400;q.boost=0;LK.hurt(r,q,'rain')}say(r,'rain',k)}
  if(it==='bye'){
    k.bye=360;say(r,'bye',k)
    const other=r.karts.find(q=>q!==k&&(q.item||q.hold&&LK.ITEMS[q.hold.id]))
    if(other){k.item=other.item||other.hold.id;other.item=other.hold=null;say(r,'robbed',other)}
    else{k.roul=70;k.lucky=true}
  }
  if(it==='banana'){
    if(I.up)throwIt(r,k,'banana',110);else drop(r,k,'banana')
    say(r,'chips',k)
  }
  if(it==='lemonade'){fire(r,k,'lemonade',k.a,I.down?-1:1);say(r,'keg',k)}
  if(it==='gull'){
    const prey=r.karts.filter(q=>q!==k&&!q.finish&&q.prog>k.prog).sort((a,b)=>a.prog-b.prog)[0]
    r.ents.push({kind:'gull',x:k.x,y:k.y,z:9,own:k,prey,idx:k.idx,age:0,life:560});say(r,'gull',k)
  }
}
function fire(r,k,kind,a,back=1){r.ents.push({kind,x:k.x+Math.cos(a)*13*back,y:k.y+Math.sin(a)*13*back,z:0,vx:Math.cos(a)*(r.C.top+1.9)*back,vy:Math.sin(a)*(r.C.top+1.9)*back,own:k,age:0,life:k.player>=0?420:150,bounce:6})}
function lob(r,k,kind,h){const n=34,d=Math.hypot(h.x-k.x,h.y-k.y)+h.v*n*.9,g=Math.atan2(h.y-k.y,h.x-k.x);r.ents.push({kind,x:k.x,y:k.y,z:6,vz:G*n/2,vx:Math.cos(g)*d/n,vy:Math.sin(g)*d/n,fly:true,own:k,age:0,life:500})}
function drop(r,k,kind){r.ents.push({kind,x:k.x-Math.cos(k.t)*15,y:k.y-Math.sin(k.t)*15,z:0,own:k,age:0,life:k.player>=0?2400:900})}
function throwIt(r,k,kind,far){const n=34;r.ents.push({kind,x:k.x+Math.cos(k.a)*12,y:k.y+Math.sin(k.a)*12,z:6,vz:G*n/2,vx:Math.cos(k.a)*(far/n+k.v*.6),vy:Math.sin(k.a)*(far/n+k.v*.6),fly:true,own:k,age:0,life:2400})}
const near=(e,k,d)=>(e.x-k.x)**2+(e.y-k.y)**2<d*d
function things(r){
  const t=r.track
  for(const e of r.ents){
    e.age++
    if(e.age>e.life)e.dead=true
    if(e.bounce!==undefined){
      const nx=e.x+e.vx,ny=e.y+e.vy
      if(at(t,nx,ny)===S.WALL){
        const n=wallNormal(t,nx,ny)
        if(!n||!e.bounce--)e.dead=true
        else{const d=e.vx*n[0]+e.vy*n[1];if(d<0){e.vx-=2*d*n[0];e.vy-=2*d*n[1]}}
        say(r,'tonk',null,e)
      }else{e.x=nx;e.y=ny}
      if(at(t,e.x,e.y)===S.WATER)e.dead=true
    }else if(e.kind==='gull'){
      const p=e.prey,N=t.N,sp=r.C.top+1.25
      let tx,ty
      if(p&&!p.fall&&!p.bye&&near(e,p,90)){tx=p.x;ty=p.y}
      else{
        for(let q=0;q<14;q++){const i=(e.idx+1)%N;if((t.x[i]-e.x)**2+(t.y[i]-e.y)**2<900||(t.x[i]-e.x)**2+(t.y[i]-e.y)**2<(t.x[e.idx]-e.x)**2+(t.y[e.idx]-e.y)**2)e.idx=i}
        tx=t.lx[(e.idx+5)%N];ty=t.ly[(e.idx+5)%N]
      }
      const d=Math.hypot(tx-e.x,ty-e.y)||1;e.a=Math.atan2(ty-e.y,tx-e.x);e.x+=(tx-e.x)/d*Math.min(d,sp);e.y+=(ty-e.y)/d*Math.min(d,sp)
    }else if(e.fly){
      e.x+=e.vx;e.y+=e.vy;e.z+=e.vz;e.vz-=G
      if(e.z<=0){e.z=0;e.fly=false;if(at(t,e.x,e.y)===S.WALL||at(t,e.x,e.y)===S.WATER)e.dead=true}
    }
    if(e.dead||e.fly&&e.z>8)continue
    for(const k of r.karts){
      if(k===e.own&&e.age<(e.kind==='gull'?9999:40)||k.fall||k.bye||k.z>9||!near(e,k,e.kind==='gull'?9:11))continue
      if(e.own.player<0&&k.player<0)continue
      if(k.money){e.dead=true;say(r,'tonk',null,e);break}
      if(e.kind==='grease'){if(!k.slow){k.slow=45;k.skid=80;say(r,'puddle',k);heckle(r,k,e.own,0)}continue}
      if(e.kind==='dip'){if(!k.skid){k.skid=75;k.slow=18;k.pop={text:'FREEZING!',from:r.frame};say(r,'puddle',k);heckle(r,k,e.own,0)}continue}
      if(LK.hurt(r,k,e.kind)){e.dead=true;if(e.kind==='gull'&&e.own.player>=0)coin(r,e.own,3);heckle(r,k,e.own,0);break}
    }
  }
  // An open taxi door blocks the lane on one side of him.
  for(const q of r.karts)if(q.door&&!q.spin&&!q.fall)for(const k of r.humans){
    const dx=k.x-q.x,dy=k.y-q.y,f=dx*Math.cos(q.a)+dy*Math.sin(q.a),s=(-dx*Math.sin(q.a)+dy*Math.cos(q.a))*q.doorSide
    if(k===q||k.fall||k.bye||k.z>9||s<6||s>23||Math.abs(f)>8)continue
    if(k.money){q.door=0;say(r,'tonk',null,q)}else if(LK.hurt(r,k,'door')){q.door=0;heckle(r,k,q,0)}
  }
  // A keg clears chips off the road.
  for(const e of r.ents)if(e.bounce!==undefined&&!e.dead)for(const q of r.ents)if(q!==e&&!q.dead&&q.kind!=='gull'&&near(e,q,9)){q.dead=true;if(q.bounce!==undefined)e.dead=true}
  r.ents=r.ents.filter(e=>!e.dead)
  for(const c of t.coins)if(c.on)for(const k of r.humans)if(!k.fall&&!k.finish&&k.z<9&&near(c,k,11)){c.on=false;coin(r,k)}
  for(const q of t.panels){
    if(!q.on){if(--q.back<=0){q.on=true;t.paintPanel(q)}continue}
    for(const k of r.humans)if(!r.solo&&!k.item&&!k.roul&&!k.fall&&k.z<2&&Math.abs(q.x-k.x)<15&&Math.abs(q.y-k.y)<15){q.on=false;q.back=540;t.paintPanel(q);k.roul=110;k.lucky=false;say(r,'panel',k);break}
  }
  for(const k of r.humans)if(k.roul&&!--k.roul){k.item=LK.pickItem(r,k);say(r,'got',k)}
  for(const p of t.posts){
    if(p.wob>0)p.wob--
    for(const k of r.karts)if(!k.fall&&!k.bye&&k.z<(p.large?16:9)&&near(p,k,p.large?17:10)){
      if(p.kind==='fruit'){LK.hurt(r,k,'fruit');continue}
      const dx=k.x-p.x,dy=k.y-p.y,d=Math.hypot(dx,dy)||1,hit=Math.max(.6,k.v)
      if(!p.wob){k.kx+=dx/d*hit*.95;k.ky+=dy/d*hit*.95;if(!k.money)k.v*=.55;k.slide=0;p.wob=26;say(r,'post',k);drain(r,k,P.wall[r.cls]);upset(r,k,Math.sign(-Math.sin(k.a)*dx+Math.cos(k.a)*dy)||1,hit*.4)}
      k.x=p.x+dx/d*(p.large?17.2:10.2);k.y=p.y+dy/d*(p.large?17.2:10.2)
    }
  }
  for(const m of t.movers){
    const f=r.frame+m.phase,ox=-Math.sin(m.a),oy=Math.cos(m.a)
    if(m.traffic){
      const car=m.kind==='car',u=(m.start+Math.max(0,r.frame-GO)*(car?.28:.21))%t.N,b=m.i=Math.floor(u),j=(b+1)%t.N
      m.a=t.a[b];m.off=t.hw[b]*m.side*(car?.63:.53)
      for(const q of t.holes||[]){
        const d=Math.min((u-q.i+t.N)%t.N,(q.i-u+t.N)%t.N)
        m.off+=(-q.side*24-m.off)*clamp((55-d)/35,0,1)
      }
      m.x=t.x[b]+(t.x[j]-t.x[b])*(u-b)-Math.sin(m.a)*m.off
      m.y=t.y[b]+(t.y[j]-t.y[b])*(u-b)+Math.cos(m.a)*m.off;m.z=0
      if(r.frame>GO)for(const k of r.karts)if(k.z<12&&near(m,k,car?11:15))LK.hurt(r,k,m.kind)
      continue
    }
    if(m.kind==='bike'){const u=f%330;m.dir=u<165?1:-1;m.off=m.dir*(clamp((u%165-30)/90,0,1)*2-1)*m.span;m.z=0}
    else if(m.kind==='deer'){const c=(f/300)%2,w=clamp((c%1)*1.9-.2,0,1);m.off=(c<1?w*2-1:1-w*2)*m.span;m.run=w>0&&w<1;m.dir=c<1?1:-1;m.z=m.run?Math.abs(Math.sin(f*.13))*4:0}
    else if(m.kind==='keg'){m.off=Math.sin(f*.017)*m.span*.85;m.dir=Math.cos(f*.017)>0?1:-1;m.z=0;m.run=true}
    else{m.off=Math.sin(f*.011)*m.span*.8;m.dir=Math.cos(f*.011)>0?1:-1;m.z=0;m.run=true}
    if(m.kind==='tram'){
      // Every nine seconds or so, right across the road, bell first.
      const c=(f%560)/560,w=clamp((c-.35)*2.2,0,1);m.off=(w*2-1)*m.span;m.run=w>0&&w<1;m.warn=c>.2&&w<1;m.dir=1;m.z=0
      if((f%560)===112)say(r,'bell',null)
    }
    const b=m.i;m.x=t.x[b]+ox*m.off;m.y=t.y[b]+oy*m.off
    if(m.kind==='tram'){if(m.run)for(const k of r.karts){const dx=k.x-m.x,dy=k.y-m.y;if(!k.fall&&!k.bye&&k.z<16&&Math.abs(dx*ox+dy*oy)<33&&Math.abs(dx*oy-dy*ox)<14&&LK.hurt(r,k,'tram')){const s=Math.sign(dx*oy-dy*ox)||1;k.kx+=oy*s*1.6;k.ky-=ox*s*1.6;k.v*=.4}}continue}
    for(const k of r.karts)if(!k.fall&&!k.bye&&k.z<9&&near(m,k,10)){if(k.money)continue;if(LK.hurt(r,k,m.kind)){k.kx-=Math.cos(k.t)*.8;k.ky-=Math.sin(k.t)*.8}}
  }
  for(const z of t.zones)if(z.kind!=='wind'){
    const w=LK.cycle(z,r.frame),gate=z.kind==='gate'
    for(const k of r.karts){
      const dx=k.x-z.x,dy=k.y-z.y,c=Math.cos(z.a),s=Math.sin(z.a),side=z.side*(dy*c-dx*s)
      if(Math.abs(dx*c+dy*s)<10&&side>4&&side<t.hw[z.i]+4&&
        (gate?w>.65:w>.1&&side>t.hw[z.i]*(1-w)&&k.z<5))LK.hurt(r,k,z.kind)
    }
  }
  for(const v of t.vents){
    const f=(r.frame+v.phase)%230;v.on=f<75;v.warn=f>195
    if(v.on)for(const k of r.karts)if(!k.fall&&!k.bye&&k.z<3&&!k.puffed&&near(v,k,12)){k.puffed=100;k.vz=2.5;k.z=.01;k.hopped=0;k.slide=0;if(!k.money)k.v*=.62;say(r,'steam',k)}
  }
}
LK.pickItem=(r,k)=>{
  const b=k.lucky?2:k.rank===1?0:k.rank<=4?1:2,w=LK.ITEM_IDS.map(id=>LK.ODDS[id][b]*(k.lucky&&id==='bye'?0:1)*(r.solo&&id!=='tea'?0:1))
  let q=r.rand()*w.reduce((a,c)=>a+c,0)
  for(let i=0;i<w.length;i++)if((q-=w[i])<0)return LK.ITEM_IDS[i]
  return 'tea'
}
// ---- the computer's hands. Also drives your kart after the flag, and the test runs.
LK.AI={trig:.94,minE:.05,hold:.52,lift:1.85,look:29.5,lookv:17.3,far:17.5,farv:19,mix:.65}
LK.think=(r,k,o={})=>{
  const Q=LK.AI
  const t=r.track,N=t.N,I=blank(),slides=o.slides??true,slop=o.slop||0
  k.inp=I;I.gas=true
  if(k.fall)return I
  const ahead=Math.round((Q.look+k.v*Q.lookv)/t.step),i=(k.idx+ahead)%N,a=t.a[i]
  let off=t.lo[i]+(k.finish?0:k.lane*.75*(t.hw[i]-14)*(1-Math.min(.8,Math.abs(t.lb[i])*45)))
  for(const j of t.jumps)if((i-j+N)%N<26||(j-i+N)%N<12)off*=.35
  if(slop)off+=Math.sin(r.frame*.013+k.n)*slop+Math.sin(r.frame*.041)*slop*.5
  const wid=t.hw[i]
  // Step around whatever is in the way, though not perfectly.
  const dodge=(q,w)=>{
    const dx=q.x-k.x,dy=q.y-k.y,f=dx*Math.cos(k.t)+dy*Math.sin(k.t),s=-dx*Math.sin(k.t)+dy*Math.cos(k.t)
    if(f>4&&f<78&&Math.abs(s)<w)off=clamp(off-(s>=0?1:-1)*(w+9-Math.abs(s)),-wid+6,wid-6)
  }
  if(!o.blind){
    for(const m of t.movers)if(m.kind!=='tram')dodge(m,15);else{const g=(m.i-k.idx+N)%N;if(m.warn&&Math.abs(m.off||0)<t.hw[m.i]+45&&g>5&&g<19&&!k.money){I.gas=false;I.brake=k.v>.35}}
    for(const p of t.posts)dodge(p,13)
    for(const p of t.slicks)dodge(p,12)
    if(k.player>=0||(k.n+r.cls)%2)for(const e of r.ents)if(e.own!==k)dodge(e,12)
    for(const q of r.karts)if(q!==k&&q.v<k.v-.3)dodge(q,11)
  }
  off=clamp(off,-wid+(t.theme==='quays'?14:6),wid-(t.theme==='quays'?14:6))
  if(t.def.drop){
    off=clamp(off*.45,-13,13)
    for(const q of t.holes||[]){
      const g=(i-q.i+N)%N
      if(g<19||g>N-20)off=-q.side*17+k.lane*4
    }
    for(const z of t.zones)if(z.kind!=='wind'){
      const g=(i-z.i+N)%N
      if(g<8||g>N-17)off=-z.side*12+k.lane*4
    }
  }
  if(t.theme==='boards'){
    off=clamp(off*.5,-16,16)
    for(const q of t.holes){
      const g=(i-q.i+N)%N
      if(g<16||g>N-20)off=-q.side*19+k.lane*6
    }
  }
  // On the next approach give the edge that caught us a wider berth.
  if(k.missed&&Math.abs(i-k.missed.i)<38)off=off*.15-k.missed.side*10
  // Pick a side of an island and stick to it.
  for(const q of t.isles){
    let g=i-q.i;if(g>N/2)g-=N;if(g<-N/2)g+=N
    if(Math.abs(g)<q.len+9){const now=(k.idx-q.i+N)%N,by=now<q.len+4||now>N-q.len-4,s=-(k.x-t.x[k.idx])*Math.sin(t.a[k.idx])+(k.y-t.y[k.idx])*Math.cos(t.a[k.idx]),way=by?Math.sign(s)||1:k.auto&&(k.n+k.lap)%2?-q.way:q.way;if(off*way<q.w+11)off=way*(q.w+(wid-q.w)*.45)}
  }
  const tx=t.x[i]-Math.sin(a)*off,ty=t.y[i]+Math.cos(a)*off
  const want=Math.atan2(ty-k.y,tx-k.x),lag=wrap(k.a-k.t),e=wrap(want-(k.t+lag*(k.slide?Q.mix:1)))
  let bend=0
  const reach=Math.round((Q.far+k.v*Q.farv)/t.step);for(let q=2;q<reach;q++){const b=t.lb[(k.idx+q)%N];if(Math.abs(b)>Math.abs(bend))bend=b}
  const rate=(.0245+.0016*r.cls)*k.stat.turn,need=k.v*Math.abs(bend)
  I.steer=o.digital?(e>.05?1:e<-.05?-1:0):clamp(e*5,-1,1)
  if(k.slide){
    I.held=need>rate*Q.hold&&Math.sign(bend)===k.slide
    if(k.over>k.stat.grip*.72)I.steer=0
    if(!I.held&&Math.abs(e)<.2)I.steer=0
  }else if(slides&&!t.jumps.some(j=>(j-k.idx+N)%N<24||(k.idx-j+N)%N<10)&&!k.z&&k.v>r.C.top*.7&&need>rate*Q.trig&&Math.abs(e)>Q.minE&&Math.sign(e)===Math.sign(bend)){I.hop=true;I.held=true;I.steer=Math.sign(e)}
  const surf=k.surf
  if(need>rate*(slides?Q.lift:1.1)&&k.v>r.C.top*.62&&!k.boost)I.gas=false
  if(Math.abs(e)>1.1&&k.v>1.1){I.gas=false;I.brake=true}
  // Brake earlier at the two pier hairpins and on the exposed motorway.
  const sweeping=t.theme==='cliff'||t.theme==='pier'&&(i<270||i>435&&i<630)
  if((t.theme==='boards'||t.def.drop)&&Math.abs(bend)>(sweeping?.011:.008)&&k.v>1.8&&!k.slide){I.gas=false;I.brake=k.v>2.25}
  // Hop a gap at full pelt.
  for(const j of t.jumps)if((j-k.idx+N)%N<30)I.gas=true
  if(surf===S.WALL)I.gas=true
  if(o.items&&!k.roul&&r.frame%50===0&&(k.item||k.power>58&&Math.abs(bend)<.003))I.item=true
  return I
}
function cpuMind(r,k){
  LK.think(r,k)
  const lead=r.humans.filter(h=>!h.finish).sort((a,b)=>b.prog-a.prog)[0]
  const base=r.C.cpu*(1-.014*k.slot)
  let p=base
  if(lead){
    const gap=k.prog-lead.prog
    if(gap>45)p*=1-Math.min(.11,(gap-45)*.0007)
    // No catching up by magic: a lead is only lost by mistakes and items.
    // And nobody chasing you out-drags you on engine alone, however fast their kart is.
    // The two named rivals close in on a leader, then lose the extra pace once they reach the bumper:
    // they can sit behind you all day, but to get past they need your mistake. Everyone else just drives.
    if(gap<-14)p=k.slot<2?lead.stat.top*(1+.009*Math.min(10,lead.coins))/1.045*(gap<-28-k.slot*16?P.chase[r.cls]:.985)/k.stat.top:Math.min(p,lead.stat.top*.965/k.stat.top)
  }
  k.pace=p*(lead?Math.min(r.cls?2:1,LK.HEAT[r.track.number]??1):1)*(1-Math.min(.16,.05*k.rescues))   // once they have fallen in, they mind themselves
  // One signature move each, on a timer, and only when there is somebody to annoy.
  // They show you what they are holding for about a second before they use it.
  if(k.hold&&(k.spin||k.fall||k.finish))k.hold=null
  if(k.hold){if(--k.hold.t>0)return;const {id,h}=k.hold;k.hold=null;act(r,k,id,h);return}
  if(--k.cool<0&&!k.spin&&!k.fall&&!k.finish&&k.lap>0){
    k.cool=20
    const id=k.next||(k.next=r.rand()<.5?DRIVERS[k.d].move:['banana','lemonade','banana','tea','spice'][r.rand()*5|0])
    const gap=h=>k.prog-h.prog,want=TRAIL.has(id)?h=>gap(h)>4&&gap(h)<45:id==='door'?h=>gap(h)>0&&gap(h)<20:THROW.has(id)?h=>gap(h)<-7&&gap(h)>-34:h=>Math.abs(gap(h)+20)<50
    const h=r.humans.find(h=>!h.finish&&!h.fall&&!h.bye&&!h.spin&&r.frame>h.calm&&want(h))
    if(h&&(id!=='dash'&&id!=='tea'||Math.abs(r.track.lb[k.idx])<.004)){k.hold={id,h,t:62};h.calm=r.frame+P.calm[r.cls];   // one at a time, lads
      k.next=null;k.cool=(840+r.rand()*600)*r.C.rest}
  }
}
const TRAIL=new Set(['banana','bone','cone','bale','grease','dip']),THROW=new Set(['lemonade','sliotar','teacup','handbag','delivery'])
function act(r,k,id,h){
  if(TRAIL.has(id)){drop(r,k,id);say(r,'drop',k)}
  else if(id==='lemonade'||id==='sliotar'){const n=Math.hypot(h.x-k.x,h.y-k.y)/(r.C.top+1.9);fire(r,k,id,Math.atan2(h.y+Math.sin(h.t)*h.v*n*.6-k.y,h.x+Math.cos(h.t)*h.v*n*.6-k.x));say(r,'keg',k)}
  else if(THROW.has(id)){lob(r,k,id,h);say(r,'spoon',k)}
  else if(id==='door'){k.door=130;k.doorSide=Math.sign(-(h.x-k.x)*Math.sin(k.a)+(h.y-k.y)*Math.cos(k.a))||1;k.pop={text:'MIND THE DOOR!',from:r.frame};say(r,'drop',k)}
  else if(id==='spice'||id==='flash'){k.money=id==='spice'?200:130;k.pop={text:id==='spice'?'SPICY!':'SELFIE!',from:r.frame};say(r,'mist',k)}
  else{k.boost=46;k.pop={text:id==='tea'?'SLURP!':'ZOOM!',from:r.frame};say(r,'dash',k)}
}
LK.step=r=>{
  r.frame++
  const f=r.frame
  if(f===70||f===120||f===170)say(r,'light',null)
  if(f===GO)say(r,'go',null)
  if(f<=GO){
    for(const k of r.karts)if(k.player>=0){
      if(k.inp.gas)k.held++;else k.held=0
      if(f===GO){if(k.held>=10&&k.held<=38){k.boost=62;say(r,'rocket',k)}else if(k.held>95){k.stall=25;say(r,'wheelspin',k)}}
    }
    things(r)
    if(f<GO)return
  }
  for(const k of r.karts){
    if(k.auto)cpuMind(r,k)
    else if(k.finish){LK.think(r,k);k.pace=.8}
    else if(k.inp.item){if(k.roul>1&&k.roul<80)k.roul=1;else if(k.item)LK.useItem(r,k);else LK.zap(r,k)}
    drive(r,k)
    k.inp.hop=k.inp.item=false
  }
  for(let i=0;i<r.karts.length;i++)for(let j=i+1;j<r.karts.length;j++)shove(r,r.karts[i],r.karts[j])
  things(r)
  const order=[...r.karts].sort((a,b)=>(a.finish?a.place:99)-(b.finish?b.place:99)||b.prog-a.prog)
  order.forEach((k,i)=>{k.was=k.rank;k.rank=i+1})
  if(f>GO+240)for(const h of r.humans)if(!h.finish&&h.rank<h.was)say(r,'overtake',h)
  if(f>GO+240)for(const h of r.humans)for(const q of r.karts)if(q!==h&&q.was>h.was&&q.rank<h.rank&&Math.abs(q.prog-h.prog)<8)heckle(r,h,q,1)
  if(!r.over&&r.humans.length&&r.humans.every(k=>k.finish)){
    r.over=f
    // Everybody still out there is given the time they were heading for.
    order.forEach((k,i)=>{if(!k.finish){const left=r.laps*r.track.N-k.prog;k.guess=f-GO+Math.round(left*r.track.step/(r.C.top*.97))+i*7}})
    let last=0;order.forEach(k=>{const v=Math.max(k.finish||k.guess,last+4);last=v;k.shown=k.finish||v})
    r.result=order
  }
}
})()
