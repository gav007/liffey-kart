'use strict'
// Tunes are synthesised, with optional local MP3 replacements. Voice clips are in clip.js, your own in my-sounds.js.
;(()=>{
let ac,master,music,spice,hot=0,hotAt=0,fx,noise,clips={},clip=null,clipAt=-1e9,step=0,next=0,tune=null
const eng=[],opt=LK.sound={muted:false,clip:true,plays:0,fast:1}
const hz=n=>440*2**((n-69)/12)
opt.start=()=>{
  if(ac){ac.resume();return}
  const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return
  ac=new A();master=ac.createGain();master.gain.value=opt.muted?0:.55;master.connect(ac.destination)
  music=ac.createGain();music.gain.value=.5;music.connect(master);spice=ac.createGain();spice.gain.value=0;spice.connect(master);fx=ac.createGain();fx.gain.value=.8;fx.connect(master)
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  if(LK.CLIPS&&globalThis.Audio)for(const id in LK.CLIPS){const a=new Audio(LK.CLIPS[id]);a.onended=()=>duck(false);clips[id]={a,at:-1e9}}
  setInterval(pump,40);selectFile()
}
const duck=on=>{opt.ducked=on;volume()}
opt.mute=()=>{opt.muted=!opt.muted;volume();if(ac)master.gain.value=opt.muted?0:.55;if(opt.muted)opt.hush()}
// Only for human drivers, never two at once, 4 seconds between any two, and a longer rest before the same one again.
const REST={here:8000,out:14000,cheek:8000,dublin:8000}
opt.leaveIt=(now=performance.now(),id='here')=>{
  const c=clips[id]
  if(extra&&!extra.paused||!opt.clip||opt.muted||!c||clip&&!clip.paused||now-clipAt<4000||now-c.at<REST[id])return false
  clip=c.a;clipAt=c.at=now;opt.last=id;opt.plays++;clip.currentTime=0;clip.volume=.9;duck(true)
  clip.play().catch(()=>duck(false));return true
}
opt.hush=()=>{spicy(false);extra?.pause();extra=null;if(clip&&!clip.paused)clip.pause();duck(false)}
const note=(to,type,f,t,len,vol,slide)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(to);o.start(t);o.stop(t+len)}
const hiss=(to,t,len,vol,f,q=1)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(b).connect(g).connect(to);s.start(t,Math.random()*.5);s.stop(t+len)}
// Original tunes grown from a seed: jig (6) or reel (8), scale, tempo. Two parts, each played twice.
const MODE={major:[0,2,4,5,7,9,11],dorian:[0,2,3,5,7,9,10],mixo:[0,2,4,5,7,9,10],minor:[0,2,3,5,7,8,10]}
const SONGS={title:[62,'mixo',6,118,11],park:[62,'major',6,126,23],temple:[57,'dorian',8,112,37],strand:[67,'major',8,104,41],quays:[64,'dorian',6,130,59],poolbeg:[57,'minor',8,118,73],podium:[62,'major',6,112,97]}
const compose=([root,mode,beat,bpm,seed])=>{
  const r=LK.rng(seed*7717),sc=MODE[mode],pitch=d=>root+12*Math.floor(d/7)+sc[((d%7)+7)%7],bars=[]
  const roots=mode==='major'?[0,3,4,0,5,3,4,0]:[0,6,0,4,0,6,4,0]
  for(const part of [0,1]){
    let at=part?9:4;const phrase=[]
    for(let b=0;b<8;b++){
      const bar=[]
      if(b===4||b===5)bar.push(...phrase[b-4])
      else for(let i=0;i<beat;i++){
        const strong=i%(beat===6?3:4)===0
        if(strong){const c=[0,2,4,7,9,11].map(q=>q+roots[b]%7).sort((p,q)=>Math.abs(p-at)-Math.abs(q-at));at=c[r()*2|0]}else at+=r()<.5?-1:1
        at=LK.clamp(at,part?4:0,part?14:10)
        bar.push(b===7&&i>=beat-2?(i===beat-2?7:null):r()<.08&&!strong?null:at)
      }
      phrase.push(bar)
    }
    for(let rep=0;rep<2;rep++)phrase.forEach((bar,b)=>bars.push({bar,root:roots[b]}))
  }
  return {bars,beat,pitch,len:60/bpm/(beat===6?3:4)}
}
const songs={}
// Media elements can read sibling files from file:// without fetch or a server.
// Keep the synth running until play succeeds. Ignore late replies from old races.
let track,player,extra,fast=1
opt.file=null
function volume(){
  const level=hot?0:opt.ducked?.17:.5
  if(player)player.volume=opt.muted?0:level
  if(ac)spice.gain.setTargetAtTime(hot?opt.ducked?.42:.85:0,ac.currentTime,.02)
  // Fade out any notes already scheduled when the MP3 starts.
  if(ac)music.gain.setTargetAtTime(opt.file?0:level,ac.currentTime,opt.file?.01:.08)
}
Object.defineProperty(opt,'fast',{get:()=>fast,set:v=>{fast=v;if(player)player.playbackRate=v}})
function selectFile(){
  player?.pause();player=null;opt.file=opt.builtin=null;volume()
  if(!ac||!globalThis.Audio||!tune)return
  const files=track===undefined?[tune]:[trackName(track),LK.TRACKS[track].theme,tune]
  const choices=[...new Set(files)]
  function attempt(){
    player=null;opt.file=null
    if(!choices.length){volume();return}
    const name=choices.shift(),a=player=new Audio()
    const failed=()=>{if(player===a){a.pause();attempt()}}
    a.loop=true;a.onerror=failed;a.src='music/'+name+'.mp3';a.playbackRate=fast;volume()
    a.play().then(()=>{if(player===a){opt.file=name;opt.builtin=null;volume()}else a.pause()},failed)
  }
  attempt()
}
const trackName=i=>LK.TRACKS[i].name.toLowerCase().replace(/'/g,'').replace(/ /g,'-')
opt.play=(name,id)=>{
  if(tune===name&&id===track)return
  tune=name;track=id;step=0;if(ac)next=ac.currentTime+.08
  selectFile()
}
function soundBite(event){
  const files=LK.mySounds?.[event]
  if(!files?.length||opt.muted||!globalThis.Audio||extra&&!extra.paused||clip&&!clip.paused)return
  const file=files[Math.random()*files.length|0]
  if(!/^[^/\\]+\.mp3$/i.test(file))return
  const a=extra=new Audio('sounds/extra/'+encodeURIComponent(file))
  const end=()=>{if(extra===a){extra=null;duck(false)}}
  a.onended=a.onerror=end;duck(true);a.play().catch(end)
}
// The spice bag reel: 64 quick notes that last exactly as long as the spice bag does, so the tune tells you when it is ending.
const REEL=[74,0,74,77,79,0,81,79, 77,74,72,74,0,74,77,79, 72,0,72,76,79,0,81,79, 76,72,69,72,74,0,74,76,
  81,0,81,84,86,0,84,81, 79,81,79,77,74,0,77,79, 84,0,84,81,79,0,76,79, 81,82,83,84,85,86,88,91]
const LOW=[38,38,36,36,38,41,36,33],SPICE=430/60/64
function spicy(on){
  if(!!on===!!hot)return
  hot=on?1:0;opt.spicy=!!on;if(!ac)return
  // Silence straight away at the end, and bring the race tune back in on a fresh beat.
  if(on){hotAt=0;next=ac.currentTime+.02}else next=ac.currentTime+.12
  volume()
}
function reel(){
  if(next<ac.currentTime)next=ac.currentTime+.02
  while(next<ac.currentTime+.16){
    const i=hotAt%64,n=REEL[i],b=LOW[i>>3],t=next
    if(n){note(spice,'square',hz(n),t,.12,.13);note(spice,'sawtooth',hz(n+12),t,.07,.035);if(i%4===0)note(spice,'square',hz(n-5),t,.16,.05)}
    note(spice,'triangle',hz(b+(i&1?12:0)),t,.11,.34)
    if(i%4===0)note(spice,'sine',170,t,.12,.5,42);else if(i%4===2)hiss(spice,t,.07,.22,2200,.8);else hiss(spice,t,.03,.1,8000)
    hotAt++;next+=SPICE
  }
}
function pump(){
  if(ac.state==='running'&&hot&&!opt.muted){reel();return}
  if(ac.state!=='running'||!tune||opt.file)return
  opt.builtin=tune;const s=songs[tune]||(songs[tune]=compose(SONGS[tune]))
  if(next<ac.currentTime)next=ac.currentTime+.03
  while(next<ac.currentTime+.16){
    const b=s.bars[Math.floor(step/s.beat)%s.bars.length],i=step%s.beat,d=b.bar[i],L=s.len/opt.fast,on=i%(s.beat===6?3:4)===0
    if(d!==null){note(music,'square',hz(s.pitch(d)+12),next,L*1.1,.075);if(on)note(music,'triangle',hz(s.pitch(d+2)),next,L*2,.07)}
    if(on){note(music,'triangle',hz(s.pitch(b.root-7)-(i?-7:0)),next,L*2.2,.26);note(music,'sine',150,next,.12,.3,45)}else hiss(music,next,.03,.07,7000)
    step++;next+=L
  }
}
// One engine per human driver.
opt.engine=(p,speed,on)=>{
  if(!ac)return
  if(!eng[p]){const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';f.type='lowpass';f.frequency.value=620;g.gain.value=0;o.connect(f).connect(g).connect(fx);o.start();eng[p]={o,g}}
  const e=eng[p],t=ac.currentTime;e.o.frequency.setTargetAtTime(46+speed*44+(p?7:0),t,.05);e.g.gain.setTargetAtTime(on?.05+speed*.012:0,t,.05)
}
const run=(t,ns,gap,len,vol)=>ns.forEach((n,i)=>note(fx,'square',hz(n),t+i*gap,len,vol))
const FX={
  light:t=>note(fx,'square',440,t,.22,.2),go:t=>note(fx,'square',880,t,.5,.22),rocket:t=>{note(fx,'sawtooth',160,t,.6,.2,900);hiss(fx,t,.5,.3,1800)},wheelspin:t=>hiss(fx,t,.7,.35,2600,4),
  hop:t=>note(fx,'square',230,t,.1,.13,430),slide:t=>hiss(fx,t,.28,.2,2400,5),kick:t=>note(fx,'sawtooth',220,t,.25,.16,700),land:t=>hiss(fx,t,.12,.3,300),jump:t=>note(fx,'triangle',240,t,.35,.3,760),
  zip:t=>note(fx,'sawtooth',300,t,.35,.17,1300),tea:t=>{hiss(fx,t,.5,.25,4200,3);note(fx,'sawtooth',260,t,.4,.15,1100)},money:t=>run(t,[74,78,81,85,86],.06,.14,.13),
  wall:t=>{hiss(fx,t,.16,.5,420);note(fx,'triangle',130,t,.14,.4,60)},bump:t=>{note(fx,'triangle',200,t,.12,.4,90);hiss(fx,t,.06,.25,900)},post:t=>{note(fx,'square',170,t,.16,.2,80);hiss(fx,t,.14,.4,700)},
  spin:t=>{hiss(fx,t,.3,.5,600);for(let i=0;i<4;i++)note(fx,'square',620-i*110,t+i*.11,.12,.13,250)},splash:t=>{hiss(fx,t,.6,.6,900,.6);hiss(fx,t+.12,.5,.3,2600)},stuck:t=>hiss(fx,t,.2,.4,300),back:t=>note(fx,'sine',900,t,.2,.2,1300),
  squeal:t=>{hiss(fx,t,.2,.3,1500,14);hiss(fx,t,.2,.2,2100,18)},
  puddle:t=>hiss(fx,t,.25,.3,1500),steam:t=>hiss(fx,t,.5,.4,5000,.7),coin:t=>note(fx,'triangle',1250,t,.22,.3,1650),lose:t=>note(fx,'square',700,t,.18,.13,260),
  panel:t=>{for(let i=0;i<9;i++)note(fx,'square',hz(72+i%3*4),t+i*.1,.06,.07)},got:t=>run(t,[79,86],.09,.14,.14),lep:t=>note(fx,'triangle',180,t,.6,.35,1200),
  rain:t=>{hiss(fx,t,1.2,.6,180,.5);hiss(fx,t+.2,1,.25,3500,.5)},bye:t=>note(fx,'sine',900,t,.5,.25,200),robbed:t=>note(fx,'sine',300,t,.4,.25,900),chips:t=>hiss(fx,t,.15,.35,1700),drop:t=>note(fx,'triangle',400,t,.14,.2,180),
  keg:t=>{note(fx,'triangle',95,t,.35,.45,70);hiss(fx,t,.3,.2,250)},tonk:t=>note(fx,'triangle',520,t,.2,.3,430),gull:t=>{for(let i=0;i<3;i++)note(fx,'sawtooth',1500,t+i*.14,.12,.09,1000)},
  steal:t=>{for(let i=0;i<3;i++)note(fx,'sawtooth',1700,t+i*.1,.09,.1,1100)},spoon:t=>note(fx,'triangle',500,t,.45,.25,1100),heckle:t=>run(t,[67,72],.06,.07,.09),
  bell:t=>run(t,[88,88,88,88],.16,.14,.09),
  mist:t=>hiss(fx,t,.5,.2,800),dash:t=>hiss(fx,t,.3,.2,1500),lap:t=>run(t,[74,79,83],.09,.16,.13),last:t=>run(t,[74,79,83,86,83,86],.09,.16,.13),
  finish:t=>run(t,[74,71,74,79,83,81,86],.11,.22,.14),move:t=>note(fx,'square',520,t,.05,.1),pick:t=>run(t,[76,83],.07,.12,.12)}
opt.fx=n=>{if(ac&&!opt.muted&&FX[n])FX[n](ac.currentTime)}
const HAZARD=new Set('oil broke rain deer keg crab gull tram fruit bike'.split(' ')),WEAPON=new Set('rammed banana lemonade sliotar cone bale bone teacup handbag delivery door'.split(' '))
// Which clip suits what just happened to you, or null.
//   here: you crashed.  cheek: a rival got you or passed you.  out: shoved.  dublin: you opened a spice bag.
opt.wantsClip=e=>{
  if(!e.k||!(e.k.player>=0))return null
  if(e.t==='post')return 'here'
  if(e.t==='spin')return HAZARD.has(e.x?.why)?'here':WEAPON.has(e.x?.why)?'cheek':null
  return {heckle:'cheek',bump:'out',money:'dublin'}[e.t]||null
}
opt.race=r=>{
  if(r.humans)spicy(r.humans.some(k=>k.money>0&&!k.finish))
  for(const e of r.ev){
    const near=['drop','mist','dash','steal','spoon'].includes(e.t)&&r.humans.some(h=>Math.abs(h.prog-e.k.prog)<60)
    if(e.k&&e.k.player<0&&!near)continue
    opt.fx(e.t)
    if(e.t==='go')soundBite('start')
    if(e.t==='overtake')soundBite('overtake')
    if(e.t==='finish'&&!r.solo)soundBite(e.k.place===1?'win':'lose')
    if(e.t==='spin'||e.t==='post'||e.t==='wall'||e.t==='bump')soundBite('hit')
    const id=opt.wantsClip(e);if(id)opt.leaveIt(undefined,id)
  }
  r.ev.length=0
}
})()
