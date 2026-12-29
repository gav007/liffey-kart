'use strict'
// Every kart, creature and lost bone is a little solid model, drawn to pixels here at any angle.
;(()=>{
const {rgb,mix,clamp}=LK
const E=(x,y,z,a,b,c,col,o)=>({t:0,x,y,z,a,b,c,col,...o})   // egg
const B=(x,y,z,a,b,c,col,o)=>({t:1,x,y,z,a,b,c,col,...o})   // box, half sizes
const C=(x,y,z,r,l,ax,col,o)=>({t:2,x,y,z,a:r,b:l,c:ax,col,...o}) // drum, half length, axis 0 x, 1 y, 2 z
const INK=rgb('#181420'),LX=-.42,LY=.70,LZ=.58
const tones={},tone=h=>tones[h]||(tones[h]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)])
// Draws a model at any angle: smooth light, a soft dark line round it, and clean edges.
// size is in screen units; the picture is stored at twice that or more. Each part only visits its own pixels.
LK.shoot=(parts,size,yaw,o={})=>{
  const out=Math.round(size*(o.res||2)),SS=2,N=out*SS,NN=N*N
  const dep=new Float32Array(NN).fill(1e9),ids=new Int16Array(NN).fill(-1),nX=new Float32Array(NN),nY=new Float32Array(NN),nZ=new Float32Array(NN)
  const ph=o.pitch??.24,cp=Math.cos(ph),sp=Math.sin(ph),cy=Math.cos(yaw),sy=Math.sin(yaw),k=(o.view||34)/N,mid=o.mid??13
  const R=[cy,sy,0],F=[-sy*cp,cy*cp,-sp],U=[-sy*sp,cy*sp,cp]
  parts.forEach((p,id)=>{
    const rad=p.t===0?Math.max(p.a,p.b,p.c):p.t===1?Math.hypot(p.a,p.b,p.c):Math.hypot(p.a,p.b),pu=R[0]*p.x+R[1]*p.y,pv=U[0]*p.x+U[1]*p.y+U[2]*(p.z-mid)
    const i0=Math.max(0,Math.floor((pu-rad)/k+N/2)),i1=Math.min(N-1,Math.ceil((pu+rad)/k+N/2)),j0=Math.max(0,Math.floor(N/2-(pv+rad)/k)),j1=Math.min(N-1,Math.ceil(N/2-(pv-rad)/k))
    const q=p.c,e=(q+1)%3,g=(q+2)%3,A2=p.t===2?F[e]*F[e]+F[g]*F[g]:0,fa=F[0]/p.a,fb=F[1]/p.b,fc=F[2]/p.c,AA=fa*fa+fb*fb+fc*fc
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const u=(i+.5-N/2)*k,v=(N/2-j-.5)*k,x=R[0]*u+U[0]*v-F[0]*90-p.x,y=R[1]*u+U[1]*v-F[1]*90-p.y,z=U[2]*v-F[2]*90+mid-p.z,at=j*N+i,best=dep[at]
      if(p.t===0){
        const X=x/p.a,Y=y/p.b,Z=z/p.c,H=X*fa+Y*fb+Z*fc,D=H*H-AA*(X*X+Y*Y+Z*Z-1);if(D<0)continue
        const s=(-H-Math.sqrt(D))/AA;if(s>=best)continue
        dep[at]=s;ids[at]=id;nX[at]=(X+fa*s)/p.a;nY[at]=(Y+fb*s)/p.b;nZ[at]=(Z+fc*s)/p.c
      }else if(p.t===1){
        const w=[x,y,z],h=[p.a,p.b,p.c];let lo=-1e9,hi=1e9,ax=0
        for(let c=0;c<3;c++){const f=F[c];if(Math.abs(f)<1e-6){if(Math.abs(w[c])>h[c])lo=2e9;continue}
          let s0=(-h[c]-w[c])/f,s1=(h[c]-w[c])/f;if(s0>s1){const t=s0;s0=s1;s1=t}if(s0>lo){lo=s0;ax=c}if(s1<hi)hi=s1}
        if(lo>hi||lo>=best)continue
        // Corners catch the light as if they were rounded off.
        const m=[0,0,0];m[ax]=-Math.sign(F[ax]);for(let c=0;c<3;c++)if(c!==ax){const r=(w[c]+F[c]*lo)/h[c],b=Math.max(0,Math.abs(r)-(1-Math.min(.6,1.1/h[c])))/Math.min(.6,1.1/h[c]);m[c]=Math.sign(r)*b*b*.9}
        dep[at]=lo;ids[at]=id;nX[at]=m[0];nY[at]=m[1];nZ[at]=m[2]
      }else{
        const w=[x,y,z],H=w[e]*F[e]+w[g]*F[g],D=H*H-A2*(w[e]*w[e]+w[g]*w[g]-p.a*p.a);let b=best,m=null
        if(A2>1e-6&&D>=0){const s=(-H-Math.sqrt(D))/A2;if(s<b&&Math.abs(w[q]+F[q]*s)<=p.b){b=s;m=[0,0,0];m[e]=w[e]+F[e]*s;m[g]=w[g]+F[g]*s}}
        if(Math.abs(F[q])>1e-6){const s=(-Math.sign(F[q])*p.b-w[q])/F[q],X=w[e]+F[e]*s,Y=w[g]+F[g]*s;if(s<b&&X*X+Y*Y<=p.a*p.a){b=s;m=[0,0,0];m[q]=-Math.sign(F[q])}}
        if(m){dep[at]=b;ids[at]=id;nX[at]=m[0];nY[at]=m[1];nZ[at]=m[2]}
      }
    }
  })
  const col=new Uint8Array(NN*3),ink=o.line??2.2,cr=o.crease||2.4
  for(let at=0;at<NN;at++){
    const id=ids[at];if(id<0)continue
    const p=parts[id],c=tone(p.col);let r=c[0],g=c[1],b=c[2]
    if(!p.flat){
      const x=nX[at],y=nY[at],z=nZ[at],l=Math.hypot(x,y,z)||1,a=(x*R[0]+y*R[1])/l,d=(x*U[0]+y*U[1]+z*U[2])/l,e=-(x*F[0]+y*F[1]+z*F[2])/l
      const lit=a*LX+d*LY+e*LZ;let t=clamp((lit+.3)/.95,0,1);t=t*t*(3-2*t)
      const hi=Math.max(0,lit-.62)*.55+(p.sh||0)*Math.pow(Math.max(0,a*-.24+d*.42+e*.87),26),rim=Math.pow(1-clamp(e,0,1),3)*.16*(d>0?1:.3)
      r=r*(.54+.46*t);g=g*(.48+.52*t);b=b*(.6+.4*t);const w=Math.min(.85,hi+rim);r+=(255-r)*w;g+=(252-g)*w;b+=(244-b)*w
    }
    col[at*3]=r;col[at*3+1]=g;col[at*3+2]=b
  }
  // Lines: round the outside in a deep shade of the part it touches, and softly where one part sits in front of another.
  const fin=new Uint8Array(NN*4),ri=Math.ceil(ink)
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const at=j*N+i,f=at*4
    if(ids[at]>=0){
      let dark=0;for(const q of [i?at-1:at,i<N-1?at+1:at,j?at-N:at,j<N-1?at+N:at])if(ids[q]>=0&&ids[q]!==ids[at]&&dep[at]-dep[q]>cr&&!parts[ids[at]].flat)dark=.5
      fin[f]=col[at*3]*(1-dark);fin[f+1]=col[at*3+1]*(1-dark);fin[f+2]=col[at*3+2]*(1-dark*.85);fin[f+3]=255;continue
    }
    let near=1e9,who=-1
    for(let b=-ri;b<=ri;b++){const y=j+b;if(y<0||y>=N)continue;for(let a=-ri;a<=ri;a++){const x=i+a;if(x<0||x>=N)continue;const dd=a*a+b*b;if(dd<near&&dd<=ink*ink&&ids[y*N+x]>=0){near=dd;who=y*N+x}}}
    if(who>=0){fin[f]=col[who*3]*.16+16;fin[f+1]=col[who*3+1]*.14+12;fin[f+2]=col[who*3+2]*.18+22;fin[f+3]=255}
  }
  const px=new Uint32Array(out*out)
  for(let j=0;j<out;j++)for(let i=0;i<out;i++){
    let r=0,g=0,b=0,a=0;for(let y=0;y<SS;y++)for(let x=0;x<SS;x++){const f=((j*SS+y)*N+i*SS+x)*4;if(fin[f+3]){r+=fin[f];g+=fin[f+1];b+=fin[f+2];a++}}
    if(a)px[j*out+i]=((a*255/(SS*SS)|0)<<24|(b/a|0)<<16|(g/a|0)<<8|(r/a|0))>>>0
  }
  return {w:out,h:out,lw:size,px}
}
// Low and chunky: fat treaded tyres, a painted tub, exhausts, a bumper and a little number plate.
function chassis(c,c2,wide=0){
  const w=10.4+wide,T='#34343f',G='#1c1c26',H='#d4d8e2',o=[
    B(0,0,3.9,6.6+wide*.5,9.4,2.1,c,{sh:.5}),E(0,9.2,4.2,5,5.4,2.3,c,{sh:.6}),B(0,9.6,6,1.3,3.4,.5,c2),B(0,13.4,3,6.6,.9,1.1,c2,{sh:.4}),
    E(-6.4-wide*.5,-.2,4.4,2,6,1.9,c,{sh:.5}),E(6.4+wide*.5,-.2,4.4,2,6,1.9,c,{sh:.5}),
    B(0,-6.4,6.6,5.2,1,2.6,'#3c3c4c'),B(0,-9.4,4.6,5.6+wide*.5,1.3,2,c,{sh:.4}),C(0,-11.6,3,1,6.4+wide*.5,0,H,{sh:.6}),B(0,-11.4,5.2,2.5,.4,1.1,'#fff6d8'),B(0,-11.9,5.2,1.7,.1,.35,'#28304c',{flat:1}),
    ...[-1,1].flatMap(q=>[C(q*4.6,-11.6,6.6,1.2,1.5,1,H,{sh:.7}),C(q*4.6,-13.1,6.6,.75,.12,1,'#181420',{flat:1}),E(q*(5.4+wide*.4),-10.9,4.8,.9,.5,.7,'#ffb020')]),
    C(0,8.2,7.8,2.5,.4,1,'#5c6074'),C(0,8.7,7.8,1.7,.1,1,c)]
  for(const [x,y,z,r,l] of [[w,-6.8,4.7,4.7,2.8],[w-.4,7.8,3.9,3.9,2.3]])for(const q of [-1,1]){
    o.push(C(q*x,y,z,r,l,0,T),C(q*(x-l*.36),y,z,r+.06,.24,0,G),C(q*(x+l*.36),y,z,r+.06,.24,0,G),C(q*(x+l+.05),y,z,r*.62,.3,0,H,{sh:.6}),C(q*(x+l+.4),y,z,r*.42,.25,0,c2),E(q*(x+l+.6),y,z,.7,.4,.7,H))}
  return o
}
const eyes=(x,y,z,s=1,g=1.7)=>[-1,1].flatMap(q=>[E(x+q*g,y,z,.95*s,.6,1.25*s,'#14121c',{flat:1}),E(x+q*g-.3*s,y+.62,z+.45*s,.32*s,.12,.36*s,'#ffffff',{flat:1})])
const SKIN='#f8c8a0'
// Shared face: brows, eyes, nose and a mouth that tells you how it is going.
const face=(hx,z,m,skin=SKIN,o={})=>{
  const y=o.y||4.2,br=o.brow||'#5c3828',r=[E(hx,y+.9,z-.9,1.05,1.2,.95,o.nose||skin)]
  for(const s of [-1,1])r.push(E(hx+s*1.75,y+.05,z+.75,1.2,.5,m===2?.95:1.45,'#ffffff',{flat:1}),E(hx+s*1.55,y+.42,z+(m===2?.4:.65),.62,.3,.85,'#1c1828',{flat:1}),E(hx+s*1.4,y+.7,z+1,.22,.12,.26,'#ffffff',{flat:1}),
    B(hx+s*1.85,y+.25,z+(m===1?3.1:m===2?1.9:2.6),1.15,.35,.28,br),E(hx+s*3,y-.7,z-1.3,.95,.5,.65,o.blush||'#f49c88'),E(hx+s*(o.ear||4.3),-.2,z-.2,.8,1,1.25,skin))
  r.push(m===1?E(hx,y,z-2.9,1.8,.7,1.35,'#8c1c30',{flat:1}):m===2?E(hx,y-.1,z-3,1.4,.6,.35,'#702838',{flat:1}):E(hx,y,z-2.75,1.6,.6,.55,'#a02c3c',{flat:1}))
  if(m===1)r.push(B(hx,y+.62,z-2.2,1.2,.12,.35,'#ffffff',{flat:1}))
  return r}
