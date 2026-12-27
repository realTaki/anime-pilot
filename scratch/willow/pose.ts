import * as T from 'three';
import {turnWorld, type Rig} from '../../models/rig';
import {MANTLE_RIBS} from './profile';
const axis={x:new T.Vector3(1,0,0),y:new T.Vector3(0,1,0),z:new T.Vector3(0,0,1)};
export const wardrobePoses=['standing','stride','greet','offer'] as const;
export type Pose=typeof wardrobePoses[number];
/** Repeatable fitting poses. Rotations are deltas on the Pilot rig, independent of garment vertices. */
export function wardrobePoser(rig:Rig){
  const base=new Map(rig.joints.map(b=>[b,b.quaternion.clone()]));
  return (name:Pose)=>{
    for(const [b,q] of base)b.quaternion.copy(q);
    rig.root.updateMatrixWorld(true);
    const turn=(n:string,ax:keyof typeof axis,angle:number)=>{
      const b=rig.bones.get(n);if(!b)throw Error('Missing pose joint '+n);
      turnWorld(b,new T.Quaternion().setFromAxisAngle(axis[ax],angle*Math.PI/180));};
    for(const [s,t] of [[1,'l'],[-1,'r']] as const){
      turn('upperarm_'+t,'z',-15*s);turn('lowerarm_'+t,'x',-7);
      turn('thigh_'+t,'z',s*(name==='stride'?3:1));
      if(name==='stride'){
        turn('thigh_'+t,'x',-s*19);turn('calf_'+t,'x',s>0?9:26);
        turn('upperarm_'+t,'x',s*11);turn('lowerarm_'+t,'x',-7);
      }else if(name==='offer'){
        turn('upperarm_'+t,'z',s*13);turn('lowerarm_'+t,'z',s*93);
        turn('lowerarm_'+t,'x',-28);turn('hand_'+t,'x',-18);
        if(s>0){turn('thigh_'+t,'x',-6);turn('calf_'+t,'x',8);}
      }else if(name==='greet'){
        turn('upperarm_'+t,'z',s*(s>0?56:18));
        turn('lowerarm_'+t,'z',s*(s>0?40:7));
        turn('lowerarm_'+t,'x',s>0?-33:-10);
      }
    }
    for(let i=0;i<MANTLE_RIBS.length;i++){
      const front=i<MANTLE_RIBS.length/2?1:-1;
      for(let j=0;j<3;j++){
        if(name==='stride'){turn('mantle'+i+'_'+j,'x',j===0?7:5);turn('mantle'+i+'_'+j,'z',-front*(j===0?2:1.2));}
        if(name==='greet'){turn('mantle'+i+'_'+j,'z',front*1.5);}
      }
    }
    rig.root.updateMatrixWorld(true);
  };
}
