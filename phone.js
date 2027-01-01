'use strict'
// Phone presentation and input. Menu actions still go through the game's tick.
LK.makePhone=(G,save,hit,pause,fit)=>{
  const {DRIVERS,TRACKS,CUPS,CLASSES,ITEMS,sound,clamp}=LK
  const cv=document.querySelector('#game'),ui=document.createElement('main')
  document.body.append(ui)
  const $=s=>ui.querySelector(s),fingers=new Map()
  let key='',manual=save.get('manual',false),stick=save.get('stick',false),hop=false,fire=null
  let lock,pending=false,lastBuzz=-Infinity
  const phone={active:matchMedia('(pointer:coarse)').matches,clear,drive,draw,budget,keyboard(){
    if(!phone.active)return
    clear();phone.active=false;LK.low=false;ui.replaceChildren();layout();fit()
  }}
  function racing(){return phone.active&&G.at==='race'&&!G.paused&&!phone.upright&&!document.hidden}
  async function wake(){
    if(!racing()){lock?.release().catch(()=>{});lock=null;return}
    if(!navigator.wakeLock||lock||pending)return
    pending=true
    try{
      const token=await navigator.wakeLock.request('screen')
      if(!racing())await token.release()
      else{lock=token;token.onrelease=()=>{if(lock===token)lock=null}}
    }catch{}finally{pending=false}
  }
  function layout(){
    key=''
    document.body.classList.toggle('phone',phone.active)
    phone.upright=phone.active&&innerHeight>innerWidth
    phone.height=clamp(Math.round(320*innerHeight/innerWidth),111,224)
    if(phone.upright){
      if(G.at==='race')pause()
      ui.className='rotate'
      ui.innerHTML='<section><strong>↻</strong><h1>Turn your phone</h1>Hold it sideways to play Liffey Kart.</section>'
    }else if(!phone.active)cv.height=LK.PH
    wake()
  }
  addEventListener('resize',layout)
  addEventListener('pointerdown',e=>{
    if(!phone.active&&e.pointerType==='touch'){phone.active=true;layout()}
  },true)
  for(const name of ['contextmenu','gesturestart','selectstart','dragstart','touchmove'])
    document.addEventListener(name,e=>{if(phone.active)e.preventDefault()},{passive:false})
  function clear(){
    fingers.clear();hop=false;fire=null
    ui.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))
    ui.style.setProperty('--tilt','0px')
    if(G.paused)wake()
  }
  function steer(f,x){
    const dx=x-f.mid
    f.value=f.id==='stick'?Math.sign(dx)*clamp((Math.abs(dx)-4)/(f.width*.32),0,1):Math.abs(dx)<3?0:Math.sign(dx)
    if(f.id==='stick')ui.style.setProperty('--tilt',f.value*f.width*.30+'px')
    else for(const b of f.el.parentNode.children)b.classList.toggle('held',b.id===(f.value<0?'left':f.value>0?'right':''))
  }
  ui.onpointerdown=e=>{
    const el=e.target.closest('[data-drive]')
    if(!el||!racing()||e.button!==0)return
    const id=el.id,turn=['left','right','stick'].includes(id)
    for(const f of fingers.values())if(f.id===id||turn&&f.turn)return
    el.setPointerCapture(e.pointerId)
    const f={el,id,turn,x:e.clientX,y:e.clientY}
    fingers.set(e.pointerId,f)
    if(turn){
      const box=el.parentNode.getBoundingClientRect()
      f.mid=box.left+box.width/2;f.width=box.width;steer(f,f.x)
    }else{
      el.classList.add('held')
      if(id==='hop')hop=true
      if(id==='item'){
        f.item=G.race.humans[0].item
        f.swipe=['banana','lemonade'].includes(f.item)
        if(!f.swipe)fire={dy:0}
      }
    }
  }
  ui.onpointermove=e=>{
    const f=fingers.get(e.pointerId)
    if(f?.turn)steer(f,e.clientX)
  }
  ui.onlostpointercapture=ui.onpointercancel=ui.onpointerup=e=>{
    const f=fingers.get(e.pointerId)
    if(!f)return
    fingers.delete(e.pointerId)
    f.el.classList.remove('held')
    if(f.turn)steer(f,f.mid)
    if(f.swipe&&e.type==='pointerup'&&G.race.humans[0].item===f.item){
      const dx=e.clientX-f.x,dy=e.clientY-f.y
      if(Math.abs(dx)<Math.max(24,Math.abs(dy)))fire={dy}
    }
  }
  function drive(I){
    const go=G.race.frame>=LK.GO-1
    for(const f of fingers.values()){
      if(f.turn)I.steer=f.value
      if(f.id==='hop')I.held=true
      if(f.id==='brake')I.brake=true
      if(f.id==='gas')I.gas=true
    }
    if(!manual)I.gas=go&&!I.brake
    if(go&&hop)I.hop=true
    if(go&&fire){I.item=true;I.up=fire.dy<=-20;I.down=fire.dy>=20}
    hop=false;fire=null
  }
  const btn=(id,label,cls='')=>'<button id="'+id+'" class="'+cls+'">'+label+'</button>'
  const full=document.fullscreenEnabled?btn('full','⛶'):''
  const art=(type,id)=>'<canvas data-art="'+type+'" data-id="'+id+'"></canvas>'
  function paint(c,s){
    c.width=s.w;c.height=s.h
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(s.px.buffer),s.w,s.h),0,0)
  }
  function menu(title,body,back=true,action=''){
    ui.innerHTML='<header>'+(back?btn('back','‹ Back'):'<span></span>')+'<h1>'+title+'</h1>'+(action||full||'<span></span>')+'</header>'+body
    for(const c of ui.querySelectorAll('[data-art]')){
      const {art,id}=c.dataset
      paint(c,art==='kart'?LK.bigKart(+id,2.7,56):art==='face'?LK.face(+id):LK.icon(id,30))
    }
    if($('#full'))$('#full').ariaLabel='Toggle full screen'
  }
  const list=labels=>'<div class="list">'+labels.map((s,i)=>btn('pick'+i,s)).join('')+'</div>'
  const next=label=>btn('next',label+' ›','gold')
  function settings(){
    return [btn('steering','Steering <b>'+(stick?'Stick':'Pads')+'</b>'),btn('pedal','Throttle <b>'+(manual?'GO button':'Auto')+'</b>')].join('')
  }
  function screen(rankings){
    const i=G.sel,d=G.pick[0],driver=DRIVERS[d],s=driver.stat
    switch(G.at){
    case 'title':
      return menu('', '<div class="title"><strong>LIFFEY <b>KART</b></strong>'+art('kart',0)+next('Tap to start')+'</div>',false)
    case 'menu':return menu('Liffey Kart',list(['Race a cup','Time trial','How to play','Options']))
    case 'options':return menu('Options','<div class="list">'+settings()+btn('pick1','Sound <b>'+(sound.muted?'Off':'On')+'</b>')+(LK.SHARE?'':btn('pick0','Voice clips <b>'+(sound.clip?'On':'Off')+'</b>'))+'</div>')
    case 'class':return menu('How fast?',list(CLASSES.map(c=>c.name+'<small>'+c.say+'</small>')))
    case 'cup':
      return menu('Pick a cup','<div class="cups">'+CUPS.map((c,j)=>btn('pick'+j,
        '<b>0'+(j+1)+'</b><strong>'+c.name+'</strong>'+c.tracks.map(t=>'<span>'+TRACKS[t].name+'</span>').join(''),'cup')).join('')+'</div>')
    case 'track':{
      const page=Math.floor(i/10)
      return menu('Time trial','<div class="tracks">'+TRACKS.map((t,j)=>{
        const best=save.get('best.'+j,null)
        return Math.floor(j/10)===page?btn('pick'+j,t.name+(best?'<small>'+LK.clock(best.time)+'</small>':'')):''
      }).join('')+'</div>',true,btn('page',page?'‹ 1–10':'11–20 ›'))
    }
    case 'driver':
      return menu('Pick a driver','<div class="garage"><div class="drivers">'+DRIVERS.map((q,j)=>btn('driver'+j,art('kart',j)+'<span>'+q.name+'</span>',j===d?'chosen':'')).join('')+
        '</div><aside><strong>'+driver.name+'</strong>'+s.bars.map(([n,v])=>'<label>'+n+'<i style="--v:'+v+'"></i></label>').join('')+
        '<div>+ '+s.good+'</div><div>− '+s.bad+'</div>'+next('Race')+'</aside></div>')
    case 'controls':
      return menu(i?'Power-ups '+i+' / 2':'How to drive',i?'<div class="guide">'+LK.ITEM_IDS.slice(i*5-5,i*5).map(id=>art('icon',id)+'<b>'+ITEMS[id].name+'</b><span>'+ITEMS[id].how.join(' ').replace('HOLD DOWN','SWIPE DOWN').replace('HOLD UP','SWIPE UP')+'</span>').join('')+'</div>':
        '<article><p>Steer with your left thumb. '+(manual?'Hold GO to drive.':'Acceleration starts at GO.')+' Hold BRAKE to slow down.</p><p>Hop while turning to slide. Release HOP and straighten up after a long slide for a boost.</p><p>Drive over yellow parcels. Tap ITEM to use one. With no item, the same button is a BOOST. Boosts and crashes use up power; coins and the blue lane fill it. Swipe up on ITEM to lob a banana ahead or down to fire lemonade behind.</p><p>Pause to change steering or throttle.</p></article>',false,next(i===2?(G.after==='go'?'Race':'Done'):'Next'))
    case 'race':
      if(G.paused)return menu('Paused','<div class="pause">'+btn('pick0','Carry on','gold')+settings()+btn('pick1',G.mode==='gp'?'Restart (1 go)':'Restart')+btn('pick2','Quit race')+'</div>',false)
      return controls()
    case 'again':return menu('Go again?',list(['Same again','Another track','Main menu']),false)
    case 'results':case 'standings':{
      const result=G.at==='results',r=G.race,h=r.humans[0]
      if(r.solo)return menu(G.newBest?'New best!':'Time trial','<article>'+h.times.map((t,j)=>'<p>Lap '+(j+1)+' · '+LK.clock(t)+'</p>').join('')+'Total '+LK.clock(h.finish)+'</article>',false,next('Next'))
      const order=result?r.result.map(k=>k.d):rankings()
      return menu(result?(G.through?'Through!':G.lives+' goes left'):'Race '+(G.leg+1)+' / 5','<div class="scores">'+order.map((q,j)=>'<div class="'+(q===d?'chosen':'')+'">'+(j+1)+art('face',q)+DRIVERS[q].name+'<b>'+(result?LK.clock(r.result[j].shown):G.points[q]+' pts')+'</b></div>').join('')+'</div>',false,next('Next'))
    }
    default:
      return menu(G.at==='over'?'No goes left':CUPS[G.cup].name,'<div class="podium">'+(G.at==='over'?art('kart',d):rankings().slice(0,3).map((q,j)=>'<div>'+art('kart',q)+(j+1)+' · '+DRIVERS[q].name+'</div>').join(''))+'</div>',false,next('Menu'))
    }
  }
  ui.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||b.hasAttribute('data-drive')||phone.upright)return
    const id=b.id
    if(id==='full'){
      const change=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
      change.catch(()=>{});return
    }
    if(id==='pause'){pause();return}
    if(id==='steering'){stick=!stick;save.set('stick',stick);key='';return}
    if(id==='pedal'){manual=!manual;save.set('manual',manual);key='';return}
    if(id==='page'){G.sel=G.sel<10?10:0;return}
    if(id.startsWith('driver')){G.pick[0]=+id.slice(6);sound.fx('move');return}
    if(id==='next'&&(G.at==='driver'&&save.get('seen',false)||G.at==='controls'&&G.sel===2&&G.after==='go'))b.textContent='Loading…'
    if(id.startsWith('pick'))G.sel=+id.slice(4)
    if(['controls','title','results','standings','podium','over'].includes(G.at))G.f=Math.max(G.f,61)
    hit.add(id==='back'?'Escape':'Enter')
  }
  let route,map,frame=0,lastItem,routeImage
  function controls(){
    const pad=(id,label)=>'<button data-drive id="'+id+'">'+label+'</button>'
    ui.innerHTML='<div class="stats"><strong></strong><span></span></div><div class="power"><i></i><b></b></div><div class="clock"></div>'+btn('pause','Ⅱ')+
      '<canvas id="map" width="220" height="220"></canvas><div class="banner"></div>'+
      '<div class="turn">'+(stick?pad('stick','‹ <i></i> ›'):pad('left','❮')+pad('right','❯'))+'</div>'+
      '<div class="actions '+(manual?'':'auto')+'">'+pad('item','<canvas></canvas><span>ITEM</span>')+pad('hop','HOP<small>SLIDE</small>')+pad('brake','BRAKE')+(manual?pad('gas','GO'):'')+'</div>'
    $('#pause').ariaLabel='Pause'
    $('#left')?.setAttribute('aria-label','Steer left')
    $('#right')?.setAttribute('aria-label','Steer right')
    const t=G.race.track
    map=$('#map').getContext('2d');route=new Path2D()
    for(let i=0;i<t.N;i+=3)route.lineTo(t.x[i]*.2+8,t.y[i]*.2+8)
    route.closePath();frame=0;lastItem=undefined
    map.lineJoin='round'
    map.lineWidth=17;map.strokeStyle='#101730';map.stroke(route)
    map.lineWidth=9;map.strokeStyle='#fff4d8';map.stroke(route)
    routeImage=map.getImageData(0,0,220,220)
  }
  function update(){
    const r=G.race,k=r.humans[0],f=r.frame
    if(frame++%(LK.low?6:3)===0){
      map.putImageData(routeImage,0,0)
      for(const q of [...r.karts.filter(q=>q!==k),k]){
        if(q.bye&&q!==k)continue
        map.beginPath();map.arc(q.x*.2+8,q.y*.2+8,q===k?15:8,0,LK.TAU)
        map.lineWidth=4;map.strokeStyle='#101730';map.fillStyle=q===k?'#ffbf35':'#59baff';map.fill();map.stroke()
      }
    }
    const show=(sel,v)=>{const el=$(sel);if(el.textContent!==v)el.textContent=v}
    show('.stats strong',r.solo?'TT':k.rank+LK.TH[k.rank])
    show('.stats span','LAP '+clamp(k.lap,1,r.laps)+'/'+r.laps+(r.solo?'':'   ● '+k.coins))
    show('.clock',LK.clock(k.finish||Math.max(0,f-LK.GO)))
    const item=k.roul?LK.ITEM_IDS[(f>>3)%10]:k.item
    if(lastItem!==item){
      lastItem=item
      const c=$('#item canvas')
      c.hidden=!item;c.style.display=item?'block':'none'
      if(item)paint(c,LK.icon(item,26))
      $('#item').classList.toggle('ready',!!item)
    }
    show('#item span',k.roul?'…':item==='banana'?'↑ LOB':item==='lemonade'?'↓ BACK':item==='teapot'?'× '+(k.uses||3):item?'ITEM':'BOOST')
    $('.power i').style.width=clamp(k.power,0,100)+'%';$('.power').classList.toggle('plug',k.plug>0)
    $('#item').classList.toggle('zap',!item&&k.power>LK.POWER.boost)
    show('.power b',k.plug>0?'CHARGING':k.power<=25?'LOW POWER':'POWER')
    show('.banner',f<135?r.track.name+(r.solo?'':' · '+G.lives+' GOES'):k.item&&f-k.gotAt<120?ITEMS[k.item].name:'')
    if(!k.item)k.gotAt=0
    else if(!k.gotAt)k.gotAt=f
  }
  function draw(drawRace,rankings){
    const live=G.at==='race'&&!G.paused
    const id=[G.at,G.paused,G.sel,G.pick[0],sound.muted,sound.clip].join('/')
    const changed=id!==key
    if(changed){
      key=id;clear();wake()
      ui.className=live?'live':'screen-'+G.at
      const h=live?phone.height*2:LK.PH
      if(cv.height!==h)cv.height=h
      screen(rankings)
    }
    if(live){drawRace();update();return true}
    if(!changed)return false
    LK.vista(G.at==='cup'?'quays':'park',400,170)
    LK.rect(0,170,320,54,LK.COL.NAVY)
    return true
  }
  function vibrate(r){
    if(!navigator.vibrate||performance.now()-lastBuzz<160)return
    if(r.ev.some(e=>e.k===r.humans[0]&&['spin','wall','bump','post','splash'].includes(e.t))){
      lastBuzz=performance.now();navigator.vibrate(24)
    }
  }
  phone.vibrate=vibrate
  let prev=0,slow=0
  function budget(t,d){
    if(!racing()){prev=slow=0;return}
    if(prev)slow=clamp(slow+(t-prev>22||d>13?4:-1),0,40)
    prev=t
    if(slow>=36)LK.low=true
    // Keep baking missing angles even at reduced quality.
    if(!LK.low&&d<6)LK.warm(6-d)
    else if(d<10&&(G.race.frame<LK.GO||frame%60===0))LK.warm(.15)
  }
  layout()
  return phone
}
