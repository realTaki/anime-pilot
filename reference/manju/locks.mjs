// Manually chosen landmark stations, not image planes. The source's slight
// head roll is removed. Forelocks use measured frontal edges and a sculpted
// depth profile; tips can curl sideways/up independently of the root.
import * as T from 'three';
import {surface,table} from '../../base/neutral-study/surfaces.mjs';
import {tracedLock} from '../../base/neutral-study/traced-lock.mjs';
import {rings} from './profile.mjs';
const D=Math.PI/180,sat=u=>Math.max(0,Math.min(1,u));
const ink=new T.MeshBasicMaterial({color:0x372f3c,side:T.DoubleSide});
const gloss=new T.MeshBasicMaterial({color:0x6a6072,side:T.DoubleSide});
const paint=h=>new T.MeshBasicMaterial({color:h,side:T.DoubleSide});
function canopy(x,y){
 const [r,f,b]=table(rings,Math.min(.999,Math.max(.001,y))),c=(f+b)/2;
 const skin=c+(f-c)*Math.max(0,1-Math.min(1,Math.abs(x)/r)**2.6)**(1/2.6);
 const base=.009+.465*Math.sqrt(Math.max(.025,1-(x/.45)**2-(Math.max(0,y-.531)/.535)**2));
 return Math.max(base,skin+.019);
}
function front(x,py,z=null) {
 const a=5*D,X=x-359,Y=py-234,xx=(X*Math.cos(a)-Y*Math.sin(a))/194,yy=(296-(234+X*Math.sin(a)+Y*Math.cos(a)))/194;
 return [xx,yy,z==null?canopy(xx,yy)+.005:z];
}
// These independently measured edges intentionally leave three narrow
// slits in the lower fringe. Distinct root planes join, but the five tips
// diverge. This avoids the old central slab made by overlapping equal-depth
// fringes. The solid lofts have no billboard or camera-dependent trimming.
const frontLocks=[
 ['principal sweep',0x514a58,'left',[.37,.033,.3],[[329,100,334,100],[319,116,337,116],[313,137,344,137],[314,160,345,160],[318,182,346,182],[325,199,350,198],[336,215,353,212],[344,223,354,220],[351,227,351.2,227]]],
 ['central thin blade',0x504855,'right',[.38,.036,1.1],[[337,101,341,101],[335,117,351,117],[334,137,357,137],[340,160,363,159],[345,182,364,181],[348,197,362,196],[351,212,357,209],[350,221,354,220],[350,225,350.2,225]]],
 ['slim returning fork',0x4b4552,'right',[.36,.030,2.1],[[346,100,348,100],[349,116,367,116],[353,139,372,137],[358,159,374,157],[366,176,374,176],[367,192,373,189],[362,205,369,201],[357,217,360,217],[355,220,355.2,220]]],
 ['splayed far fringe',0x504856,'left',[.37,.027,.8],[[358,101,362,101],[371,122,389,121],[376,142,397,141],[380,163,402,162],[386,180,405,178],[389,194,402,191],[383,204,396,204],[380,211,385,208],[380,212,380.2,212]]],
 ['last right narrow wisp',0x4b4352,'right',[.36,.025,1.6],[[371,104,374,105],[385,128,400,126],[393,150,407,147],[400,174,411,171],[402,189,412,185],[398,201,405,198],[394,208,394.2,208]]],
 ['left temple underlock',0x4c4655,'right',[.36,.023,1.1],[[320,106,327,105],[302,122,321,124],[292,147,317,144],[286,168,313,164],[281,187,307,179],[281,208,306,200],[287,225,307,214],[291,240,306,230],[301,248,301.2,248]]],
 ['left outward fringe sweep',0x48414e,'left',[.36,.024,2.1],[[310,113,314,112],[281,146,308,142],[270,171,299,164],[263,196,290,188],[258,218,284,209],[249,234,271,227],[240,246,255,245],[235,251,235.3,251]]],
 ['right temple feather',0x4c4654,'left',[.36,.025,.4],[[356,96,361,99],[387,115,407,117],[401,139,424,136],[406,165,442,162],[409,185,451,185],[418,201,459,199],[432,210,469,211],[455,212,473,212],[476,207,476.2,207]]],
];
const depthBias=[.029,.038,.012,.014,.003,.007,.001,.011];
function fringeDepth(x,y,layer){
 const [r,f,b]=table(rings,Math.min(.999,Math.max(.001,y))),c=(f+b)/2;
 const skin=c+(f-c)*Math.max(0,1-Math.min(1,Math.abs(x)/r)**2.6)**(1/2.6);
 const k=sat((y-.48)/.26);const mix=k*k*(3-2*k);
 // Pull lower tips back onto the forehead rather than holding all strands
 // at the spherical cap's maximum depth. The nose may still project further.
 return Math.max(skin+.021,canopy(x,y)*mix+(skin+.038)*(1-mix))+layer*(.4+.6*(1-k));
}
// Additional two-ended guides for the long front locks; the curled lower
// edges are intentionally not parallel to the screen X axis.
const sideLocks=[
 ['left long lock',0x453e4e,'right',[[278,197,296,193,.190],[274,235,302,227,.220],[275,269,303,262,.201],[277,307,304,305,.183],[280,338,312,332,.168],[286,351,317,349,.185],[290,365,323,358,.208],[302,371,318,364,.235],[315,364,315.2,364,.255]]],
 ['left inward curl',0x463e4f,'left',[[286,210,300,202,.181],[282,266,305,259,.189],[283,319,307,310,.181],[287,353,313,346,.193],[294,362,318,355,.212],[308,371,324,362,.231],[321,366,321.3,366,.250]]],
 ['right long lock',0x473e50,'left',[[417,190,442,189,.182],[417,232,441,231,.216],[415,270,440,267,.205],[413,307,437,307,.186],[408,335,435,340,.175],[400,351,430,356,.198],[391,360,419,370,.216],[383,367,406,375,.241],[385,362,392,371,.251],[387,367,387.3,367,.255]]],
 ['right stray',0x433c4b,'right',[[430,205,443,201,.164],[427,257,442,255,.168],[426,304,440,306,.159],[421,342,437,346,.146],[417,365,434,364,.157],[409,378,424,376,.183],[403,381,403.4,381,.199]]],
];
export function makeFrontLocks(g){
 for(const [j,[name,color,edge,shine,pts]] of frontLocks.entries()){
  const rows=pts.map(([x1,y1,x2,y2],i)=>{
   const a=front(x1,y1),b=front(x2,y2),t=i/(pts.length-1),layer=depthBias[j];
   for(const p of [a,b]) p[2]=fringeDepth(p[0],p[1],layer)+(j===5?.018*Math.exp(-(((p[1]-.51)/.095)**2)):0);
   const curl=(j>=6)?Math.max(0,(t-.46)/.54):0;
   const rear=j===7?.15:.116;
   a[2]-=rear*curl**1.55;b[2]-=rear*curl**1.40;
   return [a,b];
  });
  g.add(tracedLock(name,rows,[0,0,1],paint(color),{depth:.012,ink,gloss,edge,shine,folds:true}));
 }
 const cover=[[301,123,304,123],[294,144,311,143],[289,163,306,161],[286,184,301,182],[284,205,296,200],[289,220,295,215],[291,231,291.2,231]].map(([x1,y1,x2,y2])=>[front(x1,y1),front(x2,y2)].map(p=>[p[0],p[1],fringeDepth(p[0],p[1],-.012)]));
 g.add(tracedLock('temple underpart join',cover,[0,0,1],paint(0x48414f),{depth:.010,ink,edge:'left'}));
 for(const [name,color,edge,pts] of sideLocks){
  const rows=pts.map(([x1,y1,x2,y2,z],i)=>[front(x1,y1,z),front(x2,y2,z)].map(p=>{const t=i/(pts.length-1);p[2]+=.043*smoothTip(t);return p}));
  function smoothTip(t){const u=sat((t-.62)/.38);return u*u*(3-2*u)}
  g.add(tracedLock(name,rows,[0,0,1],paint(color),{depth:.023,ink,edge}));
 }
}
// Object-space clumps authored from the back/side. Paths are polar about the
// head, not camera-facing ribbons. Separate pale and dark layers interleave.
export function makeRearLocks(g){
 // [azimuth, root/end height, end sweep angle, half-width, layer, rise at curled tip]
 const groups=[
 [112,.85,-.59,-27,.080,0,.22],[122,.78,-.73,-19,.11,0,.19],[124,.78,-.68,10,.14,0,.055],
 [142,.77,-.86,9,.164,0,.03],[166,.83,-.98,9,.18,0,.035],[189,.86,-.84,-9,.171,0,.095],[214,.80,-.91,-8,.15,0,.075],
 [236,.79,-.75,6,.157,0,.095],[240,.75,-.67,17,.125,0,.14],[248,.85,-.59,23,.085,0,.24],
 [120,.42,-.90,-7,.080,1,.055],[241,.45,-.85,9,.080,1,.12]
 ];
 for(let k=0;k<groups.length;k++){
  const [az,start,end,sw,w,rose,curl]=groups[k],normal=[Math.sin(az*D),0,Math.cos(az*D)];
  let rows=[];
  for(const t of [0,.12,.28,.46,.63,.77,.87,.94,1]){
   const f=(Math.max(0,t-.61)/.39)**1.8;
   const ang=(az+sw*f+4*Math.sin(t*Math.PI)*Math.sin(az*D))*D;
   let y=start+(end-start)*t+curl*(Math.max(0,t-.87)/.13)**2;
   let cr=y>.54?Math.sqrt(Math.max(.01,1-((y-.53)/.536)**2)):1;
   const sideFlip=Math.max(0,Math.abs(Math.sin(az*D))-.69)/.31;
   const rad=(.446-(rose?.034:0)+.02*Math.sin(2*Math.PI*t+k)*t+.055*t+.152*f*sideFlip)*cr;
   const skew=(.061+.046*rose)*Math.sin(k*2.3+.56)*f+.037*Math.sin(3*t+az*D)*t;const cx=Math.sin(ang)*rad+skew,cz=Math.cos(ang)*(rad+.014)*(.96-.085*t)-.073*t+.003;
   const width=w*(.06+Math.sin(Math.PI*Math.min(.925,.86*t))**.49)*Math.max(.001,1-(Math.max(0,t-.72)/.28)**1.75);
   const dx=Math.cos(ang)*width,dz=-Math.sin(ang)*width;
   rows.push([[cx-dx,y,cz-dz],[cx+dx,y+.015*Math.sin(Math.PI*t),cz+dz]]);
  }
  const hue=rose?[0xc8778d,0xd48399,0xd98a9c][k%3]:[0x4b4253,0x483f50,0x4f4557,0x463e50][k%4];
  g.add(tracedLock((rose?'rose lining clump ':'rear mantle lock ')+k,rows,normal,paint(hue),{depth:rose?.019:.037,ink:rose?null:ink,edge:k%2?'right':'left'}));
 }
}

