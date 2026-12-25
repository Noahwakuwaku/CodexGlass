// Auto mode leaves an empty new conversation sharp. No message text leaves the window.
function readingState(look,hasDraft,hasTurns){
 if(look.autoRead===false)return look.soft??0;
 return hasDraft||hasTurns ? look.reading??10 : 0;
}
function glassVars(node,v,reading=false){
 for(const k of ['shade','side','glass','input','x','y']){
  if(v[k]!=null)node.style.setProperty('--cg-'+k,v[k]+(k==='glass'?'px':'%'));
 }
 node.style.setProperty('--cg-soft',readingState(v,false,reading)+'px');
}
async function installGlass(p,picker){
 p={...p,look:{...p.look}};
 const key='__codexGlassLocalV1',prev=window[key];
 if(prev?.revision===6 && prev.id===p.id && prev.live()){prev.adjust(p.look);return 'ok'}
 const url=picker?URL.createObjectURL(picker.files[0]):landscape(p.id);
 const element=document.createElement('div'),media=document.createElement(p.video?'video':'img');
 element.id='cg-wall-v1';element.setAttribute('aria-hidden','true'); element.inert=true;
 const release=()=>{if(p.video){media.pause();media.removeAttribute('src');media.load()}if(picker)URL.revokeObjectURL(url)};
 try{
  if(p.video){media.muted=true;media.loop=true;media.playsInline=true;}
  media.src=url;
  let timer;
  try{await Promise.race([p.video?media.play():media.decode(),new Promise((_,bad)=>timer=setTimeout(()=>bad(Error('media timeout')),12000))])}finally{clearTimeout(timer)}
 }catch(e){release();throw e}
 const style=document.createElement('style'),root=document.documentElement;
 style.textContent=`
 html[data-cg-v1] {background:transparent!important;--cg-ink:12 15 31}
 html[data-cg-v1]:not(.dark)[data-theme=light],html[data-cg-v1].light {--cg-ink:245 246 253}
 @media(prefers-color-scheme:light){html[data-cg-v1]:not(.dark):not([data-theme=dark]){--cg-ink:245 246 253}}
 html[data-cg-v1] body {isolation:isolate!important;background:transparent!important}
 #cg-wall-v1 {position:fixed;inset:0;overflow:hidden;z-index:-2147483646;pointer-events:none;user-select:none;background:rgb(var(--cg-ink))}
 #cg-wall-v1>*{width:100%;height:100%;max-width:none;display:block;object-fit:cover;object-position:var(--cg-x) var(--cg-y);filter:blur(var(--cg-soft));transform:scale(1.045)}
 @media(prefers-reduced-motion:no-preference){#cg-wall-v1>*{transition:filter .22s ease-out}}
 #cg-wall-v1:after{content:"";position:absolute;inset:0;background:rgb(var(--cg-ink)/var(--cg-shade))}
 html[data-cg-v1] #root,
 html[data-cg-v1] #app,
 html[data-cg-v1] [data-app-shell-frame],
 html[data-cg-v1] [data-app-shell-main-pane],
 html[data-cg-v1] [data-app-shell-main-surface],
 html[data-cg-v1] [data-app-shell-page-surface],
 html[data-cg-v1] [data-app-shell-main-titlebar],
 html[data-cg-v1] [data-app-shell-surface-backing],
 html[data-cg-v1] [data-app-shell-active-page=true],
 html[data-cg-v1] [data-thread-scroll-footer=true] {background-color:transparent!important}
 html[data-cg-v1] [data-app-shell-surface-backing]::before{background:transparent!important}
 html[data-cg-v1] [data-app-shell-leading-sidebar] {background:rgb(var(--cg-ink)/var(--cg-side))!important;backdrop-filter:blur(var(--cg-glass)) saturate(125%)!important}
 html[data-cg-v1] [data-cg-panel="clear"]{background:transparent!important;backdrop-filter:none!important;box-shadow:none!important}
 html[data-cg-v1] [data-cg-panel="glass"]{background:rgb(var(--cg-ink)/var(--cg-input))!important;border-radius:var(--composer-radius,26px)!important;background-clip:padding-box!important;backdrop-filter:blur(var(--cg-glass)) saturate(125%)!important;box-shadow:inset 0 0 0 1px #ffffff20!important}
 html[data-cg-v1] [data-cg-panel="glass"]::before,html[data-cg-v1] [data-cg-panel="glass"]::after{border-radius:inherit!important}
 html[data-cg-v1] [data-app-shell-active-page=true] [data-conversation-bubble] {background-color:rgb(var(--cg-ink)/var(--cg-input))!important}
 `;
 let monitor;
 const adjust=v=>{p.look={...v};glassVars(root,v);monitor?.refresh()};
 const live=()=>element.isConnected&&style.isConnected&&root.hasAttribute?.('data-cg-v1')!==false;
 const matches=v=>live()&&Object.keys(v).every(k=>v[k]===p.look[k])&&root.style.getPropertyValue('--cg-glass')===v.glass+'px';
 const visibility=()=>{if(p.video){if(document.hidden)media.pause();else media.play().catch(()=>{})}};
 const remove=()=>{
  monitor?.stop();
  document.removeEventListener('visibilitychange',visibility);element.remove();style.remove();release();
  root.removeAttribute('data-cg-v1');
  for(const k of Object.keys(p.look))root.style.removeProperty('--cg-'+k);
  delete window[key];return true;
 };
 prev?.remove();
 element.append(media);adjust(p.look);root.setAttribute('data-cg-v1','');
 document.head.append(style);document.body.prepend(element);
 document.addEventListener('visibilitychange',visibility);
 window[key]={revision:6,id:p.id,remove,adjust,element,live,matches};
 if(typeof MutationObserver!=='undefined')monitor=bindReading(root,()=>p.look);
 if(!(media.getBoundingClientRect().width>0 && getComputedStyle(element).position==='fixed')){remove();throw Error('layout')}
 return 'ok';
}

