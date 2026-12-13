// Port of LIEU_Simulator/src/engine/{rig,rigDefaults}.ts and Machine.tsx.
// Work in the source GLB rest-world frame; adapt the whole rig to the cabin once.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildEyeSurface } from './scenario-eye-surface.js';
const DEG=Math.PI/180;
function about(axis,angle,p){return new THREE.Matrix4().makeTranslation(...p).multiply(axis==='y'?new THREE.Matrix4().makeRotationY(angle*DEG):new THREE.Matrix4().makeRotationZ(angle*DEG)).multiply(new THREE.Matrix4().makeTranslation(...p.map(v=>-v)));}
export function computeStageMatrices(m,rig){
 const carriage=new THREE.Matrix4().makeTranslation(m.railX,m.liftY||0,0).multiply(about('y',m.bodyYaw||0,rig.pivots.yaw));
 return {fixedRail:new THREE.Matrix4(),carriage,yaw:carriage.clone().multiply(about('y',m.yawY,rig.pivots.yaw)),tilt:carriage.clone().multiply(about('z',m.tiltZ,rig.pivots.tilt)).multiply(about('y',m.yawY,rig.pivots.yaw))};
}
export async function loadSourceRobot(parent,center,material){
 const [g,rig]=await Promise.all([new GLTFLoader().loadAsync('assets/scenario/lieu-source.glb'),fetch('assets/scenario/rig.json').then(r=>r.json())]);
 const root=new THREE.Group();root.name='LIEU original simulator rig';
 // Original robot is 26 cm wide; the existing cabin asset is at quarter scale.
 root.scale.setScalar(.25);root.rotation.y=-Math.PI/2;root.position.set(-center.x,.25-center.y,-center.z);parent.add(root);
 g.scene.updateMatrixWorld(true);const parts=[];
 g.scene.traverse(mesh=>{if(!mesh.isMesh)return;let o=mesh,node;while(o){node=g.parser.associations.get(o)?.nodes;if(node!==undefined)break;o=o.parent;}if(rig.owner[node]!==undefined)parts.push({mesh,node,rest:mesh.matrixWorld.clone()});});
 // Centre the fixed rail over the cabin origin while retaining its height.
 // Update rest too: the per-frame stage solver must not restore the source offset.
 const railBounds=new THREE.Box3();
 for(const p of parts)if(p.node===143){p.mesh.geometry.computeBoundingBox();railBounds.union(p.mesh.geometry.boundingBox.clone().applyMatrix4(p.rest));}
 if(!railBounds.isEmpty()){
   const midpoint=railBounds.getCenter(new THREE.Vector3());
   const align=new THREE.Matrix4().makeTranslation(-midpoint.x,0,-midpoint.z);
   for(const p of parts)if(p.node===143)p.rest.premultiply(align);
 }
 const railGhost=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.28,depthWrite:false,side:THREE.FrontSide,toneMapped:false});
 for(const p of parts){root.add(p.mesh);p.mesh.material=p.node===143?railGhost:material;p.mesh.matrixAutoUpdate=false;p.mesh.matrix.copy(p.rest);}
 // Use the original simulator's fitted surface: raw rays fall into CAD LED holes.
 const shell=parts.find(p=>p.node===135),eyes=[];let eyeMesh;
 const eyeMatrix=new THREE.Matrix4(),hiddenEye=new THREE.Matrix4().makeScale(0,0,0);
 if(shell){
 const surface=buildEyeSurface([shell],rig);
 const patch=new THREE.Mesh(surface.patch,material);
 patch.matrixAutoUpdate=false;root.add(patch);
 parts.push({mesh:patch,node:135,rest:new THREE.Matrix4()});
 const geometry=new THREE.CircleGeometry(.00165,16);
 const ink=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:THREE.FrontSide});
 eyeMesh=new THREE.InstancedMesh(geometry,ink,128);eyeMesh.count=0;eyeMesh.frustumCulled=false;eyeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(eyeMesh);
 rig.eyes.forEach((eye,side)=>eye.pixels.forEach(pixel=>{
   const [,y,z]=pixel.worldPositionMeters,q=surface.sample(y,z);if(!q)return;
   const dot=new THREE.Mesh(geometry,ink);
   dot.position.fromArray(q.pos).addScaledVector(q.normal,.00095);
   dot.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),q.normal);
   dot.updateMatrix();const rest=dot.matrix.clone();dot.matrixAutoUpdate=false;
   eyes.push({rest,side,row:pixel.row,col:pixel.col});eyeMesh.setMatrixAt(eyeMesh.count++,hiddenEye);
 }));}
 return {root,parts,update(state,sample){const tracks=state.sequence.tracks;const motion=Object.fromEntries(['railX','liftY','bodyYaw','yawY','tiltZ'].map(k=>[k,sample(tracks.motion[k],state.time)]));const stages=computeStageMatrices(motion,rig);
 for(const p of parts){p.mesh.matrix.multiplyMatrices(stages[rig.owner[p.node]||'fixedRail'],p.rest);p.mesh.matrixWorldNeedsUpdate=true;}
 const rowsBySide=[sample(tracks.eyes.left,state.time),sample(tracks.eyes.right,state.time)];
 for(let i=0;i<eyes.length;i++){
   const e=eyes[i],rows=rowsBySide[e.side],on=Array.isArray(rows)&&!!(rows[e.row]&(1<<(7-e.col)));
   eyeMesh.setMatrixAt(i,on?eyeMatrix.multiplyMatrices(stages.tilt,e.rest):hiddenEye);
 }
 if(eyeMesh)eyeMesh.instanceMatrix.needsUpdate=true;
 }};
}
