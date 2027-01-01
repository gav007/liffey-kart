'use strict'
// Screens, controls and championship rules.
;(()=>{
const {W,H,text,rect,panel,sprite,COL,clamp,DRIVERS,CLASSES,TRACKS,CUPS,POINTS}=LK,{INK,CREAM,AMBER,NAVY,BLUE,GREY,ORANGE}=COL
const cv=document.getElementById('game'),ctx=cv.getContext('2d'),img=ctx.createImageData(LK.PW,LK.PH),buf=new Uint32Array(img.data.buffer),snd=LK.sound
const save={get:(k,d)=>{try{return JSON.parse(localStorage.getItem('liffey8.'+k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem('liffey8.'+k,JSON.stringify(v))}catch{}}}
snd.clip=!LK.SHARE&&save.get('clip',true);if(save.get('muted',false))snd.mute()
const fit=()=>{const k=Math.max(1,Math.floor(Math.min(innerWidth/W,innerHeight/H)*2)/2);cv.style.width=W*k+'px';cv.style.height=H*k+'px'};addEventListener('resize',fit);fit()

// ---- hands
const down=new Set(),hit=new Set()
const K=[{l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',d:'ArrowDown',gas:'KeyX',brake:'KeyS',item:'KeyZ',h1:'KeyQ',h2:'KeyE'},{l:'KeyJ',r:'KeyL',u:'KeyI',d:'KeyK',gas:'KeyN',brake:'KeyB',item:'KeyV',h1:'KeyG',h2:'KeyH'}]
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(/^(Arrow|Space|Enter)/.test(e.code))e.preventDefault()
  if(e.code.startsWith('Arrow')||e.code==='KeyX'||e.code==='Enter')phone.keyboard()
  snd.start()
  if(!e.repeat){hit.add(e.code);if(e.code==='KeyM'){snd.mute();save.set('muted',snd.muted)}}
  down.add(e.code)
})
addEventListener('keyup',e=>down.delete(e.code));addEventListener('pointerdown',()=>snd.start())
addEventListener('touchend',()=>snd.start(),{passive:true})
const padWas=[{},{}],pads=[null,null]
function readPads(){
  const all=[...(navigator.getGamepads?.()||[])].filter(Boolean)
  const give=G.players===2?all.length>1?[all[0],all[1]]:[null,all[0]]:[all[0],null]
  for(let p=0;p<2;p++){
    const g=give[p];if(!g){pads[p]=null;continue}
    const b=i=>!!g.buttons[i]?.pressed,x=g.axes[0]||0,y=g.axes[1]||0
    const n={l:b(14)||x<-.4,r:b(15)||x>.4,u:b(12)||y<-.5,d:b(13)||y>.5,gas:b(0),brake:b(1)||b(2),item:b(3),hop:b(4)||b(5)||b(6)||b(7),start:b(9)},h={}
    for(const k in n)h[k]=n[k]&&!padWas[p][k]
    padWas[p]=n;pads[p]={...n,hit:h}
  }
}
const any=(...c)=>c.some(k=>hit.has(k)),ph=k=>pads.some(p=>p?.hit[k])
const nav=()=>({x:(any('ArrowRight')||ph('r')?1:0)-(any('ArrowLeft')||ph('l')?1:0),y:(any('ArrowDown')||ph('d')?1:0)-(any('ArrowUp')||ph('u')?1:0),ok:any('Enter','KeyX','Space')||ph('gas')||ph('start'),no:any('Escape','Backspace','KeyS')||ph('brake')})
function hands(k,p){
  const q=K[p],g=pads[p],I=k.inp,on=c=>down.has(c)
  I.steer=(on(q.r)||g?.r?1:0)-(on(q.l)||g?.l?1:0);I.gas=on(q.gas)||!!g?.gas;I.brake=on(q.brake)||!!g?.brake;I.up=on(q.u)||!!g?.u;I.down=on(q.d)||!!g?.d
  // Down is the easy one: hop and slide without leaving the arrows.
  I.held=on(q.h1)||on(q.h2)||on(q.d)||!!g?.hop
  if(hit.has(q.h1)||hit.has(q.h2)||hit.has(q.d)||g?.hit.hop)I.hop=true
  if(hit.has(q.item)||g?.hit.item)I.item=true
  if(!p&&phone.active)phone.drive(I)
}

// ---- the game
const G=LK.game={at:'title',f:0,players:1,mode:'gp',cls:0,cup:0,leg:0,sel:0,pick:[0,1],set:[false,false],lives:3,points:Array(12).fill(0),order:null,auto:false,race:null,paused:false,track:0}
const quiet=()=>{snd.hush();for(const p of [0,1])snd.engine(p,0,false)}
function pause(){
  down.clear();hit.clear()
  if(G.at==='race'){
    G.paused=true;G.sel=0;quiet()
    for(const k of G.race.humans)k.inp=LK.blankInput()
  }
  phone.clear()
}
const phone=LK.phone=LK.makePhone(G,save,hit,pause,fit)
for(const event of ['blur','pagehide'])addEventListener(event,pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
const go=(at,sel=0)=>{G.at=at;G.sel=sel;G.f=0;quiet();if(!['race','results','standings'].includes(at)){snd.play(at==='podium'?'podium':'title');snd.fast=1}}
// Two-player still works underneath (LK.play with players:2) but is off the menu.
const MENU=[['RACE A CUP',()=>{G.players=1;G.mode='gp';go('class')}],['TIME TRIAL',()=>{G.players=1;G.mode='time';G.cls=1;go('track')}],['HOW TO PLAY',()=>{G.after='menu';go('controls')}],['OPTIONS',()=>go('options')]]
const fresh=()=>{G.leg=0;G.lives=3;G.points=Array(12).fill(0);G.order=null}
function startRace(){
  const track=G.mode==='gp'?CUPS[G.cup].tracks[G.leg]:G.track,hum=G.pick.slice(0,G.players)
  const grid=G.mode!=='gp'?[...hum]:G.order&&[...G.order.filter(d=>!hum.includes(d)),...hum]||[...DRIVERS.keys()].filter(d=>!hum.includes(d)).sort((a,b)=>(a*7+Date.now()%97)%12-(b*7+Date.now()%97)%12).slice(0,8-hum.length).concat([...hum].reverse())
  const rivals=grid.filter(d=>!hum.includes(d)).sort((a,b)=>G.points[b]-G.points[a]).slice(0,2)
  G.race=LK.newRace({track,cls:G.cls,drivers:grid,humans:Object.fromEntries(hum.map((d,p)=>[d,p])),solo:G.mode==='time',seed:Date.now()%1e9,rivals})
  if(G.mode==='time'){G.race.humans[0].item='tea';G.ghost=save.get('ghost.'+track,null);G.rec=[]}
  G.track=track;G.paused=false;G.wait=0;LK.prepare(grid,hum);LK.ready(G.race.track);go('race');snd.fast=1;snd.play(TRACKS[track].tune||TRACKS[track].theme,track)
}
const ready=()=>{if(save.get('seen',false))startRace();else{save.set('seen',true);G.after='go';go('controls')}}
function endRace(){
  const r=G.race
  if(G.mode==='time'){
    const k=r.humans[0],b=save.get('best.'+G.track,null);G.newBest=!b||k.finish<b.time
    if(G.newBest){save.set('best.'+G.track,{time:k.finish,lap:Math.min(...k.times),d:k.d});save.set('ghost.'+G.track,{d:k.d,p:G.rec})}
  }
  if(G.mode==='gp'){
    G.through=r.humans.some(k=>k.rank<=4)
    if(G.through){r.result.forEach((k,i)=>G.points[k.d]+=POINTS[i]);G.order=r.result.map(k=>k.d)}else G.lives--
  }
  go('results')
}
LK.play=o=>{fresh();Object.assign(G,o);startRace()}
const pickers=()=>{G.set=[false,false];if(G.pick[0]===G.pick[1])G.pick[1]=(G.pick[0]+1)%12;go('driver')}
function choose(p,x,y){
  if(!x&&!y||G.set[p])return
  let d=G.pick[p]
  const side=(d,x)=>(d/6|0)*6+(d+x+6)%6
  if(y)d=(d+6)%12
  if(x)d=side(d,x)
  if(G.players===2&&d===G.pick[1-p])d=side(d,x||1)
  G.pick[p]=d;snd.fx('move')
}
function tick(){
  readPads();G.f++
  const n=nav(),ch=(v,m)=>{if(v){G.sel=(G.sel+v+m)%m;snd.fx('move')}},yes=()=>snd.fx('pick')
  switch(G.at){
  case 'title':if(n.ok&&G.f>10){yes();go('menu')}break
  case 'menu':ch(n.y,MENU.length);if(n.ok){yes();MENU[G.sel][1]()}else if(n.no)go('title');break
  case 'options':ch(n.y,3)
    if(n.ok||n.x){yes();if(G.sel===0){if(LK.SHARE)break;snd.clip=!snd.clip;save.set('clip',snd.clip);if(!snd.clip)snd.hush()}else if(G.sel===1){snd.mute();save.set('muted',snd.muted)}else go('menu',3)}
    else if(n.no)go('menu',3)
    break
  case 'controls':if((n.ok||n.no)&&G.f>10){yes();if(G.sel<2){G.sel++;G.f=0}else if(G.after==='go')startRace();else go('menu',2)}break
  case 'class':ch(n.y,CLASSES.length);if(n.ok){yes();G.cls=G.sel;go(G.mode==='gp'?'cup':'track')}else if(n.no)go('menu');break
  case 'cup':ch(n.y||n.x,CUPS.length);if(n.ok){yes();G.cup=G.sel;fresh();pickers()}else if(n.no)go('class');break
  case 'track':ch(n.y,TRACKS.length);if(n.x)ch(10,TRACKS.length);if(n.ok){yes();G.track=G.sel;pickers()}else if(n.no)go(G.mode==='time'?'menu':'class');break
  case 'driver':{
    const a=pads[0]?.hit||{},b=pads[1]?.hit||{},q=K[1],two=G.players===2
    choose(0,(any('ArrowRight')||a.r?1:0)-(any('ArrowLeft')||a.l?1:0),any('ArrowUp','ArrowDown')||a.u||a.d)
    if(any('Enter','KeyX','Space')||a.gas){G.set[0]=true;yes()}
    if(two){choose(1,(any(q.r)||b.r?1:0)-(any(q.l)||b.l?1:0),any(q.u,q.d)||b.u||b.d);if(any(q.gas)||b.gas){G.set[1]=true;yes()}}
    if(G.set[0]&&(!two||G.set[1]))ready();else if(n.no)go(G.mode==='gp'?'cup':'track')
    break}
  case 'race':raceTick(n);break
  case 'results':if(n.ok&&G.f>30){yes();if(G.mode!=='gp')go('again');else if(G.through)go('standings');else if(G.lives>0)startRace();else go('over')}break
  case 'again':ch(n.y,3);if(n.ok){yes();[startRace,()=>go('track',G.track),()=>go('menu')][G.sel]()}break
  case 'standings':if(n.ok&&G.f>30){yes();if(++G.leg<5)startRace();else go('podium')}break
  default:if(n.ok&&G.f>60){yes();go('menu')}
  }
  hit.clear()
}
function raceTick(n){
  const r=G.race
  if(G.paused){
    if(n.y){G.sel=(G.sel+n.y+3)%3;snd.fx('move')}
    if(n.ok){G.paused=false;if(G.sel===2)go('menu');else if(G.sel===1){if(G.mode==='gp'&&--G.lives<=0)go('over');else startRace()}}
    return
  }
  if(any('Enter','Escape')||ph('start')){pause();return}
  r.humans.forEach((k,p)=>{if(!k.finish){if(G.auto)LK.think(r,k,{digital:true,items:true});else hands(k,p)}})
  LK.step(r);LK.animate(r.track,r.frame);LK.skids(r)
  r.humans.forEach((k,p)=>{LK.camera(r,k);snd.engine(p,k.v,!k.finish&&!k.fall)})
  if(r.humans.some(k=>k.lap===r.laps&&!k.finish))snd.fast=1.14
  if(G.mode==='time'&&!r.humans[0].finish&&r.frame>=LK.GO&&(r.frame-LK.GO)%3===0){const k=r.humans[0];G.rec.push(Math.round(k.x),Math.round(k.y),Math.round(k.a*100))}
  if(phone.active)phone.vibrate(r)
  snd.race(r)
  if(r.over&&++G.wait>200)endRace()
}

// ---- pictures
const head=s=>{rect(0,8,W,25,INK);rect(0,33,W,1,AMBER);text(s,W/2,14,AMBER,2,0,1)}
const foot=s=>text(s,W/2,H-12,CREAM,1,INK,1)
const row=(s,x,y,w,on,sub)=>{panel(x,y,w,17,on?AMBER:NAVY,on?CREAM:GREY);text((on?'> ':'  ')+s,x+7,y+5,on?INK:CREAM);if(sub)text(sub,x+w-7,y+5,on?INK:GREY,1,0,2)}
const FLOOR=LK.mix(NAVY,BLUE,.35)
const floor=y=>{for(let j=y;j<H;j+=.5)rect(0,j,W,.5,LK.mix(FLOOR,NAVY,LK.clamp((j-y)/40,0,1)))}
const themes=['park','temple','strand','quays','poolbeg'],name=(d,p)=>DRIVERS[d].name+(p>=0&&G.players===2?' P'+(p+1):'')
function drawRace(){
  const r=G.race,k=r.humans[0]
  if(G.players===2){for(let p=0;p<2;p++){LK.view(r,r.humans[p],p*113,111);LK.hud(r,r.humans[p],p*113,111)}rect(0,111,W,2,INK)}
  else{
    let ghost=null
    if(G.mode==='time'&&G.ghost&&!k.finish){const p=G.ghost.p,i=Math.floor((r.frame-LK.GO)/3)*3;if(i>=0&&i+2<p.length)ghost={d:G.ghost.d,x:p[i],y:p[i+1],a:p[i+2]/100,z:0,v:1,s:0,view:0,surf:0,bye:0,slide:0,fall:0,player:-1,ghost:true}}
    if(ghost)r.karts.push(ghost)
    if(phone.active){
      LK.view(r,k,0,phone.height,{phone:true});LK.hud(r,k,0,phone.height,{phone:true})
      if(ghost)r.karts.pop()
      return
    }
    LK.view(r,k,0,111);LK.hud(r,k,0,111,G.mode==='gp'?{lives:G.lives}:{});rect(0,111,W,2,INK);LK.course(r,113,111)
    if(ghost)r.karts.pop()
    if(r.frame<130){panel(75,H-24,170,20,INK,AMBER);text(TRACKS[G.track].name,W/2,H-17,CREAM,1,0,1)}
  }
  if(G.paused){panel(80,66,160,88,INK,AMBER);text('PAUSED',W/2,74,AMBER,2,0,1);['CARRY ON',G.mode==='gp'?'RESTART (1 GO)':'RESTART','QUIT'].forEach((s,i)=>row(s,92,94+i*19,136,G.sel===i))}
}
const table=(ds,draw)=>ds.forEach((d,i)=>{const own=G.pick.slice(0,G.players).indexOf(d),y=38+i*20;panel(24,y,272,18,own>=0?BLUE:INK,own>=0?AMBER:GREY);text(i+1,34,y+6,AMBER);sprite(LK.face(d,G.at==='results'&&G.mode==='gp'?(i<4?1:2):0),58,y+18,18);text(name(d,own),76,y+6,CREAM);draw(d,i,y+6)})
const SCREENS={
  title(f){
    text('LIFFEY',W/2,30,CREAM,6,INK,1);text('KART',W/2,78,AMBER,6,INK,1)
    for(let i=0;i<8;i++)sprite(LK.bigKart((i+(f/420|0)*4)%12,Math.PI+Math.sin(f*.03+i*.8)*.8,48,f/420%1<.1?1:0,f>>3&1),24+i*39,184+Math.sin(f*.08+i)*2)
    if(f>>5&1)text('PRESS ENTER',W/2,194,CREAM,1,INK,1)
    text('TWELVE HEADERS. ONE RIVER. NO MANNERS.',W/2,209,AMBER,1,INK,1)},
  menu(){head('LIFFEY KART');MENU.forEach(([s],i)=>row(s,80,62+i*26,160,G.sel===i));foot('ARROWS CHOOSE   ENTER PICKS')},
  options(){head('OPTIONS');row('VOICE CLIPS',50,70,220,G.sel===0,snd.clip?'ON':'OFF');row('ALL SOUND',50,94,220,G.sel===1,snd.muted?'OFF':'ON');row('BACK',50,118,220,G.sel===2);foot('ENTER CHANGES IT')},
  controls(){
    if(G.sel){
      head('POWER-UPS '+G.sel+' OF 2')
      LK.ITEM_IDS.slice(G.sel*5-5,G.sel*5).forEach((id,i)=>{const y=37+i*32,q=LK.ITEMS[id];panel(6,y,308,31,INK,GREY);sprite(LK.icon(id,26),24,y+29);text(q.name,46,y+3,AMBER);q.how.forEach((s,j)=>text(s,46,y+12+j*8.5,CREAM))})
      return foot(G.sel===1?'DRIVE OVER YELLOW PARCELS. Z USES IT':'PRESS ENTER')}
    head('HOW TO DRIVE');panel(12,42,296,150,INK,GREY)
    ;[['STEER','ARROWS'],['GO','X'],['BRAKE','S'],['USE ITEM. NONE? BOOST!','Z'],['HOP AND SLIDE','DOWN ARROW'],['THROW A BANANA AHEAD','HOLD UP, PRESS Z'],['PAUSE','ENTER']].forEach((q,i)=>{text(q[0],22,54+i*13,CREAM);text(q[1],296,54+i*13,AMBER,1,0,2)})
    text('LONG SLIDE, THEN LET GO: FREE PUSH.',W/2,148,AMBER,1,0,1);text('BOOSTS AND CRASHES USE UP POWER.',W/2,160,CREAM,1,0,1);text('COINS AND THE BLUE LANE FILL IT UP.',W/2,170,CREAM,1,0,1);text('M TURNS SOUND ON AND OFF',W/2,181,GREY,1,0,1);foot('PRESS ENTER')},
  class(){head('HOW FAST?');CLASSES.forEach((c,i)=>{row(c.name,70,46+i*38,180,G.sel===i);text(c.say,W/2,66+i*38,CREAM,1,INK,1)});foot('ENTER PICKS   ESC GOES BACK')},
  cup(){
    head('PICK A CUP')
    CUPS.forEach((c,i)=>row(c.name,8,66+i*26,136,G.sel===i))
    panel(151,46,161,140,INK,AMBER)
    CUPS[G.sel].tracks.forEach((t,j)=>text((j+1)+' '+TRACKS[t].name,160,63+j*25,CREAM))
    foot('ENTER PICKS   ESC GOES BACK')},
  track(){
    head('PICK A TRACK')
    TRACKS.forEach((t,i)=>{const x=i<10?5:162,y=37+i%10*15,on=i===G.sel;rect(x,y,153,14,on?AMBER:NAVY);text((on?'> ':'  ')+t.name,x+6,y+3.5,on?INK:CREAM)})
    const b=save.get('best.'+G.sel,null)
    text(b?'BEST '+LK.clock(b.time):'NO TIME YET',W/2,192,AMBER,1,INK,1)
    foot('ENTER PICKS   ESC GOES BACK')},
  driver(f){
    head('WHO IS DRIVING?')
    DRIVERS.forEach((d,i)=>{const x=4+i%6*52,y=38+(i/6|0)*54,a=G.pick[0]===i,b=G.players===2&&G.pick[1]===i;panel(x,y,51,52,a?BLUE:b?ORANGE:INK,a||b?AMBER:GREY);sprite(LK.bigKart(i,a||b?Math.PI+Math.sin(f*.04)*1.1:2.7,48,a&&G.set[0]||b&&G.set[1]?1:0,f>>4&1),x+25,y+50);if(a)text('1'+(G.set[0]?'!':''),x+4,y+4,CREAM,1,INK);if(b)text('2'+(G.set[1]?'!':''),x+47,y+4,CREAM,1,INK,2)})
    // Strengths, as bars with five blocks each.
    const card=(d,x,w,tag)=>{const q=DRIVERS[d];panel(x,148,w,58,INK,AMBER);text(tag+q.name,x+7,153,AMBER,w>200?2:1);q.stat.bars.forEach(([n,v],i)=>{const bx=w>200?x+w-116:x+7,by=w>200?153+i*9:165+i*9;text(n,bx,by,CREAM);for(let c=0;c<5;c++)rect(bx+50+c*12,by,10,6,c<v?AMBER:LK.mix(INK,GREY,.35))});if(w>200){[['GOOD',q.stat.good],['BAD',q.stat.bad],['RIVAL',q.stat.rival]].forEach(([n,v],i)=>{text(n,x+7,168+i*9,AMBER);text(v,x+42,168+i*9,CREAM)});text(q.line,x+7,196,GREY)}}
    if(G.players===2){card(G.pick[0],4,155,'1 ');card(G.pick[1],161,155,'2 ')}else card(G.pick[0],4,312,'')
    foot(G.players===2?'P1 ARROWS AND X    P2 J L I K AND N':'ARROWS CHOOSE   ENTER PICKS')},
  results(){
    const r=G.race;head(TRACKS[G.track].name)
    if(G.mode==='time'){const k=r.humans[0],b=save.get('best.'+G.track,null);panel(50,42,220,146,INK,GREY);k.times.forEach((t,i)=>text('LAP '+(i+1)+'   '+LK.clock(t),W/2,52+i*14,CREAM,1,0,1));text(LK.clock(k.finish),W/2,130,AMBER,2,0,1);text(G.newBest?'NEW BEST TIME!':'BEST '+LK.clock(b?.time||0),W/2,160,CREAM,1,0,1);return foot('PRESS ENTER')}
    table(r.result.map(k=>k.d),(d,i,y)=>{text(LK.clock(r.result[i].shown),236,y,CREAM,1,0,2);if(G.mode==='gp'&&G.through)text('+'+POINTS[i],286,y,AMBER,1,0,2)})
    foot(G.mode!=='gp'?'PRESS ENTER':G.through?'THROUGH TO THE NEXT ONE':G.lives>0?'TOP FOUR GO ON. GOES LEFT: '+G.lives:'NO GOES LEFT')},
  standings(){head('AFTER RACE '+(G.leg+1)+' OF 5');table(rankings(),(d,i,y)=>text(G.points[d],286,y,AMBER,1,0,2));foot('PRESS ENTER')},
  podium(f){
    const o=rankings(),best=Math.min(...G.pick.slice(0,G.players).map(d=>o.indexOf(d)));head(CUPS[G.cup].name)
    ;[[160,130],[84,146],[236,158]].forEach(([x,y],i)=>{panel(x-34,y,68,H-y-18,i?GREY:AMBER,INK);text(i+1,x,y+12,INK,3,0,1);sprite(LK.bigKart(o[i],Math.PI+Math.sin(f*.05+i)*.6,64,1,f>>3&1),x,y+8-Math.abs(Math.sin(f*.09+i))*6)})
    for(let i=0;i<60;i++)rect((i*53+Math.sin(f*.03+i)*8+W)%W,36+(i*31+f*(.5+i%3*.2))%150,2,3,[AMBER,CREAM,COL.SKY,ORANGE][i&3])
    foot(best<1?'CHAMPION OF DUBLIN! FAIR PLAY!':best<3?'ON THE PODIUM. YOUR MA IS THRILLED.':'NO MEDAL. CHIPS ON THE WAY HOME?')},
  again(){head('GO AGAIN?');['SAME AGAIN','ANOTHER TRACK','MAIN MENU'].forEach((s,i)=>row(s,80,70+i*24,160,G.sel===i))},
  over(){head('THAT IS THAT');sprite(LK.bigKart(G.pick[0],Math.PI+.3,64,2),W/2,190);text('NO GOES LEFT.',W/2,60,CREAM,2,INK,1);text('THE LAST BUS IS GONE TOO.',W/2,86,AMBER,1,INK,1);foot('PRESS ENTER')}}
const rankings=()=>[...(G.order||DRIVERS.keys())].slice(0,8).sort((a,b)=>G.points[b]-G.points[a]||G.order.indexOf(a)-G.order.indexOf(b))
function draw(){
  if(phone.active)return phone.draw(drawRace,rankings)
  else if(G.at==='race')drawRace()
  else{LK.vista(themes[(G.f/600|0)%5],G.f+400,150);floor(150);SCREENS[G.at](G.f)}
}
let last=0,owed=0;const perf=LK.perf={n:0,draw:0,worst:0}
function frame(t){
  requestAnimationFrame(frame);owed=Math.min(100,owed+t-last);last=t
  if(phone.upright||document.hidden){owed=0;return}
  let n=0;while(owed>=16.1&&n<5){tick();owed=Math.max(0,owed-1000/60);n++}
  if(!n)return
  const s=performance.now();LK.live=G.at==='race';const paint=draw()
  if(paint!==false){
    buf.set(LK.screen.subarray(0,LK.PW*cv.height))
    ctx.putImageData(img,0,0,0,0,LK.PW,cv.height)
  }
  const d=performance.now()-s;perf.n++;perf.draw+=d;perf.worst=Math.max(perf.worst,d);if(phone.active)phone.budget(t,d)
  else if(G.at==='race')LK.warm(G.race.frame<LK.GO?9:Math.max(1,9-d))
}
LK.tick=tick;LK.draw=draw;LK.go=go;snd.play('title');requestAnimationFrame(t=>{last=t;frame(t)})
})()