// Mark only the closest composer frame. Avoid tinting both an outer wrapper and its rounded child.
function bindReading(root,getLook){
 const host='[data-composer-surface-variant],[class*="ComposerSurface-"],[data-testid="composer-surface"]';
 const edit='#prompt-textarea,textarea,[contenteditable="true"],[contenteditable="plaintext-only"]';
 const turns='[data-message-author-role],[data-testid^="conversation-turn-"],[data-conversation-bubble],[data-turn-id],[data-message-id]';
 const excluded='aside,nav,[data-app-shell-leading-sidebar],[aria-hidden="true"],[hidden],[data-app-shell-active-page="false"]';
 const marked=new Map();
 let timer=0,grace=0,stopped=false,hadDraft=false,hadTurn=false;
 const visible=e=>!e.closest(excluded)&&e.getClientRects().length>0;
 function nonempty(e){
  if(!e)return false;
  if(e.tagName==='TEXTAREA')return e.value.length>0;
  const it=document.createTreeWalker(e,4);
  let n;while((n=it.nextNode()))if(n.length>0)return true;
  return !!e.querySelector('img,[data-mention-id],[data-type="mention"]');
 }
 function setBlur(reading){
  const value=readingState(getLook(),false,reading)+'px';
  if(root.style.getPropertyValue('--cg-soft')!==value)root.style.setProperty('--cg-soft',value);
 }
 function refresh(){
  if(stopped)return;
  const needed=new Map();
  let draft=false;
  const pane=Array.from(document.querySelectorAll('[data-app-shell-active-page="true"]')).find(visible)||document;
  const frames=Array.from(document.querySelectorAll(host)).filter(visible);
  const editor=document.querySelector('#prompt-textarea');
  if(editor&&visible(editor)&&!editor.closest(host)){
   const form=editor.closest('form,[data-type="unified-composer"]');
   if(form)frames.push(form);
   else draft=nonempty(editor);
  }
  for(const frame of frames){
   if(frame.querySelector(host))continue;
   const input=frame.matches(edit)?frame:frame.querySelector(edit);
   if(input)draft=nonempty(input)||draft;
   let shape=frame;
   if(input){
    for(let el=input.parentElement;el&&el!==frame&&frame.contains(el);el=el.parentElement){
     if(parseFloat(getComputedStyle(el).borderTopLeftRadius)>=12&&el.getBoundingClientRect().width>=frame.getBoundingClientRect().width*.72){shape=el;break}
    }
    for(let el=input;el&&el!==shape&&shape.contains(el);el=el.parentElement)needed.set(el,'clear');
   }
   needed.set(shape,'glass');
   for(let el=frame;el;el=el.parentElement?.closest(host))if(el!==shape)needed.set(el,'clear');
  }
  for(const el of marked.keys())if(!needed.has(el)){el.removeAttribute('data-cg-panel');marked.delete(el)}
  for(const [el,kind] of needed)if(marked.get(el)!==kind){
   el.setAttribute('data-cg-panel',kind);marked.set(el,kind);
  }
  let turn=false;
  for(const t of pane.querySelectorAll(turns))if(!t.closest(host)&&visible(t)){turn=true;break}
  if(turn||draft||hadTurn){clearTimeout(grace);grace=0}
  else if(hadDraft){
   clearTimeout(grace);
   grace=setTimeout(()=>{grace=0;refresh()},650);
  }
  hadTurn=turn;hadDraft=draft;
  setBlur(turn||draft||!!grace);
 }
 function queue(){
  if(timer||stopped)return;
  timer=setTimeout(()=>{timer=0;refresh()},45);
 }
 function onInput(e){if(e.target?.closest?.(host+',#prompt-textarea'))queue()}
 const watch=new MutationObserver(changes=>{
  for(const c of changes){
   if(c.type==='attributes'){queue();return}
   for(const a of [c.addedNodes,c.removedNodes])for(const n of a){
    if(n.nodeType===1&&(n.matches(host+','+turns+',#prompt-textarea')||n.querySelector(host+','+turns+',#prompt-textarea'))){queue();return}
   }
  }
 });
 watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-app-shell-active-page','data-message-author-role','data-composer-surface-variant','hidden']});
 document.addEventListener('input',onInput,true);
 document.addEventListener('compositionend',onInput,true);
 window.addEventListener('popstate',queue);
 document.addEventListener('visibilitychange',queue);
 refresh();
 return {refresh,stop(){
  stopped=true;watch.disconnect();clearTimeout(timer);clearTimeout(grace);
  document.removeEventListener('input',onInput,true);document.removeEventListener('compositionend',onInput,true);
  window.removeEventListener('popstate',queue);document.removeEventListener('visibilitychange',queue);
  for(const el of marked.keys())el.removeAttribute('data-cg-panel');
  marked.clear();
 }};
}
