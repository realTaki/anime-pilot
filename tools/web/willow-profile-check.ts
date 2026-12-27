import * as T from 'three';
import assert from 'node:assert/strict';
import {makeWillow} from '../../scratch/willow/model';
import {willow as W} from '../../scratch/willow/profile';
/** A deliberately conspicuous *test fixture*, not another character result.
 * One compiler/rig, independent changes for skirt cut, hem and cloth colour.
 */
export async function profileCheck(original:Awaited<ReturnType<typeof makeWillow>>) {
 const variant={...W,id:'willow-fit-test',palette:{...W.palette,coat:0x637483},
  mantle:W.mantle.map(([v,w,f,b,z])=>[v,w+.040*(1-v)**2,f,b,z]),
  shorts:{...W.shorts,hem:W.shorts.hem+.012},boots:{...W.boots,top:W.boots.top+.022}};
 const other=await makeWillow(variant);
 assert.deepEqual(original.rig.joints.map(x=>x.name),other.rig.joints.map(x=>x.name));
 // The anatomical skeleton is fixed; the extra mantle controls fit the changed cut.
 const joints=original.rig.joints.map((j,i)=>({name:j.name,delta:j.position.distanceTo(other.rig.joints[i].position)}));
 for(const j of joints.filter(j=>!j.name.startsWith('mantle')))assert(j.delta<1e-9,j.name);
 assert(joints.some(j=>j.name.startsWith('mantle')&&j.delta>.001));
 const mesh=(o:T.Object3D,n:string)=>o.getObjectByName(n) as T.SkinnedMesh;
 const bounds=(o:T.Object3D,n:string)=>{const g=mesh(o,n).geometry;g.computeBoundingBox();return g.boundingBox!};
 const skirtGain=bounds(other.root,'Open mantle panel l').max.x-bounds(original.root,'Open mantle panel l').max.x;
 const hemGain=bounds(other.root,'Linen shorts panel l').min.y-bounds(original.root,'Linen shorts panel l').min.y;
 const cuffGain=bounds(other.root,'Turnover boot cuff l').max.y-bounds(original.root,'Turnover boot cuff l').max.y;
 assert(skirtGain>.018&&hemGain>.010&&cuffGain>.018);
 assert.equal((mesh(other.root,'Open mantle panel l').material as T.MeshStandardMaterial).color.getHex(),variant.palette.coat);
 for(const n of ['Linen chemise - gathered','Hands - articulated fingers']){
   assert.deepEqual(mesh(original.root,n).geometry.getAttribute('position').array,mesh(other.root,n).geometry.getAttribute('position').array);
 }
 console.log('Profile override on unchanged anatomical rig / hands / blouse:',JSON.stringify({skirtGain,hemGain,cuffGain,coat:variant.palette.coat}));
}
