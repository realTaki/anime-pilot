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
const frontLocks=[
 // Each pair [left X,Y, right X,Y] marks different edges of the same physical lock.
 ['central comma',0x4b4254,'left',[.38,.036,.3],[[335,102,339,102],[328,122,343,121],[320,149,346,150],[319,168,347,167],[321,187,349,186],[326,205,351,203],[336,219,356,216],[349,226,359,224],[360,229,360.3,229]]],
 ['inner fork',0x494052,'right',[.34,.034,1.6],[[340,98,343,99],[340,127,359,125],[343,151,363,151],[345,174,364,173],[345,195,362,194],[347,209,359,207],[350,217,354,217],[352,220,352.3,220]]],
 ['centre-right blade',0x4e4556,'right',[.38,.04,1.1],[[347,101,350,101],[352,125,373,125],[357,149,380,150],[359,170,380,170],[357,193,379,190],[353,208,374,205],[350,220,367,216],[347,226,347.4,226]]],
 ['short right window',0x4b4353,'left',[.37,.025,.8],[[359,99,361,100],[369,124,388,124],[376,149,399,149],[382,171,402,171],[386,189,400,186],[387,201,396,201],[383,212,389,209],[382,213,382.3,213]]],
 ['right wisp',0x514758,'right',null,[[362,101,364,102],[383,135,400,137],[391,167,408,166],[398,188,403,189],[397,200,400,198],[394,210,394.3,210]]],
 ['left temple curl',0x4b4254,'left',[.31,.023,1.1],[[332,106,334,105],[308,122,329,124],[290,149,318,147],[277,176,311,169],[272,202,307,190],[270,229,309,211],[270,244,312,225],[282,255,302,251],[300,254,300.4,254]]],
 ['left outer sweep',0x484052,'right',null,[[325,108,330,105],[289,140,309,136],[273,162,295,159],[263,190,290,183],[259,214,281,207],[252,233,269,228],[243,247,252,244],[235,251,235.3,251]]],
 ['right temple feather',0x4b4354,'left',[.34,.026,.4],[[356,96,361,99],[387,115,407,117],[401,139,424,136],[406,165,442,162],[409,184,451,185],[417,201,459,199],[430,211,467,211],[452,216,471,215],[475,214,475.2,214]]],
];
// Additional two-ended guides for the long front locks; the curled lower
// edges are intentionally not parallel to the screen X axis.
const sideLocks=[
 ['left long lock',0x453e4e,'right',[[278,197,296,193,.190],[274,235,302,227,.220],[275,269,303,262,.201],[277,307,304,305,.183],[280,338,312,332,.168],[286,357,327,349,.184],[292,369,330,355,.196],[306,376,317,365,.213],[318,375,318.4,375,.219]]],
 ['left inward curl',0x463e4f,'left',[[286,210,300,202,.181],[282,266,305,259,.189],[283,319,307,310,.181],[287,353,313,346,.193],[294,372,323,365,.212],[311,382,326,373,.231],[324,379,324.4,379,.237]]],
 ['right long lock',0x473e50,'left',[[417,190,442,189,.182],[417,232,441,231,.216],[415,270,440,267,.205],[413,307,437,307,.186],[408,335,435,340,.175],[400,355,430,360,.188],[391,367,419,374,.206],[383,376,405,382,.213],[381,373,389,380,.215],[384,376,384.4,376,.215]]],
 ['right stray',0x433c4b,'right',[[430,205,443,201,.164],[427,257,442,255,.168],[426,304,440,306,.159],[421,342,437,346,.146],[417,365,434,364,.157],[409,378,424,376,.183],[403,381,403.4,381,.199]]],
];
export function makeFrontLocks(g){
 for(const [name,color,edge,shine,pts] of frontLocks){
  const rows=pts.map(([x1,y1,x2,y2],i)=>{const a=front(x1,y1),b=front(x2,y2),t=i/(pts.length-1);
   // At the temple a camera-frontal trace alone has ambiguous depth.
   // Roll the last third onto the rearward surface from the profile guide.
   if(name==='right temple feather'||name==='left outer sweep'){
    const k=Math.max(0,(t-.50)/.50),l=name==='right temple feather'?.214:.155;
    a[2]-=l*k**1.55;b[2]-=l*k**1.40;
   }
   return [a,b];});
  g.add(tracedLock(name,rows,[0,0,1],paint(color),{depth:.019,ink,gloss,edge,shine}));
 }
 for(const [name,color,edge,pts] of sideLocks){
  const rows=pts.map(([x1,y1,x2,y2,z])=>[front(x1,y1,z),front(x2,y2,z)]);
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
 [120,.42,-.90,-7,.095,1,.055],[133,.48,-1.02,4,.13,1,.015],[151,.49,-1.07,5,.11,1,.13],[173,.60,-1.08,-2,.13,1,.075],
 [194,.45,-1.09,3,.14,1,.04],[215,.48,-1.065,-4,.125,1,.105],[241,.46,-.99,-5,.143,1,.10],[241,.45,-.85,9,.095,1,.12]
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
  ['rear inner rose left',0xc77791,-.006,[[-.41,.09,-.40,.09],[-.44,-.24,-.29,-.22],[-.47,-.52,-.26,-.48],[-.48,-.73,-.26,-.63],[-.52,-.82,-.31,-.79],[-.58,-.86,-.42,-.86],[-.63,-.82,-.56,-.859],[-.65,-.81,-.649,-.81]]],
  ['rear inner rose centre-right',0xde8a9e,-.013,[[.03,.065,.041,.065],[-.052,-.25,.135,-.24],[-.072,-.54,.159,-.49],[-.028,-.79,.154,-.70],[.011,-.91,.150,-.86],[.060,-.985,.100,-.944],[.089,-1.012,.09,-1.011]]],
  ['rear inner rose curl right',0xd38295,-.008,[[.29,.13,.303,.13],[.249,-.15,.407,-.14],[.248,-.45,.440,-.44],[.273,-.65,.482,-.60],[.335,-.79,.511,-.69],[.415,-.83,.549,-.73],[.479,-.817,.557,-.754],[.526,-.785,.527,-.785]]],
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
   const inward=.047*inRoot+(rose?.107*lining:0);
   return [x,y,-Math.sqrt(Math.max(.020,rad*rad-.96*x*x))-.058*t-offHere+inward];}
  const guide3=guide.map(([x,y,u,v])=>[at(x,y),at(u,v)]),rose=name.includes('rose');
  g.add(tracedLock(name,guide3,[0,0,-1],paint(col),{depth:rose?.023:.019,ink:rose?null:ink,edge:name.includes('left')?'right':'left'}));
 }
}
