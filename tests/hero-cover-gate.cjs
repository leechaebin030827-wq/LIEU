// The opening must wait for a rendered front pose, even if its download is late.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
let releaseFront;
const canvas = {width:1280,height:720,style:{},dataset:{},getContext:()=>({clearRect(){},drawImage(){}})};
const env = {
 document:{hidden:false,getElementById:id=>id==='hero'?canvas:null},
 matchMedia:()=>({matches:false}),innerHeight:800,scrollY:0,
 Image:class{decode(){return this.src.endsWith('/0450.webp')?new Promise(resolve=>{releaseFront=resolve;}):Promise.resolve();}}
};
env.window=env;
vm.runInNewContext(fs.readFileSync('assets/hero-eyes.js','utf8'),env);
(async()=>{
 let frame=0;
 const run=async count=>{for(let i=0;i<count;i++,frame++){env.LieuHero.update(frame*1000/60,frame/60);await new Promise(setImmediate);}};
 await run(1500);
 assert(!env.__lieuCoverComplete,'a missing front frame must not release auto-scroll');
 releaseFront();await run(20);
 assert.equal(canvas.dataset.frame,'450');
 assert(!env.__lieuCoverComplete,'front pose needs a visible dwell');
 await run(35);
 assert.equal(env.__lieuCoverComplete,true);
 await run(240);
 assert.equal(canvas.dataset.frame,'450','must stay facing forward while waiting to leave');
 env.scrollY=200;await run(30);
 assert.equal(canvas.dataset.frame,'450','must not play downward frames on departure');
 console.log('PASS: delayed front frame blocks departure until visible dwell completes');
})().catch(e=>{console.error(e);process.exitCode=1;});
