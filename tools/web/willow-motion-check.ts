import * as T from 'three';
import assert from 'node:assert/strict';
import {makeWillow} from '../../scratch/willow/model';
import {wardrobeMotion} from '../../scratch/willow/motion';
import {MANTLE_RIBS} from '../../scratch/willow/profile';
export async function motionCheck(){
 const {root,rig}=await makeWillow(),solver=wardrobeMotion(root,rig),mesh=(n:string)=>root.getObjectByName(n) as T.SkinnedMesh;
 const panels=['l','r'].map(s=>mesh('Open mantle panel '+s)),sleeves=['l','r'].map(s=>mesh('Bishop sleeve '+s));
 const leg= ['l','r'].flatMap(s=>[
   [rig.bones.get('thigh_'+s)!,rig.bones.get('calf_'+s)!,.085,.057],
   [rig.bones.get('calf_'+s)!,rig.bones.get('foot_'+s)!,.057,.041]
 ] as const);
 const local=new T.Vector3(),radial=new T.Vector3(),base=new T.Vector3(),tip=new T.Vector3(),v=new T.Vector3();
 function inspect(){
   const limb=leg.map(([a,b,r1,r2])=>[a.getWorldPosition(new T.Vector3()),b.getWorldPosition(new T.Vector3()),r1,r2] as const);
   let min=Infinity,inside=0,count=0,actual=Infinity,actualInside=0,rays=0,unresolved=0;
   const ray=new T.Raycaster(),ready=new Set<T.SkinnedMesh>();
   for(const m of panels){
    const g=m.geometry.getAttribute('position');
    for(let i=0;i<g.count;i+=5){
      if(g.getY(i)>.86)continue;
      m.getVertexPosition(i,local).applyMatrix4(m.matrixWorld);
      for(const [li,[a,b,r1,r2]] of limb.entries()){
        v.copy(b).sub(a);
        const q=local.clone().sub(a).dot(v)/v.lengthSq();
        if(q<0||q>1)continue;
        radial.copy(local).sub(a).addScaledVector(v,-q);
        const gap=radial.length()-(r1+(r2-r1)*q);
        min=Math.min(min,gap);if(gap<-.003)inside++;count++;
        if(gap<.008){
          // The capsules intentionally overestimate several body radii. For
          // contacts use the posed triangle surfaces: cast *outward* from
          // that leg's axis, taking the outermost intersection, rather than
          // treating a conservative sphere as a proof of intersection.
          const side=li<2?'l':'r',center=a.clone().addScaledVector(v,q),distance=radial.length();
          ray.set(center,radial.clone().normalize());ray.far=.25;
          const names=li%2===0?['Bare leg ','Linen shorts panel ']:['Bare leg ','Suede boot ','Turnover boot cuff '];
          let outer=-Infinity;
          for(const n of names){
            const skin=mesh(n+side);
            if(!ready.has(skin)){skin.computeBoundingSphere();ready.add(skin);}
            const hits=ray.intersectObject(skin,false).filter(h=>h.faceIndex! < (skin.geometry.userData.outerCount??Infinity)/3);
            for(const hit of hits)outer=Math.max(outer,hit.distance);
          }
          if(Number.isFinite(outer)){rays++;const signed=distance-outer;actual=Math.min(actual,signed);if(signed<-.002)actualInside++}
          else unresolved++;
        }
      }
    }
   }
   return {min,inside,count,actual,actualInside,rays,unresolved};
 }
 function hem(){
  const a=new T.Vector3();
  return panels.flatMap(m=>{const p=m.geometry.getAttribute('position');const vertices:T.Vector3[]=[];
   for(let i=0;i<p.count;i+=7)if(p.getY(i)<.47){m.getVertexPosition(i,a);vertices.push(a.clone())}return vertices});
 }
 function sleeveShape(){
  return sleeves.flatMap(m=>{const a=m.geometry.getAttribute('position'),out:T.Vector3[]=[];
   for(let i=0;i<a.count;i+=10)out.push(m.getVertexPosition(i,new T.Vector3()));return out;});
 }
 function lengths(){
  let max=0;for(const prefix of [...Array.from({length:MANTLE_RIBS.length},(_,i)=>'mantle'+i),...['l','r'].flatMap(s=>['upperarm','lowerarm'].map(p=>'sleeve_'+p+'_'+s))]){
    for(let i=1;rig.bones.has(prefix+'_'+i);i++){
      const a=rig.bones.get(prefix+'_'+(i-1))!,b=rig.bones.get(prefix+'_'+i)!;
      max=Math.max(max,Math.abs(a.getWorldPosition(base).distanceTo(b.getWorldPosition(tip))-b.position.length()));
    }
  }return max;
 }
 const avg=(p:T.Vector3[])=>p.reduce((d,v)=>d.addScaledVector(v,1/p.length),new T.Vector3());
 const diff=(a:T.Vector3[],b:T.Vector3[])=>Math.max(...a.map((p,i)=>p.distanceTo(b[i])));
 solver.reset(0);root.updateMatrixWorld(true);const initial=hem();let flare=0,raise=0,maxGap=Infinity,inside=0,count=0,len=0,peakTime=0,worstTime=0,exact=Infinity,exactInside=0,rays=0,unresolved=0;
 const snapshots=[];
 for(let i=0;i<=300;i++){
  const t=i/60;solver.advance(t,0);root.updateMatrixWorld(true);
  const h=hem(),f=diff(h,initial),r=avg(h).y-avg(initial).y;
  if(f>flare){flare=f;peakTime=t;}raise=Math.max(raise,r);len=Math.max(len,lengths());
  if(i%3===0){const c=inspect();if(c.min<maxGap){maxGap=c.min;worstTime=t;}inside+=c.inside;count+=c.count;exact=Math.min(exact,c.actual);exactInside+=c.actualInside;rays+=c.rays;unresolved+=c.unresolved;}
  if(i%30===0)snapshots.push([t,Math.round(f*1000),Math.round(r*1000)]);
 }
 // Settle against the same anatomical pose at the end, not the stride pose.
 const quiet=hem(),settle=diff(quiet,initial);
 solver.reset(0);solver.advance(1.2);const first=hem();solver.reset(0);solver.advance(1.2);const repeat=diff(first,hem());
 solver.reset(0);solver.advance(3.5,0);const calm=hem(),ss=sleeveShape();solver.reset(3);solver.advance(3.5,3);const wind=diff(calm,hem()),sleeve=diff(ss,sleeveShape());
 console.log('cloth motion',{flare,raise,peakTime,worstTime,maxGap,inside,count,exact,exactInside,rays,unresolved,len,settle,repeat,wind,sleeve,snapshots});
 assert(inside===0&&maxGap>=0,'still-air mantle approaches the leg collision volume');
 assert(exactInside===0&&unresolved===0&&exact>=0,'actual surface contact on the still-air trajectory');
 assert(flare>.09,'turn produces real hem travel');assert(raise>.025,'turn raises hem');assert(len<1e-5,'bone length changed');
 assert(settle<.025,'settles in 5 s');assert(repeat<1e-6,'deterministic seek');assert(wind>.012,'wind affects actual geometry');assert(sleeve>.0005,'wind affects sewn sleeve fold');
 for(const w of [-3,3]){
 solver.reset(w);
 let windyGap=Infinity,windyInside=0,windyExact=Infinity,windyActual=0,windyRays=0,windyUnknown=0;
 for(let i=0;i<=100;i++){
   solver.advance(i/20,w);const c=inspect();windyGap=Math.min(windyGap,c.min);windyInside+=c.inside;
   windyExact=Math.min(windyExact,c.actual);windyActual+=c.actualInside;windyRays+=c.rays;windyUnknown+=c.unresolved;
 }
 console.log('wind contact audit',{w,windyGap,windyInside,windyExact,windyActual,windyRays,windyUnknown});
 assert(windyGap>=0&&windyActual===0&&windyUnknown===0,'wind pushes mantle through one of the sampled volumes');
 }

}
