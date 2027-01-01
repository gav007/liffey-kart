'use strict'
// All drawing, into one 640 x 448 pixel buffer. No browser needed, so tests can take pictures too.
;(()=>{
const {S,clamp,wrap,rgb,mix,TAU,MAP:M}=LK
// Positions are in a 320 x 224 grid; the picture itself has twice that in each direction.
const W=LK.W=320,H=LK.H=224,PW=LK.PW=640,PH=LK.PH=448,out=LK.screen=new Uint32Array(PW*PH)
const FONT='A7E1111117E,B7F49494936,C3E41414122,D7F4141221C,E7F49494941,F7F09090901,G3E4149497A,H7F0808087F,I00417F4100,J2040413F01,K7F08142241,L7F40404040,M7F020C027F,N7F0408107F,O3E4141413E,P7F09090906,Q3E4151215E,R7F09192946,S4649494931,T01017F0101,U3F4040403F,V1F2040201F,W3F4038403F,X6314081463,Y0708700807,Z6151494543,03E5149453E,100427F4000,24261514946,32141454B31,41814127F10,52745454539,63C4A494930,70171090503,83649494936,9064949291E,.0060600000,-0808080808,!00005F0000,?0201510906,:0036360000,\'0005030000,"0007000700,/2010080402,>0041221408,<0814224100,+08083E0808,%2313086462,(001C224100,)0041221C00,&3649552250'
const glyph={};for(const g of FONT.split(','))glyph[g[0]]=[0,1,2,3,4].map(i=>parseInt(g.substr(1+i*2,2),16));glyph[',']=[0,0x50,0x30,0,0]
const INK=rgb('#181420'),CREAM=rgb('#fff4d8'),AMBER=rgb('#ffb428'),DIM=rgb('#5c4020'),BLUE=rgb('#2c64d8')
LK.COL={INK,CREAM,AMBER,DIM,BLUE,SKY:rgb('#78c8f0'),NAVY:rgb('#141c3c'),ORANGE:rgb('#f07820'),GREY:rgb('#8890a4')}
const dot=(x,y,c)=>rect(x,y,1,1,c)
const rect=LK.rect=(x,y,w,h,c)=>{const x0=clamp(Math.round(x*2),0,PW),x1=clamp(Math.round((x+w)*2),0,PW),y0=clamp(Math.round(y*2),0,PH),y1=clamp(Math.round((y+h)*2),0,PH);if(x1>x0)for(let j=y0;j<y1;j++)out.fill(c,j*PW+x0,j*PW+x1)}
LK.shade=(x,y,w,h,c,t)=>{for(let j=Math.max(0,y*2|0);j<Math.min(PH,(y+h)*2);j++)for(let i=Math.max(0,x*2|0);i<Math.min(PW,(x+w)*2);i++)out[j*PW+i]=mix(out[j*PW+i],c,t)}
// Doubles a picture, rounding off the stair steps on slopes.
const grow=LK.grow=(p,w,h,Kind)=>{
  const o=new Kind(w*h*4),W2=w*2
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,c=p[i],a=y?p[i-w]:c,d=y<h-1?p[i+w]:c,l=x?p[i-1]:c,r=x<w-1?p[i+1]:c,q=y*2*W2+x*2
    o[q]=l===a&&l!==d&&a!==r?a:c;o[q+1]=a===r&&a!==l&&r!==d?r:c;o[q+W2]=d===l&&d!==r&&l!==a?l:c;o[q+W2+1]=r===d&&r!==a&&d!==l?d:c
  }
  return o
}
LK.panel=(x,y,w,h,fill,edge)=>{rect(x+1,y,w-2,h,edge);rect(x,y+1,w,h-2,edge);rect(x+2,y+2,w-4,h-4,fill)}
LK.width=(s,k=1)=>String(s).length*6*k-k
const letters=new Map()
function letter(ch,k){
  const key=ch+k;let v=letters.get(key);if(v)return v
  const g=glyph[ch];if(!g)return null
  let w=7,h=9,p=new Uint8Array(63);for(let i=0;i<5;i++)for(let j=0;j<7;j++)if(g[i]>>j&1)p[(j+1)*7+i+1]=1
  let z=1;while(z<k*2){p=grow(p,w,h,Uint8Array);w*=2;h*=2;z*=2}
  const s=k*2,n=Math.round(7*s),m=Math.round(9*s),fat=k>1?k|0:1,run=[]
  for(let j=0;j<m;j++){let from=-1;for(let i=0;i<=n+fat;i++){let on=false;for(let q=0;q<=fat-(k>1?0:1);q++){const x=i-q;if(x>=0&&x<n&&p[Math.min(h-1,(j+.5)*z/s|0)*w+Math.min(w-1,(x+.5)*z/s|0)])on=true}if(on&&from<0)from=i;if(!on&&from>=0){run.push([from-s,j-s,i-from]);from=-1}}}
  letters.set(key,run);return run
}
const text=LK.text=(s,x,y,c,k=1,edge=0,align=0)=>{
  s=String(s).toUpperCase();if(align)x-=align===1?LK.width(s,k)/2:LK.width(s,k)
  x=Math.round(x*2);y=Math.round(y*2);const e=k>2?3:2
  const pass=(ox,oy,col)=>{let q=x+ox;for(const ch of s){const g=letter(ch,k);if(g)for(const [a,b,n] of g){const j=y+b+oy;if(j>=0&&j<PH){const i0=Math.max(0,q+a),i1=Math.min(PW,q+a+n);if(i1>i0)out.fill(col,j*PW+i0,j*PW+i1)}}q+=12*k}}
  if(edge)for(const [a,b] of [[-e,0],[e,0],[0,-e],[0,e],[1,1],[-1,-1],[1,-1],[-1,1]])pass(a,b,edge)
  pass(0,0,c)
}
// Half-size copies for things far away, so they stay clean instead of sparkling.
function half(s){
  const w=s.w>>1,h=s.h>>1,px=new Uint32Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){let r=0,g=0,b=0,a=0;for(const q of [0,1,s.w,s.w+1]){const v=s.px[j*2*s.w+i*2+q],e=v>>>24;a+=e;r+=(v&255)*e;g+=(v>>>8&255)*e;b+=(v>>>16&255)*e}if(a)px[j*w+i]=((a>>2)<<24|(b/a|0)<<16|(g/a|0)<<8|(r/a|0))>>>0}
  return {w,h,px}
}
// A sprite standing with its feet at x,y; clipped to rows top..bottom
const spr=LK.sprite=(s,x,y,size=s.lw,top=0,bot=H,ghost=false,squash=1)=>{
  const sw=size*2,sh=sw*squash;if(sw<1)return
  let m=s;while(m.w>=sw*1.9&&m.w>7&&m.h>7)m=m.half||(m.half=half(m))
  const x0=Math.round(x*2-sw/2),y0=Math.round(y*2-sh),kx=m.w/sw,ky=m.h/sh,exact=Math.abs(kx-1)<.03&&Math.abs(ky-1)<.03,{px,w,h}=m
  for(let j=Math.max(top*2|0,y0,0);j<Math.min(bot*2,y0+sh,PH);j++){
    const v=(j-y0+.5)*ky-.5,v0=Math.floor(v),fv=v-v0
    for(let i=Math.max(0,x0);i<Math.min(PW,x0+sw);i++){
      let r,g,b,a
      if(exact||LK.low){const c=px[exact?Math.min(h-1,j-y0)*w+Math.min(w-1,i-x0):Math.min(h-1,(j-y0+.5)*ky|0)*w+Math.min(w-1,(i-x0+.5)*kx|0)];a=c>>>24;if(!a)continue;r=c&255;g=c>>>8&255;b=c>>>16&255}
      else{
        const u=(i-x0+.5)*kx-.5,u0=Math.floor(u),fu=u-u0;r=g=b=a=0
        for(let q=0;q<4;q++){const X=u0+(q&1),Y=v0+(q>>1);if(X<0||Y<0||X>=w||Y>=h)continue;const c=px[Y*w+X],e=(c>>>24)*(q&1?fu:1-fu)*(q>>1?fv:1-fv);if(!e)continue;a+=e;r+=(c&255)*e;g+=(c>>>8&255)*e;b+=(c>>>16&255)*e}
        if(a<4)continue;r/=a;g/=a;b/=a
      }
      if(ghost)a*=.45
      const at=j*PW+i
      if(a>250)out[at]=(0xff000000|(b|0)<<16|(g|0)<<8|r|0)>>>0
      else{const t=a/255,o=out[at];out[at]=(0xff000000|((o>>>16&255)*(1-t)+b*t|0)<<16|((o>>>8&255)*(1-t)+g*t|0)<<8|((o&255)*(1-t)+r*t|0))>>>0}
    }
  }
}
// ---- skylines, 1024 wide, one per theme: far layer then near layer
const SKY={market:['#74b9ed','#ffe1b4','#b69192','#805450'],boards:['#588ad4','#ffcb9c','#9685a2','#604f74'],dash:['#080e28','#414270','#373260','#1a1736'],park:['#4a9ce8','#c8ecff','#7ca8c4','#3c7c4c'],temple:['#181040','#684088','#3c2860','#20163c'],strand:['#48b0f0','#ffeec0','#7ca0c0','#4c8ca4'],quays:['#6898e0','#ffd8b0','#94889c','#6c5468'],poolbeg:['#4c5870','#a8b0bc','#68748c','#404858']}
Object.assign(SKY,{
  college:['#72b0df','#ffe0c0','#a0b0ba','#735b4b'],green:['#5aabe8','#f6f7ce','#699b82','#266442'],
  cliff:['#539cd8','#c5eded','#748daa','#337888'],pier:['#9967a1','#ffbc80','#7e6384','#433959'],
  castle:['#6d6ba5','#ffb381','#836184','#563d64'],tunnel:['#17233b','#bc9479','#40344f','#21213c'],
  skyway:['#080724','#8b509e','#542f7b','#14102c']})
