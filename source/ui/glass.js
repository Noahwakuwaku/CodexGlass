// Auto mode leaves an empty new conversation sharp. No message text leaves the window.
function readingState(look,hasDraft,hasTurns){
 if(look.autoRead===false)return look.soft??0;
 return hasDraft||hasTurns ? look.reading??10 : 0;
}
function glassVars(node,v,reading=false){
 for(const k of ['shade','side','glass','input','x','y']){
  if(v[k]!=null)node.style.setProperty('--cg-'+k,v[k]+(k==='glass'?'px':'%'));
 }
 node.style.setProperty('--cg-backdrop',v.glass?'blur(var(--cg-glass)) saturate(125%)':'none');
 if(reading!==null)node.style.setProperty('--cg-soft',readingState(v,false,reading)+'px');
}
// Cover keeps the smaller of the two aspect-ratio quotients of the source area.
function resolveFit(mode,w,h,width,height){
 if(['cover','contain','scale-down'].includes(mode))return mode;
 if(!(w>0&&h>0&&width>0&&height>0))return 'contain';
 const ratio=(w*height)/(h*width);
 return Math.min(ratio,1/ratio)>=.75?'cover':'contain';
}
// The preview and the client can have different shapes. Measure the actual box
// in each, including when a hidden preview becomes visible again.
function bindFit(box,media,mode,onChange){
 let stopped=false;
 function refresh(){
  if(stopped)return;
  const w=media.videoWidth||media.naturalWidth,h=media.videoHeight||media.naturalHeight;
  const {width,height}=box.getBoundingClientRect();
  const fit=resolveFit(mode,w,h,width,height);
  media.style.objectFit=fit;
  onChange?.(fit,w,h);
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;
 if(observer)observer.observe(box);
 else window.addEventListener('resize',refresh);
 for(const event of ['load','loadedmetadata','resize'])media.addEventListener?.(event,refresh);
 refresh();
 return {
  set(value){if(mode!==value){mode=value;refresh()}},
  stop(){
   stopped=true;
   if(observer)observer.disconnect();
   else window.removeEventListener?.('resize',refresh);
   for(const event of ['load','loadedmetadata','resize'])media.removeEventListener?.(event,refresh);
  }
 };
}
async function installGlass(p,picker){
 p={...p,look:{...p.look}};
 const key='__codexGlassLocalV1',prev=window[key];
 if(prev?.revision===9 && prev.id===p.id && prev.live()){prev.adjust(p.look);return 'ok'}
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
 #cg-wall-v1 {position:fixed;inset:0;overflow:hidden;contain:strict;z-index:-2147483646;pointer-events:none;user-select:none;background:rgb(var(--cg-ink))}
 #cg-wall-v1>*{width:100%;height:100%;max-width:none;max-height:none;display:block;object-position:var(--cg-x) var(--cg-y);filter:blur(var(--cg-soft))}
 @media(prefers-reduced-motion:no-preference){#cg-wall-v1>*{transition:filter .09s ease-out}}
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
 html[data-cg-v1] [data-app-shell-leading-sidebar] {background:rgb(var(--cg-ink)/var(--cg-side))!important;backdrop-filter:var(--cg-backdrop)!important}
 html[data-cg-v1] [data-cg-panel="clear"]{background:transparent!important;backdrop-filter:none!important;box-shadow:none!important}
 html[data-cg-v1] [data-cg-panel="glass"]{background:rgb(var(--cg-ink)/var(--cg-input))!important;background-clip:padding-box!important;backdrop-filter:var(--cg-backdrop)!important;box-shadow:inset 0 0 0 1px #ffffff20!important}
 html[data-cg-v1] [data-cg-panel="glass"]:not([class*="ComposerSurface-"]){border-radius:var(--composer-surface-border-radius,var(--composer-border-radius,var(--composer-radius,26px)))!important}
 html[data-cg-v1] [data-cg-panel="glass"]::before,html[data-cg-v1] [data-cg-panel="glass"]::after{border-radius:inherit!important}
 `;
 let monitor,layout;
 const adjust=v=>{p.look={...v};glassVars(root,v,null);layout?.set(v.fit);monitor?.refresh()};
 const live=()=>element.isConnected&&style.isConnected&&root.hasAttribute?.('data-cg-v1')!==false;
 const matches=v=>live()&&Object.keys(v).every(k=>v[k]===p.look[k])&&root.style.getPropertyValue('--cg-glass')===v.glass+'px';
 let paused=false;
 const visibility=()=>{if(p.video){if(document.hidden||paused)media.pause();else media.play().catch(()=>{})}};
 const setPaused=value=>{paused=value;visibility();return paused};
 const remove=()=>{
  monitor?.stop();layout?.stop();
  document.removeEventListener('visibilitychange',visibility);element.remove();style.remove();release();
  root.removeAttribute('data-cg-v1');
  for(const k of ['shade','backdrop','side','glass','input','x','y'])root.style.removeProperty('--cg-'+k);
  delete window[key];return true;
 };
 prev?.remove();
 element.append(media);adjust(p.look);root.setAttribute('data-cg-v1','');
 document.head.append(style);document.body.prepend(element);
 document.addEventListener('visibilitychange',visibility);
 layout=bindFit(element,media,p.look.fit);
 window[key]={revision:9,id:p.id,remove,adjust,element,live,matches,setPaused};
 if(typeof MutationObserver!=='undefined')monitor=bindReading(element,()=>p.look);
 if(!(media.getBoundingClientRect().width>0 && getComputedStyle(element).position==='fixed')){remove();throw Error('layout')}
 return 'ok';
}

// Keep one glass surface around the entire composer, including its controls.
function bindReading(wall,getLook){
 const surface='[class*="ComposerSurface-"]';
 const host='[data-composer-surface-variant],[data-testid="composer-surface"],'+surface;
 const controls='[data-composer-leading-controls],[data-composer-trailing-controls],[data-composer-rows],[data-composer-footer-responsive],[class*="ComposerLayoutFooter-"],[role="toolbar"],[data-testid="send-button"]';
 const edit='#prompt-textarea,textarea,[contenteditable="true"],[contenteditable="plaintext-only"]';
 // The bubble marker may describe a full row, not its rounded child.
 // Use it only for reading detection. The host owns message backgrounds.
 const turns='[data-message-author-role],[data-testid^="conversation-turn-"],[data-conversation-bubble],[data-turn-id],[data-message-id],[data-testid="user-message"],[data-testid="assistant-message"]';
 const relevant=host+','+turns+',#prompt-textarea,[data-app-shell-active-page]';
 const excluded='aside,nav,[data-app-shell-leading-sidebar],[aria-hidden="true"],[hidden],[data-app-shell-active-page="false"]';
 const marked=new Map(),editors=new Set();
 // Watch visibility only along paths to relevant elements. Chat streaming and
 // scroll animations can generate thousands of unrelated class/style changes.
 const visibilityWatch=new MutationObserver(changes=>{
  for(const c of changes){
   if(c.attributeName==='style'&&!c.target.style.display&&!c.target.style.visibility
      &&!/(?:^|;)\s*(?:display|visibility)\s*:/i.test(c.oldValue||''))continue;
   queue();break;
  }
 });
 const visibilityOptions={attributes:true,attributeOldValue:true,attributeFilter:['class','style','hidden','aria-hidden']};
 function track(e){
  for(let n=e;n&&n!==document.documentElement;n=n.parentElement)visibilityWatch.observe(n,visibilityOptions);
 }
 let timer=0,grace=0,settle=0,stopped=false,hadDraft=false,hadTurn=false;
 const visible=e=>!e.closest(excluded)&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible';
 // A mounted conversation may have no message nodes while the list loads.
 // Only test the route shape. Never retain or transmit a conversation ID.
 const threadRoute=()=>/^\/(?:local|thread|threads|c|conversation)\/[a-z0-9_-]{8,}(?:\/|$)/i.test(location.pathname);
 function nonempty(e){
  if(!e)return false;
  if(e.tagName==='TEXTAREA')return e.value.length>0;
  const it=document.createTreeWalker(e,4);
  let n;while((n=it.nextNode()))if(n.length>0)return true;
  return !!e.querySelector('img,[data-mention-id],[data-type="mention"]');
 }
 function setBlur(reading){
  const value=readingState(getLook(),false,reading)+'px';
  if(wall.style.getPropertyValue('--cg-soft')!==value)wall.style.setProperty('--cg-soft',value);
 }
 function composerShape(frame,input){
  // The native surface already adjusts its radius for single-line, stacked
  // and expanded layouts. A rounded editor inside it is only the scroll area.
  const outer=frame.parentElement?.closest('[data-composer-surface-variant]')||frame;
  if(outer===frame&&frame.matches(surface))return frame;
  const tools=Array.from(outer.querySelectorAll(controls)).filter(e=>{track(e);return visible(e)});
  if(!tools.length)tools.push(...Array.from(frame.querySelectorAll('button,[role="button"]')).filter(b=>!input.contains(b)&&visible(b)));
  const scope=tools.some(tool=>!frame.contains(tool))?outer:frame;
  if(scope===frame&&frame.matches(surface))return frame;
  const minWidth=scope.getBoundingClientRect().width*.72;
  for(let el=input.parentElement;el&&el!==scope&&scope.contains(el);el=el.parentElement){
   if(tools.some(tool=>!el.contains(tool)))continue;
   if(parseFloat(getComputedStyle(el).borderTopLeftRadius)>=12&&el.getBoundingClientRect().width>=minWidth)return el;
  }
  return scope;
 }
 function refresh(){
  if(stopped)return;
  const needed=new Map();
  editors.clear();visibilityWatch.disconnect();
  const panes=Array.from(document.querySelectorAll('[data-app-shell-active-page="true"]')).filter(e=>{track(e);return visible(e)});
  if(!panes.length)panes.push(document);
  const frames=Array.from(document.querySelectorAll(host)).filter(e=>{track(e);return visible(e)});
  const editor=document.querySelector('#prompt-textarea');
  if(editor&&visible(editor)&&!editor.closest(host)){
   const form=editor.closest('form,[data-type="unified-composer"]');
   if(form)frames.push(form);
   else editors.add(editor);
  }
  for(const frame of frames){
   if(frame.querySelector(host)&&!frame.matches(surface))continue;
   if(frame.parentElement?.closest(surface))continue;
   const input=frame.matches(edit)?frame:frame.querySelector(edit);
   if(input)editors.add(input);
   const shape=input?composerShape(frame,input):frame;
   if(input){
    for(let el=input;el&&el!==shape&&shape.contains(el);el=el.parentElement)needed.set(el,'clear');
   }
   needed.set(shape,'glass');
   for(let el=frame;el;el=el.parentElement?.closest(host))if(el!==shape)needed.set(el,'clear');
  }
  for(const el of marked.keys())if(!needed.has(el)){el.removeAttribute('data-cg-panel');marked.delete(el)}
  for(const [el,kind] of needed)if(marked.get(el)!==kind){
   el.setAttribute('data-cg-panel',kind);marked.set(el,kind);
  }
  let turn=threadRoute();
  for(const pane of panes){
   if(turn)break;
   const first=pane.querySelector(turns);
   if(!first)continue;
   track(first);
   if(!first.closest(host)&&visible(first)){turn=true;break}
   for(const t of pane.querySelectorAll(turns)){
    if(t===first||t.closest(host))continue;
    track(t);
    if(visible(t)){turn=true;break}
   }
  }
  updateReading(turn);
 }
 function updateReading(turn){
  const draft=!turn&&Array.from(editors).some(nonempty);
  if(turn||draft){clearTimeout(grace);grace=0}
  else if(hadDraft||hadTurn){
   clearTimeout(grace);
   grace=setTimeout(()=>{grace=0;refresh()},hadTurn?75:650);
  }
  hadTurn=turn;hadDraft=draft;
  setBlur(turn||draft||!!grace);
 }
 function queue(){
  if(timer||stopped)return;
  timer=setTimeout(()=>{timer=0;refresh()},0);
 }
 function navigate(){
  if(stopped)return;
  queue();
  clearTimeout(settle);
  settle=setTimeout(queue,250);
 }
 function onInput(e){
  if(editors.has(e.target)){
   if(!hadTurn)updateReading(false);
  }else if(e.target?.closest?.(host+',#prompt-textarea'))queue();
 }
 const watch=new MutationObserver(changes=>{
  for(const c of changes){
   if(c.type==='attributes'){
    if(['data-testid','id'].includes(c.attributeName)&&!c.target.matches(relevant)&&!marked.has(c.target)&&!hadTurn)continue;
    queue();return;
   }
   if(editors.has(c.target)||editors.has(c.target.closest?.(edit))){
    if(!hadTurn)updateReading(false);
    continue;
   }
   for(const a of [c.addedNodes,c.removedNodes])for(const n of a){
    if(n.nodeType===1&&(n.matches(relevant)||n.querySelector(relevant))){queue();return}
    if(n.nodeType===1&&c.target.closest?.(host)&&
       (n.matches(controls+',button,[role="button"]')||n.querySelector(controls+',button,[role="button"]'))){queue();return}
   }
  }
 });
 watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:[
  'data-app-shell-active-page','data-message-author-role','data-composer-surface-variant',
  'data-turn-id','data-message-id','data-conversation-bubble','data-testid','id'
 ]});
 document.addEventListener('input',onInput,true);
 document.addEventListener('compositionend',onInput,true);
 const events=['popstate','pageshow','focus','resize'];
 for(const event of events)window.addEventListener(event,navigate);
 window.navigation?.addEventListener('currententrychange',navigate);
 document.addEventListener('visibilitychange',navigate);
 refresh();
 return {refresh,stop(){
  stopped=true;watch.disconnect();visibilityWatch.disconnect();editors.clear();clearTimeout(timer);clearTimeout(grace);clearTimeout(settle);
  document.removeEventListener('input',onInput,true);document.removeEventListener('compositionend',onInput,true);
  for(const event of events)window.removeEventListener(event,navigate);
  window.navigation?.removeEventListener('currententrychange',navigate);
  document.removeEventListener('visibilitychange',navigate);
  for(const el of marked.keys())el.removeAttribute('data-cg-panel');
  marked.clear();
 }};
}