const arms=(l,f,m,sleeve,skin=SKIN,w=5.4)=>[-1,1].flatMap(s=>m===1?[E(l+s*(w+.8),-.4,14.6,1.7,1.8,3.8,sleeve),E(l+s*(w+1.8),0,19.4+(f?s:-s)*.7,1.7,1.6,1.8,skin),E(l+s*(w+.6),.8,20,.7,.7,1.1,skin)]
  :m===2?[E(l*.6+s*w,-.2,8.8,1.7,1.9,3.4,sleeve),E(l*.6+s*w,.4,5.8,1.2,1.2,1.2,skin)]
  :[E(l*.6+s*w,.2,11.2,2,2.4,2.4,sleeve),E(l*.5+s*(w-.6),3.6,10,1.55,3,1.55,sleeve),E(l*.4+s*(w-2.1),7,9.8,1.3,1.4,1.4,skin)])
const BODY={
  buddy(l,f,m){
    // Westie crossed with Bichon: a white cloud of curls, small pricked ears, a scruffy beard and a black nose.
    const W='#fffaf2',P='#f4b0ba',D='#efe4d2',N='#2468e8',hx=l*1.2,z=17.4-(m===2?1.4:0)+(m===1?f*.8:0),o=[]
    o.push(E(l*.5,-1,8.6,5.8,5,5,W),E(hx,0,z,5.9,5.3,5.2,W))
    // Curls: round the back and crown in rows, leaving the face clear.
    for(const [q,n,r,u] of [[-3,6,4.1,2.9],[.6,6,4.2,3]])for(let i=0;i<n;i++){const g=-Math.PI*1.16+Math.PI*1.32*i/(n-1);o.push(E(hx+Math.cos(g)*r,Math.sin(g)*r*.8,z+q+(i&1?.4:-.3)+(i&1?f*.3:0),u,u*.85,u*1.05,W))}
    o.push(E(hx-1.5,-.6,z+4.7,2.3,2.5,1.8,W),E(hx+1.6,-.4,z+4.6,2.2,2.5,1.8,W),E(hx,1.6,z+4.5,2,2,1.6,W))
    for(const q of [-1,1])o.push(E(hx+q*3.7,-.4,z+5.9,1.9,1.1,2.6,W),E(hx+q*4.05,-.4,z+8,1,.7,1.7,W),E(hx+q*3.8,.55,z+6.4,.95,.35,1.8,P),E(hx+q*3.8,-1.35,z+6.2,.9,.3,1.5,D))
    o.push(E(hx,4,z-2.4,3.4,2.7,2.2,W),E(hx-2.2,4.4,z-3.8,1.7,1.7,1.9,D),E(hx+2.2,4.4,z-3.8,1.7,1.7,1.9,D),E(hx,4.8,z-4.8,1.7,1.7,1.8,W),E(hx,6.9,z-1.2,1.45,.8,1.05,'#14121c',{sh:1}),
      m===2?E(hx,6.5,z-3.2,1,.5,.3,'#702838',{flat:1}):E(hx,6.7,z-3.4,1,.6,m===1?1.4:.8,'#f06c88',{flat:1}),...eyes(hx,4.9,z+1.1,1.15,2.5),E(hx-2.5,4.2,z+3,1.5,1.2,.8,W),E(hx+2.5,4.2,z+3,1.5,1.2,.8,W))
    // Neckerchief, tied at the front with the point down his back.
    o.push(E(l*.6,-.4,12,5.7,5.1,1.7,N),...[0,1,2,3].map(i=>B(l*.6,-5.4-i*.12,11.4-i*1.3,3.2-i*.85,.5,.7,N)),...[[-1.7,11.3],[1.7,11.3],[0,9.8]].map(([x,q])=>E(l*.6+x,-6.1,q,.45,.25,.45,'#ffffff',{flat:1})))
    o.push(E(l*.5+(f?.8:-.8),-7.4,9.4,1.6,1.7,2.4,W),E(l*.5+(f?1.6:-1.6),-7.9,12,1.3,1.3,2,W),...[-1,1].flatMap(q=>m===1?[E(q*6,1,16,1.7,1.7,3.4,W)]:[E(l*.5+q*4.4,3.2,9.6,1.7,3.2,1.7,W),E(l*.4+q*3.2,6.6,9.6,1.5,1.4,1.4,W)]))
    return o},
  deirdre(l,f,m){
    const hx=l*1.2,z=17-(m===2?1.4:0),N='#24408c'
    return [E(l*.6,-1.2,9.4,8.2,5.6,6.8,N),E(l*.7,-1.8,13.4,6.6,5,3,'#ff7ca8'),B(l*.6,-6.6,9,.5,.4,5,'#ff7ca8'),E(hx,.4,z,4.4,4.1,4.3,SKIN),E(hx-2.9,3.4,z-1,1.1,.7,.9,'#f08c88'),E(hx+2.9,3.4,z-1,1.1,.7,.9,'#f08c88'),
      E(hx,-.4,z+3.2,5.3,5,3.4,'#ffd23c'),...[-3.6,-1.2,1.2,3.6].map(x=>E(hx+x,-1.2,z+3.6,.8,4.5,3,'#ffb820')),E(hx-1.8,-3.6,z-2,2.2,1.3,2,'#b05c30'),E(hx+1.8,-3.6,z-2,2.2,1.3,2,'#b05c30'),C(hx,-.4,z+1.8,5.4,1,2,'#ffffff'),E(hx,-.4,z+7.6,2.9,2.9,2.8,'#ffffff'),...face(hx,z-.4,m),...arms(l,f,m,N,SKIN,7),
      C(l+8,-3.4,14.6+(m===1?6:0),1.9,3,2,'#c8d0dc'),C(l+8,-3.4,18+(m===1?6:0),1.5,.9,2,'#e84c28')]},
  builder(l,f,m){
    const hx=l*1.2,z=16.8-(m===2?1.6:0),O='#ff8420'
    return [E(l*.6,-.8,9.4,7,5.4,6,O),B(l*.6-3,-.8,9.6,.9,5.8,5,'#f4ffc0'),B(l*.6+3,-.8,9.6,.9,5.8,5,'#f4ffc0'),B(l*.6,-.8,8,7,5.6,.8,'#f4ffc0'),E(hx,.2,z,4.7,4.3,4.4,SKIN),E(hx,2.8,z-2.6,3.6,2.2,2,'#8c5c40'),
      E(hx,-.2,z+2.8,5.4,5.2,3.6,'#ffd820'),C(hx,.6,z+2,6,.6,2,'#ffd820'),B(hx,-.2,z+5.8,.8,4.2,.8,'#fff0a0'),...[-2.4,2.4].map(x=>B(hx+x,-.2,z+5.3,.5,3.8,.6,'#fff0a0')),B(hx,-5.2,z+1.6,1.5,.4,.7,'#30303c'),E(hx-2.2,-3.6,z-2.2,1.8,1.4,1.6,'#8c5c40'),E(hx+2.2,-3.6,z-2.2,1.8,1.4,1.6,'#8c5c40'),...face(hx,z-.6,m),...arms(l,f,m,O,SKIN,6.4),
      // A plank that is not tied down.
      B(l*.6+6.6,-3,19+(f?.5:0),1.3,11,.8,'#d8a058'),B(l*.6+6.6,-13.6,18,1.2,.5,1.3,'#e8442c')]},
  influencer(l,f,m){
    const hx=l*1.4,z=17-(m===2?1.8:0),P='#ff78b8',up=m===1?3:0
    return [E(l*.6,-1,9.4,4.8,3.8,5.4,'#ffffff'),B(l*.6,-1,8,5,4,.9,P),E(hx,.4,z,4.1,3.9,4.4,'#e8a878'),E(hx,-1.4,z+1.8,5,4.2,3.8,'#ffd860'),...[-3.4,-1.2,1.2,3.4].map((x,i)=>E(hx+x,-4,z-2.4-(i%2),1.5,1.3,5.2,i%2?'#ffe998':'#ffd860')),C(hx,-1,z+3.6,5,.45,0,'#ff5ca4'),E(hx-3.6,-2.6,z-4,2,2.2,5,'#ffe078'),E(hx+3.6,-2.6,z-4,2,2.2,5,'#ffe078'),
      ...face(hx,z-.6,m,'#e8a878',{y:3.9}),B(hx,4.4,z+.4,3.9,.6,1.5,m===2?'#40304c':'#241c34'),B(hx-1.7,4.9,z+.8,.8,.3,.4,'#ffffff',{flat:1}),E(hx,4.3,z-3.2,1.4,.8,.8,'#f03c78'),...arms(l,f,m,'#ffffff','#e8a878',5),
      C(l+6.6,1,16+up,.5,5.6,2,'#c8d0dc'),B(l+6.6,1,23+up,2,.8,3,'#28243c'),B(l+6.6,.1,23+up,1.5,.3,2.3,f?'#a8f0ff':'#ffffff',{flat:1}),B(l+6.6,1.9,23+up,1.5,.3,2.3,f?'#a8f0ff':'#ffffff',{flat:1})]},
  trackie(l,f,m){
    const hx=l*1.6,z=16.8-(m===2?2:0),G='#a0a8bc'
    return [E(l*.6,-1,9.2,5.8,4.6,5.6,G),B(l*.6-5,-1,9.6,.9,3,4.4,'#2858d0'),B(l*.6+5,-1,9.6,.9,3,4.4,'#2858d0'),E(l*.7,-3.6,13.4,4.6,2.6,2.6,'#8088a0'),E(hx,.4,z,4.2,4,4.3,SKIN),E(hx,-.4,z+2.8,4.7,4.5,2.9,'#2858d0'),B(hx+1.6,5.6,z+2.4,3.4,2.4,.6,'#1c3c98'),E(hx,-.4,z+5.8,.9,.9,.7,'#ffffff'),B(hx,-4.6,z+.9,2.2,.4,.6,'#1c3c98'),E(hx,-3.2,z-1.8,3.4,1.6,2,'#7c5030'),C(l*.6-2,-5.4,8,.35,2.4,2,'#ffffff'),C(l*.6+2,-5.4,8,.35,2.4,2,'#ffffff'),
      ...face(hx,z-.6,m),C(l*.7,2.6,12.4,3,.5,1,'#ffd23c'),...arms(l,f,m,G,SKIN,5.8),B(l*.6-5.8,-4.8,8.6,2.8,1.6,3,'#3c3048'),B(l*.6-.4,-5.8,12,5.4,.4,.7,'#3c3048')]},
  farmer(l,f,m){
    const hx=l*1.2,z=16.8-(m===2?1.6:0),T='#7c6840'
    return [E(l*.6,.6,9.2,6.4,4.6,5.8,T),B(l*.6,4.2,10.4,1.8,.6,3.6,'#f4ecd8'),B(l*.6,4.7,10,.8,.4,3,'#c03c3c'),E(hx,1.4,z,4.8,4.2,4.4,'#f4a888'),E(hx-3,4.4,z-1,1.2,.7,1,'#e8685c'),E(hx+3,4.4,z-1,1.2,.7,1,'#e8685c'),
      E(hx,.8,z+3.2,5.7,5.4,2,'#74845c'),E(hx,-2.6,z-.6,4.4,2.6,3,'#c87840'),B(hx,5,z+2.6,4,2,.6,'#48583c'),...face(hx,z-.6,m,'#f4a888',{y:5.4,brow:'#c8c0b4'}),...arms(l,f,m,T,SKIN,6),
      // The sheep. It did not want to come.
      E(0,-6.8,13,5,3.8,4.2,'#fffaf0'),E(-3.4,-8,15,2,2,2,'#ffffff'),E(3.4,-8,15,2,2,2,'#ffffff'),E(0,-9.8,17.4+f*.5,2.4,2.2,2.6,'#38303c'),E(-3,-9,18.6+f*.5,1.6,.8,.8,'#38303c'),E(3,-9,18.6+f*.5,1.6,.8,.8,'#38303c'),E(-1,-11.8,18+f*.5,.7,.5,.8,'#ffffff',{flat:1}),E(1,-11.8,18+f*.5,.7,.5,.8,'#ffffff',{flat:1}),E(0,-9.2,20+f*.5,2,1.8,1.2,'#ffffff')]},
  mammy(l,f,m){
    const hx=l*1.2,z=16.8-(m===2?1:0),up=m===1?4:m===2?-5:f*.6
    return [E(l*.6,-1,9.4,7,5.2,6,'#3c9c98'),B(l*.6,4,8.4,4.6,.8,4.6,'#fff4d8'),...[-3,0,3].map(x=>E(l*.6+x,-6,8+Math.abs(x),1,.6,1,'#fff4d8')),E(hx,.2,z,4.8,4.4,4.6,SKIN),E(hx,-1.2,z+2,5.6,4.8,4.2,'#a85c34'),...[-3.4,0,3.4].map(x=>E(hx+x,-4,z-.8,1.9,1.4,2.2,'#944c28')),...[-3.6,0,3.6].map(x=>C(hx+x,-1,z+5.6,1.6,1.5,0,'#ff8cb0')),
      ...face(hx,z-.6,m,SKIN,{brow:'#8c5030'}),B(l*.6-5.2,-1.6,14.2,1.9,4.4,.8,'#ffffff'),B(l*.6-5.2,-6.2,10.6,1.9,.6,4,'#ffffff'),B(l*.6-5.2,-6.6,10.6,2,.5,.8,'#3878d8'),...arms(l,f,m,'#3c9c98',SKIN,6.6),
      E(l+8.4,-.6,19+up,3.8,3.4,3.2,'#c86428'),E(l+8.4,-.6,22.2+up,1.8,1.6,1,'#e88840'),E(l+8.4,3.2,20+up,.9,2,.9,'#c86428'),C(l+8.4,-4.4,19+up,1.8,.6,0,'#a04c1c'),E(l+8.4,4.6,23+up+f,.9,.9,1.4,'#ffffff')]},
  taxi(l,f,m){
    const hx=l*1.2,z=16.4-(m===2?1.4:0)
    return [E(l*.6,-.8,9.2,6.8,5.2,5.8,'#48587c'),B(l*.6,4,10.4,2,.6,3.8,'#e8f0ff'),E(hx,.2,z,4.9,4.4,4.5,SKIN),E(hx,-1.6,z+.4,5.2,3.6,3.4,'#a8a4a0'),E(hx,5,z-2,3,.9,1,'#a8a4a0'),...face(hx,z-.2,m,SKIN,{y:4.6,brow:'#888480'}),
      // The roof light goes where he goes.
      B(hx,-.4,z+6.6,6.4,2.4,2.3,'#ffe030',{sh:.6}),...[-2.8,0,2.8].map(x=>E(hx+x,-4,z-1.6,1.8,1.2,1.7,'#b8b4b0')),B(hx,-3,z+6.6,5.2,.3,1.3,'#181420',{flat:1}),B(hx,2.2,z+6.6,5.2,.3,1.3,'#181420',{flat:1}),...[-3.4,-1.2,1.2,3.4].flatMap(x=>[B(hx+x,-3.4,z+6.6,.6,.2,.9,'#ffffff',{flat:1}),B(hx+x,2.6,z+6.6,.6,.2,.9,'#ffffff',{flat:1})]),B(hx,-.4,z+4,5,2,.5,'#30303c'),
      ...arms(l,f,m,'#48587c',SKIN,6.4)]},
  hurler(l,f,m){
    const hx=l*1.4,z=17.2-(m===2?1.8:0),up=m===1?4:0,J='#f0e8d8'
    return [E(l*.6,-1,9.6,6.2,4.6,5.6,J),B(l*.6,-1,10,6.4,4.8,1.3,'#7838b0'),E(hx,.4,z,4.2,4,4.3,SKIN),E(hx,-.4,z+1.8,5.1,4.8,4.2,'#ff9c20',{sh:.8}),...[-2.6,2.6].map(x=>B(hx+x,-.6,z+4.4,.5,3.8,.9,'#d87408')),B(l*.6,-5.6,9,1.7,.3,2.2,'#7838b0'),B(l*.6,-6,9,.5,.1,1.6,'#ffffff',{flat:1}),B(hx,-.4,z+5.6,1,4,.8,'#ffffff'),...face(hx,z-.6,m,SKIN,{y:4.3}),...[-2.6,0,2.6].map(x=>B(hx+x,5.6,z-1,.3,.3,3,'#c8d0dc')),B(hx,5.6,z-2.6,3.6,.3,.35,'#c8d0dc'),
      ...arms(l,f,m,J,SKIN,6),B(l+7.6,-1.4,18+up,.8,.8,6,'#e0a860'),E(l+8.4,-1.4,25+up,2.9,1.1,2.8,'#e0a860'),C(l+8,-1.4,23.4+up,2.2,.5,2,'#40404c')]},
  chipper(l,f,m){
    const hx=l*1.1,z=16.8-(m===2?1.4:0)
    return [E(l*.6,-.8,9.4,8,6,6.2,'#ffffff'),...[-4.8,-1.6,1.6,4.8].map(x=>B(l*.6+x,4,8.8,.7,1.4,4.4,'#d8443c')),E(hx,.2,z,5,4.5,4.6,'#f0b890'),E(hx,-1.6,z+.4,5.2,3.6,3.4,'#40303c'),B(l*.6-1.6,-6.6,7,.5,.3,2,'#4888e0'),B(l*.6+1.6,-6.6,7,.5,.3,2,'#4888e0'),B(hx,-.2,z+5.2,3.8,4.6,2.2,'#ffffff'),B(hx,-.2,z+3.6,4.3,5,.8,'#4888e0'),
      ...face(hx,z-.3,m,'#f0b890',{y:4.7,brow:'#30242c'}),E(hx-2,5.4,z-2,2.3,.8,1,'#30242c'),E(hx+2,5.4,z-2,2.3,.8,1,'#30242c'),...arms(l,f,m,'#ffffff','#f0b890',7.4),
      B(l*.6,-7,12.6,4.4,1.8,2.6,'#98a0b0'),...[-3.2,-1.1,1.1,3.2].map((x,i)=>B(l*.6+x,-7,16+i%2,.8,.8,2.4,'#ffd23c'))]},
  courier(l,f,m){
    // A smaller bag worn low, so you see the helmet, the headphones and the bare arms.
    const hx=l*1.6,z=17.4-(m===2?1.6:0),C1='#18bcae',S1='#b07850',up=f*.3
    return [E(l*.6,.4,9.6,5,3.8,5.2,'#ffd23c'),B(l*.6,-5.6,9.4+up,5,3,4.4,C1,{sh:.3}),B(l*.6,-8.7,9.4+up,3.4,.15,.6,'#ffffff',{flat:1}),B(l*.6+2.2,-8.7,10.6+up,.6,.15,1.6,'#ffffff',{flat:1}),B(l*.6,-5.6,13.6+up,5.2,3.2,.5,'#0c8c84'),B(l*.6,-8.7,6.2+up,4.6,.15,.4,'#ffb428',{flat:1}),
      E(hx,.8,z,4.2,4,4.3,S1),E(hx,-1.8,z-.6,4,3,3.4,'#2c2028'),...[-2.6,0,2.6].map(x=>E(hx+x,-3.9,z-3.2,1.1,1,2.2,'#2c2028')),
      E(hx,.4,z+2.5,4.9,5.3,3.2,'#ff7a28',{sh:.8}),...[-2.6,0,2.6].map(x=>B(hx+x,.2,z+4.6-Math.abs(x)*.28,.55,3.8,.9,'#3c2c3c')),B(hx,-4.6,z+1.6,2,.6,.6,'#ffffff'),
      C(hx-4.8,-.2,z-.4,1.7,.8,0,'#f4f4f8',{sh:.5}),C(hx+4.8,-.2,z-.4,1.7,.8,0,'#f4f4f8',{sh:.5}),
      ...face(hx,z-.6,m,S1,{y:4.4,brow:'#2c2028',blush:'#c08058'}),...arms(l,f,m,'#ffd23c',S1,5.4)]},
  granny(l,f,m){
    // Knotted headscarf with a point at the back, blue-rinse curls, cardigan, and the good handbag.
    const hx=l*1.1,z=16.6-(m===2?1:0),up=m===1?5:0,K='#f04880',V='#b48cf0',Q='#c4d0f8'
    return [E(l*.6,-.8,9,6.4,5,5.6,V),...[4.4,7,9.6].map(q=>E(l*.6,-.8,q,6.5,5.1,.4,'#9c70dc')),E(hx,.4,z,4.4,4.1,4.2,SKIN),
      ...[-4,-2,0,2,4].map(x=>E(hx+x,-3.2+Math.abs(x)*.5,z-3.5,1.5,1.5,1.5,Q)),E(hx,-.8,z+1.4,5.2,4.8,4.4,K),B(hx,-4.9,z-1.4,2.6,.5,1.1,K),B(hx,-5.1,z-3.1,1.4,.45,.9,K),
      ...[[-3,2.6],[0,3.8],[3,2.6],[-1.6,.2],[1.6,.2],[-4,-.6],[4,-.6]].map(([x,q])=>E(hx+x,-.8-Math.sqrt(Math.max(.4,1-(x/5.2)**2-((q-1.4)/4.4)**2))*4.75,z+q,.75,.45,.75,'#ffffff',{flat:1})),
      ...[-3,-1,1,3].map(x=>E(hx+x,3.4,z+3.2-Math.abs(x)*.25,1.3,1.1,1.1,Q)),...face(hx,z-.5,m,SKIN,{y:4.4,brow:'#a8b0d0',ear:3.6}),
      ...[-1,1].flatMap(q=>[C(hx+q*1.95,4.7,z+.2,1.95,.16,1,'#e8a820'),C(hx+q*1.95,4.86,z+.2,1.55,.1,1,'#d8f0ff')]).map(p=>p.a===1.55?{...p,b:.02,y:p.y-.12}:{...p,b:.1,y:p.y-.2}),
      ...arms(l,f,m,V,SKIN,5.8),B(l-8.4,-1,11+up,3,1.8,2.8,'#c87828',{sh:.4}),B(l-8.4,-1,13.4+up,3.1,1.9,.5,'#8c4c18'),E(l-8.4,-2.9,12.8+up,.7,.3,.7,'#ffe068',{sh:1}),...[-1,1].map(q=>B(l-8.4+q*1.8,-1,15+up,.4,.4,1.6,'#8c4c18')),B(l-8.4,-1,16.6+up,2.1,.4,.4,'#8c4c18')]}}
