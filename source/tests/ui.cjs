// Offline tests. No account, browser, TCP endpoint or installed Codex required.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../ui',f),'utf8');
const html=read('index.html'), ids={}, ranges=[], presets=[0,1,2].map(()=>null);
const events={},calls=[];
class Node {
 constructor(tag='div',id=''){
  this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.id=id;this.value='';this.paused=true;
  this.style={setProperty:(k,v)=>this.style[k]=v,removeProperty:k=>delete this.style[k]};
  const classes=new Set();
  this.classList={toggle:(k,b)=>b?classes.add(k):classes.delete(k),contains:k=>classes.has(k)};
 }
 set innerHTML(h){
  const q=h.match(/max="(\d+)" id="(r-[a-z]+)"/);
  if(q){const e=ids[q[2]]=new Node('input',q[2]);e.max=q[1];e.previousElementSibling={lastElementChild:{}};this.append(e);ranges.push(e)}
  this.html=h;
 }
 get innerHTML(){return this.html}
 get firstChild(){return this.children[0]}
 get lastChild(){return this.children.at(-1)}
 append(...arr){this.children.push(...arr);for(const e of arr)e.isConnected=true}
 prepend(n){this.children.unshift(n);n.isConnected=true}
 remove(){this.isConnected=false}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 setAttribute(k,v){this[k]=v}
 removeAttribute(k){delete this[k]}
 querySelector(sel){return sel==='video'?this.children.find(v=>v.tagName==='VIDEO'):new Node()}
 insertAdjacentHTML(){}
 async decode(){if(this.src==='bad')throw Error()}
 async play(){this.paused=false;this.onplay?.()}
 pause(){this.paused=true;this.onpause?.()}
 load(){}
 showModal(){this.open=true} close(){this.open=false}
}
for(const m of html.matchAll(/<(\w+)[^>]*\sid="([^"]+)"[^>]*>/g)){
 const n=ids[m[2]]=new Node(m[1],m[2]);n.dataset.icon=m[0].match(/data-icon="([^"]+)"/)?.[1];
}
for(let i=0;i<3;i++)presets[i]=new Node('button');
const document={head:new Node(),body:new Node(),documentElement:new Node(),createElement:t=>new Node(t),
 getElementById:id=>{assert.ok(ids[id],'Missing #'+id);return ids[id]},
 querySelector:()=>new Node(),
 querySelectorAll:s=>({'[data-icon]':Object.values(ids).filter(n=>n.dataset.icon),'#filters button':ids.filters.children,'nav button':[ids.studio,ids.gallery,ids.favorites],'#presets button':presets,'input[type=range]':ranges}[s]||[]),
 addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]};
const ctx=vm.createContext({document,Image:Node,console,URL,structuredClone,setTimeout,clearTimeout,setInterval:()=>0,
 addEventListener(){},scrollTo(){},getComputedStyle:()=>({position:'fixed'}),fetch:async url=>{calls.push(url);return {ok:true,json:async()=>({items:[{kind:'video',id:'m1',title:'sample',ext:'mp4',source:'Workshop'}],connected:false,confirm:true})}}});
