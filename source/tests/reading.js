(async()=>{
 const check=(x,msg)=>{if(!x)throw Error(msg)};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const root=document.documentElement, frame=document.querySelector('[data-composer-surface-variant]'),box=document.querySelector('textarea');
 const blur=()=>document.getElementById('cg-wall-v1')?.style.getPropertyValue('--cg-soft')||'';
 const v={shade:35,soft:3,side:42,glass:18,input:45,x:50,y:50,autoRead:true,reading:12};
 const apply=()=>installGlass({id:'art0',look:v},null);
 try{
  check(await apply()==='ok','install');
  check(blur()==='0px','empty');
  check(frame.getAttribute('data-cg-panel')==='clear','outer');
  const inner=frame.firstElementChild;
  check(inner.getAttribute('data-cg-panel')==='glass'&&parseFloat(getComputedStyle(inner).borderTopLeftRadius)>18,'round');
  check(getComputedStyle(frame).backgroundColor==='rgba(0, 0, 0, 0)','transparent');
  box.focus();await sleep(70);check(blur()==='0px','focus should not change');
  box.value='x';box.dispatchEvent(new Event('input',{bubbles:true}));await sleep(100);check(blur()==='12px','typing');
  box.value='';box.dispatchEvent(new Event('input',{bubbles:true}));await sleep(770);check(blur()==='0px','draft cleared');
  const reply=document.createElement('article');reply.dataset.messageAuthorRole='assistant';reply.style.height='40px';document.body.append(reply);
  await sleep(110);check(blur()==='12px','turn');
  const old=window.__codexGlassLocalV1.element;
  v.reading=17;v.glass=39;v.input=31;await apply();
  check(blur()==='17px'&&window.__codexGlassLocalV1.element===old,'same media');
  check(window.__codexGlassLocalV1.matches(v),'matches');
  check(getComputedStyle(inner).backdropFilter.includes('39px'),'glass');
  check(getComputedStyle(inner).backgroundColor.includes('0.31'),'input opacity');
  reply.remove();await sleep(110);check(blur()==='0px','new chat');
  v.autoRead=false;await apply();check(blur()==='3px','manual');
  window.__codexGlassLocalV1.remove();
  check(!frame.hasAttribute('data-cg-panel')&&!inner.hasAttribute('data-cg-panel')&&!document.querySelector('#cg-wall-v1')&&blur()==='','cleanup');
  document.title='PASS reading and glass';
 }catch(err){document.title='FAIL '+err.message}
})();