const PAINT={buddy:['#d8283c','#ffd040'],builder:['#f4f4f8','#ff8420'],influencer:['#ff78b8','#ffffff'],trackie:['#2858d0','#c8d0e0'],farmer:['#507c3c','#ffd23c'],mammy:['#ffb0c0','#3c9c98'],taxi:['#48506c','#ffe030'],hurler:['#7838b0','#f0e8d8'],chipper:['#4888e0','#ffd23c'],courier:['#ff7a28','#18bcae'],granny:['#58a8f0','#fff0f4'],deirdre:['#ffd23c','#24408c']}
LK.paint=d=>PAINT[LK.DRIVERS[d].id]
LK.kartModel=(d,lean=0,f=0,mood=0)=>{const q=LK.DRIVERS[d],[a,b]=PAINT[q.id];return [...chassis(a,b,q.kind==='heavy'?1:0),...BODY[q.id](lean,f,mood).map(p=>{
  // Cartoon proportions: everything above the neck half as big again, the body tucked down into the seat.
  const k=q.id==='buddy'?1.12:1.3,N=13.2,o={...p}
  if(p.z>N-.4){o.x=p.x*k;o.y=p.y*k;o.z=N-1.8+(p.z-N)*k;if(p.t===2){o.a*=k;o.b*=k}else{o.a*=k;o.b*=k;o.c*=k}}
  else o.z=p.z*.88
  return o})]}
