// A hair clump is a closed lenticular loft between TWO landmark curves in
// model space. Left and right guides need not be parallel, equal length, or
// even monotonic in height: a curled tip doubles back naturally.
import * as T from 'three';
import {surface} from './surfaces.mjs';
export function tracedLock(label,rows,normal,mat,{depth=.024,ink,gloss,edge='left',shine=null,folds=false}={}){
 const d=new T.Vector3(...normal).normalize();
 const L=new T.CatmullRomCurve3(rows.map(r=>new T.Vector3(...r[0])),false,'centripetal');
 const R=new T.CatmullRomCurve3(rows.map(r=>new T.Vector3(...r[1])),false,'centripetal');
 const P=(v,t,back=false,offset=0)=>{
  const a=L.getPoint(v),b=R.getPoint(v),w=a.distanceTo(b),h=Math.min(depth,w*.42);
  const bulge=Math.sqrt(Math.max(0,1-(2*t-1)**2))*h*(back?-.82:1);
  return a.lerp(b,t).addScaledVector(d,bulge+offset).toArray();
 };
 const part=new T.Group();part.name=label;
 const mesh=surface(label+' solid',24,52,(u,v)=>P(v,.5-.5*Math.cos(u*Math.PI*2),u>.5),mat);
 part.add(mesh);
 if(ink){const e=edge==='right'?.966:.034;part.add(surface(label+' parting ink',4,48,(u,v)=>{
  const range=.034*Math.sin(Math.PI*v)**.65;return P(.075+.905*v,e+(u-.5)*range,false,.0030);
 },ink));}
 if(folds&&ink){
  const accent=ink.clone();accent.color.setHex(0x403946);
  part.add(surface(label+' interior tapered ridge',4,42,(u,v)=>{
   const e=.24+.09*Math.sin(v*Math.PI*1.2),width=.022*Math.sin(Math.PI*v)**.65;
   return P(.10+.84*v,e+(u-.5)*width,false,.0040);
  },accent));
 }
 if(gloss&&shine){const [start,w,phase]=shine;part.add(surface(label+' pigment glint',20,7,(u,v)=>{
  const fade=Math.sin(Math.PI*u)**.7,t=.10+.79*u;
  const shift=.034*(u-.50)+.007*Math.sin(5.0*Math.PI*u+phase)+.009*Math.sin(9.3*u);
  return P(Math.max(.001,Math.min(.999,start+shift+w*fade*v)),t,false,.0030);
 },gloss));}
 return part;
}
