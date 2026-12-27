import * as T from 'three';
import {garmentMotion} from './cloth';
import {wardrobePoser} from './pose';
import {type Rig} from '../../models/rig';
import {willow, type WillowProfile} from './profile';
import {smooth} from '../../base/garments/pattern';
export const demoDuration=5;
const dt=1/120;
/** A reproducible motion study, not a motion-captured replay. Actual body
 * rotations, step and arm gestures drive the same forward-only textile solver
 * used for live animation. Rewind starts from the original bind transforms. */
export function wardrobeMotion(root:T.Object3D,rig:Rig,W:WillowProfile=willow){
 const ordered=rig.joints.filter(b=>!/^mantle\d+_|^sleeve_/.test(b.name));
 const original=rig.joints.map(b=>b.quaternion.clone());
 const poser=wardrobePoser(rig);
 const snapshots=['standing','stride','greet','offer'].map((p:any)=>{poser(p);return ordered.map(b=>b.quaternion.clone())});
 const q=new T.Quaternion(),feet=new T.Vector3(),velocity=new T.Vector3(),before=new T.Vector3(),windVec=new T.Vector3();
 const yAxis=new T.Vector3(0,1,0);
 let time=0,sim=garmentMotion(root,rig,W),windSetting=0;
 function reset(wind=0){
  root.position.set(0,0,0);root.rotation.set(0,0,0);
  for(const [i,b] of rig.joints.entries())b.quaternion.copy(original[i]);
  root.updateMatrixWorld(true);sim=garmentMotion(root,rig,W);time=0;windSetting=wind;before.set(0,0,0);
  body(0);sim.step(dt,0,feet,velocity.set(0,0,0),{ambient:0,wind:windVec.set(wind,0,0)},0);
 }
 function body(t:number){
  // Walk into a turn, open both arms and come to a complete halt.
  const rise=smooth(.10,.67,t), settle=smooth(1.35,2.22,t);
  const stride=rise*(1-settle);const gesture=smooth(.60,1.42,t)*(1-smooth(1.85,2.72,t));
  for(const [i,b] of ordered.entries()) b.quaternion.copy(snapshots[0][i]).slerp(snapshots[1][i],stride).slerp(snapshots[3][i],gesture);
  const turn=smooth(.48,1.66,t);root.quaternion.setFromAxisAngle(yAxis,Math.PI*2*turn);
  root.position.set(.115*Math.sin(Math.PI*rise)* (1-settle),.024*Math.sin(Math.PI*rise)*stride,-.10*rise);
  // Translation and angular movement are not simulated by arbitrary wind.
  feet.copy(root.position);
 }
 function advance(t:number,wind=windSetting){
  if(t<time-1e-8||wind!==windSetting)reset(wind);
  const end=Math.round(Math.max(0,Math.min(demoDuration,t))/dt);
  for(let step=Math.round(time/dt)+1;step<=end;step++){
    time=step*dt;before.copy(feet);body(time);velocity.copy(feet).sub(before).multiplyScalar(1/dt);
    windVec.set(wind,0,.16*wind);
    sim.step(dt,time,feet,velocity,{ambient:0,wind:windVec});
  }
  return time;
 }
 reset();
 return {reset,advance,get time(){return time}};
}
