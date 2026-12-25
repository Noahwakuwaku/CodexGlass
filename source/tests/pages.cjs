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
 addEventListener(){},scrollTo(){},getComputedStyle:()=>({position:'fixed'}),fetch:async url=>{calls.push(url);return {ok:true,json:async()=>({items:Array.from({length:442},(_,i)=>({kind:'video',id:'m'+i,title:'clip-'+i,ext:'mp4',source:'Workshop'})),connected:false,confirm:true})}}});
ctx.window=ctx;
Node.prototype.getBoundingClientRect=()=>({width:1024});
let latest;
ctx.IntersectionObserver=class {
 constructor(cb,opts){latest=this;this.cb=cb;this.opts=opts}
 observe(el){this.el=el}
 disconnect(){this.stopped=true}
 hit(on=true){this.cb([{isIntersecting:on}])}
};
for(const file of ['art.js','glass.js','app.js'])vm.runInContext(read(file),ctx);
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 await tick();
 const grid=ids.grid;
 ids.gallery.onclick();assert.equal(grid.children.length,40);assert.equal(ids.count.textContent,448);
 const first=grid.firstChild,old=latest;
 latest.hit(false);assert.equal(grid.children.length,40);
 latest.hit();assert.equal(grid.children.length,80);assert.equal(first,grid.firstChild);
 old.hit();assert.equal(grid.children.length,80);assert(old.stopped);
 ids.load.onclick();assert.equal(grid.children.length,120);
 grid.firstChild.lastChild.onclick();assert.equal(first,grid.firstChild);
 while(!ids.load.hidden){const n=grid.children.length;latest.hit();assert(grid.children.length>n)}
 assert.equal(grid.children.length,448);assert.equal(new Set(grid.children.map(c=>c.firstChild.title)).size,448);
 ids.search.value='clip-441';ids.search.oninput();assert.equal(grid.children.length,1);
 ids.search.value='';ids.search.oninput();assert.equal(grid.children.length,40);
 const prior=latest;
 ids.filters.lastChild.onclick();assert.equal(grid.children.length,0);assert(!ids.empty.hidden);
 prior.hit();assert.equal(grid.children.length,0);
 ids.filters.firstChild.onclick();latest.hit();assert.equal(grid.children.length,80);
 const leaving=latest;ids.studio.onclick();leaving.hit();assert.equal(grid.children.length,0);
 ids.favorites.onclick();assert.equal(grid.children.length,1);
 delete ctx.IntersectionObserver;ids.gallery.onclick();assert.equal(grid.children.length,80);
 ids.load.onclick();assert.equal(grid.children.length,120);
 console.log('PASS 448 assets, 12 pages, stable first node, stale callbacks, favorites, search, filters, end and manual fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
