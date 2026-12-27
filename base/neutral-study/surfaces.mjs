// Object-space geometry primitives. No cameras, billboards, or pose-dependent morphs.
import * as T from 'three';
export const sat=x=>Math.max(0,Math.min(1,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export function table(rows,y){
  let i=1;while(i<rows.length-1 && rows[i][0]<y)i++;
  const a=rows[i-1],b=rows[i],t=sat((y-a[0])/(b[0]-a[0]));
  return a.slice(1).map((v,k)=>mix(v,b[k+1],t));
}
export function surface(name,nx,ny,fn,mat){
 const pos=[],uv=[],idx=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny;pos.push(...fn(u,v));uv.push(u,1-v);
   if(j&&i){let d=j*(nx+1)+i,c=d-1,b=d-(nx+1),a=b-1;idx.push(a,b,c,b,d,c)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
 const mesh=new T.Mesh(g,mat);mesh.name=name;return mesh;
}
export function ellipsoid(name,center,radii,mat){
 const obj=new T.Mesh(new T.SphereGeometry(1,36,24),mat);
 obj.name=name;obj.position.set(...center);obj.scale.set(...radii);return obj;
}
export function tube(name,points,rad,mat,samples=28){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 const obj=new T.Mesh(new T.TubeGeometry(curve,samples,rad,7,false),mat);obj.name=name;return obj;
}
export function strand(name,{path,width,thickness},mat){
 const c=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
 return surface(name,16,32,(u,v)=>{
   const p=c.getPoint(v), a=2*Math.PI*u,[w]=table(width,v), t=c.getTangent(v);
   let side=new T.Vector3(1,0,0);side.addScaledVector(t,-side.dot(t)).normalize();
   let normal=t.clone().cross(side).normalize();
   p.addScaledVector(side,w*Math.cos(a)).addScaledVector(normal,Math.max(.0005,thickness*w)*Math.sin(a));return p.toArray();
 },mat);
}
