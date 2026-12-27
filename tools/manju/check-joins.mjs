// Two previous visible failures, located by ray intersection on real captures.
// All samples are diagnostic camera coordinates. The model never receives
// these cameras. At the head seam the surface in front must be actual hair.
import * as T from 'three';
import assert from 'node:assert/strict';
import {makeBust} from '../../reference/manju/model.mjs'
const g=makeBust();g.updateMatrixWorld(true)
const s=2.15,cam=new T.OrthographicCamera(-s/2,s/2,s/2,-s/2,.02,50),r=new T.Raycaster
const positions=[[40,164,168],[40,165,180],[40,168,188],[40,166,151],[40,169,193],[40,172,199],[0,199,205],[0,200,210]]
let failures=[]
for(const [deg,x,y] of positions){
 let ang=deg*Math.PI/180;cam.position.set(5*Math.sin(ang),.15,5*Math.cos(ang));cam.lookAt(0,.15,0);cam.updateMatrixWorld(true);
 r.setFromCamera(new T.Vector2(2*x/560-1,1-2*y/560),cam);
 const hit=r.intersectObject(g,true)[0],name=hit?.object.name;console.log({deg,x,y,visible:name});
 if(!name||name==='head'||name==='head / silhouette'||name.includes('sclera'))failures.push([deg,x,y,name]);
}
assert.equal(failures.length,0,JSON.stringify(failures))
// The outer edge of the draped scarf must remain on its actual bodice,
// not tens of pixels ahead of the shirt. Measure vertices at a representative
// set of stations across the physical shirt's curved front intersection.
const shirt=g.children.find(o=>o.name==='fitted sailor bodice');
for(const obj of g.children.filter(o=>o.name==='burgundy neckerchief fold'||o.name==='tied scarf falling panel')){
 const p=obj.geometry.attributes.position;let worst=0,near=Infinity;
 for(let j=0;j<p.count;j+=Math.max(1,Math.floor(p.count/30))){
  const v=new T.Vector3().fromBufferAttribute(p,j);r.set(new T.Vector3(v.x,v.y,2),new T.Vector3(0,0,-1));
  const h=r.intersectObject(shirt,true)[0];if(!h)throw new Error('Scarf point over no shirt');
  worst=Math.max(worst,v.z-h.point.z);near=Math.min(near,v.z-h.point.z)
 }
 console.log({garment:obj.name,largestClearance:worst,smallestClearance:near});assert(worst<.060&&near>-.002)
}