ctx.window=ctx;
Node.prototype.getBoundingClientRect=()=>({width:1024});
for(const file of ['art.js','glass.js','app.js'])vm.runInContext(read(file),ctx);
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 await tick();
 assert.equal(ids.total.textContent,7);assert.equal(ranges.length,7);
 assert.equal(ctx.resolveFit('auto',4,3,16,9),'cover');
 assert.equal(ctx.resolveFit('auto',4,3,17,9),'contain');
 assert.equal(ctx.resolveFit('auto',16,9,4,3),'cover');
 assert.equal(ctx.resolveFit('auto',17,9,4,3),'contain');
 assert.equal(ids.name.textContent,'暮色湖畔');assert.equal(ids.recommend.children.length,5);
 for(let n=0;n<6;n++)assert.ok(ctx.landscape('art'+n).startsWith('data:image/svg+xml'));
 ids.next.onclick(); assert.equal(ids.name.textContent,'青屿微光');
 presets[2].onclick();assert.equal(ids.stage.style['--cg-glass'],'30px');
 ids.prev.onclick();assert.equal(ids.stage.style['--cg-glass'],'20px');
 ids.next.onclick();assert.equal(ids.stage.style['--cg-glass'],'30px');
 ids.reset.onclick();assert.equal(ids.stage.style['--cg-glass'],'20px');
 ids.star.onclick();ids.favorites.onclick();assert.equal(ids.grid.children.length,1);
 ids.gallery.onclick();assert.equal(ids.grid.children.length,7);
 ids.search.value='sample';ids.search.oninput();assert.equal(ids.grid.children.length,1);
 ids.grid.firstChild.firstChild.onclick();assert.equal(ids.picture.firstChild.tagName,'VIDEO');
 ids.play.onclick();assert.ok(ids.picture.firstChild.paused);
 ids.thread.onclick();assert.ok(ids.stage.classList.contains('thread'));
 ids.expand.onclick();ids.exit.onclick();assert.ok(!document.body.classList.contains('zoom'));
 ids.apply.onclick();await tick();assert.equal(ids.modal.open,true);ids.cancel.onclick();assert.ok(!calls.includes('api/launch'));
 let simulatedError='W04  主窗口处于隐藏状态。',launched=false;
 ctx.fetch=async url=>{
  calls.push(url);
  if(url==='api/launch')launched=true;
  return {ok:true,json:async()=>!launched?{confirm:true}:simulatedError?{connected:true,error:simulatedError}:{connected:true,result:'ok',active:'m1'}};
 };
 await ids.apply.onclick();assert.equal(ids.confirm.textContent,'确认并启动');
 ids.confirm.onclick();await tick();assert.equal(ids.modal.open,true);
 for(const code of ['W04','W01','W02','W03','W05','W06','W07','W08']){
  if(code!=='W04'){simulatedError=code+'  模拟窗口诊断';ids.confirm.onclick();await tick()}
  assert.equal(ids.modalTitle.textContent,'暂时无法定位主窗口');
  assert.ok(ids.body.textContent.startsWith(code));assert.equal(ids.confirm.textContent,'重试');
  assert.equal(ids.apply.disabled,false);assert.equal(ids.restore.disabled,false);
 }
 simulatedError=null;ids.confirm.onclick();await tick();
 assert.equal(ids.modal.open,false);assert.equal(calls.filter(x=>x==='api/launch').length,1);
 assert.ok(ids.toast.textContent.includes('视频主题已加载'));
 console.log('PASS simulated W01-W08, retry without relaunch, success');
 console.log('PASS controls, search, video, favorites, per-wallpaper preferences, launch confirmation');
 assert.equal(ids.stage.style['--cg-soft'],'10px');
 ids.home.onclick();assert.equal(ids.stage.style['--cg-soft'],'0px');
 let matched=true;
 ctx.fetch=async (url,body)=>{calls.push(url);return {ok:true,json:async()=>url==='api/save'?{}:{connected:true,active:'m1',matched}}};
 const moved=n=>ids['r-glass'].oninput({target:{value:n}});
 moved(12);moved(14);moved(16);
 await new Promise(r=>setTimeout(r,390));
 assert.equal(calls.filter(c=>c==='api/sync').length,1);
 assert.match(ids.syncState.textContent,/已同步/);
 ids['r-soft'].oninput({target:{value:17}});
 assert.equal(ids.stage.style['--cg-soft'],'17px');
 assert.ok(ids.stage.classList.contains('thread'));
 ids.autoRead.onclick();assert.equal(ids.stage.style['--cg-soft'],'2px');
 matched=false;moved(19);
 await new Promise(r=>setTimeout(r,390));
 assert.match(ids.syncState.textContent,/重新应用/);
 moved(20);await new Promise(r=>setTimeout(r,390));
 assert.equal(calls.filter(c=>c==='api/sync').length,2);
 assert.equal(calls.filter(c=>c==='api/launch').length,1);
 console.log('PASS debounced live sync, mode switch, detached theme stops sync, no automatic launch');
 const install=ctx.installGlass, plan={id:'art2',look:{shade:30,glass:20,x:50,y:50}};
 let removedOld=false;
 ctx.__codexGlassLocalV1={id:'art2',revision:7,live:()=>true,remove:()=>{removedOld=true}};
 assert.equal(await install(plan,null),'ok');
 assert(removedOld,'reapplying replaces the previous revision, even with the same wallpaper');
 const original=ctx.__codexGlassLocalV1.element;
 await install({...plan,look:{...plan.look,glass:35}},null);
 assert.equal(ctx.__codexGlassLocalV1.element,original);
 assert.equal(document.documentElement.style['--cg-glass'],'35px');
 await install({...plan,id:'m1',video:true},{files:[new Blob(['test'])]});
 assert.equal(original.isConnected,false);const video=ctx.__codexGlassLocalV1.element.firstChild;
 document.hidden=true;events.visibilitychange();assert.equal(video.paused,true);
 document.hidden=false;events.visibilitychange();assert.equal(video.paused,false);
 ctx.__codexGlassLocalV1.setPaused(true);events.visibilitychange();assert.equal(video.paused,true);
 ctx.__codexGlassLocalV1.setPaused(false);assert.equal(video.paused,false);
 ctx.__codexGlassLocalV1.remove();
 assert.ok(!ctx.__codexGlassLocalV1);assert.equal(document.documentElement.style['--cg-glass'],undefined);
 assert.ok(!events.visibilitychange);
 console.log('PASS renderer lifecycle, same-media reuse, pause/resume, cleanup');
})().catch(e=>{console.error(e);process.exitCode=1});