// Tuck a swept, three-dimensional comma over each temple. Its descending
// leading edge and hooked, re-ascending trailing edge expose the physical
// pinna. This needs lateral AND posterior coordinates, not a front tracing
// extruded at one Z: extrusion makes a hard rectangle in profile.
export function makeTempleScallops(g){
 for(const side of [-1,1]){
  const q=(x,y,z)=>[side*x,y,z];
  const rows=[
   [q(.238,.922,.245),q(.245,.924,.239)],
   [q(.320,.826,.311),q(.365,.846,.136)],
   [q(.385,.711,.280),q(.435,.750,.084)],
   [q(.411,.615,.228),q(.453,.650,.016)],
   [q(.432,.535,.149),q(.461,.558,-.042)],
   [q(.446,.481,.073),q(.462,.501,-.094)],
   [q(.447,.461,-.012),q(.451,.476,-.141)],
   [q(.444,.461,-.075),q(.444,.469,-.166)],
   [q(.435,.475,-.179),q(.436,.476,-.179)]
  ];
  g.add(tracedLock('swept temple rim '+side,rows,[side*.95,0,.23],paint(0x484051),{depth:.018,ink,edge:'left'}));
  const thin=rows.slice(1,7).map(([a,b],i,all)=>{let v=new T.Vector3(...a).lerp(new T.Vector3(...b),.43),w=new T.Vector3(...a).lerp(new T.Vector3(...b),.59);
    v.x+=side*.019;w.x+=side*.019;if(i===0||i===all.length-1)w.lerp(v,.97);return [v.toArray(),w.toArray()]});
  g.add(tracedLock('temple seam '+side,thin,[side,0,.1],paint(0x413948),{depth:.003,edge:'right'}));
 }
}