const skies={}
function sky(theme){
  if(skies[theme])return skies[theme]
  const [a,b,far,near]=SKY[theme].map(rgb),SH=72,layer=()=>new Uint32Array(1024*SH),L1=layer(),L2=layer(),rnd=LK.rng(theme.length*991+theme.charCodeAt(0))
  const box=(L,x,y,w,h,c)=>{for(let j=Math.max(0,SH-y-h|0);j<SH-y;j++)for(let i=0;i<w;i++)L[j*1024+((x+i|0)&1023)]=c}
  // Wicklow hills behind everything, with the Sugar Loaf's point.
  for(let x=0;x<1024;x++){const g=x/1024*TAU,h=13+6*Math.sin(g*3)+4*Math.sin(g*7+1)+Math.max(0,16-Math.abs(x-700)*.35);box(L1,x,0,1,h,far);if(h>24)box(L1,x,h-2,1,2,mix(far,CREAM,.3))}
  const lit=theme==='skyway'||theme==='tunnel'||theme==='temple'||theme==='dash',win=rgb(lit?'#ffd060':'#d8e8f0')
  const houses=(from,to)=>{for(let x=from;x<to;){const w=14+rnd()*16|0,h=9+rnd()*13|0,c=mix(near,rgb(['#c87850','#e8c890','#8870a8','#5088b0'][rnd()*4|0]),lit?.18:.38);box(L2,x,0,w,h,c);box(L2,x,h,w,1,INK);box(L2,x+w-4,h,3,4,c);for(let q=3;q<w-3;q+=5)for(let v=4;v<h-3;v+=6)if(rnd()<.75)box(L2,x+q,v,2,3,win);x+=w}}
  const trees=(from,to)=>{for(let x=from;x<to;x+=5){const h=7+rnd()*8;for(let i=-5;i<=5;i++)box(L2,x+i,0,1,h-i*i*.2,i<-1?mix(near,CREAM,.2):near)}}
  const stacks=x=>{for(const o of [0,17]){box(L2,x+o,0,6,48,rgb('#d8d8dc'));for(let q=20;q<48;q+=10)box(L2,x+o,q,6,5,rgb('#c04c38'));box(L2,x+o+5,0,1,48,INK)}}
  const spire=x=>{for(let q=0;q<54;q++)box(L2,x-(q<24?1:0),q,q<24?3:q<44?2:1,1,q&1?rgb('#e8f0f8'):rgb('#b0bccc'))}
  const bridge=x=>{for(let i=-36;i<=36;i++){const h=20-i*i*.009;box(L2,x+i,h-3,1,3,CREAM);if(i%4===0)box(L2,x+i,h,1,5,CREAM);box(L2,x+i,h+5,1,1,CREAM);if(Math.abs(i)===12||i===0)box(L2,x+i,h+6,1,5,INK)}}
  if(theme==='green')trees(0,1024)
  else if(theme==='skyway'){houses(0,1024);spire(130);stacks(520);bridge(780)}
  else if(theme==='cliff'){houses(0,210);houses(530,720);for(let x=0;x<1024;x+=44){box(L2,x,0,1,13,CREAM);for(let j=0;j<10;j++)box(L2,x+2,j,8-j*.76,1,CREAM)}}
  else if(theme==='college'||theme==='castle'){houses(0,1024);for(let x=10;x<1024;x+=90){box(L2,x,0,17,25,near);for(let j=0;j<17;j+=6)box(L2,x+j,25,4,4,near)}}
  else if(theme==='park'){trees(0,1024);for(let q=0;q<46;q++)box(L2,300-(6-q*.09),q,13-q*.18,1,rgb('#d0ccc0'));spire(720);stacks(880)}
  else if(theme==='strand'){for(let x=0;x<1024;x++)box(L2,x,0,1,3+2*Math.sin(x*.05),near);stacks(300);for(let i=-26;i<=26;i++)box(L2,800+i,0,1,16*Math.sqrt(1-(i/27)**2)+4,mix(near,far,.4))}
  else if(theme==='quays'){houses(0,1024);bridge(260);spire(560);for(let i=-13;i<=13;i++)box(L2,810+i,16,1,18*Math.sqrt(1-(i/14)**2),rgb('#5ca090'));box(L2,797,0,27,17,rgb('#d8d0c0'));bridge(960)}
  else if(theme==='boards'){houses(0,1024);bridge(100);bridge(620);spire(445)}
  else if(theme==='market'||theme==='dash'){houses(0,1024);if(theme==='market')spire(688)}
  else if(theme==='temple'){houses(0,1024);spire(430);bridge(760)}
  else{for(let x=0;x<1024;x+=40)box(L2,x,0,34,7+(x*7%11),near);stacks(200);stacks(720);for(const x of [480,560,930]){box(L2,x,0,2,32,INK);box(L2,x-14,30,36,2,INK)}}
  // Push the skyline back into the haze so it never competes with the road.
  for(const [L,e] of [[L1,.3],[L2,.42]])for(let i=0;i<L.length;i++)if(L[i])L[i]=mix(L[i],lit?a:b,e)
  return skies[theme]={a,b,L1:grow(L1,1024,SH,Uint32Array),L2:grow(L2,1024,SH,Uint32Array),SH:SH*2,far,night:lit,rain:theme==='poolbeg'||theme==='dash'}
}
const cloud=LK.rng(5),clouds=[...Array(6)].map((_,i)=>[i*170+cloud()*60,cloud(),16+cloud()*20])
function backdrop(q,y0,hz,ang,f){
  const turn=((ang/TAU*1024)%1024+1024)%1024
  for(let j=y0*2;j<hz*2;j++)out.fill(mix(q.a,q.b,(j-y0*2)/((hz-y0)*2)),j*PW,j*PW+PW)
  if(q.night&&!q.rain){for(let i=0;i<14;i++)rect((i*151-turn*.5+2048)%512,y0+(i*37)%Math.max(4,hz-y0-18),1,1,CREAM)}
  else if(!q.night)for(const [x,y,w] of clouds){const px=(x-turn*.6+f*.03+4096)%1024-60,py=y0+3+y*(hz-y0)*.4,c=mix(q.b,0xffffffff,q.rain?.12:.5);rect(px+3,py,w*.6,2,c);rect(px,py+2,w,2.5,c)}
  for(const [L,p] of [[q.L1,.75],[q.L2,1]])for(let j=Math.max(y0*2,hz*2-q.SH);j<hz*2;j++){const r=(q.SH-hz*2+j)*2048;for(let i=0;i<PW;i++){const c=L[r+((turn*p*2+i*.62+1024|0)&2047)];if(c)out[j*PW+i]=c}}
}
// ---- the road
const cams=new WeakMap()
LK.camera=(r,k,snap)=>{
  let c=cams.get(k);if(!c||c.r!==r||snap){c={r,a:k.a};cams.set(k,c)}
  c.a=wrap(c.a+wrap(k.t+.55*wrap((k.spin?k.t:k.a)-k.t)-c.a)*.16);return c
}
// The painted map, doubled for the near road, and averaged for the far road.
function ground(t){
  let g=t.ground
  if(!g){
    g=t.ground={big:grow(t.pix,M,M,Uint8Array),far:[]};t.dirty=[]
    let w=M/2,src=new Uint32Array(w*w)
    for(let y=0;y<w;y++)for(let x=0;x<w;x++){let r=0,q=0,b=0;for(const e of [0,1,M,M+1]){const c=t.base[t.pix[y*2*M+x*2+e]];r+=c&255;q+=c>>>8&255;b+=c>>>16&255}src[y*w+x]=(0xff000000|(b>>2)<<16|(q>>2)<<8|r>>2)>>>0}
    g.far.push({px:src,w})
    for(let n=0;n<2;n++){const s={px:src,w,h:w},d=half(s);g.far.push({px:d.px,w:d.w});src=d.px;w=d.w}
  }
  if(t.dirty.length){for(const [x0,y0] of t.dirty){const n=30,p=new Uint8Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)p[y*n+x]=t.pix[(y0+y)*M+x0+x];const b=grow(p,n,n,Uint8Array);for(let y=2;y<n*2-2;y++)for(let x=2;x<n*2-2;x++)g.big[(y0*2+y)*M*2+x0*2+x]=b[y*n*2+x]}t.dirty.length=0}
  return g
}
// Black rubber behind the player's own wheels, gone again in about three seconds. A new race starts clean.
const RUBBER=255,WEAR=170
LK.loose=k=>!k.z&&!k.spin&&!k.fall&&k.v>1&&(k.slide&&k.slideT>4||Math.abs(k.slip||0)>.12)
LK.skids=r=>{
  const t=r.track,big=ground(t).big,wipe=n=>{const m=t.rubber;for(;n-->0&&m.from<m.at.length;m.from++)if(big[m.at[m.from]]===RUBBER)big[m.at[m.from]]=m.was[m.from];if(m.from>50000){m.at.splice(0,m.from);m.was.splice(0,m.from);m.age.splice(0,m.from);m.from=0}}
  if(!t.rubber||t.rubber.r!==r){if(t.rubber)wipe(Infinity);t.rubber={r,at:[],was:[],age:[],from:0};t.pal[RUBBER]=rgb('#2c2a34')}
  const m=t.rubber
  for(const k of r.humans){
    if(!LK.loose(k)){k.tyres=null;continue}
    const c=Math.cos(k.a),s=Math.sin(k.a),now=[-1,1].map(e=>[(k.x-c*6-s*e*5.5)*2,(k.y-s*6+c*e*5.5)*2])
    if(k.tyres)now.forEach(([x,y],e)=>{const [ox,oy]=k.tyres[e],n=Math.ceil(Math.max(Math.abs(x-ox),Math.abs(y-oy),1));if(n>40)return
      for(let i=0;i<n;i++)for(let q=0;q<9;q++){const X=Math.round(ox+(x-ox)*i/n)+q%3-1,Y=Math.round(oy+(y-oy)*i/n)+(q/3|0)-1;if(X<0||Y<0||X>=M*2||Y>=M*2)continue
        const f=t.surf[(Y>>1)*M+(X>>1)],p=Y*M*2+X;if(!LK.SURFACES[f]||f===S.SAND||big[p]===RUBBER)continue;m.at.push(p);m.was.push(big[p]);m.age.push(r.frame);big[p]=RUBBER}})
    k.tyres=now
  }
  let old=0;while(m.from+old<m.at.length&&r.frame-m.age[m.from+old]>WEAR)old++
  wipe(old)
}
LK.ready=t=>{
  sky(t.theme);ground(t);table(t,111)
  if(t.number>=13){
    for(const p of t.scenery)if(p.kind!=='sign')LK.thing(p.kind,0,Math.PI)
    for(const m of t.movers)for(const f of [0,1])LK.thing(m.kind,f,m.traffic?0:Math.PI/2)
  }
  if(t.theme==='boards')LK.thing('hapenny')
  if(t.theme==='market'||t.theme==='dash'){
    for(const p of t.posts)LK.thing(p.kind,0,p.large?Math.PI:0)
    for(const p of t.scenery)if(p.kind!=='sign')LK.thing(p.kind,0,wrap(p.a+Math.PI-t.a[p.i]))
  }
}
LK.view=(r,k,y0,h,o={})=>{
  const t=r.track,q=sky(t.theme),hz=y0+27+(o.phone?Math.round((h-111)*.56):0),foot=y0+h-8,bot=y0+h,G=ground(t)
  const sc=2.6,CH=(foot-hz)/sc+Math.max(0,k.z-6)*.6,F=196,a=o.angle??LK.camera(r,k).a
  const back=CH*F/(foot-hz),cs=Math.cos(a),sn=Math.sin(a),ex=k.x-cs*back,ey=k.y-sn*back,{pix,pal}=t,big=G.big
  backdrop(q,y0,hz,a,r.frame)
  const haze=mix(q.b,q.far,.35)
  for(let j=hz*2;j<bot*2;j++){
    if(LK.low&&j%2){out.copyWithin(j*PW,(j-1)*PW,j*PW);continue}
    const d=CH*F/((j+.5)/2-hz),u=d/F;let x=ex+cs*d+sn*u*W/2,y=ey+sn*d-cs*u*W/2,at=j*PW;const dx=-sn*u/2,dy=cs*u/2
    if(d>1500){out.fill(haze,at,at+PW);continue}
    // Rows far away use the averaged map: one step down each time a pixel covers twice as much.
    const cover=u*d/CH/4,lv=cover<1.2?-1:cover<2.6?0:cover<6?1:2
    if(lv<0)for(let i=0;i<PW;i++){out[at++]=x>=0&&y>=0&&x<M&&y<M?pal[big[(y*2|0)*2048+(x*2|0)]]:pal[pix[((y|0)&15)<<10|(x|0)&15]];x+=dx;y+=dy}
    else{const m=G.far[lv],e=m.w/M,p=m.px,w=m.w,edge=p[0];for(let i=0;i<PW;i++){out[at++]=x>=0&&y>=0&&x<M&&y<M?p[(y*e|0)*w+(x*e|0)]:edge;x+=dx;y+=dy}}
    if(d>300){const f=clamp((d-300)/1000,0,.85);for(let i=j*PW,e=i+PW;i<e;i++)out[i]=mix(out[i],haze,f)}
  }
  // Two covered runs. Lamp rows converge on the tunnel mouth.
  if(t.theme==='tunnel'&&(k.idx<118||k.idx>485||k.idx>204&&k.idx<410)){
    const roof=rgb('#151526'),tile=rgb('#38384e'),lamp=rgb('#fff1aa')
    rect(0,y0,W,hz-y0,roof)
    for(let x=0;x<160;x++){
      const end=hz-y0+Math.max(0,19-x*.145)
      for(const u of [x,319-x])rect(u,y0,1,end,tile)
    }
    for(let j=0;j<10;j++){
      const s=196/(62+j*58+((t.N-k.idx)*t.step%58)),y=hz-11*s
      for(const b of [-1,1]){
        const x=160+b*s*43
        rect(x-5*s,Math.max(y0,y),10*s,2*s,lamp)
        rect(160+b*s*64,hz+5*s,2*s,5*s,AMBER)
      }
    }
  }
  // Everything that stands up, furthest first.
  const L=[],add=(x,y,z,fn,shadow=0)=>{const px=x-ex,py=y-ey,d=px*cs+py*sn;if(d<34||d>700)return;const s=F/d,sx=W/2+(-px*sn+py*cs)*s;if(sx<-110||sx>W+110)return;L.push({d,s:s/2,sx,sy:hz+CH*s,z:z*s,fn,shadow})}
  const thing=(kind,f=0,yaw=0,scale=1)=>i=>{const s=LK.thing(kind,f,yaw);spr(s,i.sx,i.sy-i.z+2*i.s,Math.max(1.5,s.lw*i.s*scale),y0,bot)}
  for(const c of t.coins)if(c.on)add(c.x,c.y,2+Math.sin(r.frame*.1+c.x)*1,thing('coin',(r.frame>>3)&3),7)
  for(const p of t.posts)add(p.x+(p.wob?Math.sin(p.wob)*2:0),p.y,0,thing(p.kind,0,p.large?Math.PI:0,p.large?1.45:1.15),p.large?28:11)
  for(const p of t.posts)if(p.large){
    const u=r.frame%42/42
    add(p.x+Math.sin(u*5)*3,p.y,19+u*9,thing('smoke',u<.6?0:1))
  }
  for(const q of t.panels)if(q.on)add(q.x,q.y,3+Math.sin(r.frame*.08+q.x)*2,thing('parcel',0,r.frame*.05),12)
  for(const q of t.scenery)if((q.x-ex)*cs+(q.y-ey)*sn>54)add(q.x,q.y,0,q.kind==='sign'?i=>{const b=board(t.number<13?q.text%12:q.text);spr(b,i.sx,i.sy,Math.max(3,b.lw*i.s*.8),y0,bot,false,b.h/b.w)}:thing(q.kind,0,wrap(q.a+Math.PI-a),t.theme==='market'?1.32:t.number>=13?(q.kind==='seal'||q.kind==='tree'||q.kind==='bandstand'?1.9:1.35):q.kind==='gpo'?1.35:q.kind==='spire'&&t.theme==='dash'?1.48:1))
  if(t.theme==='boards'){
    // The thin ironwork can use one cached elevation at any approach angle.
    for(const q of t.arches)add(q.x,q.y,0,i=>{
      const b=LK.thing('hapenny'),width=Math.max(.08,Math.abs(Math.cos(q.a-a)))
      spr(b,i.sx,i.sy+2*i.s,b.lw*i.s*2*width,y0,bot,false,1/width)
    })
  }else if(t.theme==='college'){
    for(const q of t.arches)for(let j=-16;j<=16;j++){
      const g=j/16,off=g*q.w
      add(q.x-Math.sin(q.a)*off,q.y+Math.cos(q.a)*off,0,i=>{
        const s=i.s,y=i.sy,x=i.sx,w=q.w*s*.16,top=y-108*s
        const base=y-(Math.abs(j)>=15?0:50+36*Math.sqrt(1-g*g))*s
        rect(x-w/2,top,w,base-top,rgb(j%2?'#b8a489':'#c6b499'))
        rect(x-w/2,top,w,6*s,CREAM);rect(x-w/2,base-6*s,w,6*s,rgb('#eedcc1'))
      })
    }
  }else for(const q of t.arches)for(let g=-1;g<=1.001;g+=.0625){const x=q.x-Math.sin(q.a)*g*q.w,y=q.y+Math.cos(q.a)*g*q.w,z=26+26*Math.sqrt(1-g*g*.97);add(x,y,z,thing('span',0,wrap(q.a-a)));if(Math.abs(g)===1)for(let v=0;v<30;v+=10)add(x,y,v,thing('span',0,wrap(q.a-a)));if(Math.abs(g)===.5||!g)add(x,y,z+10,thing('lantern'))}
  for(const q of t.isles)if((q.x-ex)*cs+(q.y-ey)*sn>66)add(q.x,q.y,0,thing(q.mark),0)
  for(const m of t.movers)if(m.kind!=='tram'||m.run)add(m.x,m.y,m.z||0,thing(m.kind,m.traffic?0:(r.frame>>3)&1,wrap(m.a+(m.traffic||m.kind==='crab'?0:Math.PI/2*(m.dir||1))-a),m.traffic?1.6:t.number>=13?1.5:1),m.kind==='tram'?0:13)
  for(const z of t.zones){
    const w=LK.cycle(z,r.frame),span=t.hw[z.i],at=(off,up,draw)=>add(z.x-Math.sin(z.a)*off*z.side,z.y+Math.cos(z.a)*off*z.side,up,draw)
    if(z.kind==='wave'){
      for(let j=0;j<9;j++){
        const off=span-(span-5)*w*j/8
        at(off,0,i=>{
          const s=i.s,h=s*(5+12*w+Math.sin(j+r.frame*.09)*2),x=i.sx-6*s
          rect(x,i.sy-h,12*s,h,BLUE);rect(x,i.sy-h,12*s,h*.5,LK.COL.SKY)
          rect(x,i.sy-h,12*s,3*s,CREAM)
          rect(x+3*s,i.sy-h-3*s,6*s,4*s,CREAM)
          rect(x+5*s,i.sy-h-(5+5*w)*s,2*s,2*s,CREAM)
        })
      }
    }else if(z.kind==='gate'){
      for(let j=0;j<=10;j++)at(5+(span-5)*j/10,32*(1-w),i=>{
        const s=i.s,y=i.sy-i.z,x=i.sx
        rect(x-2*s,y-64*s,4*s,64*s,INK);rect(x-s,y-64*s,s,60*s,LK.COL.GREY)
        for(const v of [10,33,55])rect(x-6*s,y-v*s,12*s,5*s,INK)
        rect(x-4*s,y-10*s,8*s,3*s,j%2?AMBER:CREAM)
      })
    }
  }
  for(const v of t.vents)if(v.on||v.warn)add(v.x,v.y,0,v.on?thing('steam',(r.frame>>2)&3):thing('smoke',(r.frame>>3)&1))
  for(const e of r.ents)add(e.x,e.y,e.z,thing(e.kind,(r.frame>>2)&(e.kind==='gull'?3:7),e.kind==='gull'?wrap((e.a||0)-a):e.kind==='lemonade'?r.frame*.15:e.kind==='keg'?Math.atan2(e.vy,e.vx)-a:0),e.kind==='grease'||e.kind==='dip'?0:11)
  for(const p of r.karts){
    if(p.bye&&(p!==k))continue
    if(p.door&&!p.spin&&!p.fall)add(p.x-Math.sin(p.a)*10*p.doorSide,p.y+Math.cos(p.a)*10*p.doorSide,p.z,thing('door',0,wrap(p.a-a)),10)
    add(p.x,p.y,Math.max(0,p.z)+(p.spin?Math.abs(Math.sin(p.spin*.11))*7:0),i=>{
      const lean=p.slide?p.slide:Math.abs(p.s)>.6?Math.sign(p.s):0,yaw=p.a+p.view-a+(p.slide?p.slide*.28:clamp((p.slip||0)*1.5,-.6,.6))
      const n=(p===k&&!p.small&&Math.abs(i.s-1.3)<.03?44:34*i.s*(p.small?.6:1)),sink=p.fall&&p.fall<50?p.fall/50:0
      const joy=p.v>.3&&(r.frame>>2)&1&&!p.z?1:0,wet=p.surf===S.ROUGH||p.surf===S.DEEP?joy:0
      const road=LK.SURFACES[p.surf],moving=p.v>.6&&!p.z&&!p.fall
      const shake=moving&&road?.shake?road.shake*((r.frame>>(p.surf===S.BOARD?1:2))&1):0
      if(moving&&p===k&&(road?.spray||road?.dust))for(const side of [-1,1])for(let j=0;j<6;j++){
        const u=(r.frame+j*3)%17/17,x=i.sx+side*n*(.29+u*.29),y=i.sy+n*(.09-.22*Math.sin(u*3.14)+j*.014)
        if(y<bot-2)rect(x,y,1.5,road.dust?1:2,road.dust?rgb('#b48130'):j%2?CREAM:rgb('#82caee'))
      }
      if(sink>.6&&t.theme==='skyway')return
      if(sink>.6)spr(LK.thing('splash',(p.fall>>2)&3),i.sx,i.sy,n,y0,bot)
      else spr(LK.kartFrame(p.d,yaw,lean),i.sx,i.sy-i.z+n*.12-wet-shake-(p.v>.5&&(r.frame>>2)&1?.5:0)+sink*n*.5,n,y0,Math.min(bot,sink?i.sy+n*.1:bot),p.bye>0||p.safe&&(r.frame>>1)&1)
      if(p.money&&(p.money>60||(r.frame>>2)&1))for(let q=0;q<5;q++){const u=(r.frame*2+q*13)%30,x=i.sx+Math.sin(q*2.4+r.frame*.1)*n*.55|0,y=i.sy-u*n*.036|0,z=n>24?3:2;if(y>y0+14&&y<bot-3)rect(x,y,z-1,z,[AMBER,rgb('#ff5c1c'),CREAM][q%3])}
      const loose=!p.ghost&&LK.loose(p)
      if((loose||p.boost)&&!p.z)for(const e of [-1,1])spr(LK.thing('smoke',(r.frame>>2)&1),i.sx+e*n*.33,i.sy+n*.16,Math.max(2,n*(p.boost||p.slideT>70?.28:.24)),y0,bot)
      if(loose&&!p.boost)for(let q=0;q<3;q++){const u=(r.frame+q*5)%15/15,w=-Math.sign(p.slide||p.slip);spr(LK.thing('smoke',q&1),i.sx+w*n*(.3+u*.55),i.sy+n*(.14-u*.2),Math.max(2,n*(.2+u*.22)),y0,bot,true)}
      // What they are holding, up beside the head, bobbing so you notice it.
      const it=p.hold?p.hold.id:p.item&&!p.roul?p.item:null
      if(it&&p!==k&&!p.ghost&&!p.fall){const w=LK.HAS(it)?LK.thing(it,(r.frame>>2)&3):LK.icon(it),b=Math.max(4,Math.round(n*(p===k?.4:.5)));spr(w,i.sx-n*.52,i.sy-i.z-n*.42+Math.sin(r.frame*.25)*n*.05,b,y0,bot)}
      if(p.spin)for(let q=0;q<3;q++){const g=r.frame*.2+q*TAU/3,x=i.sx+Math.cos(g)*n*.45|0,y=i.sy-i.z-n*.95+Math.sin(g)*n*.12|0;if(y>y0+14&&y<bot-3)rect(x-1,y-1,3,3,q&1?AMBER:CREAM)}
      if(p.pop&&r.frame-p.pop.from<48&&(p===k||n>24)){const u=r.frame-p.pop.from,big2=p===k?2:1,y=i.sy-i.z-n*1.05-Math.min(14,u)*.8;if(y>y0+15)text(p.pop.text,clamp(i.sx,50,W-50),y-7*big2,p===k?AMBER:CREAM,big2,INK,1)}
      if(p.fall>50)spr(LK.thing('gull',(r.frame>>2)&3,wrap(p.a-a)),i.sx,i.sy-i.z-n*.62,Math.round(n*1.1),y0,bot)
    },p.fall?0:20)
  }
  L.sort((p,q)=>q.d-p.d)
  for(const i of L){
    if(i.shadow){const w=i.shadow*i.s*(i.z>0?.85:1)*1.7,hh=Math.max(1,w*.24),cx=i.sx*2,cy=i.sy*2;for(let j=Math.max(y0*2,cy-hh|0);j<Math.min(bot*2,cy+hh);j++){const e=1-((j-cy)/hh)**2;if(e<=0)continue;const v=w*Math.sqrt(e);for(let x=Math.max(0,cx-v|0);x<Math.min(PW,cx+v);x++)out[j*PW+x]=mix(out[j*PW+x],INK,Math.min(.42,(e-((x-cx)/w)**2)*1.4+.04))}}
    i.fn(i)
  }
  if(t.theme==='cliff')for(const z of t.zones){
    const g=(k.idx-z.i+t.N)%t.N
    if(g<27||g>t.N-34)text(z.side>0?'WIND >>>':'<<< WIND',o.phone?W/2:44,o.phone?y0+21:bot-32,CREAM,1,INK,1)
  }
  if(q.rain)for(let i=0;i<(q.night?38:14);i++){const x=(i*97+r.frame*3)%W,y=y0+(i*53+r.frame*9)%(h-6);for(let j=0;j<12;j++){const at=(y*2+j|0)*PW+((x*2+PW-(j>>1))%PW);out[at]=mix(out[at],0xffffffff,q.night?.31:.22)}}
}
// ---- the whole course, laid out like a table top, with everybody on it
const tables=new Map()
function table(t,h){
  if(tables.has(t.number))return tables.get(t.number)
  let x0=1e9,x1=0,y0=1e9,y1=0;for(let i=0;i<t.N;i++){const e=t.hw[i]+22;x0=Math.min(x0,t.x[i]-e);x1=Math.max(x1,t.x[i]+e);y0=Math.min(y0,t.y[i]-e-14);y1=Math.max(y1,t.y[i]+e)}
  const cx=(x0+x1)/2,s1=Math.min(.42,(W-12)/(x1-x0)),s0=s1*.74,K=(y1-y0)/(1/s0-1/s1),h2=h*2,px=new Uint32Array(PW*h2),scale=y=>1/(1/s0-(y-y0)/K)
  // Only what matters: road, its edge, water and quiet land.
  const th=t.th,S1=S,land=mix(rgb(th.deep[0]),INK,.3),edge=mix(rgb(th.rough[0]),land,.35),road=mix(rgb(th.road[0]),CREAM,.22),wet=mix(t.base[t.anim.water[0]],INK,.12)
  const kind=(x,y)=>{const f=t.surf[clamp(y|0,0,M-1)*M+clamp(x|0,0,M-1)];return f===S1.WATER?wet:f===S1.WALL||f===S1.DEEP?land:f===S1.ROUGH||f===S1.TIDE?edge:road}
  for(let j=0;j<h2;j++){
    const s=s0+(s1-s0)*j/(h2-1),sb=s0+(s1-s0)*(j+1)/(h2-1),ya=y0+K*(1/s0-1/s),yb=y0+K*(1/s0-1/sb)
    for(let i=0;i<PW;i++){let r=0,g=0,b=0;for(let q=0;q<2;q++)for(let v=0;v<2;v++){const c=kind(cx+((i+q/2)/2-W/2)/s,ya+(yb-ya)*v/2);r+=c&255;g+=c>>>8&255;b+=c>>>16&255}
      px[j*PW+i]=(0xff000000|(b>>2)<<16|(g>>2)<<8|r>>2)>>>0}
  }
  const o={px,at:(x,y)=>{const s=scale(y);return [W/2+(x-cx)*s,(s-s0)/(s1-s0)*(h-1),s/s1]}};tables.set(t.number,o);return o
}
const disc=(x,y,r,c)=>{x*=2;y*=2;r*=2;for(let j=Math.max(0,y-r-1|0);j<Math.min(PH,y+r+1);j++)for(let i=Math.max(0,x-r-1|0);i<Math.min(PW,x+r+1);i++){const e=clamp(r+.5-Math.hypot(i+.5-x,j+.5-y),0,1);if(e>0)out[j*PW+i]=e===1?c:mix(out[j*PW+i],c,e)}}
LK.course=(r,y0,h)=>{
  const t=r.track,m=table(t,h),f=r.frame
  out.set(m.px,y0*2*PW)
  {const i=0,a=m.at(t.x[i]-Math.sin(t.a[i])*t.hw[i],t.y[i]+Math.cos(t.a[i])*t.hw[i]),b=m.at(t.x[i]+Math.sin(t.a[i])*t.hw[i],t.y[i]-Math.cos(t.a[i])*t.hw[i]);for(let q=0;q<=20;q++)rect(a[0]+(b[0]-a[0])*q/20-.75,y0+a[1]+(b[1]-a[1])*q/20-.75,1.5,1.5,q&1?INK:CREAM)}
  for(const q of t.panels)if(q.on){const [a,b]=m.at(q.x,q.y);disc(a,y0+b,1.4,AMBER)}
  for(const q of t.isles){const [a,b]=m.at(q.x,q.y);spr(LK.thing(q.mark),a,y0+b+3,17,y0,y0+h)}
  for(const q of t.movers)if(q.kind==='tram'&&q.run){const [a,b]=m.at(q.x,q.y);spr(LK.thing('tram',0,wrap(q.a+Math.PI)),a,y0+b+3,28,y0,y0+h)}
  for(const e of r.ents){const [a,b]=m.at(e.x,e.y);spr(LK.thing(e.kind,0),a,y0+b+3-(e.z||0)*.2,e.kind==='gull'?14:9,y0,y0+h)}
  // Everybody is a small badge in their kart's colour. Badges nudge apart so none hide.
  const L=r.karts.filter(k=>!k.bye||k.player>=0).map(k=>{const [x,y]=m.at(k.x,k.y),me=k.player>=0&&!k.ghost;return {k,me,x,y,ox:x,oy:y,r:me?6.6:4.4}})
  for(let n=0;n<10;n++)for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);const w=(a.r+b.r)*.92;if(d>=w)continue;if(d<.01){dx=i-j;dy=.3;d=Math.hypot(dx,dy)}const e=(w-d)/d,s=a.me?0:b.me?1:.5;a.x-=dx*e*s;a.y-=dy*e*s;b.x+=dx*e*(1-s);b.y+=dy*e*(1-s)}
  L.sort((a,b)=>a.me-b.me||a.y-b.y)
  for(const i of L){
    const y=y0+clamp(i.y,i.r+1,h-i.r-1),x=clamp(i.x,i.r+1,W-i.r-1)
    disc(x,y,i.r+.9,i.me?INK:INK);disc(x,y,i.r,i.me?CREAM:rgb(LK.paint(i.k.d)[0]));if(i.me)disc(x,y,i.r-1.2,BLUE)
    spr(LK.face(i.k.d),x,y+i.r*.95,i.r*2.05,y0,y0+h,i.k.bye>0||i.k.ghost)
    if(i.me)for(let q=0;q<4;q++)rect(x-3.5+q,Math.max(y0,y-i.r-6)+q,7-q*2,1,AMBER)
  }
}
const SIGNS=[['ROADWORKS','SINCE 1998'],['BUS DUE','(IT IS NOT)'],['SLOW DOWN','YOU ARE GRAND'],['DIVERSION','GOOD LUCK'],['BEWARE OF','THE SEAGULLS'],['NO PARKING','EVEN YOU, JOE'],['SCENIC ROUTE','BY ACCIDENT'],['NEXT BUS','YESTERDAY'],['RAIN DUE','ALL YEAR'],['ROADWORKS','NEARLY 1999'],['GAP','<<< LEFT'],['GAP','RIGHT >>>'],
  ['NO WALKING','KARTS FINE'],['DUCKS HAVE','RIGHT OF WAY'],['SEALS WANT','YOUR CHIPS'],['LIGHT AT END','IS A LORRY'],
  ['FREE WASH','NO DRYER'],['GATE EVERY','4 SECONDS'],['TOLL DUE','AGAIN!'],['SEA WIND','RIGHT >>>'],['SEA WIND','<<< LEFT'],
  ['LATE AGAIN?','TRY A DEGREE'],['SWANS OWN','THE PLACE'],['MIND THE','ROYAL PAIN'],['TOLL DUE','IN CHIPS']],boards={}