// Pictures are made once and kept. In a race a missing one borrows its nearest neighbour and is made in the gaps
// between frames (LK.warm), so nothing stutters.
const store=new Map(),ANG=LK.ANGLES=48,jobs=new Map()
LK.live=false
const keep=(key,make)=>{let v=store.get(key);if(!v)store.set(key,v=make());return v}
const later=(key,make,near)=>{
  const v=store.get(key);if(v)return v
  if(LK.live){for(const k of near()){const q=store.get(k);if(q){jobs.set(key,make);return q}}}
  return keep(key,make)
}
LK.warm=ms=>{const t=performance.now();for(const [k,make] of jobs){if(performance.now()-t>ms)return;jobs.delete(k);keep(k,make)}}
const step=(yaw,n)=>((Math.round(yaw/LK.TAU*n)%n)+n)%n,kk=(d,n,l)=>d*4096+n*8+l+1
const kart=(d,n,l)=>()=>LK.shoot(LK.kartModel(d,l,0),44,n/ANG*LK.TAU,{view:44,mid:17})
LK.kartFrame=(d,yaw,lean=0)=>{const n=step(yaw,ANG);return later(kk(d,n,lean),kart(d,n,lean),function*(){for(let q=0;q<=ANG/2;q++)for(const l of [lean,0])for(const s of [1,-1])yield kk(d,(n+s*q+ANG)%ANG,l)})}
// Line up everything a race will want, most useful first: your own back view, then everybody's.
LK.prepare=(all,mine)=>{jobs.clear();const add=(d,n,l)=>{const k=kk(d,(n+ANG)%ANG,l);if(!store.has(k))jobs.set(k,kart(d,(n+ANG)%ANG,l))}
  for(const d of all)keep(kk(d,0,0),kart(d,0,0))
  for(const d of mine)for(let q=0;q<7;q++)for(const l of [0,-1,1])for(const s of [1,-1])add(d,q*s,l)
  for(let q=0;q<=ANG/2;q++)for(const d of all)for(const s of [1,-1])add(d,q*s,0)
  for(let q=0;q<8;q++)for(const d of all)for(const l of [-1,1])for(const s of [1,-1])add(d,q*s,l)}