// These short clumps turn upward OUTSIDE the shoulders. Each is a full
// two-guide loft with a hook, not a zig-zag hem or shader stripe.
export function makeBackFlips(g){
 for(const s of [-1,1])for(const j of [0,1]){
  const z0=j?-.30:-.26,yy=j?.089:0,lx=j?.07:0;
  const p=(x,y,z)=>[s*x,y,z];
  const rows=[
   [p(.37,.05,z0),p(.375,.05,z0+.009)],
   [p(.38,-.089,z0-.025),p(.475,-.069,z0+.042)],
   [p(.417,-.265,z0-.037),p(.534,-.220,z0+.064)],
   [p(.475,-.427+yy,z0-.038),p(.566,-.314+yy,z0+.058)],
   [p(.565,-.569+yy,z0-.004),p(.644,-.415+yy,z0+.073)],
   [p(.687-lx,-.58+yy,z0+.064),p(.707-lx,-.452+yy,z0+.102)],
   [p(.78-lx,-.521+yy,z0+.094),p(.75-lx,-.428+yy,z0+.117)],
   [p(.821-lx,-.442+yy,z0+.103),p(.792-lx,-.404+yy,z0+.123)],
   [p(.809-lx,-.359+yy,z0+.116),p(.8095-lx,-.3585+yy,z0+.117)]
  ];
  g.add(tracedLock('shoulder flip '+s+':'+j,rows,[s*.2,0,1],paint(j?0x4e4658:0x433b4b),{depth:.036,ink,edge:'left'}));
 }
}

