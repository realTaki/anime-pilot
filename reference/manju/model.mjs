import * as T from 'three';
import {sat,mix,table,surface,ellipsoid,tube,strand} from '../../base/neutral-study/surfaces.mjs';
import {makeFrontLocks,makeRearLocks,makeTempleScallops,makeBackFlips,makeRearLayering} from './locks.mjs';
import {rings,eye as e,palette as C} from './profile.mjs';
const PI=Math.PI,TAU=2*PI,sin=Math.sin,cos=Math.cos,pow=Math.pow,abs=Math.abs,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const gauss=(x,y,a,b,s,t)=>Math.exp(-0.5*(((x-a)/s)**2+((y-b)/t)**2));
const gmap=new T.DataTexture(new Uint8Array([65,65,65,255,165,165,165,255,232,232,232,255,250,250,250,255]),4,1);gmap.minFilter=gmap.magFilter=T.NearestFilter;gmap.needsUpdate=true;
const flat=(c)=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide});
const toon=(c)=>new T.MeshToonMaterial({color:c,gradientMap:gmap,side:T.DoubleSide});
const M=Object.fromEntries(Object.entries(C).map(([k,c])=>[k,['skin','hair','hairDark','uniform','collar','scarf','rose'].includes(k)?toon(c):flat(c)]));
function feature(x,y){
 return -.029*gauss(abs(x),y,.175,.343,.080,.068)+.055*gauss(x,y,0,.241,.032,.027)+.025*gauss(x,y,0,.276,.031,.052)
   +.022*gauss(x,y,0,.149,.052,.019)-.010*gauss(x,y,0,.122,.048,.011)+.009*gauss(x,y,0,.11,.048,.011)
   +.012*gauss(abs(x),y,.20,.235,.085,.06);
}
function rawSkinZ(x,y){
 const [r,f,b]=table(rings,clamp(y,0,1)),p=2.6;
 const c=(f+b)/2;return c+(f-c)*pow(Math.max(0,1-pow(clamp(abs(x)/r,0,1),p)),1/p)+feature(x,y);
}
// A fixed orbital facet holds the iris without a camera-facing disk.
export function skinZ(x,y){
 const raw=rawSkinZ(x,y),ax=abs(x),wx=Math.exp(-(((ax-.172)/.099)**4)),wy=Math.exp(-(((y-.36)/.083)**4));
 if(wx*wy<.001)return raw;
 const relief=rawSkinZ(.172,.36)-.17*(ax-.172)+.19*(y-.36);
 return raw+wx*wy*.81*clamp(relief-raw,-.028,.028);
}
function headPoint(u,v){const th=TAU*u;const [r,f,b]=table(rings,v),x=r*sin(th),c=(f+b)/2;
 return [x,v,cos(th)>=0?skinZ(x,v):c+(c-b)*cos(th)];
}
function inkOutline(mesh,t,c=C.ink){
 const geo=mesh.geometry.clone(),ps=geo.getAttribute('position'),ns=geo.getAttribute('normal');
 // Determine winding globally for a closed or nearly closed mesh; inverse hull
 // works for normal-wound grids and standard spheres without pose logic.
 for(let i=0;i<ps.count;i++){ps.setXYZ(i,ps.getX(i)+t*ns.getX(i),ps.getY(i)+t*ns.getY(i),ps.getZ(i)+t*ns.getZ(i))}
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:c,side:T.BackSide}));m.name=mesh.name+' / silhouette';m.position.copy(mesh.position);m.scale.copy(mesh.scale);return m;
}
const path=(name,pts,r,m)=>tube(name,pts,r,m,Math.max(12,pts.length*6));
function poly(name,pts,mat){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));const idx=[];for(let i=2;i<pts.length;i++)idx.push(0,i-1,i);geo.setIndex(idx);geo.computeVertexNormals();return Object.assign(new T.Mesh(geo,mat),{name});}
const ybase=u=>mix(e.innerY,e.outerY,u),sweep=u=>Math.max(0,sin(PI*u));
const lidUp=u=>ybase(u)+e.upper*pow(sweep(u),.81),lidDn=u=>ybase(u)-e.lower*pow(sweep(u),.73);
function eyePoint(side,u,y,off=0){
 const x=side*mix(e.inner,e.outer,u),v=sat((y-lidDn(u))/Math.max(.001,lidUp(u)-lidDn(u)));
 return [x,y,skinZ(x,y)+.003+off+.007*sweep(u)*sin(v*PI)];
}
function eye(g,s){
 const label=s<0?'left':'right';
 const add=m=>g.add(m);
 add(surface(label+' sclera',48,12,(u,v)=>eyePoint(s,u,mix(lidDn(u),lidUp(u),v)),M.sclera));
 const disk=(title,cx,cy,rx,ry,off,mat)=>{
   // Curved iris inscribed into the ocular opening; clip both axes at lid margins.
   add(surface(label+' '+title,36,12,(u,v)=>{
    const x=cx+rx*(2*u-1),ey=sat((x-e.inner)/(e.outer-e.inner)),d=ry*Math.sqrt(Math.max(0,1-(2*u-1)**2));
    const y=mix(clamp(cy-d,lidDn(ey),lidUp(ey)),clamp(cy+d,lidDn(ey),lidUp(ey)),v);
    return eyePoint(s,ey,y,off);
   },mat));
 };
 disk('iris rim',e.irisX,e.irisY,e.irisRx*1.055,e.irisRy,.001,M.irisTop);
 disk('red iris',e.irisX,e.irisY-.002,e.irisRx,e.irisRy-.002,.0018,M.iris);
 add(surface(label+' upper iris tone',40,6,(u,v)=>{const x=e.irisX+e.irisRx*(2*u-1),ey=sat((x-e.inner)/(e.outer-e.inner)),d=e.irisRy*Math.sqrt(Math.max(0,1-(2*u-1)**2));
  const low=clamp(e.irisY+.007+.008*cos(u*TAU),Math.max(lidDn(ey),e.irisY-d),Math.min(lidUp(ey),e.irisY+d));const high=clamp(e.irisY+d,lidDn(ey),lidUp(ey));return eyePoint(s,ey,mix(low,high,v),.0022)},flat(0x97344d)));
 disk('lit lower iris',e.irisX,e.irisY-.033,.043,.024,.0024,M.irisLight);
 disk('pupil',e.irisX+.001,e.irisY+.009,.0125,.0265,.0031,M.pupil);
 disk('lower catchlight',e.irisX-.015,e.irisY-.041,.015,.012,.0036,M.glint);
 add(surface(label+' upper eyeliner',44,3,(u,v)=>eyePoint(s,u,lidUp(u)+v*(.0008+.022*pow(sweep(u),.90)+.010*u),.004),M.lash));
 add(surface(label+' fine lower lash',35,2,(u,v)=>{u=mix(.18,.80,u);return eyePoint(s,u,lidDn(u)-.0030*v,.002)},M.lash));
 const raw=(x,y,l=.007)=>[s*x,y,skinZ(s*x,y)+l];
 // Drape ink over the curved skin; a single triangle falls under the surface.
 add(surface(label+' tapered outer wing',35,4,(u,v)=>{const x=mix(e.outer-.052,e.outer+.016,u),y=e.outerY-.004+.018*u+.010*Math.sin(Math.PI*u)+(v-.40)*.019*(1-u)**.55;return [s*x,y,Math.max(skinZ(s*x,y),skinZ(s*.269,y)-.60*(x-.269))+.006]},M.lash));
 add(surface(label+' shorter lash spike',22,3,(u,v)=>{const x=mix(e.outer-.031,e.outer+.002,u);const y=e.outerY+.005+.020*u+(v-.5)*.009*(1-u);return [s*x,y,Math.max(skinZ(s*x,y),skinZ(s*.269,y)-.60*(x-.269))+.006]},M.lash));
 add(surface(label+' brow',32,3,(u,v)=>{const x=mix(.109,.290,u);const y=.521+.014*sin(u*PI)-.011*u+.014*pow(sweep(u),.7)*v;return raw(x,y,.004)},M.brow));
 add(surface(label+' lid crease',30,2,(u,v)=>{const x=mix(.101,.241,u);const y=.410+.020*sin(PI*u)+.010*u+.002*v;return raw(x,y,.0035)},M.brow));
 for(const u of [.72,.84]){const y=lidDn(u);add(path(label+' lower lash', [eyePoint(s,u,y,.003),eyePoint(s,u+.018,y-.005,.003)],.0018,M.lash))}
}
function buildEars(g){
 // Rim landmarks in the local pinna plane [posterior, up]. The front/root
 // edge buries into the cheek instead of tracing a floating closed oval.
 const rim=[[ -.64,.50],[-.36,.88],[.08,1],[.47,.87],[.75,.56],[.86,.18],[.78,-.17],[.52,-.45],[.15,-.72],[-.27,-.96],[-.64,-.93],[-.79,-.58],[-.72,-.12]];
 const curve=new T.CatmullRomCurve3(rim.map(p=>new T.Vector3(...p,0)),true,'centripetal');
 for(const side of [-1,1]){
  function q(back,up,rel=.0){return [side*(.335+.039*back+.050*up+.020*(1-up*up)+rel*.67),.311+.113*up,-.050-.071*back-.026*up+rel*.74];}
  const earMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}); const colors=[];
  const obj=surface('sloped ear pinna '+side,75,25,(u,v)=>{const t=curve.getPoint(u%1),back=t.x*v,up=t.y*v;
   const relief=.014+.009*Math.exp(-((v-.77)**2)/.015)-.010*Math.exp(-v*v/.20);
   const blush=.75*Math.exp(-((back+.02)**2/.16+(up-.02)**2/.30)); const cc=new T.Color(C.skin).lerp(new T.Color(C.innerEar),blush);
   colors.push(cc.r,cc.g,cc.b);return q(back,up,relief)},earMat);
  obj.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.add(obj);
  const outer=[];for(let i=0;i<=30;i++){const w=.015+(.765-.015)*i/30,t=curve.getPoint(w);outer.push(q(t.x,t.y,.015))}g.add(path('partial ear rim '+side,outer,.0038,M.ink));
  for(const pts of [[[-.47,.26],[-.27,.51],[.04,.68],[.26,.62],[.44,.43]], [[-.42,.13],[-.12,.17],[.17,.09],[.23,-.14]], [[-.38,.045],[-.24,-.12],[-.31,-.25],[-.48,-.45]]])g.add(path('inner helix '+side,pts.map(([b,h])=>q(b,h,.024)),.0027,M.brow));
 }
}
function hairGeometry(g){
 const cDark=new T.Color(C.hairDark), cBase=new T.Color(C.hair),cGlow=new T.Color(C.hairLight);
 const smooth=(a,b,q)=>{let v=sat((q-a)/(b-a));return v*v*(3-2*v)};
 function edges(a){const d=Math.acos(cos(a)),back=smooth(1.83,2.09,d);
  const points=.067*cos(11*a+.5)+.063*cos(19*a+.8)+.027*cos(33*a);
  return mix(.606-.141*smooth(.64,1.44,d)+.04*sin(2.1*d)-.041*cos(6*d),-.18-.08*(-cos(a))+.38*points,back);}
 function coat(a,y,offset=0){
  const top=.53+.536, z=cos(a), x=sin(a), t=sat((.52-y)/1.38);
  const cap=y>.53?Math.sqrt(Math.max(.00001,1-((y-.53)/.536)**2)):1;
  const groove=.006*sin(13*a+2.1*t)+.0028*cos(25*a-1.8*t);
  const curl=.055*t*t+.083*Math.pow(t,4)*Math.pow(abs(x),2);
  const xx=x*((.447+groove+offset)*cap+curl);let zz=z*((.467+groove+offset)*cap+.033*t)+.007-.095*t;
  // The stylized skull is not spherical in the temples. Enclose its actual
  // surface where the tapered underlayer meets independent forelocks.
  if(z>0&&y>.46&&y<.996){const radius=table(rings,y)[0];if(abs(xx)<radius)zz=Math.max(zz,skinZ(xx,y)+.012*z);}
  return [xx,y,zz];
 }
 function addMantle(inside){
  const m=surface(inside?'rose hair lining':'root-to-tip crown and mantle',192,100,(u,v)=>{
   const a=TAU*u,y=mix(edges(a)-(inside?.038:0),1.0659,v);
   return coat(a,y,inside?-.017:0);
  },inside?M.rose:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  if(!inside){const g0=m.geometry,pos=g0.attributes.position,colors=[];
   for(let j=0;j<=100;j++)for(let i=0;i<=192;i++){const a=TAU*i/192,y=pos.getY(j*193+i),r=sat(.47+.16*sin(11*a+1.9*y)+.12*cos(21*a-y)+.11*y+.15*cos(a));
    const col=cDark.clone().lerp(cBase,r);colors.push(col.r,col.g,col.b);}
   g0.setAttribute('color',new T.Float32BufferAttribute(colors,3));}
  g.add(m);
 }
 addMantle(false);
 for(let k=0;k<22;k++){
  const a0=(k+.25)*TAU/22,low=Math.max(edges(a0)+.015,-.69+.08*cos(3*a0)),high=.86+.072*sin(4*a0);
  if(high<=low+.16)continue;
  g.add(surface('fixed crown ink groove '+k,3,32,(u,v)=>{const y=mix(low,high,v),a=a0+.055*sin(v*PI*1.2+2*a0)+(u-.5)*.008*pow(sin(PI*v),.65);return coat(a,y,.003)},flat(0x3d3548)));
  if(k%3!==0)g.add(surface('crown sheen '+k,6,5,(u,v)=>{const a=a0+(u-.5)*.18;const y=.81+.025*cos(2*a0)+.012*sin(u*PI*3+a0)+.012*pow(sin(PI*u),.65)*v;return coat(a,y,.004)},flat(0x5a5262)));
 }
 function lock(label,pts,ws,thick,mt){
  const widths=ws.map((w,i)=>[i/(ws.length-1),w]);let v=strand(label,{path:pts,width:widths,thickness:thick},mt);g.add(v);
  if(label.startsWith('fringe ')||label.startsWith('long cheek')||label.startsWith('side swept')){
   const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
   const surf=(q,f)=>{const p=c.getPoint(q),tan=c.getTangent(q),side=new T.Vector3(1,0,0);side.addScaledVector(tan,-side.dot(tan)).normalize();const n=tan.clone().cross(side).normalize();const [w]=table(widths,q);
   p.addScaledVector(side,w*f).addScaledVector(n,Math.sqrt(Math.max(0,1-f*f))*w*thick+.002);return p.toArray()};
   g.add(surface(label+' edge accent',3,42,(u,v)=>surf(.13+.83*v,-.89+(u-.5)*.028*pow(sin(PI*v),.7)),flat(0x342f3d)));
   if(label.startsWith('fringe ')||label.startsWith('side swept'))g.add(surface(label+' brush sheen',8,5,(u,v)=>surf(.37+.012*sin(3*PI*u+.6)+.020*v*pow(sin(PI*u),.6),mix(-.69,.59,u)),flat(0x5e5668)));
  }
 }
 makeFrontLocks(g);makeRearLocks(g);makeTempleScallops(g);makeBackFlips(g);makeRearLayering(g);
 lock('crown ahoge',[[.112,1.006,-.075],[.088,1.082,-.06],[-.025,1.15,-.04],[-.078,1.09,.004],[-.065,1.025,.045]],[.017,.014,.009,.014,.002],.77,M.hair);
}
function uniform(g){
 const neckRows=[[-.465,.236,.17,.012],[-.405,.245,.159,.0],[-.26,.221,.155,-.015],[-.178,.149,.13,-.027],[-.081,.107,.123,-.031],[.022,.117,.175,-.011],[.119,.148,.187,-.011],[.208,.154,.192,-.011]];
 const ncols=[];const neck=surface('neck and collarbone',80,36,(u,v)=>{const h=mix(-.465,.208,v),[rx,rz,zc]=table(neckRows,h),a=TAU*u;
 const shade=sat((h+.13)*11)*(.55+.41*(1-cos(a))/2);const cc=new T.Color(C.skin).lerp(new T.Color(0xcf8a84),shade);ncols.push(cc.r,cc.g,cc.b);
 return [rx*sin(a),h,zc+rz*cos(a)]},new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));neck.geometry.setAttribute('color',new T.Float32BufferAttribute(ncols,3));g.add(neck);
 const rows=[[-.94,.746,.234],[-.76,.74,.256],[-.60,.69,.245],[-.46,.624,.230],[-.33,.55,.202],[-.225,.45,.171],[-.125,.327,.147],[-.052,.172,.136]];
 const torso=(u,v)=>{const a=TAU*u,z=cos(a),h=mix(-.94,-.052,v),[rx,rz]=table(rows,h);
 const dip=.35*Math.max(0,z)**5*pow(v,4);return [rx*sin(a),h-dip,rz*z-.024]};
 g.add(surface('fitted sailor bodice',88,45,torso,M.uniform));
 for(const sx of [-1,1]){const cuts=[[-1.0,.81,.174,.18],[-.79,.706,.157,.173],[-.6,.616,.145,.166],[-.438,.529,.144,.159],[-.309,.443,.137,.15],[-.248,.399,.111,.13],[-.22,.378,.020,.029]];
  g.add(surface('set-in sleeve '+sx,56,45,(u,v)=>{const y=mix(-1,-.22,v),[mid,rx,rz]=table(cuts,y),th=TAU*u;return [sx*(mid+rx*sin(th)),y,rz*cos(th)-.033]},M.uniform));}

 // The folded V collar starts at the high nape, flares over the shoulders,
 // then drops towards the knot. Both faces and edge stripes curve in depth.
 for(const sx of [-1,1]){
 const outer=[[.0,-.30,-.295],[.47,-.245,-.16],[.53,-.23,.042],[.35,-.39,.18],[.11,-.60,.262],[.0,-.68,.27]];
 const inner=[[0,-.115,-.180],[.132,-.014,-.033],[.155,-.075,.08],[.174,-.19,.152],[.085,-.43,.226],[.0,-.67,.27]];
 const mk=cs=>new T.CatmullRomCurve3(cs.map(([x,y,z])=>new T.Vector3(x*sx,y,z)));
 const o=mk(outer),inn=mk(inner);
 const cloth=(u,v,offset)=>{const A=inn.getPoint(u),B=o.getPoint(u),P=A.lerp(B,v);P.y+=.013*sin(PI*v)+offset;P.z+=.009*sin(PI*v)+offset*Math.max(0,sin(PI*u));return P.toArray()};
 g.add(surface('folded sailor yoke',72,14,(u,v)=>cloth(u,v,.004),M.collar));
 for(const v0 of [.73,.875])g.add(surface('white collar stripe',72,4,(u,v)=>cloth(.125+.875*u,v0+.044*v,.007),M.stripe));
 g.add(surface('burgundy neckerchief loop',24,10,(u,v)=>{const x=sx*(.008+.334*u),cy=-.692+.162*u;const y=cy+(v-.5)*(.052+.12*sin(PI*u));const z=.273-.096*u*u+.017*sin(v*PI);return [x,y,z]},M.scarf));
 }
 g.add(surface('inner bib',44,20,(u,v)=>{const x=mix(-.22,.22,u),top=-.285-.09*(x/.22)**2;const y=mix(-.70,top,v);return [x,y,.219+.04*(1-v)-.037*(x/.22)**2]},M.collar));
 for (let k=0;k<2;k++)g.add(surface('inner bib stripe',40,3,(u,v)=>{const x=mix(-.206,.206,u),y=-.32-.09*(x/.22)**2-.029*k+.011*v;return [x,y,.229-.038*(x/.22)**2]},M.stripe));
 g.add(ellipsoid('scarf knot',[0,-.694,.260],[.060,.050,.034],M.collar));
 g.add(poly('scarf tail',[[-.015,-.71,.266],[-.14,-.94,.242],[-.04,-.91,.27],[.032,-.748,.275]],M.scarf));
}
export function makeBust({hair=true,clothes=true}={}){
 const root=new T.Group();root.name='Manju | neutral 3D';const face=surface('head',150,100,headPoint,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));const data=[];
 for(let j=0;j<=100;j++)for(let i=0;i<=150;i++){const a=i/150*TAU,y=j/100,x=face.geometry.attributes.position.getX(j*151+i),z=cos(a);
  const blush=(.20*gauss(abs(x),y,.222,.238,.071,.048)+.25*gauss(x,y,0,.246,.038,.026))*Math.max(0,z);
  const low=y<.25+.098*(1-z)?sat((.27+.089*(1-z)-y)*25):0;
  const sh=sat(low*sat((-z+.13)*1.65)*.68+sat(-x-.25)*.18);let cc=new T.Color(C.skin).lerp(new T.Color(0xea9e9c),sat(blush+sh));
  data.push(cc.r,cc.g,cc.b);}
 face.geometry.setAttribute('color',new T.Float32BufferAttribute(data,3));root.add(face,inkOutline(face,.004));buildEars(root);
 for(const side of [-1,1])for(let i=0;i<3;i++){const x=side*(.197+i*.017),y=.236+.011*i;
 root.add(path('cheek hatch',[[x-.003,y-.012,skinZ(x-.003,y-.012)+.002],[x+.004,y+.01,skinZ(x+.004,y+.01)+.002]],.0009,flat(0xc9928a)));}

 eye(root,-1);eye(root,1);
 root.add(surface('upper lip ink',28,3,(u,v)=>{const x=mix(-.018,.029,u),y=.125+.0044*sin(PI*u)-.002*u+.0034*v*pow(sin(PI*u),.7);return [x,y,skinZ(x,y)+.003]},M.brow));
 root.add(surface('warm nasal side plane',28,15,(u,v)=>{const y=.219+.036*v,w=.018*Math.sin(Math.PI*v)**.65,x=-.012+(.15+u)*w;return [x,y,skinZ(x,y)+.001]},flat(0xf4c6ba)));
 root.add(path('nose ink',[[.003,.226,skinZ(.003,.226)+.002],[.008,.214,skinZ(.008,.214)+.003]],.0018,M.brow));
 if(clothes)uniform(root);if(hair)hairGeometry(root);
 return root;
}
