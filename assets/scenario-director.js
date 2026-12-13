import * as THREE from 'three';
export const sequences=await fetch('assets/scenario/sequences.json').then(r=>{if(!r.ok)throw Error('Scenario sequences unavailable');return r.json();});
// Presentation clock stretches the supplied motion, eye and projector tracks together.
// Keep guidance readable; tighten the longer conversational pause most.
// 150.4 presentation seconds: 80% of the previous 188-second sequence.
export const chapterDurations=[36,42,36,36.4];
export const sequenceDuration=chapterDurations.reduce((n,d)=>n+d,0);
export const snapOffsets=[];
let chapterOffset=3;
[[6,13,26,32.3],[10,21,28,39],[4.4,12,23,32],[7,16,23,31]].forEach((times,index)=>{
 for(const t of times)snapOffsets.push(chapterOffset+Math.min(t,sequences[index].durationSec-.05)/sequences[index].durationSec*chapterDurations[index]*.32);
 chapterOffset+=chapterDurations[index]*.32;
});
export function sample(track,t){
 const keys=track?.keys||[];if(!keys.length)return 0;
 // Binary search also handles reverse scrolling and large jumps without a stale cursor.
 let lo=0,hi=keys.length;while(lo<hi){const mid=(lo+hi)>>>1;if(keys[mid].tSec<=t)lo=mid+1;else hi=mid;}
 const i=Math.max(0,lo-1),a=keys[i],b=keys[Math.min(i+1,keys.length-1)];
 if(a===b||a.interpolationToNext==='hold')return a.value;
 let p=Math.max(0,Math.min(1,(t-a.tSec)/(b.tSec-a.tSec)));
 if(a.interpolationToNext==='smoothstep')p=p*p*(3-2*p);
 return a.value+(b.value-a.value)*p;
}
export function scenarioState(scroll){
 let clock=Math.max(0,(scroll-3)/.32),index=0;
 while(index<sequences.length-1&&clock>chapterDurations[index]){clock-=chapterDurations[index];index++;}
 const sequence=sequences[index],time=Math.min(clock/chapterDurations[index],1)*sequence.durationSec;
 return {index,time,sequence};
}
// Ordered story beats follow the source motion/projector timings.
export const beats=[
 [[0,'WELCOME','환영','A welcome appears as the passengers settle in.','승객이 자리에 앉으면 환영 메시지를 보여줘요.'],[7,'LOOK AROUND','살피기','LIEU turns to acknowledge both passengers.','양쪽 승객을 향해 고개를 돌려 인사해요.'],[18,'ACKNOWLEDGE','교감','A small glance and gesture complete the greeting.','눈맞춤과 작은 몸짓으로 인사를 나눠요.'],[26,'GIVE SPACE','기다리기','The greeting settles into a quiet presence.','인사를 마치고 조용히 함께해요.']],
 [[0,'NOTICE','상황 살피기','LIEU looks around before offering guidance.','주변을 살핀 뒤 안내를 준비해요.'],[13,'REPOSITION','위치 잡기','It returns to a position for shared guidance.','두 승객에게 안내할 위치로 이동해요.'],[18.3,'SHOW THE WAY','경로 안내','The new direction appears on the floor between the seats.','좌석 사이 바닥에 바뀐 경로를 보여줘요.'],[29.4,'SETTLE','안내 마무리','The projection ends and the cabin settles again.','안내가 끝나면 다시 차분히 기다려요.']],
 [[0,'CALL','부르기','A passenger makes a small gesture toward LIEU.','승객이 작은 손짓으로 루를 불러요.'],[4.4,'RESPOND','응답하기','LIEU responds with its gaze and movement.','루가 시선과 움직임으로 답해요.'],[12,'STAY CLOSE','함께하기','A quiet pause gives the passenger time.','잠시 곁에 머물며 승객을 기다려요.'],[22.2,'REASSURE','마무리','“Anytime.” The exchange comes to a gentle close.','“언제든지요.” 짧은 교감을 마무리해요.']],
 [[0,'APPROACH','도착 예고','An arrival message prepares passengers for the stop.','도착 메시지로 하차를 준비할 시간을 줘요.'],[13.4,'ACKNOWLEDGE','인사 준비','LIEU turns its attention back to the passengers.','승객을 향해 마지막 인사를 준비해요.'],[14.6,'SAY GOODBYE','작별 인사','A small gesture and a goodbye on the floor.','작은 몸짓과 바닥의 메시지로 인사해요.'],[24.6,'GIVE SPACE','물러나기','LIEU finishes its goodbye and gives passengers space.','인사를 마치고 승객에게 여유를 줘요.']]
];
export function storyBeat(state){const list=beats[state.index];let index=0;for(let i=1;i<list.length;i++)if(state.time>=list[i][0])index=i;return {index,entry:list[index]};}
// Authored camera route: metres in the cabin frame. Each chapter starts at
// the preceding chapter's endpoint, including when scrolling backwards.
// [seconds, azimuth, elevation, distance, look-at]. Orbit interpolation keeps
// the camera outside the passengers instead of cutting through the cabin.
const shots=[
 // Boarding: establish the aisle, descend to greet, read the eyes, reveal both seats.
 [[0,.78,.55,1.45,[0,.17,0]],[6,.48,.23,.76,[0,.22,0]],[13,.02,.025,.31,[0,.252,.01]],
  [18,-.12,.04,.35,[0,.25,.01]],[23,-.66,.33,.82,[0,.20,0]],[28,-1.0,.64,1.38,[0,.16,0]],[32.3,-.92,.68,1.48,[0,.16,0]]],
 // Detour: establish the shared space, see LIEU respond, crane above the projected route.
 [[0,-.92,.68,1.48,[0,.16,0]],[6,-.58,.34,.90,[0,.21,0]],[10,-.08,.055,.43,[0,.248,.01]],
  [15,-.40,.42,.78,[0,.18,0]],[21,-.84,1.08,1.38,[0,.115,0]],[28,-.25,1.12,1.42,[0,.115,0]],
  [34,.55,.62,1.32,[0,.17,0]],[39,.72,.38,1.12,[0,.19,0]]],
 // Calling: show the passenger first, travel into the reply, then bring the listener back in.
 [[0,.72,.38,1.12,[0,.19,0]],[4.4,.42,.22,.80,[-.02,.20,.04]],
  [8,.05,.03,.35,[0,.25,.01]],[12,-.06,.015,.30,[0,.252,.01]],
  [18,.14,.04,.34,[0,.25,.01]],[23,.55,.30,.78,[0,.20,0]],
  [28,1.02,.52,1.22,[0,.17,0]],[32,.94,.56,1.36,[0,.17,0]]],
 // Arrival: read the message, return to the goodbye, lift and retreat to leave space.
 [[0,.94,.56,1.36,[0,.17,0]],[7,.58,.98,1.38,[0,.12,0]],
  [12,.26,.30,.70,[0,.22,0]],[16,.05,.025,.34,[0,.252,.01]],
  [20,.32,.30,.72,[0,.21,0]],[23,.85,.82,1.18,[0,.14,0]],
  [27,1.13,.68,1.55,[0,.16,0]],[31,1.16,.58,1.80,[0,.17,0]]]
];
const smoother=p=>{p=Math.max(0,Math.min(1,p));return p*p*p*(p*(p*6-15)+10);};
export function cameraPose(state){
 const list=shots[state.index];let a=list[0],b=a;
 for(let i=1;i<list.length;i++){b=list[i];if(state.time<=b[0])break;a=b;}
 const p=a===b?0:smoother((state.time-a[0])/(b[0]-a[0]));
 let az=THREE.MathUtils.lerp(a[1],b[1],p);
 const el=THREE.MathUtils.lerp(a[2],b[2],p),d=THREE.MathUtils.lerp(a[3],b[3],p);
 const target=new THREE.Vector3(...a[4]).lerp(new THREE.Vector3(...b[4]),p);
 // Close shots follow the source head turn, keeping the LED face in view.
 const faceWeight=smoother((.65-d)/.32);
 const motion=state.sequence.tracks.motion;
 az+=THREE.MathUtils.degToRad(sample(motion.yawY,state.time)+sample(motion.bodyYaw,state.time))*faceWeight*.85;
 target.z+=sample(motion.railX,state.time)*.25*faceWeight;
 const position=new THREE.Vector3(Math.sin(az)*Math.cos(el)*d,Math.sin(el)*d,Math.cos(az)*Math.cos(el)*d).add(target);
 return {position,target};
}
export function directCamera(camera,center,state,entrance=1){
 const {position,target}=cameraPose(state);position.sub(center);target.sub(center);
 // Join the existing introductory camera without a snap as the frame expands.
 const p=smoother(entrance),fromTarget=camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(camera.position.length()));
 camera.position.lerp(position,p);camera.lookAt(fromTarget.lerp(target,p));
}
export function createSignals(parent,center){
 const floorCanvas=document.createElement('canvas');floorCanvas.width=1024;floorCanvas.height=512;const fc=floorCanvas.getContext('2d'),ft=new THREE.CanvasTexture(floorCanvas);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(.15,.075),new THREE.MeshBasicMaterial({map:ft,transparent:true,side:THREE.DoubleSide,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.set(-center.x,.066-center.y,-center.z);parent.add(floor);
 const words={welcome:'WELCOME',detour_1:'↱',detour_2:'↱',detour_3:'A different way.',hey:'Hey LIEU',reply:'Here for you.',anytime:'Anytime.',arriving:'Almost there.',goodbye:'See you soon.'};
 const korean={welcome:'반가워요',detour_1:'↱',detour_2:'↱',detour_3:'이쪽 길로 갈게요',hey:'루, 잠깐만',reply:'네, 부르셨어요?',anytime:'언제든 불러 주세요',arriving:'곧 도착해요',goodbye:'다음에 또 만나요'};
 let previous='';return {update(state){const tracks=state.sequence.tracks; const clip=tracks.projector.clips.find(c=>state.time>=c.fromSec&&state.time<=c.toSec),id=clip?.id||'';floor.visible=!!clip;floor.material.opacity=sample(tracks.projector.properties.opacity,state.time);
 const ko=document.documentElement.lang.startsWith('ko'),label=(ko?korean:words)[id]||'',key=id+':'+ko;
 if(key!==previous){previous=key;fc.clearRect(0,0,1024,512);fc.fillStyle='#f2f2f6';const family=getComputedStyle(document.documentElement).getPropertyValue('--font-ui');let size=label==='↱'?240:90;fc.font=`400 ${size}px ${family}`;if(fc.measureText(label).width>920){size*=920/fc.measureText(label).width;fc.font=`400 ${size}px ${family}`;}fc.textAlign='center';fc.textBaseline='middle';fc.fillText(label,512,256);ft.needsUpdate=true;}
 }};
}