LK.bigKart=(d,yaw,size=64,mood=0,f=0)=>{const n=step(yaw,48),key=(n,f)=>'b'+d+'.'+n+'.'+size+'.'+mood+f,make=()=>LK.shoot(LK.kartModel(d,0,f,mood),size,n/48*LK.TAU,{view:44,mid:17.4});return keep(key(n,f),make)}
LK.face=(d,mood=0)=>keep('f'+d+mood,()=>LK.shoot(LK.kartModel(d,0,0,mood),24,Math.PI*.92,{view:26,mid:20.5,pitch:.12,res:3}))

const gull=(f,o={})=>{const w=[3.4,.6,-2.6,.6][f&3];return [E(0,0,8,2.8,5.4,2.6,'#ffffff'),E(0,4.6,10.4,2.2,2.2,2.1,'#ffffff'),E(0,7.4,10,.8,1.8,.7,'#ff9c20'),E(-5,-.4,8.8+w*.5,3.8,2.4,.9,'#c8d0e0'),E(5,-.4,8.8+w*.5,3.8,2.4,.9,'#c8d0e0'),E(-9.4,-.8,8.8+w*1.3,3,1.7,.8,'#8890a8'),E(9.4,-.8,8.8+w*1.3,3,1.7,.8,'#8890a8'),E(-12,-1,8.8+w*1.8,1.3,1.1,.7,'#282838'),E(12,-1,8.8+w*1.8,1.3,1.1,.7,'#282838'),E(0,-5.4,8,2,2,.8,'#c8d0e0'),...eyes(0,6.2,11,.5,1.3)]}
const stall=flowers=>[
  B(0,0,6,20,7,6,'#94502c'),B(0,0,12,21,8,1,'#edb974'),
  ...[-18,18].map(x=>C(x,0,22,1,13,2,'#483444')),
  ...Array.from({length:9},(_,j)=>B((j-4)*5,0,33,2.52,10,2,j&1?'#fff5d8':flowers?'#8844ac':'#df4936')),
  ...Array.from({length:7},(_,i)=>{
    const x=(i-3)*5.5,h=22+i%3*2
    return flowers?[C(x,3,16,2.6,3,2,'#316581'),C(x,3,20,.6,3,2,'#386438'),E(x,3,h,3.7,3,3.6,['#f87096','#ffdb40','#cf88ff'][i%3]),E(x,5.8,h,1.4,1,1.4,'#fffada')]:
      [0,1,2].map(j=>E(x,j*4-3,15+(j===1?3:0),2.9,3,2.8,['#ff9820','#ffe254','#c83148'][i/3|0]))
  }).flat()]
