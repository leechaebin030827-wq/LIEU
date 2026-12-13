// Closing panel uses the existing brand assets and section navigation.
export function createFooter(){
 const footer=document.createElement('footer');footer.id='site-footer';footer.lang='en';footer.setAttribute('aria-label','LIEU');
 footer.innerHTML=`<div class="footer-intro"><img src="assets/lieu-wordmark.svg" alt="LIEU"><h2 lang="en">Your Friendly Mobility Companion</h2><div class="footer-credits" lang="en"><p class="footer-project">ROBO-TAXI PHYSICAL AI COMPANION</p><dl><div><dt>Seonghyeok Shin</dt><dd>Engineer</dd></div><div><dt>Jiyeon Choi</dt><dd>Industrial Designer</dd></div><div><dt>Chaebin Lee</dt><dd>UX Designer</dd></div></dl><p class="footer-location">HIDE LAB · Seoul, South Korea</p></div></div><div class="footer-bottom"><span class="footer-copyright">© ${new Date().getFullYear()} HIDE LAB</span><nav class="footer-nav" aria-label="Explore LIEU"><a href="#story" data-section="story">Story</a><a href="#design" data-section="design">Design</a><a href="#mechanism" data-section="mechanism">Mechanism</a><a href="#scenario" data-section="scenario">Scenario</a></nav><a href="#" class="footer-top">Back to top ↗</a></div>`;
 document.body.append(footer);
 footer.querySelectorAll('[data-section]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();window.GNav?.goTo(link.dataset.section);}));
 footer.querySelector('.footer-top').addEventListener('click',event=>{event.preventDefault();dispatchEvent(new WheelEvent('wheel'));window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});
 let previousLang='', restartTimer=null;
 const atEnd=()=>scrollY>=document.documentElement.scrollHeight-innerHeight-2;
 const cancelRestart=()=>{clearTimeout(restartTimer);restartTimer=null;};
 addEventListener('pagehide',cancelRestart);

 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(x*(x*6-15)+10);};
 const brand=footer.querySelector('.footer-intro'),credits=footer.querySelector('.footer-credits'),bottom=footer.querySelector('.footer-bottom');
 return {update(top,vh){
 const progress=Math.max(0,Math.min(1,(scrollY/vh-(top-1.4))/1.4));
 const visible=progress>0,settled=progress>.95;
 // Restart only after the closing panel has reached its final scroll position.
 if(progress===1 && atEnd()){
   if(restartTimer===null)restartTimer=setTimeout(()=>{
     restartTimer=null;
     if(atEnd())location.reload();
   },10000);
 }else if(restartTimer!==null)cancelRestart();
 footer.style.visibility=visible?'visible':'hidden';footer.style.backgroundColor=`rgba(243,244,245,${smooth(progress/.76)})`;
 brand.style.opacity=String(smooth((progress-.30)/.55));
 credits.style.opacity=String(smooth((progress-.53)/.47));
 bottom.style.opacity=String(smooth((progress-.66)/.34));
 footer.style.pointerEvents=settled?'auto':'none';footer.inert=!settled;footer.setAttribute('aria-hidden',String(!settled));
 document.body.classList.toggle('at-footer',progress>.3);document.body.classList.toggle('footer-transition',visible);
 document.body.style.setProperty('--footer-nav-opacity',String(1-smooth(progress/.3)));

 const lang=document.documentElement.lang;if(lang!==previousLang){previousLang=lang;const ko=lang.startsWith('ko');footer.querySelector('.footer-nav').setAttribute('aria-label',ko?'주요 메뉴':'Explore LIEU');footer.querySelector('h2').textContent='Your Friendly Mobility Companion';footer.querySelector('.footer-top').textContent='Back to top ↗';footer.querySelectorAll('[data-section]').forEach((a,i)=>a.textContent=['Story','Design','Mechanism','Scenario'][i]);}
 }};
}
