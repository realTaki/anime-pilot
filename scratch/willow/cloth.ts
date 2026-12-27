import * as T from 'three';
import {Springs, type Weather, type Limb, type Swing} from '../../src/player/springs';
import {type Rig} from '../../models/rig';
import {willow,MANTLE_RIBS,type WillowProfile} from './profile';

/** Binds Willow's sewn panels to the original Pilot spring/limb solver. Call
 * once in the bind pose, then pose the anatomical rig before advancing time.
 * The spring solver never asks which camera is looking at the garment. */
export function garmentMotion(root:T.Object3D,rig:Rig,W:WillowProfile=willow){
 const bone=(n:string)=>{const b=rig.bones.get(n);if(!b)throw Error('missing textile joint '+n);return b};
 const limb=(a:string,b:string,r:number,tip:number):Limb=>({a:bone(a),b:bone(b),r,tip});
 const skirts:Swing={...W.fabric.mantle,chains:MANTLE_RIBS.map((_,i)=>'mantle'+i),open:true,
  // Same tapered volume construction as Pilot, scaled to Willow's fitted
  // shorts and soft ankle boots. The tops already lie on the hips.
  clear:.057,radialSlack:.010,inside:['l','r'].flatMap(t=>[
   limb('thigh_'+t,'calf_'+t,.088,.058),limb('calf_'+t,'foot_'+t,.067,.056)
  ])};
 const sleeves:Swing={...W.fabric.sleeve,chains:['l','r'].flatMap(t=>['upperarm','lowerarm'].map(p=>'sleeve_'+p+'_'+t))};
 const springs=new Springs(root,[skirts,sleeves],bone('spine_03'));
 return {step(dt:number,time:number,feet:T.Vector3,velocity:T.Vector3,weather:Weather={},gust=0){
   root.updateMatrixWorld(true);springs.update(feet,velocity,gust,time,dt,weather);root.updateMatrixWorld(true);
 }};
}
