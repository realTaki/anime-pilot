import * as T from 'three';
import {willow as W} from '../../scratch/willow/profile';
type Sample={name:string,g:T.SkinnedMesh,body:T.SkinnedMesh,clothIndex:number,bodyIndex:number};
// Match rendered vertices to their nearest underlying reference surface in
// bind space. The checks below then use the actually deformed, skinned points.
export function fitProbes(root:T.Object3D) {
  const get=(name:string)=>root.getObjectByName(name) as T.SkinnedMesh;
  const pairs:Sample[]=[];
  const record=(name:string,g:T.SkinnedMesh,b:T.SkinnedMesh,k:number)=>{
    const p=new T.Vector3().fromBufferAttribute(g.geometry.getAttribute('position'),k);
    const pos=b.geometry.getAttribute('position'),v=new T.Vector3();let best=-1,dist=Infinity;
    for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j);const d=p.distanceToSquared(v);if(d<dist){best=j;dist=d}}
    pairs.push({name,g,body:b,clothIndex:k,bodyIndex:best});
  };
  const top=get('Linen chemise - gathered'),shoulders=get('Shoulders and nape');
  for(const y of [4,9,15])for(const u of [-14,-8,-4,0,4,8,14])record('blouse',top,shoulders,y*113+(112+u)%112);
  for(const s of ['l','r']){
    const shorts=get('Linen shorts panel '+s),leg=get('Bare leg '+s);
    for(const row of [0,3,6])for(let col=0;col<64;col+=4){
      const k=row*65+col,  y=shorts.geometry.getAttribute('position').getY(k);
      if(y>W.shorts.hem+.031)continue;
      record('shorts',shorts,leg,k);
    }
  }
  return ()=>{
    const out:Record<string,{minMm:number,count:number}>={};
    for(const p of pairs){
      const k=p.bodyIndex,skin=p.body.getVertexPosition(k,new T.Vector3()),d=p.g.getVertexPosition(p.clothIndex,new T.Vector3()).sub(skin);
      // Inverse-transpose of a blended skin transform is approximated here by
      // transforming two positions 1 mm apart on the same weighted vertex.
      const n=new T.Vector3().fromBufferAttribute(p.body.geometry.getAttribute('normal'),k);
      const rest=new T.Vector3().fromBufferAttribute(p.body.geometry.getAttribute('position'),k);
      p.body.applyBoneTransform(k,rest.addScaledVector(n,.001));n.copy(rest).sub(skin).normalize();
      const mm=1000*d.dot(n);const row=out[p.name]??={minMm:Infinity,count:0};row.minMm=Math.min(row.minMm,mm);row.count++;
    }
    return out;
  };
}