const hazard=[B(0,10,9,4,1,3,'#282436'),...[-1,1].flatMap(s=>[B(s*7,10,7,1.8,1,1.5,'#ffb428',{flat:1}),B(s*7,10,11,1.8,1,1.5,'#fff5bc',{flat:1}),...Array.from({length:5},(_,i)=>B(s*i*.7,11,11-i,.6,.4,.6,'#ffd344',{flat:1}))]),B(0,11,7,3,.4,.6,'#ffd344',{flat:1})]
const walk=(f,tour)=>{
  const coat=tour?'#fb7841':'#4974c9',hat=tour?'#f4cd76':'#252441'
  return [E(0,0,12,4,3,6,coat),B(0,-3,12,4,2,5,tour?'#418c90':'#d28842'),
    E(0,0,20,4,4,4,SKIN),...eyes(0,3.8,20,.7),
    C(0,0,23,4,2,2,hat),tour?C(0,0,22,6,.6,2,hat):B(0,0,25,5,5,.6,hat),
    B(0,4,13,3,1,2,tour?'#272636':'#fffad3'),
    ...[-1,1].flatMap(s=>{const y=s*(f?2:-2);return [E(4*s,y,12,1.5,2,4,coat),B(2*s,-y,5,1.4,1.4,4,'#212238'),E(2*s,1-y,1,2,3,1,'#faf6e9')]})]
}
const bird=(f,swan)=>{
  const w=swan?'#fffef2':'#ffce37',z=swan?17:11
  return [E(0,-1,6,5,8,4,w),E(0,5,z-3,2,2,swan?7:3,w),E(0,6,z,3,3,3,swan?w:'#23665a'),
    E(0,10,z-1,2,3,1,'#ff8523'),...[-1,1].flatMap(s=>[E(s*2.6,7,z,.6,.6,.7,'#181420'),
    E(s*4,-2,6,2,6,3,swan?'#e7ebff':'#bc7934'),E(s*2,s*(f?2:-2),1,1.6,3,1,'#ff8523')])]
}
const traffic=truck=>{
  const w=truck?12:9,h=truck?16:9
  return [B(0,0,7,w,14,4,truck?'#df6728':'#28add0'),B(0,1,h,w-1,8,4,'#323753'),B(0,1,h+4,w-1,8,1,'#fcf2d2'),
    ...(truck?[B(0,-5,18,w,10,12,'#ffc056'),B(0,-15,19,w-1,.5,9,'#ebdfce'),...[-5,5].map(x=>B(x,-16,19,.6,.5,9,'#564c5d'))]:[]),
    B(0,-15,6,4,.5,1.4,'#fff6b8'),...[-1,1].flatMap(s=>[B(s*(w-3),-15,9,2,1,1.5,'#ff5325',{flat:1}),B(s*(w-3),-15,7,2,1,.6,'#fff8dd',{flat:1}),
    ...[-9,9].map(y=>C(w*s,y,4,4,1,0,'#1a1726'))])]
}
const MODELS={
  student:f=>walk(f,false),tourist:f=>walk(f,true),duck:f=>bird(f,false),swan:f=>bird(f,true),
  car:()=>traffic(false),lorry:()=>traffic(true),
  seal:()=>[E(0,0,5,7,10,5,'#828393'),E(0,6,11,6,6,6,'#9b9ba8'),E(0,11,10,4,3,2,'#efe0c8'),E(0,13,11,1.6,1,1,'#181422'),...eyes(0,11,13,1,2.4),...[-1,1].map(s=>E(7*s,1,3,4,3,1,'#67617a'))],
  boat:()=>[E(0,0,3,18,6,4,'#914329'),B(0,0,6,16,5,1,'#fff3cc'),C(0,0,20,.6,14,2,'#473549'),...Array.from({length:11},(_,i)=>B(6-i*.5,0,9+i*2,5.8-i*.5,.6,1.1,'#fff6dc'))],
  beacon:()=>[C(0,0,3,17,3,2,'#73514e'),C(0,0,24,12,19,2,'#ea3824'),C(0,0,44,15,2,2,'#ae211a'),
    C(0,0,51,8,6,2,'#ffef9a',{flat:1}),E(0,0,57,10,10,5,'#bd251b'),C(0,0,62,1,4,2,'#2d2941'),
    ...[-1,1].flatMap(s=>[B(0,12*s,13,3,.6,7,'#542436'),B(0,12*s,32,2,.6,3,'#ffecb5'),C(7*s,0,51,.9,6,2,'#302338')])],
  turret:()=>[C(0,0,22,17,22,2,'#978394'),C(0,0,44,19,3,2,'#b3a5ab'),
    ...Array.from({length:10},(_,i)=>B(16*Math.cos(i*.628),16*Math.sin(i*.628),49,3,3,4,'#b3a5ab')),
    ...[-1,1].flatMap(s=>[B(0,17*s,32,2,.6,6,'#292139'),B(0,17*s,14,3,.6,6,'#372549')]),
    C(0,0,55,.7,10,2,'#393248'),B(6,0,61,6,.6,4,'#e55433')],
  bellTower:()=>[...[-12,12].flatMap(x=>[B(x,0,14,4,7,14,'#dbc5a3'),B(x,0,3,6,8,3,'#f3e7d4')]),
    B(0,0,28,17,9,4,'#e8dcc5'),B(0,0,35,13,8,5,'#c8af97'),C(0,0,41,15,2,2,'#f8e5bb'),
    ...[-9,9].flatMap(x=>[-5,5].map(y=>C(x,y,51,2,10,2,'#ffe4b9'))),
    E(0,0,51,6,6,7,'#b67325'),C(0,0,46,7,1,2,'#fdb543'),C(0,0,61,13,2,2,'#ead3b1'),E(0,0,63,12,12,9,'#498273'),C(0,0,74,2,4,2,'#ffe095')],

  hapenny:()=>[
    ...[-58,58].flatMap(x=>[B(x,0,14,4,4,14,'#e1d8c6'),B(x,0,27,6,5,2,'#fff8e6')]),
    ...Array.from({length:31},(_,i)=>{
      const x=(i-15)*4,z=48-x*x*.0056
      return [B(x,0,z,2.1,3,2.5,'#fff5de'),B(x,0,z+9,2.1,1,1.3,'#ffffff'),B(x,0,z+5,.65,1,4,'#e4f0ff')]
    }).flat(),
    ...[-32,0,32].flatMap(x=>{const z=48-x*x*.0056;return [C(x,0,z+14,.9,5,2,'#302840'),B(x,0,z+20,2,2,2,'#ffe184'),B(x,0,z+23,3,2,1,'#302840')]})],
  fruitstall:()=>stall(false),flowers:()=>stall(true),
  shop:()=>[B(0,0,27,26,6,27,'#b3563a'),B(0,0,55,27,7,1,'#f0d7b6'),
    ...[25,32,39,46,53].map(z=>B(0,6,z,26,.2,.4,'#cd8159')),
    ...[-17,0,17].flatMap(x=>[B(x,7,39,5,1,9,'#ffecd0'),B(x,8,39,4,1,8,'#385276'),B(x,9,40,4,.5,.5,'#fff2dc')]),
    B(0,7,11,26,1,11,'#194e56'),B(0,9,21,27,2,2,'#f7d58c'),B(0,8,9,5,1,9,'#38243a'),
    ...[-15,15].map(x=>B(x,8,10,8,1,6,'#ffd582'))],
  trolley:()=>[B(0,0,5,8,4,.8,'#7689aa'),B(0,0,12,8,4,.7,'#eaf6ff'),B(-8,0,14,2,5,1,'#2360ca'),
    ...[-6,6].map(x=>C(x,3,2,2,1,1,'#202032')),...[-7,-4,-1,2,5,7].map(x=>B(x,4,8,.5,.6,3.5,'#c7e4ff'))],
  fruit:()=>[[-7,1],[0,3],[6,-1],[-2,-3]].flatMap(([x,y],i)=>[E(x,y,3,3.3,3,3,i%2?'#ff8420':'#ffce24'),E(x+1,y,6,2,1,1,'#326442')]),
  gpo:()=>[B(0,0,18,40,6,18,'#ae9989'),B(0,8,2,42,6,2,'#ede2c9'),B(0,6,18,28,2,14,'#5c5260'),
    ...[-25,-15,-5,5,15,25].flatMap(x=>[C(x,10,18,2.6,15,2,'#ffefd0'),B(x,10,32,3.6,3,1.5,'#fff5da')]),
    ...[-34,34].flatMap(x=>[10,25].map(z=>B(x,6,z,3,1,5,'#ffd890'))),
    B(0,9,35,30,6,2,'#fbebd4'),...Array.from({length:9},(_,i)=>B(0,9,38+i,29-i*3.4,5,.65,'#d7c6a9')),
    ...[-26,0,26].map(x=>E(x,10,x?42:50,1.8,2,4,'#91acaa'))],
  bus:()=>[B(0,0,19,12,9,16,'#ffb425'),B(0,0,8,12.3,9.4,4,'#2860b0'),...hazard,
    ...[17,28].map(z=>B(0,9,z,10,1,4,'#263450')),...[-8,8].map(x=>C(x,6,4,4,2,1,'#181828'))],
  stranded:()=>[B(0,0,15,14,9,12,'#d5e0f0'),B(0,0,9,14.4,9.5,4,'#7740ac'),B(0,9,19,12,1,6,'#212840'),B(0,0,3,11,7,3,'#222638'),...hazard,
    ...[-1,1].flatMap(s=>[B(s*11,9,19,.8,2,6,'#bcd0de'),B(s*4,0,30,1,1,3,'#5d6480')]),B(0,0,33,9,1,1,'#cad4e0')],
  bike:f=>[...[-7,7].flatMap(y=>[C(0,y,5,5,.9,0,'#181422'),C(0,y,5,3.6,1,0,'#a4b8ce'),B(0,y,8,.6,.7,4,'#ffbe30')]),
    B(0,0,9,1,7,1,'#ffbe30'),B(0,7,13,3,1,1,'#262038'),B(0,-5,16,4,4,5,'#fa8a28'),B(0,-5,16,4.2,4.2,1,'#fff5d8'),
    E(0,1,15,3,3,5,'#42d2dc'),E(0,3,21,3,3,3,'#dc956c'),E(0,3,23,3.6,4,2,'#ffdf40'),
    ...[-1,1].flatMap(s=>[B(s*2,4,15,1,3,1,'#56e4ef'),B(s*2,1,9+s*(f?1:-1),1.2,1.5,4,'#27203c')])],

  gull:f=>gull(f),
  // The marshal: a lollipop lady who has come to an arrangement with a seagull.
  marshal:f=>[...gull(f).map(p=>({...p,z:p.z-6,...(p.t?{}:{a:p.a*1.1,b:p.b*1.1})})),E(0,-1,8.6,3.4,2.8,4,'#ffe028'),B(0,-1,8.4,3.5,2.9,.7,'#e8f0ff'),E(0,-.6,14.2,2.8,2.7,2.9,'#f8c8a0'),E(0,-1.2,15,3.1,2.6,2.7,'#b8b0c0'),C(0,-.8,16.6,3.6,.7,2,'#2c3c88'),C(0,-.8,17.6,2.6,1,2,'#2c3c88'),E(3.8,-.4,9.4,1.1,1.1,2.4,'#ffe028'),...eyes(0,1.9,14.2,.6,1.1)],
  keg:f=>[C(0,0,6,6,7,0,'#b8c0cc'),C(-5.4,0,6,6.5,.8,0,'#e8ecf4'),C(5.4,0,6,6.5,.8,0,'#e8ecf4'),C(0,0,6,6.4,1,0,'#e87820'),...[0,1,2].map(i=>{const g=f*.8+i*2.1;return B(0,Math.cos(g)*5.8,6+Math.sin(g)*5.8,4,.7,.7,'#586070')})],
  deer:f=>[E(0,0,11,3.4,7.4,3.8,'#c07838'),E(0,6.4,15,2,2.6,4,'#c07838'),E(0,9,19,2.1,3.6,2.1,'#d09050'),E(0,12,18.4,1,1,.9,'#201818',{flat:1}),E(0,-7,12.4,1.4,1.3,1.8,'#ffffff'),
    ...[[-2,5,f?1.6:-1.6],[2,5,f?-1.6:1.6],[-2,-5,f?-1.6:1.6],[2,-5,f?1.6:-1.6]].map(([x,y,o])=>B(x,y+o,4.4,.8,.9,4.4,'#8c5024')),
    ...[-1,1].flatMap(s=>[E(s*2.4,8,20.6,1.4,.8,.8,'#c07838'),E(s*2,7.4,23,.7,.7,2.8,'#f0dca8'),E(s*4,7.4,25,1.9,.7,.7,'#f0dca8'),E(s*5.4,7.4,27,.7,.7,2,'#f0dca8'),E(s*2.8,7.4,27,.7,.7,1.8,'#f0dca8')]),E(-1.4,2,14.4,.8,.8,.5,'#f8e8c8'),E(1.2,-2,14.6,.8,.8,.5,'#f8e8c8'),...eyes(0,9.6,20,.6,1.7)],
  crab:f=>[E(0,0,5,7,4.4,3.4,'#e85830'),E(-1,1,7.4,4,2.4,1.2,'#ff9860'),...[-1,1].flatMap(s=>[E(s*8.4,3.4,7.6+f*s,2.6,2,2.4,'#e85830'),E(s*9.4,3.4,10.4+f*s,1.1,1,1.8,'#ff9860'),B(s*7.6,-1,1.8,1.8,.6,1.4,'#a83818'),B(s*7,-3,1.8,1.8,.6,1.4,'#a83818'),B(s*2,3.2,9,.5,.5,1.8,'#e85830'),E(s*2,3.2,11,1.3,1.1,1.3,'#ffffff'),E(s*2,4.2,11,.7,.5,.8,'#101018',{flat:1})])],
  bollard:()=>[C(0,0,1.2,5,1.2,2,'#30303c'),C(0,0,7,3.6,6,2,'#ff8420'),C(0,0,8,3.75,1.7,2,'#ffffff'),C(0,0,13,3.2,.8,2,'#30303c')],
  bin:()=>[B(0,0,8,4.6,4.4,6.4,'#3468c8'),B(0,-.2,15,5.2,5,1,'#6ca0f0'),B(0,-4.8,14,4.2,.5,.7,'#203c80'),B(0,-4.6,8.6,2.4,.4,2.4,'#ffffff'),C(-4.4,-3.6,1.9,1.9,.8,0,'#20202c'),C(4.4,-3.6,1.9,1.9,.8,0,'#20202c')],
  bucket:()=>[C(0,0,5,5.2,5,2,'#ff5088'),C(0,0,10,5.8,1,2,'#ffd040'),E(0,0,11.4,4.8,4.8,3,'#f0d088'),B(2,-1,14.6,.7,.7,3,'#48a0f0'),B(2,-1,17.4,1.9,.7,.8,'#48a0f0')],
  chips:()=>[B(0,0,4.6,4.8,3,4.4,'#f8f0e0'),B(0,-3.1,4.6,3.2,.4,1.6,'#3060c8'),...[[-3.4,1,3],[-1.4,-1,4],[.6,1,3.4],[2.4,-1,4.2],[3.8,.6,2.6]].map(([x,y,h])=>B(x,y,8.6+h*.6,.85,.85,h,'#ffc830')),B(-7,-2,1,2.8,.9,.9,'#ffc830'),B(6.8,-3,1,.9,2.8,.9,'#ffc830')],
  bone:()=>[C(0,0,3.6,1.6,5,0,'#fff4dc'),...[-1,1].flatMap(s=>[E(s*5.8,0,5.4,2.3,2,2.3,'#fffcf0'),E(s*5.8,0,1.9,2.3,2,2.3,'#fffcf0')])],
  crumbs:()=>[[0,0,3.4],[-5,2,2.4],[5,1,2.6],[-2.6,-3,2],[3,-3.4,2.2],[7,-2,1.6]].map(([x,y,r],i)=>E(x,y,r*.7,r,r,r*.8,i%2?'#e0a850':'#b87830')),
  cockles:()=>[[-4,0,3.4],[4,1,3.2],[0,-2.6,3.6]].flatMap(([x,y,r],i)=>[E(x,y,r*.6,r,r*.8,r*.75,i===1?'#f8d8c8':'#e8b0a0'),B(x,y-r*.7,r*.5,r*.5,.4,.4,'#a86868')]),
  case:()=>[E(-3.4,0,2.6,5,4,2.6,'#483058'),E(4,0,2.4,4,3.2,2.4,'#483058'),B(9.4,0,2.2,3.4,1.5,1.6,'#483058'),B(0,-3.6,2.8,1.4,.6,.8,'#f0c840'),E(-4,0,5,2.6,1.8,.7,'#ff8a40')],
  peat:()=>[E(0,0,.7,10,7,1,'#50321c'),E(-3,1,1.3,4,2.6,.9,'#6c4828'),E(4,-2,1.4,2.6,1.8,.8,'#7c5830')],
  banana:()=>[E(0,0,4,2.4,2.4,3.6,'#ffe030'),E(0,0,8,1,1,1.8,'#8c6420'),...[[-1,.2],[1,.2],[0,-1],[0,1]].flatMap(([x,y])=>[E(x*4,y*4,3,3,2.4,1.4,'#ffe030'),E(x*7,y*7,1.4,2.4,1.8,1.1,'#fff4a0')])],
  lemonade:f=>{const z=[0,1,0,-1][f&3]*2.4,x=[1,0,-1,0][f&3]*2;return [C(0,0,7,3.8,5.4,2,'#f03c48'),E(0,0,12.6,3.6,3.6,2.4,'#f03c48'),C(0,0,16,1.5,1.8,2,'#ffd0d4'),C(0,0,18.4,2,.8,2,'#ffffff'),C(0,0,7,4,1.8,2,'#ffffff'),E(x*2.4,-2,8+z,1.3,1.3,1.3,'#ffd8dc'),E(-x*2.6,-3,13-z,1.1,1.1,1.1,'#ffffff')]},
  sliotar:f=>[E(0,0,6,5,5,5,'#ffffff'),B((f&3)-1.5,-4.6,6,.5,.8,3.6,'#303040')],
  cone:()=>[B(0,0,1,6.4,6.4,1,'#ff7418'),C(0,0,4,4.2,2,2,'#ff7418'),C(0,0,7.6,3.2,1.8,2,'#ffffff'),C(0,0,11,2.2,1.8,2,'#ff7418'),C(0,0,14,1.3,1.4,2,'#ffffff')],
  bale:f=>[C(0,0,7,7,6,0,'#e8c050'),C(0,0,7,7.2,.7,0,'#a87828'),C(-6,0,7,4,.4,0,'#c89838'),C(6,0,7,4,.4,0,'#c89838')],
  teacup:f=>[C(0,0,1.4,7,1,2,'#ffffff'),C(0,0,6,4.6,4,2,'#ffffff'),C(0,0,7,4.8,.9,2,'#3878d8'),C(0,0,10.2,4,.4,2,'#8c4818'),C(5.6,0,6.4,2,.6,1,'#ffffff'),E(0,0,13+(f&1),1.2,1.2,1.8,'#ffffff')],
  handbag:()=>[B(0,0,5,7,3,4.6,'#4c2838'),B(0,-3.1,7.6,7.2,.4,1.6,'#6c3c50'),B(0,-3.6,6,1.2,.4,1.1,'#ffd23c'),B(-4,0,12,.7,.8,3,'#4c2838'),B(4,0,12,.7,.8,3,'#4c2838'),B(0,0,15,4.7,.8,.8,'#4c2838')],
  grease:()=>[E(0,0,.8,11,8,1,'#d8a028'),E(-3,1,1.4,4,3,.9,'#ffd860'),B(3,-2,2,3,.8,.8,'#ffe890'),B(5,2,2,.8,2.6,.8,'#ffe890')],
  delivery:()=>[B(0,0,6,6.6,5,5.4,'#b07c44'),B(0,0,6,1.3,5.2,5.6,'#f0dcb0'),B(3.6,-5.1,7.4,2,.3,1.8,'#ffffff')],
  door:()=>[B(0,0,7,7.4,1,5,'#f4f0e0'),B(0,0,14,6.4,.8,3.4,'#28304c'),B(0,-1.1,8,7.4,.3,1,'#ffb428'),B(4.6,-1.2,10,1.5,.5,.6,'#282830')],
  dip:()=>[E(0,0,.8,11,8,1,'#2870b0'),E(0,0,1.2,8.4,5.8,.9,'#82caee'),B(-3,-1,2.4,2.4,1.8,1.2,'#ffffff'),B(4,2,2.2,1.8,1.5,1,'#e8f8ff')],
  spice:()=>[B(0,0,6.4,6.4,3.6,6.4,'#c89058'),B(0,-3.7,5.6,4,.3,2.6,'#e84420'),...[[-4,13],[-1,14.6],[2,13.4],[4.4,14]].map(([x,z],i)=>B(x,0,z,1,1,2.6,i&1?'#ffc830':'#e86820')),E(1,-1,14,1.6,1.4,1,'#68b048')],
  tea:()=>[C(0,0,1.4,7,1,2,'#58a0f0'),C(0,0,6.4,5,4.4,2,'#ffffff'),C(0,0,11,4.4,.4,2,'#a04c18'),C(6,0,6.6,2.4,.7,1,'#ffffff'),E(0,0,15,1.2,1.2,2.4,'#ffffff')],
  teapot:()=>[E(0,0,7,7,6.4,6,'#c86428'),E(0,0,13,3.6,3.4,1.6,'#e88840'),E(0,0,15.4,1.3,1.3,1.3,'#ffd23c'),E(8,0,9,3.4,1.4,1.5,'#c86428'),E(10.6,0,11.6,1.3,1.2,1.6,'#e88840'),C(-7.4,0,8,3.4,.8,1,'#a04c1c')],
  dash:f=>[0,1].flatMap(i=>[B(-3,0,4+i*7+(f&1),1.4,1.4,3.4,'#ffb428'),B(3,0,4+i*7+(f&1),1.4,1.4,3.4,'#ffb428'),B(0,0,7+i*7+(f&1),2.6,1.4,1.6,'#fff4d8')]),
  flash:f=>[B(0,0,8,4.6,1.2,7.4,'#28243c'),B(0,-1.4,8,3.6,.4,6,f&1?'#ffffff':'#a8f0ff',{flat:1}),B(0,1.4,8,3.6,.4,6,f&1?'#ffffff':'#a8f0ff',{flat:1})],
  parcel:f=>[B(0,0,8,6.4,6.4,6.4,'#ffe030'),B(0,0,8,1.4,6.7,6.7,'#1c38d0'),B(0,0,8,6.7,1.4,6.7,'#1c38d0'),E(-2.6,0,16,2.6,1.4,1.7,'#1c38d0'),E(2.6,0,16,2.6,1.4,1.7,'#1c38d0')],
  span:()=>[B(0,0,5,5,1.4,1,'#ffffff'),B(0,0,11,5,1.4,.8,'#ffffff'),B(-2.4,0,8,.6,1,3,'#e8ecf4'),B(2.4,0,8,.6,1,3,'#e8ecf4')],
  lantern:()=>[C(0,0,3,1,3,2,'#30303c'),B(0,0,8.4,3,3,3,'#ffe890'),B(0,0,12,3.8,3.8,.8,'#30303c')],
  deerling:()=>MODELS.deer(0),
  spire:()=>[C(0,0,1.4,6,1.4,2,'#a8a8b0'),...[...Array(9)].map((_,i)=>C(0,0,7+i*10,2.8-i*.28,5.2,2,i&1?'#e8f0f8':'#c8d4e0'))],
  georgian:()=>[B(0,0,28,17,6,28,'#a85444'),B(0,0,57,18,7,1.6,'#e8e0d0'),B(-9,6,20,4,.6,7,'#ffffff'),B(-9,6.4,20,3,.5,6,'#5880a8'),...[-9,0,9].flatMap(x=>[B(x,6,43,3.6,.6,7,'#ffffff'),B(x,6.4,43,2.7,.5,6,'#5880a8')]),B(5,6,12,6,.8,12,'#ffffff'),B(5,6.8,10.6,4.2,.6,10.6,'#3858c8'),C(5,6.6,23.6,5.6,.6,1,'#ffffff'),C(5,7,23.6,4.2,.6,1,'#a8d0e8'),E(5,7.6,14,1,.6,1,'#ffd23c'),B(5,9,1.4,7,4,1.4,'#d8d0c0')],
  pub:()=>[B(0,0,24,22,6,24,'#e8c878'),B(0,6,11,21,1,11,'#781c30'),B(0,7,24,21.6,1.4,3,'#241420'),...[-16,-11,-6,-1,4,9,14].map((x,i)=>B(x,8.6,24,1.6,.3,1.5,'#ffd23c',{flat:1})),B(-11,7,11,6,.6,6,'#ffd878'),B(11,7,11,6,.6,6,'#ffd878'),B(-11,7.6,11,.5,.4,6,'#781c30'),B(11,7.6,11,.5,.4,6,'#781c30'),B(0,7,9.4,3.4,.6,9.4,'#241420'),...[-13,0,13].map(x=>B(x,6,38,3.4,.6,5,'#5880a8')),...[-18,-6,6,18].map(x=>E(x,8,28.4,2.6,2,1.8,'#f04c78')),B(0,0,49,23,7,1.4,'#584038')],
  van:()=>[B(0,0,15,18,9,11,'#ffffff'),B(0,0,8,18.2,9.2,1.6,'#3878d8'),B(-2,9,17,11,.6,5,'#40304c'),B(-2,12,23.4,12,4,.8,'#ffd23c'),...[-10,-4,2,8].map(x=>B(x,12.2,23.6,1.6,4,.8,'#e84c3c')),E(-3,8.8,16,2.6,1.4,2.6,'#f8c8a0'),B(-3,8.8,19.4,2.4,1.4,1,'#ffffff'),B(13,9,16,3.4,.6,3.6,'#a8d0e8'),C(-11,8,4,4,2,1,'#242430'),C(11,8,4,4,2,1,'#242430'),E(0,0,31,4,3,5,'#f0a840'),E(0,0,26.6,2,1.6,1.4,'#f0a840')],
  busstop:()=>[C(0,0,18,1,18,2,'#40404c'),C(0,1,34,5.4,.8,1,'#ffd23c'),B(0,2,34,3.4,.4,1.6,'#181420'),B(3.6,1,22,2.8,.6,5,'#181420'),B(3.6,1.7,24,2,.3,.6,'#ffb428',{flat:1}),B(3.6,1.7,21.6,2,.3,.6,'#ffb428',{flat:1})],
  lock:()=>[B(-10,0,9,9,2,9,'#282830'),B(10,0,9,9,2,9,'#282830'),B(-13,0,20,14,1.6,1.4,'#ffffff'),B(13,0,20,14,1.6,1.4,'#ffffff'),B(0,3,2,20,3,2,'#a8a090'),E(-4,2.4,3.6,3,2,2.4,'#a8e0f8'),E(4,2.4,3.6,3,2,2.4,'#ffffff')],
  tram:f=>[B(0,0,14,8.4,33,11,'#d8d8e4'),B(0,0,10,8.8,33.2,2.4,'#7838b0'),B(0,0,19,8.8,30,3.4,'#283048'),...[-22,-11,0,11,22].map(y=>B(0,y,19,9,.8,3.4,'#d8d8e4')),B(0,33,18,6.4,.8,4.4,'#a8d0e8'),E(-5,33.6,8,1.4,.8,1.4,'#ffe890'),E(5,33.6,8,1.4,.8,1.4,'#ffe890'),B(0,0,26,6,20,1,'#a0a4b4'),B(0,0,2,7,28,2,'#242430')],
  obelisk:()=>[B(0,0,2,13,8,2,'#a8a090'),B(0,0,6,9,6,2.4,'#c0b8a8'),...[0,1,2,3,4,5].map(i=>B(0,0,13+i*8,4.6-i*.55,4.6-i*.55,4.2,'#d0c8b8')),E(0,0,58,1.8,1.8,3,'#d0c8b8')],
  lamp:()=>[C(0,0,2,4,2,2,'#30303c'),C(0,0,22,1.3,20,2,'#30303c'),B(0,0,40,9,1,.9,'#30303c'),...[-8,0,8].flatMap(x=>[E(x,0,x?44:49,3.4,3.4,4,'#ffe890'),C(x,0,x?48:53,2.4,.7,2,'#30303c')])],
  martello:()=>[C(0,0,13,14.5,13,2,'#d8d0bc'),C(0,0,27,15.4,1.6,2,'#b8b09c'),B(0,-14,16,2,1,3,'#383440'),B(-8,-12,18,1,1,1.8,'#383440'),B(8,-12,18,1,1,1.8,'#383440'),C(0,0,36,.5,9,2,'#e8ecf4'),B(4,0,42,4,.4,2.4,'#3878d8')],
  bandstand:()=>[C(0,0,2.5,14,2.5,2,'#c0b8a8'),...[-10,-3.6,3.6,10].map(x=>C(x,-6,15,.9,11,2,'#f4f0e0')),...[0,1,2,3].map(i=>C(0,0,27+i*2.4,15.5-i*3.6,1.3,2,i&1?'#f4f0e0':'#3878a8')),E(0,0,38,1.6,1.6,2.6,'#ffd23c'),E(0,0,12,3,2.6,6,'#483c70')],
  chimney:()=>[C(0,0,28,6,28,2,'#d8d8dc'),...[34,46].map(z=>C(0,0,z,6.3,3.2,2,'#d05840')),C(0,0,56,6.6,1,2,'#40404c'),B(0,-6,3,3,1,3,'#40404c')],
  coin:f=>[C(0,0,5,4.6,[1.1,1.1,1.1,1.1][f],[1,1,0,1][f],'#ffcc28',{}),f===2?B(0,0,5,1.2,1.3,3,'#fff4b0'):B(0,-1.1,5,1.3,.3,2.6,'#fff4b0')],
  splash:f=>[...Array(7)].map((_,i)=>{const g=i/7*LK.TAU,r=3+f*2.6;return E(Math.cos(g)*r,Math.sin(g)*r,3+f*3-(f===3?6:0),2.6-f*.4,2.4-f*.4,3.4-f*.6,i%2?'#ffffff':'#a8e0f8')}),
  steam:f=>[[0,0,4,5],[-3.4,0,10,4.6],[3,0,14,5],[-1,0,20,5.4],[3,0,26,4.6]].map(([x,y,z,r],i)=>E(x+[-1,1,0][(f+i)%3],y,z+(f%3),r,r,r*.9,i%2?'#ffffff':'#e0e8f4')),
  smoke:f=>[E(0,0,4,4-f,4-f,3.4-f,'#f0f0f4')],
  tree:()=>[C(0,0,4,1.8,5,2,'#6c4424'),E(0,0,15,8,8,8,'#2c7838'),E(-3,-2,19,5,5,5,'#48a048')]}