function board(n){
  n%=SIGNS.length;if(boards[n])return boards[n]
  const l=SIGNS[n],w=Math.max(...l.map(q=>LK.width(q)))+10,h=52,px=new Uint32Array(w*h),Y=rgb('#ffe030')
  const box=(x,y,a,b,c)=>{for(let j=y;j<y+b;j++)px.fill(c,j*w+x,j*w+x+a)}
  box(8,24,4,28,INK);box(w-12,24,4,28,INK);box(0,0,w,28,INK);box(2,2,w-4,24,Y)
  l.forEach((s,q)=>{let x=Math.round((w-LK.width(s))/2);for(const ch of s){const g=glyph[ch];if(g)for(let i=0;i<5;i++)for(let j=0;j<7;j++)if(g[i]>>j&1)px[(5+q*11+j)*w+x+i]=INK;x+=6}})
  return boards[n]={w,h,px,lw:w}
}
const TH=['','ST','ND','RD','TH','TH','TH','TH','TH']
// ---- race information: four small things in the corners and nothing else
LK.hud=(r,k,y0,h,o={})=>{
  const {NAVY}=LK.COL,f=r.frame,big=false,bot=y0+h,time=k.finish||Math.max(0,f-LK.GO)
  if(!o.phone){
  text(LK.clock(time),W-6,y0+5,AMBER,1,INK,2);text('LAP '+clamp(k.lap,1,r.laps)+'/'+r.laps,W-60,y0+5,CREAM,1,INK,2)
  if(k.item||k.roul){
    // A reel: pictures roll past, slow down, and the name lands beside it.
    const S0=26,x=4,y=y0+3,ids=LK.ITEM_IDS,sz=21
    if(k.item&&!k.roul&&!k.gotAt)k.gotAt=f;if(!k.item)k.gotAt=0
    LK.panel(x,y,S0,S0,NAVY,k.roul?LK.COL.GREY:AMBER)
    if(k.roul){const p=(110-k.roul)*(.3+k.roul*.0012),q=Math.floor(p),e=p-q;for(const v of [0,1])spr(LK.icon(ids[(q+v)%ids.length],sz),x+S0/2,y+S0-3+(e-v)*S0,sz,y+2,y+S0-2)}
    else{spr(LK.icon(k.item,sz),x+S0/2,y+S0-3,sz,y0,bot);if(k.item==='teapot')text('X'+(k.uses||3),x+S0+3,y+S0-8,CREAM,1,INK)
      if(f-k.gotAt<170){k.talk=null;text(LK.ITEMS[k.item].name+(k.player?': PRESS V':': PRESS Z'),x+S0+5,y+3,AMBER,1,INK);text(LK.ITEMS[k.item].hint,x+S0+5,y+14,CREAM,1,INK)}}
  }else k.gotAt=0
  if(!r.solo){
    text(k.rank,W-22,bot-26,k.rank===1?AMBER:CREAM,3,INK)
    spr(LK.thing('coin',0),W-49,bot-3,13,y0,bot);text(k.coins,W-43,bot-12,CREAM,1,INK)
    if(o.lives!==undefined&&f<LK.GO)text('GOES LEFT '+o.lives,W-6,y0+16,CREAM,1,INK,2)
  }
  }
  // Power bar: length tells you, and it says LOW when it matters.
  if(!o.phone&&!k.finish){
    const low=k.power<=25,x=6,y=bot-12,n=Math.round(k.power*.6)
    LK.panel(x,y,64,9,INK,k.plug>0?LK.COL.SKY:low&&f>>3&1?CREAM:LK.COL.GREY)
    rect(x+2,y+2,n,5,k.plug>0?LK.COL.SKY:low?CREAM:AMBER)
    for(const q of [20,40,60,80])rect(x+2+q*.6,y+2,1,5,INK)
    text(k.plug>0?'CHARGING':low?'LOW POWER':k.item||k.roul?'POWER':'Z: BOOST',x,y-9,CREAM,1,INK)
  }
  // The marshal and her sign.
  const lady=(x,y,sign,col)=>{spr(LK.thing('marshal',(f>>2)&3,Math.PI),x,y+Math.sin(f*.08)*2,40,y0,bot);const sx=x+26,sy=y-30+Math.sin(f*.08)*2|0;rect(sx-1,sy+11,2,22,CREAM);for(let j=-11;j<=11;j++){const e=Math.sqrt(121-j*j)|0;rect(sx-e-1,sy+j,e*2+3,1,INK);const g=Math.sqrt(Math.max(0,81-j*j))|0;if(Math.abs(j)<=9)rect(sx-g,sy+j,g*2+1,1,col)}text(sign,sx+1,sy-3,INK,1,0,1)}
  const ly=y0+70+(o.phone?(h-111)*.6:0)
  if(f<LK.GO+50){
    const n=f<70?0:f<120?1:f<170?2:f<LK.GO?3:4
    lady(W/2-60-(f>LK.GO?(f-LK.GO)*3:0),ly,n<4?String(3-Math.min(2,Math.max(0,n-1))):'GO',n===4?LK.COL.SKY:AMBER)
    // Three lamps fill left to right, then all turn blue with a tick shape: position tells you, not colour.
    for(let i=0;i<3;i++){const x=W/2-6+i*20,y=ly-34;LK.panel(x,y,17,17,n===4?BLUE:i<n?AMBER:NAVY,INK);if(n===4)text('>',x+6,y+5,CREAM)}
  }else if(k.wrong>50)lady(W/2-12,ly,'NO',CREAM)
  else if(!k.finish&&k.lap>1&&f-LK.GO-k.lapAt<110)lady(W/2-90+(f-LK.GO-k.lapAt)*1.4,ly,k.lap===r.laps?'END':k.lap+'/'+r.laps,k.lap===r.laps?CREAM:AMBER)
  // Heckles: one line along the top edge, clear of the road, and never on top of anything else.
  if(k.talk&&f-k.talk.from<85&&!k.finish&&k.wrong<=50&&!k.roul&&!(k.item&&f-k.gotAt<100)&&!(k.pop&&f-k.pop.from<48)){
    const x=o.phone?72:34;spr(LK.face(k.talk.d,1),x+7,y0+30,16,y0,bot);text(k.talk.text,x+17,y0+19,CREAM,1,INK)
  }
  if(k.wrong>50)text('WRONG WAY',W/2,ly+4,CREAM,2,INK,1)
  if(k.finish)text(r.solo?'FINISHED':'HOME '+k.rank+TH[k.rank],W/2,y0+(big?62:48),AMBER,big?3:2,INK,1)
}
LK.TH=TH
LK.vista=(theme,f,horizon=150)=>backdrop(sky(theme),0,horizon,f*.0012,f)
})()
