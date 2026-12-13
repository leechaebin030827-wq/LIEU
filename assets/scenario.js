/* Mechanism → Scenario bridge. Uses the site's existing cabin renderer verbatim.
   Two supplied Mixamo-rigged characters use authored seated gestures. */
import { createCabinScene } from './cabin-scene.js?v=23';
import { createFooter } from './footer.js?v=9';
import * as director from './scenario-director.js?v=11';
const root=document.createElement('section');root.id='scenario';root.setAttribute('aria-label','Scenario');
root.innerHTML='<div class="scenario-label">SCENARIO</div><h2 class="scenario-title"></h2><div class="scenario-cabin"></div><div class="scenario-caption"><div class="scenario-number"></div><div class="scenario-heading"></div><div class="scenario-description"></div></div>';document.body.append(root);
const slot=root.querySelector('.scenario-cabin'),title=root.querySelector('h2');
slot.style.opacity='1';
const footer=createFooter();
// One thought per scene. The animation carries the individual beats.
const scenarioCopy={
 en:[
  ['Welcome','Hi. I’m LIEU.','As passengers take their seats, LIEU turns to greet each of them.'],
  ['On the way','We’re taking a different route.','LIEU shows the change on the floor, where both passengers can see it.'],
  ['A little help','Yes, I’m here.','A passenger waves. LIEU turns toward them and moves closer.'],
  ['Arrival','We’re almost there.','LIEU lets passengers know it’s time to leave, then moves aside.']
 ],
 ko:[
  ['첫인사','안녕하세요, 루예요.','자리에 앉은 승객 한 사람 한 사람에게 눈을 맞추고 인사합니다.'],
  ['이동 중','이번에는 다른 길로 갈게요.','경로가 바뀌면 바닥에 안내를 비춥니다. 함께 탄 승객 모두가 볼 수 있도록요.'],
  ['루를 부르면','네, 부르셨어요?','손을 들어 부르면 그쪽으로 고개를 돌리고, 가까이 다가가 응답합니다.'],
  ['도착할 때','곧 도착해요.','도착을 미리 알린 뒤, 편하게 내릴 수 있도록 한쪽으로 물러납니다.']
 ]
};
let start=87,loaded=false,lastHeight='';const duration=3+director.sequenceDuration*.32;
const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
window.Scenario={get start(){return start;},duration,snapOffsets:director.snapOffsets};
let previousFrame='';
function frame(){requestAnimationFrame(frame);const a=window.Anatomy;start=a?a.AN+a.TL.parts+a.TL.len*8+1.8:87;
const vh=innerHeight,vw=innerWidth,t=scrollY/vh-start,on=t>-.01;
const space=document.getElementById('scrollspace'),height=`${(start+duration+2.4)*100}vh`;if(space&&height!==lastHeight){space.style.height=height;lastHeight=height;}
const frameKey=[scrollY,vw,vh,start,document.documentElement.lang].join(':');
if(document.hidden||frameKey===previousFrame)return;previousFrame=frameKey;
footer.update(start+duration+1.4,vh);
root.style.visibility=on?'visible':'hidden';root.setAttribute('aria-hidden',String(!on));
// The mechanism closes first; reveal the next scene in place with scroll.
root.style.transform='none';
root.style.opacity=String(smooth(t/.8));
if(t> -2&&!loaded){loaded=true;createCabinScene(slot,{editable:false,interaction:true,director,progress:()=>scrollY/innerHeight-start});}
const lang=document.documentElement.lang||'en';title.textContent='A ride with LIEU.';title.lang='en';
const margin=parseFloat(getComputedStyle(root).getPropertyValue('--margin'))||32;
const w=vw-2*margin,h=Math.min(w*9/16,vh*.61),expand=smooth((t-2)/1.8);
const x=margin*(1-expand),y=vh*.26*(1-expand),width=w+(vw-w)*expand,heightPx=h+(vh-h)*expand;
Object.assign(slot.style,{left:x+'px',top:y+'px',width:width+'px',height:heightPx+'px',borderRadius:6*(1-expand)+'px'});
const state=director.scenarioState(t),ko=lang.startsWith('ko');
root.setAttribute('aria-label',ko?'루와 함께':'Scenario');
root.querySelector('.scenario-label').textContent='SCENARIO';root.querySelector('.scenario-label').lang='en';
const copy=scenarioCopy[ko?'ko':'en'][state.index],caption=root.querySelector('.scenario-caption');
caption.style.opacity=String(smooth((t-3)/.5)*(1-smooth((t-duration+.4)/.4)));
caption.querySelector('.scenario-number').textContent=scenarioCopy.en[state.index][0];caption.querySelector('.scenario-number').lang='en';
caption.querySelector('.scenario-heading').textContent=copy[1];
caption.querySelector('.scenario-description').textContent=copy[2];
title.style.opacity=root.querySelector('.scenario-label').style.opacity=String(1-expand);
}
requestAnimationFrame(frame);
