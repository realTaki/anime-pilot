import {wardrobeMotion,demoDuration} from '../../scratch/willow/motion';
import {motionCheck} from './willow-motion-check';
import {profileCheck} from './willow-profile-check';
import {fitProbes} from './willow-fit';
import assert from 'node:assert/strict';
import * as T from 'three';
import { makeWillow } from '../../scratch/willow/model';
import { wardrobePoser, wardrobePoses } from '../../scratch/willow/pose';
import { writeFile } from 'node:fs/promises';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
const original=await makeWillow(),{root,rig}=original,pose=wardrobePoser(rig);
const baking=process.argv.includes('--willow-export')?wardrobeMotion(root,rig):undefined;
if(process.argv.includes('--willow-test')){await profileCheck(original);await motionCheck();}
const meshes:T.SkinnedMesh[]=[];root.traverse(o=>{if(o instanceof T.SkinnedMesh)meshes.push(o)});
let vertices=0,triangles=0,maxErr=0;
for(const m of meshes){
 const g=m.geometry,p=g.getAttribute('position'),w=g.getAttribute('skinWeight'),ids=g.getAttribute('skinIndex');
 assert.equal(p.count,w.count);assert.equal(w.count,ids.count);vertices+=p.count;triangles+=g.index!.count/3;
 for(let i=0;i<p.count;i++){let weight=0;
  for(let j=0;j<4;j++){const wt=w.getComponent(i,j);assert(Number.isFinite(wt)&&wt>=0);weight+=wt;assert(ids.getComponent(i,j)<rig.joints.length);}
  maxErr=Math.max(maxErr,Math.abs(weight-1));assert(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)));
 }
}
assert(maxErr<.00002);assert(rig.bones.has('Head'));assert(rig.bones.has('index_03_l'));
for(const key of ['Linen shorts panel r','Open mantle panel l','Folded shoulder roll r','Turnover boot cuff l','Brass frame buckle'])assert(root.getObjectByName(key),key);
const sampled=(m:T.SkinnedMesh)=>{const a=m.geometry.getAttribute('position');const out:T.Vector3[]=[];for(let i=0;i<a.count;i+=Math.max(1,Math.floor(a.count/110)))out.push(m.getVertexPosition(i,new T.Vector3()));return out;};
const fitTest=fitProbes(root),clearance={};
let motion=0;const base=new Map();
for(const fit of wardrobePoses){pose(fit);root.updateMatrixWorld(true);meshes[0].skeleton.update();
 const report=fitTest();clearance[fit]=report;console.log(fit,report);for(const v of Object.values(report))assert(v.minMm>0,JSON.stringify(report));
 for(const m of meshes){const set=sampled(m);
  assert(set.every(p=>Number.isFinite(p.x+p.y+p.z)&&p.length()<3));
  if(fit==='standing')base.set(m,set);else for(let i=0;i<set.length;i++)motion=Math.max(motion,set[i].distanceTo(base.get(m)[i]));
 }
}
assert(motion>.15);
console.log(JSON.stringify({meshes:meshes.length,vertices,triangles,bones:rig.joints.length,maxWeightError:maxErr,poseDisplacementM:motion,poses:wardrobePoses}));
if(process.argv.includes('--willow-export')){
 // Self-contained GLB. Poses are named clips, not baked pictures. Inverse binds
 // stay in the original bind space; bones are left in the neutral fitting pose.
 const clips=wardrobePoses.map(name=>{
  pose(name);return new T.AnimationClip(name,1,rig.joints.map(b=>new T.QuaternionKeyframeTrack(b.name+'.quaternion',[0,1],[...b.quaternion.toArray(),...b.quaternion.toArray()])));
 });
 const timeline=Array.from({length:demoDuration*30+1},(_,i)=>i/30);
 const samples=rig.joints.map(()=>[] as number[]),worldTurns:number[]=[],worldMoves:number[]=[];
 baking!.reset(0);
 for(const t of timeline){
   baking!.advance(t);
   for(const [i,b] of rig.joints.entries())samples[i].push(...b.quaternion.toArray());
   worldTurns.push(...root.quaternion.toArray());worldMoves.push(...root.position.toArray());
 }
 const clip=new T.AnimationClip('Cloth turn and rest',demoDuration,[
  ...rig.joints.map((b,i)=>new T.QuaternionKeyframeTrack(b.name+'.quaternion',timeline,samples[i])),
  new T.QuaternionKeyframeTrack(root.uuid+'.quaternion',timeline,worldTurns),
  new T.VectorKeyframeTrack(root.uuid+'.position',timeline,worldMoves)]);
 clips.push(clip);root.position.set(0,0,0);root.quaternion.identity();pose('standing');
 class Reader{result:any;onloadend:any;readAsArrayBuffer(b:Blob){b.arrayBuffer().then(a=>{this.result=a;this.onloadend?.()})}}
 Object.defineProperty(globalThis,'FileReader',{value:Reader,configurable:true});
 const b=Buffer.from(await new GLTFExporter().parseAsync(root,{binary:true,animations:clips}) as ArrayBuffer);
 assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);
 const h=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));assert.equal(h.animations.length,wardrobePoses.length+1);
 const motion=h.animations.find(a=>a.name==='Cloth turn and rest');assert(motion&&motion.channels.length>=rig.joints.length+2);assert(h.skins.length>=1);assert(h.meshes.length>=meshes.length);assert(h.meshes.every(m=>m.primitives.every(p=>p.attributes.COLOR_0===undefined)));
 await writeFile('dist/willow-wardrobe.glb',b);console.log('Validated GLB',b.length,'bytes,',h.animations.length,'pose clips');
}