// A second rear view was measured independently of the frontal fringe. Broad
// tapered sheets overlap along the back; the lining turns over at *different*
// heights in three clumps, rather than colouring every lower tooth the same.
export function makeRearLayering(g){
 const curves=[
  ['rose outer hooked left',0xc77791,-.006,[[-.414,.09,-.404,.09],[-.438,-.24,-.347,-.22],[-.471,-.52,-.359,-.48],[-.484,-.73,-.374,-.65],[-.510,-.817,-.385,-.78],[-.581,-.874,-.472,-.849],[-.626,-.849,-.589,-.874],[-.656,-.817,-.655,-.818]]],
  ['rose middle tapered left',0xd3869c,-.012,[[-.285,.06,-.275,.06],[-.347,-.28,-.222,-.26],[-.377,-.58,-.230,-.54],[-.388,-.77,-.256,-.72],[-.37,-.92,-.271,-.864],[-.403,-.962,-.342,-.929],[-.449,-.937,-.424,-.95],[-.474,-.901,-.473,-.902]]],
  ['rose middle inner left',0xc97890,-.008,[[-.142,.03,-.132,.03],[-.204,-.32,-.080,-.30],[-.224,-.59,-.072,-.54],[-.219,-.81,-.081,-.76],[-.206,-.961,-.094,-.925],[-.236,-1.044,-.174,-1.025],[-.267,-1.045,-.266,-1.045]]],
  ['rose central fine return',0xde8a9e,-.012,[[.03,.065,.041,.065],[-.032,-.25,.092,-.24],[-.042,-.54,.109,-.49],[-.028,-.79,.121,-.70],[.015,-.94,.120,-.90],[.066,-1.062,.127,-1.031],[.096,-1.084,.097,-1.084]]],
  ['rose inner hooked right',0xd08099,-.007,[[.19,.08,.199,.08],[.107,-.26,.25,-.25],[.096,-.56,.231,-.53],[.12,-.77,.246,-.69],[.194,-.968,.293,-.922],[.275,-1.035,.321,-1.007],[.353,-.996,.354,-.995]]],
  ['rose outer curved right',0xd38295,-.008,[[.31,.13,.32,.13],[.287,-.16,.41,-.15],[.292,-.46,.445,-.44],[.319,-.68,.489,-.63],[.385,-.82,.541,-.74],[.474,-.865,.572,-.811],[.53,-.857,.603,-.833],[.643,-.789,.644,-.790]]],
  ['rear crossing lock left',0x484150,.032,[[-.327,.58,-.320,.58],[-.353,.36,-.126,.37],[-.340,.07,-.099,.09],[-.322,-.22,-.095,-.20],[-.294,-.48,-.083,-.45],[-.240,-.674,-.062,-.599],[-.143,-.818,-.018,-.744],[-.05,-.883,.061,-.824],[.071,-.871,.107,-.853],[.122,-.843,.123,-.843]]],
  ['rear crossing lock right',0x4b4452,.028,[[.280,.63,.287,.63],[.122,.39,.335,.41],[.096,.076,.327,.095],[.094,-.237,.305,-.20],[.081,-.480,.276,-.44],[.057,-.639,.219,-.60],[.006,-.751,.140,-.731],[-.074,-.823,.044,-.825],[-.114,-.85,-.057,-.854],[-.129,-.854,-.128,-.854]]],
  ['rear central plication',0x453d4d,.048,[[-.052,.76,-.046,.76],[-.125,.61,.118,.628],[-.125,.394,.116,.396],[-.092,.241,.083,.277],[-.054,.087,.061,.123],[-.031,-.017,.021,.041],[-.012,-.115,-.011,-.115]]],
 ];
 for(const [name,col,off,guide] of curves){
  function at(x,y){let t=Math.min(1,Math.max(0,(.48-y)/1.4)),cap=y>.53?Math.sqrt(Math.max(.04,1-((y-.53)/.536)**2)):1;
   const rose=name.includes('rose'),inRoot=Math.min(1,Math.max(0,(y+.02)/.45)),lining=Math.min(1,Math.max(0,(y+.70)/.31));
   // The upper return embeds inside the actual mantle; letting a narrow
   // upper edge float behind the crown makes a detached needle in profile.
   const rad=(.475-.033*inRoot)*cap+.012*t,offHere=off*(1-inRoot);
   const inward=.047*inRoot+(rose?.14*lining:0);
   return [x,y,-Math.sqrt(Math.max(.020,rad*rad-.96*x*x))-.058*t-offHere+inward];}
  const guide3=guide.map(([x,y,u,v])=>[at(x,y),at(u,v)]),rose=name.includes('rose');
  g.add(tracedLock(name,guide3,[0,0,-1],paint(col),{depth:rose?.023:.019,ink:rose?null:ink,edge:name.includes('left')?'right':'left'}));
 }
}
