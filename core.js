'use strict'
// Shared helpers, drivers, items and rules. Everything hangs off LK.
const LK=globalThis.LK={}
LK.DOG_NAME='BUDDY'
LK.TAU=Math.PI*2
LK.clamp=(v,a,b)=>v<a?a:v>b?b:v
LK.wrap=a=>{a%=LK.TAU;return a>Math.PI?a-LK.TAU:a<-Math.PI?a+LK.TAU:a}
LK.rng=seed=>{let s=seed>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
// #rrggbb -> ABGR word for a little-endian canvas buffer
LK.rgb=h=>{const n=parseInt(h.slice(1),16);return (0xff000000|(n&255)<<16|(n>>8&255)<<8|n>>16)>>>0}
LK.mix=(a,b,t)=>{let o=0xff000000;for(const s of [0,8,16])o|=Math.round((a>>>s&255)*(1-t)+(b>>>s&255)*t)<<s;return o>>>0}
LK.clock=f=>{const c=Math.floor(f*100/60),m=Math.floor(c/6000),s=Math.floor(c/100)%60;return m+"'"+String(s).padStart(2,'0')+'"'+String(c%100).padStart(2,'0')}

// Surfaces
LK.S={ROAD:0,ROUGH:1,DEEP:2,COBBLE:3,WATER:4,WALL:5,BOOST:6,JUMP:7,OIL:8,PUDDLE:9,TIDE:10,WET:11,WETCOBBLE:12,SAND:13,BOARD:14,RAIL:15,CHARGE:16}
// Grip scales tyre bite, drag is the fraction of top speed lost.
LK.SURFACES={
  [LK.S.ROAD]:     {grip:1,drag:0},
  [LK.S.WET]:      {grip:.53,drag:.02,spray:true},
  [LK.S.COBBLE]:   {grip:.88,drag:.015,shake:.7},
  [LK.S.WETCOBBLE]:{grip:.44,drag:.04,shake:.7,spray:true},
  [LK.S.SAND]:     {grip:.74,drag:.17,steer:.86,dust:true},
  [LK.S.BOARD]:    {grip:1.08,drag:.01,shake:1},
  [LK.S.RAIL]:     {grip:.23,drag:.025,spray:true}
}
// bite: how much of their grip the tyres keep. rest: how long rivals wait between tricks.
LK.CLASSES=[
  {name:'HANDY',top:2.45,bite:.85,rest:1,rough:.70,deep:.46,cpu:.975,say:'Quick enough to regret'},
  {name:'RAPID',top:2.9,bite:.7,rest:.8,rough:.60,deep:.38,cpu:.99,say:'Now you are motoring'},
  {name:'DEADLY',top:3.45,bite:.55,rest:.4,rough:.52,deep:.32,cpu:1.005,say:'Total chaos. Say a prayer'},
  {name:'MENTAL',top:3.7,bite:.5,rest:.3,rough:.50,deep:.30,cpu:1.01,say:'Nobody asked you to do this'}]
// Power runs the boost and soaks up damage. hit: lost when something gets you. chase: pace of two rivals closing on a leader.
// calm: frames you are left alone after somebody picks on you.
LK.POWER={max:100,boost:20,coin:6,hit:[14,18,22,24],wall:[5,7,9,10],charge:1.8,chase:[1.01,1.06,1.08,1.09],calm:[300,220,150,110]}
// acc: pull, top: speed, turn: steering, grip: how long a slide holds, mass: who wins a shove
// hold: how firmly the tyres bite in a normal corner (low runs wide)
// size: how wide a gap they need. wet: keeps grip on wet roads. mud: share of the slow-down felt off the road
// good, bad, rival: the three lines on the driver screen. rival is what they do to you when the computer drives.
const STYLE={
  trackie:   {acc:.072,top:.975,turn:1.02,grip:155,hold:.11,mass:.65,good:'FASTEST GETAWAY IN DUBLIN',bad:'ANY SHOVE SENDS HIM FLYING',rival:'BURSTS OF SPEED'},
  courier:   {acc:.062,top:.965,turn:1.08,grip:165,hold:.14,mass:.75,size:.72,good:'FITS THROUGH TINY GAPS',bad:'LOW TOP SPEED',rival:'FLINGS A PARCEL'},
  influencer:{acc:.064,top:.995,turn:1.04,grip:150,hold:.08,mass:.8,good:'QUICK AND NIPPY',bad:'SLIDES WIDE, SHOWING OFF',rival:'FLASH. DO NOT TOUCH'},
  buddy:     {acc:.052,top:.96,turn:1.16,grip:215,hold:.42,mass:.7,good:'BEST CORNERING OF ALL',bad:'SMALL, GETS BOUNCED',rival:'DROPS A BONE'},
  taxi:      {acc:.040,top:.99,turn:1.11,grip:210,hold:.36,mass:1.05,good:'KNOWS EVERY CORNER',bad:'SLOW TO GET GOING',rival:'OPENS HIS DOOR ON YOU'},
  hurler:    {acc:.049,top:.965,turn:1.12,grip:200,hold:.33,mass:1.15,good:'CORNERS WELL, HARD TO SHOVE',bad:'MODEST TOP SPEED',rival:'STRIKES A SLIOTAR'},
  mammy:     {acc:.048,top:1,turn:1.04,grip:170,hold:.16,mass:1,good:'NO WEAKNESS. LEARN ON HER',bad:'NO GREAT STRENGTH',rival:'THROWS A TEACUP'},
  granny:    {acc:.040,top:1.01,turn:1.04,grip:175,hold:.17,mass:1.25,good:'HEAVIER THAN SHE LOOKS',bad:'SLOW OFF THE LINE',rival:'THROWS HER HANDBAG'},
  deirdre:   {acc:.048,top:.97,turn:1.04,grip:170,hold:.15,mass:1,wet:true,good:'BRILLIANT IN THE WET',bad:'AVERAGE IN THE DRY',rival:'LEAVES A COLD PUDDLE'},
  builder:   {acc:.032,top:1.11,turn:.95,grip:140,hold:.07,mass:1.5,good:'HIGHEST TOP SPEED',bad:'SLOWEST AFTER A CRASH',rival:'DROPS A TRAFFIC CONE'},
  farmer:    {acc:.035,top:1.075,turn:.92,grip:140,hold:.075,mass:1.7,mud:.4,good:'HEAVIEST. FLIES OVER GRASS',bad:'TURNS LIKE A TRACTOR',rival:'DROPS A HAY BALE'},
  chipper:   {acc:.041,top:1.075,turn:.96,grip:140,hold:.055,mass:1.55,good:'WINS SHOVES, GOOD PICK-UP',bad:'SLIDES IN CORNERS',rival:'DROPS A GREASE PATCH'}}
// Twelve drivers. kind is only the size of the kart body and a rough family. say: [when they get you, when they pass you]
LK.DRIVERS=[
  {id:'buddy',name:LK.DOG_NAME,kind:'grip',move:'bone',line:'Very good boy. Half Westie, all heart.',say:['WOOF! (SORRY.)','WOOF WOOF WOOF!']},
  {id:'builder',name:'BIG DEKO',kind:'heavy',move:'cone',line:'Be there Tuesday. Did not say which.',say:['THAT WALL WAS LIKE THAT!','ONE MORE JOB AFTER THIS!']},
  {id:'influencer',name:'SAOIRSE LIVE',kind:'quick',move:'flash',line:'4,000 followers. 3,900 are cousins.',say:['THAT IS GOING ON MY STORY!','SWIPE UP, SLOWCOACH!']},
  {id:'trackie',name:'ANTO',kind:'quick',move:'dash',line:'Only out for a stroll. At 90.',say:['STORY, BUD?','HERE, MIND ME SPOT!']},
  {id:'farmer',name:'PJ MULDOON',kind:'heavy',move:'bale',line:'Up for the day. Brought a sheep.',say:['SOFT GROUND, THAT!','WHERE DO YE PARK UP HERE?']},
  {id:'mammy',name:'THE MAMMY',kind:'even',move:'teacup',line:'You will have a cup in your hand.',say:['YOU WILL HAVE TEA!','HAVE YOU A COAT WITH YOU?']},
  {id:'taxi',name:'TAXI TOMO',kind:'grip',move:'door',line:'Ask him about anything. Or do not.',say:['I WILL TELL YOU WHAT IS WRONG!','THE BUS LANE IS MINE!']},
  {id:'hurler',name:'CIAN OG',kind:'grip',move:'sliotar',line:'Two knees strapped. Playing Sunday.',say:['OVER THE BAR!','TAKE YOUR POINT!']},
  {id:'chipper',name:'BIG GINO',kind:'heavy',move:'grease',line:'Salt and vinegar is not a question.',say:['SALT ON THAT?','NEXT PLEASE!']},
  {id:'courier',name:'FIX-IE',kind:'quick',move:'delivery',line:'Red lights are a point of view.',say:['LEFT IT WITH A NEIGHBOUR!','COMING THROUGH!']},
  {id:'granny',name:'NANA PEG',kind:'even',move:'handbag',line:'Free travel pass. No brakes.',say:['I KNEW YOUR FATHER!','EXCUSE ME, PET!']},
  {id:'deirdre',name:'DEIRDRE',kind:'even',move:'dip',line:'Swims all year. Will tell you about it.',say:['YOU GET USED TO IT!','LOVELY ONCE YOU ARE IN!']}]
for(const d of LK.DRIVERS)d.stat=STYLE[d.id]
// Bars on driver select come straight from the numbers the race uses: 1 to 5.
{const all=Object.values(STYLE),bar=(k,f)=>{const v=all.map(f),lo=Math.min(...v),hi=Math.max(...v);return 1+Math.round((f(k)-lo)/(hi-lo)*4)}
for(const k of all)k.bars=[['SPEED',bar(k,q=>q.top)],['PICK-UP',bar(k,q=>q.acc)],['GRIP',bar(k,q=>q.hold)],['WEIGHT',bar(k,q=>q.mass)]]}
LK.ITEMS={
  spice:{name:'SPICE BAG',tip:'NOTHING STOPS YOU'},lemonade:{name:'RED LEMONADE',tip:'FIRE IT STRAIGHT'},gull:{name:'HUNGRY GULL',tip:'HUNTS WHO IS AHEAD'},
  banana:{name:'BANANA PEEL',tip:'DROP IT. UP LOBS IT'},tea:{name:'STRONG TEA',tip:'A QUICK BURST'},teapot:{name:'POT OF TEA',tip:'THREE BURSTS'},
  lep:{name:'BIG LEP',tip:'JUMP OVER THEM ALL'},bye:{name:'IRISH GOODBYE',tip:'VANISH AND ROB ONE'},rain:{name:'LASHING RAIN',tip:'SOAKS ALL THE REST'},bob:{name:'A FEW BOB',tip:'FIVE COINS'}}
LK.ITEM_IDS=Object.keys(LK.ITEMS)
// hint: shown when you get one. how: the two lines in the guide.
for(const [id,hint,a,b] of [
  ['spice','FAST, AND NOTHING HURTS YOU','SEVEN SECONDS: NOTHING HURTS YOU AND','YOU ARE MUCH FASTER. FLATTEN PEOPLE.'],
  ['lemonade','FIRES STRAIGHT AHEAD','FIRES STRAIGHT AHEAD AND SPINS WHOEVER','IT HITS. HOLD DOWN TO FIRE BEHIND.'],
  ['gull','CHASES THE NEXT RACER','CHASES WHOEVER IS JUST AHEAD OF YOU','SPINS THEM, AND ROBS THREE COINS.'],
  ['banana','DROPS BEHIND YOU','DROPS BEHIND YOU. ANYONE WHO HITS IT','SPINS. HOLD UP TO THROW IT AHEAD.'],
  ['tea','A BURST OF SPEED','A LONG BURST OF SPEED,','AND A BIT OF POWER BACK.'],
  ['teapot','THREE BURSTS OF SPEED','THREE BURSTS OF SPEED.','PRESS ONCE FOR EACH.'],
  ['lep','JUMP, THEN FLATTEN THEM','ONE HUGE JUMP. ANYONE NEAR WHERE','YOU LAND GETS FLATTENED.'],
  ['bye','VANISH AND ROB AN ITEM','YOU VANISH FOR SIX SECONDS AND','ROB AN ITEM FROM SOMEONE ELSE.'],
  ['rain','SOAKS EVERYONE ELSE','SPINS EVERYONE ELSE, THEN LEAVES','THEM SMALL AND SLOW FOR A WHILE.'],
  ['bob','FIVE COINS AND POWER','FIVE COINS. EACH ONE GIVES YOU POWER,','AND UP TO TEN MAKE YOU FASTER.']])Object.assign(LK.ITEMS[id],{hint,how:[a,b]})
// Weights for first, 2nd to 4th, and 5th to 8th
LK.ODDS={
  spice:[0,1,6],lemonade:[8,7,4],gull:[0,6,8],banana:[9,5,1],tea:[3,6,6],teapot:[0,2,6],lep:[3,2,1],bye:[1,2,3],rain:[0,.5,3],bob:[6,3,0]}
LK.POPS={banana:'SPLAT!',lemonade:'FIZZ!',sliotar:'POINT!',gull:'ROBBED!',rain:'SOAKED!',cone:'BONK!',bale:'OOF!',bone:'WOOF!',teacup:'SCALDED!',handbag:'WALLOP!',fruit:'SQUASH!',bike:'DING!',deer:'OH DEER!',keg:'BONG!',crab:'NIP!',tram:'DING DING!',oil:'WHOOPS!',rammed:'FLATTENED!',broke:'SKINT!',slide:'DIZZY!',stomp:'SQUISHED!',delivery:'DELIVERED!',door:'DOORED!'}
LK.POINTS=[9,6,3,1,0,0,0,0]
// How hard rivals push on each track, in track order. Measured, so a cup does not swing from a stroll to a massacre.
LK.HEAT=[1.013,0.949,1.045,0.969,0.992,1.023,0.941,1.016,0.995,1.016,0.979,1.045,1.016,1.01,0.984,1.026,1,1.016,1.023,0.971]
LK.LAPS=5