LK.HAS=k=>!!MODELS[k]
LK.thing=(kind,f=0,yaw=0,size=0)=>{
  const tall={car:38,lorry:44,seal:28,boat:40,beacon:72,turret:70,bellTower:84,duck:26,swan:28,student:32,tourist:32,hapenny:136,bike:32,bus:42,stranded:40,gpo:90,fruitstall:52,flowers:52,shop:64,spire:96,georgian:64,pub:56,van:44,busstop:42,lock:50,tram:72,obelisk:62,lamp:58,martello:52,bandstand:44,chimney:60}[kind],big=tall||{marshal:40,tree:36,gull:36,deer:36,steam:36}[kind]||24,s=size||big,n=((Math.round(yaw/LK.TAU*16)%16)+16)%16
  const m={view:big,res:tall?2:2.6,pitch:kind==='hapenny'?.04:.24,mid:kind==='tram'?14:tall?tall/2-3:{marshal:9,tree:13,gull:9,deer:14,steam:15,peat:3,coin:6}[kind]??7},key=n=>kind+f+'.'+n+'.'+s
  return later(key(n),()=>LK.shoot(MODELS[kind](f),s,n/16*LK.TAU,m),function*(){for(let q=1;q<=8;q++){yield key((n+q)%16);yield key((n-q+16)%16)}})
}
// Item pictures for the box at the top, 20 pixels square.
const ICON={
  tea:[C(0,0,8,5,5,2,'#ffffff'),C(0,0,13,4.2,.3,2,'#a04c18',{}),C(6,0,8,2.6,.8,1,'#d8e0f0'),C(0,0,2.4,7.6,.8,2,'#58a0f0'),E(-1,0,18,1,1,2.4,'#e8f0ff'),E(1.8,0,19,1,1,2.4,'#e8f0ff')],
  gull:()=>MODELS.gull(0),banana:()=>MODELS.banana(),lemonade:()=>MODELS.lemonade(0),teapot:()=>MODELS.teapot(),spice:()=>MODELS.spice(),
  lep:[E(0,0,5,3.4,5.6,3,'#3c78e8'),B(0,3.6,1.6,3.6,3,1.2,'#ffffff'),B(0,-3,9.4,3,2.4,4,'#3c78e8'),E(0,0,17,5,2,1,'#ffe048'),E(0,0,20,3,2,1,'#ffe048')],
  money:[B(0,0,9,9,1,6,'#38a8d8'),B(0,-1.2,9,7.4,.4,4.6,'#c8f0ff'),C(0,-1.4,9,3.2,.7,1,'#2870b0'),C(6,-3,4,3.6,1,1,'#ffcc28')],
  bye:[B(0,2,10,6.6,.8,10,'#7c4a28'),B(0,1,10,5,.8,8.6,'#181430'),E(-1,-1,14,2.4,1,2.6,'#ffffff'),E(-1,-1,8.6,2.8,1,4,'#e0e8ff'),E(4.4,-1.6,12.4,1.2,1,2.6,'#ffffff')],
  rain:[E(-3,0,15,5,3,4,'#8898c0'),E(3.4,0,14.4,5,3,3.8,'#b0c0e0'),E(0,-.6,17.4,4,3,3.4,'#d8e4f8'),...[-5,-1.6,1.8,5.2].map((x,i)=>B(x,0,5+i%2*2,.8,.6,2.4,'#58b8ff'))],
  bob:[C(-3,0,8,5,1.2,1,'#ffcc28'),C(4,-2,6.4,4.4,1.2,1,'#f0a818'),B(-3,-1.3,8,1.2,.3,2.8,'#fff4b0'),B(4,-3.3,6.4,1,.3,2.4,'#fff4b0')]}
LK.icon=(id,size=22)=>keep('i'+id+size,()=>LK.shoot(typeof ICON[id]==='function'?ICON[id]():ICON[id],size,id==='keg'?.5:id==='gull'?2.6:.0,{view:id==='gull'?27:22,mid:id==='gull'?9:id==='banana'?4:id==='bob'?7:id==='teapot'?8:9,pitch:.2}))
})()
