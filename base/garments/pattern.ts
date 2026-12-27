/** Small reusable pattern assembly layer. Surfaces are real geometry, not projected cards. */
import * as T from 'three';
import { shell, grid, tube, curve } from '../../models/form';
import type { Stamp } from '../../models/sculpt';
import type { Rig } from '../../models/rig';
import { Load } from '../../models/kit';
export const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
export const TAU=2*Math.PI;
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const sat=(t:number)=>Math.max(0,Math.min(1,t));
export const smooth=(a:number,b:number,x:number)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
export type Surface=(u:number,v:number)=>T.Vector3;
export type Carry=(p:T.Vector3,add:(joint:number,share:number)=>void,u?:number,v?:number)=>void;
export class Patterns {
  readonly sk:T.Skeleton;
  constructor(public root:T.Object3D,public rig:Rig){this.sk=new T.Skeleton(rig.joints,rig.inverses);}
  joint(name:string){const i=this.rig.id.get(name);if(i==null)throw Error('Unknown attachment '+name);return i;}
  rigid(name:string):Carry {const i=this.joint(name);return(_,add)=>add(i,1);}
  skin(name:string,geometry:T.BufferGeometry,color:number,ink=true) {
    // The Pilot hand shape carries a packed glove drawing attribute. Plain
    // skin uses an actual material; exporting the unused colour would tint GLB
    // hands grey in engines that multiply COLOR_0.
    geometry.deleteAttribute('color');
    const i=geometry.getAttribute('skinIndex'),w=geometry.getAttribute('skinWeight');
    for(let k=0;k<i.count;k++){
      const merged=new Map<number,number>();
      for(let j=0;j<4;j++){const v=w.getComponent(k,j);if(v>0){const id=i.getComponent(k,j);merged.set(id,(merged.get(id)??0)+v)}}
      const pairs=[...merged].sort((a,b)=>b[1]-a[1]);const sum=pairs.reduce((n,v)=>n+v[1],0);
      for(let j=0;j<4;j++){i.setComponent(k,j,pairs[j]?.[0]??0);w.setComponent(k,j,(pairs[j]?.[1]??0)/sum);}
    }
    geometry.normalizeNormals();
    const material=new T.MeshStandardMaterial({color,roughness:.94,side:T.DoubleSide});
    material.name=name;const m=new T.SkinnedMesh(geometry,material);m.name=name;
    m.userData.inkOutline=ink;this.root.add(m);m.bind(this.sk,new T.Matrix4());return m;
  }
  stamp(name:string,s:Stamp,col:number,carry:Carry,ink=true) {
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(s.position,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(s.normal,3));g.setIndex(s.index);
    const inds:number[]=[],weights:number[]=[],load=new Load(),p=V(0,0,0);
    for(let i=0;i<s.position.length;i+=3){p.fromArray(s.position,i);load.clear();carry(p,(j,w)=>load.add(j,w),s.uv[(i/3)*2],s.uv[(i/3)*2+1]);load.write(inds,weights);}
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(inds,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    return this.skin(name,g,col,ink);
  }
  surface(name:string,nu:number,nv:number,s:Surface,col:number,c:Carry,closed=true,thick=.002){
    const m=this.stamp(name,thick?shell(nu,nv,s,thick,closed):grid(nu,nv,s,closed),col,c);
    if(thick)m.geometry.userData.outerCount=nu*nv*6;return m;
  }
  cord(name:string,points:T.Vector3[],r:number|((t:number)=>number),col:number,c:Carry,closed=false){
    this.stamp(name,tube(points,Math.max(8,points.length*2),6,typeof r==='number'?()=>r:r,closed),col,c,false);
  }
}
export const path=(n:number,fn:(t:number)=>T.Vector3,closed=false)=>Array.from({length:n},(_,i)=>fn(i/(closed?n:n-1)));
