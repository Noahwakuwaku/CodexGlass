(()=>{
'use strict';
const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)];
const paths={pulse:"M2 12h5l3-8 4 16 3-8h5",
 undo:'M9 14 4 9l5-5M4 9h10a6 6 0 1 1 0 12h-3',expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',shrink:'M9 4v5H4m11-5v5h5M9 20v-5H4m11 5v-5h5',
 side:'M3 5h18v14H3zM9 5v14',panel:'M3 5h18v14H3zM15 5v14',edit:'M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M17 3l4 4-10 10-5 1 1-5z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 folder:'M3 5h7l3 3h8v11H3z',settings:'M9 4l3-2 3 2 4 .5.5 4L22 12l-2.5 3.5L19 19l-4 1-3 2-3-2-4-.5-.5-4L2 12l2.5-3.5.5-4zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 down:'m6 9 6 6 6-6',dots:'M5 12h.1M12 12h.1M19 12h.1',terminal:'m5 6 6 6-6 6m8 0h6',
 plus:'M12 4v16M4 12h16',shield:'M12 3 4 6v6q0 6 8 9 8-3 8-9V6z',arrow:'M12 20V4m-7 7 7-7 7 7',
 heart:'M12 21 3.7 13A6 6 0 1 1 12 4.8 6 6 0 1 1 20.3 13Z',prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',
 reset:'M4 4v6h6M4 10a8.5 8.5 0 1 1 .4 6',image:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h.3',
 layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',check:'m4 12 5 5L20 6',info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 16v-5M12 7.5h.1',close:'M5 5l14 14M5 19 19 5',pause:'M8 5v14M16 5v14',play:'M6 4v16l14-8z'};
function icon(k){return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="'+(['pause','dots'].includes(k)?3:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
$$('[data-icon]').forEach(e=>{e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon));if(e.title)e.setAttribute('aria-label',e.title)});
const arts=['暮色湖畔','青屿微光','落日余温','深蓝夜航','烟霞山谷','雾隐远山'].map((title,i)=>({title,id:'art'+i,kind:'art',url:landscape('art'+i)}));
const preset=[{shade:22,reading:6,soft:0,side:30,glass:12,input:40},{shade:34,reading:10,soft:2,side:48,glass:20,input:58},{shade:60,reading:16,soft:4,side:64,glass:30,input:76}];
const defaults={...preset[1],autoRead:true,x:50,y:50,fit:'auto'};
const fitHints={
 auto:'裁切超过 25% 时显示完整画面。',
 cover:'等比铺满，用焦点调整裁切位置。',
 contain:'等比显示全图，留白时可调整位置。',
 'scale-down':'小图保持原始尺寸，大图缩小至窗口内。'
};
const fitButtons=$$('#fit button');
let layout;
let state={id:'art0',look:{...defaults},stars:[],profiles:{}},items=arts,now=arts[0],tab='studio',filter='全部',limit=40,connected=false,active=null,busy=false,broken=false,mode='home';
const names={art:'内置风景',video:'视频',scene:'场景封面',cover:'预览图',web:'网页封面',image:'图片'};
const cover=p=>['scene','web','cover'].includes(p.kind);
const source=(p,preview=false)=>p.url||'asset/'+p.id+'/'+(preview?'preview':'file');
const text=(id,s)=>$(id).textContent=s;
let toastTimer,saveTimer,saving=Promise.resolve();
function toast(s){text('toast',s);$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3000)}
function dialog(title,body,action='知道了',fn=null){
 text('modalTitle',title);text('body',body);text('confirm',action);$('back').hidden=!fn;
 $('confirm').onclick=()=>{$('modal').close();fn?.()};if(!$('modal').open)$('modal').showModal();
}
$('cancel').onclick=$('back').onclick=()=>$('modal').close();
async function api(path,data={}){
 const r=await fetch('api/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Glass':'1'},body:JSON.stringify(data)});
 if(!r.ok)throw Error('本地服务不可用，请重新打开 Codex Glass。');
 const v=await r.json();if(v.connected!==undefined)updateStatus(v);if(v.error)throw Error(v.error);return v;
}
let confirmed=null,rev=0,debounce=0,trayRevision=0;
function reflectTray(v,initial=false){
 if(v.trayRevision==null||(!initial&&v.trayRevision<=trayRevision))return;
 trayRevision=v.trayRevision;
 if(!v.applied||v.applied.id!==v.active||busy||debounce)return;
 const id=v.active;
 state.profiles[id]={...v.applied.look};
 if(id===state.id){
  state.look={...defaults,...v.applied.look};
  if(!initial){style();verify('check',rev)}
 }
 if(!initial)save(true);
}
function detach(){confirmed=null;rev++;clearTimeout(debounce);debounce=0}
function updateStatus(v){
 if(!v.connected||v.active!==active){
  if(confirmed)text('syncState','主题会话已结束，请重新应用');
  detach();
 }
 connected=v.connected;active=v.active;$('connection').classList.toggle('online',connected);$('connection').querySelector('span').textContent=connected?(confirmed&&confirmed===active?'同步已开启':'会话已连接'):'本地预览'}
async function verify(op,token){
 debounce=0;
 if(token!==rev||busy||!connected||active!==state.id)return;
 const plan={id:state.id,look:{...state.look}};
 try{
  const r=await api(op,plan);
  if(token!==rev||plan.id!==state.id)return;
  if(!r.matched)throw Error();
  confirmed=plan.id;updateStatus(r);
  text('syncState','已同步 · 后续调整自动生效');
 }catch{
  if(token===rev){detach();updateStatus({connected,active});text('syncState','主题未确认，请重新应用')}
 }
}
function syncLater(){
 clearTimeout(debounce);
 const token=++rev;
 if(connected&&confirmed===state.id&&active===state.id){
  text('syncState','正在同步…');
  debounce=setTimeout(()=>verify('sync',token),280);
 }else if(connected)text('syncState','参数仅预览，点击应用后生效');
}
function save(immediate=false){
 clearTimeout(saveTimer);text('saved','正在保存…');
 function post(){saveTimer=0;const snap=JSON.parse(JSON.stringify(state));saving=saving.then(()=>api('save',snap)).then(()=>text('saved','已保存到本机')).catch(()=>text('saved','保存失败，请重新打开'))}
 if(immediate)post();else saveTimer=setTimeout(post,240);
}
function style(){
 glassVars($('stage'),state.look,mode==='thread');
 layout?.set(state.look.fit);
 for(const button of fitButtons){
  const selected=button.dataset.fit===state.look.fit;
  button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));
 }
 text('fitHint',fitHints[state.look.fit]);
 const auto=state.look.autoRead!==false;
 $('autoRead').setAttribute('aria-checked',String(auto));
 const label=$('r-soft').previousElementSibling.firstChild;
 if(label)label.nodeValue=auto?'对话背景模糊':'背景模糊';
 for(const input of $$('input[type=range]')){
  const k=input.id.slice(2);input.value=k==='soft'&&auto?(state.look.reading??10):state.look[k];input.style.setProperty('--value',(Number(input.value)*100/input.max)+'%');
  input.previousElementSibling.lastElementChild.textContent=input.value+(['soft','glass'].includes(k)?' px':'%');
 }
 $$('#presets button').forEach((e,i)=>e.classList.toggle('active',Object.entries(preset[i]).every(([k,v])=>state.look[k]===v)));
}
function update(obj){Object.assign(state.look,obj);state.profiles[state.id]={...state.look};style();save();syncLater()}
for(const button of fitButtons)button.onclick=()=>update({fit:button.dataset.fit});
[[['shade','遮罩浓度',100],['soft','背景模糊',20]],[['side','侧栏不透明度',100],['glass','毛玻璃模糊',48],['input','输入框不透明度',100]],[['x','水平焦点',100],['y','垂直焦点',100]]].forEach((group,i)=>{
 for(const [key,title,max] of group){
  const label=document.createElement('label');label.className='control';
  label.innerHTML='<span class="row">'+title+'<output></output></span><input type="range" min="0" max="'+max+'" id="r-'+key+'" aria-label="'+title+'">';
  label.lastChild.oninput=e=>{
   const reading=key==='soft'&&state.look.autoRead!==false;
   if(reading&&mode!=='thread')$('thread').onclick();
   update({[reading?'reading':key]:Number(e.target.value)});
  };$('sliders'+(i+1)).append(label);
 }
});
$('autoRead').onclick=()=>{update({autoRead:state.look.autoRead===false});toast(state.look.autoRead?'空白新对话清晰，开始输入后模糊':'背景使用固定模糊强度')};
$$('#presets button').forEach((e,i)=>e.onclick=()=>update(preset[i]));$('reset').onclick=()=>{update(defaults);toast('已还原当前壁纸的默认参数')};
function starred(){let on=state.stars.includes(now.id);$('star').classList.toggle('on',on);$('star').title=on?'取消收藏':'收藏壁纸';$('star').setAttribute('aria-pressed',on);$('star').setAttribute('aria-label',$('star').title)}
function favorite(id){
 if(state.stars.includes(id))state.stars=state.stars.filter(v=>v!==id);else state.stars.unshift(id);
 save(true);starred();if(tab==='favorites')list();
}
$('star').onclick=()=>favorite(now.id);
function card(p,full){
 const el=document.createElement('div');el.className='card';const same=p.id===now.id;
 const button=document.createElement('button');button.className='thumb'+(same?' selectedCard':'');button.title=p.title;button.setAttribute('aria-label',p.title);
 const im=new Image();im.loading='lazy';im.decoding='async';im.alt='';if(p.source==='Local'&&p.kind==='video'){im.hidden=true;button.insertAdjacentHTML('afterbegin',icon('play'))}else im.src=source(p,true);im.onerror=()=>{im.remove();button.insertAdjacentHTML('afterbegin',icon('play'))};
 button.append(im);button.onclick=()=>{
  const anchor=full?{id:p.id,top:el.getBoundingClientRect().top}:null;
  select(p);view('studio',anchor);
 };
 if(same)button.insertAdjacentHTML('beforeend','<span class="check">'+icon('check')+'</span>');
 if(p.kind!=='art')button.insertAdjacentHTML('beforeend','<span class="tag">'+names[p.kind]+'</span>');
 const title=document.createElement('div');title.className='cardName';title.textContent=p.title;el.append(button,title);
 if(full){const like=document.createElement('button');like.className='like'+(state.stars.includes(p.id)?' on':'');like.innerHTML=icon('heart');like.title='收藏或取消收藏';like.onclick=()=>{favorite(p.id);like.classList.toggle('on',state.stars.includes(p.id))};el.append(like)}
 return el;
}
function strip(){
 const sample=items.slice(0,5);if(!sample.slice(0,3).includes(now)&&typeof matchMedia==='function'&&matchMedia('(max-width:630px)').matches)sample[2]=now;else if(!sample.includes(now))sample[4]=now;
 $('recommend').replaceChildren(...sample.map(p=>card(p,false)));text('total',items.length);
}
const filters={'全部':()=>true,'视频':p=>p.kind==='video','场景':p=>p.kind==='scene','其他封面':p=>['cover','web'].includes(p.kind),'内置':p=>p.kind==='art','本地导入':p=>p.source==='Local'};
function filtered(){
 const q=$('search').value.toLowerCase().trim();
 return items.filter(p=>(tab!=='favorites'||state.stars.includes(p.id))&&filters[filter](p)&&[p.title,p.ext,p.source].join(' ').toLowerCase().includes(q));
}
let results=[],observer=null,epoch=0;
function stopPages(){
 epoch++;observer?.disconnect();observer=null;
}
function watchEnd(){
 const more=limit<results.length;
 $('load').hidden=!more;
 text('progress',!results.length?'':more?'已显示 '+limit+' / '+results.length:'已显示全部 '+results.length+' 张壁纸');
 if(!more||typeof IntersectionObserver==='undefined')return;
 const id=epoch;
 observer=new IntersectionObserver(entries=>{
  if(id!==epoch||tab==='studio'||!entries.some(e=>e.isIntersecting))return;
  appendPage();
 },{rootMargin:'0px 0px 480px 0px'});
 observer.observe($('load'));
}
function appendPage(){
 if(tab==='studio'||limit>=results.length)return;
 stopPages();
 const start=limit;
 limit=Math.min(start+40,results.length);
 $('grid').append(...results.slice(start,limit).map(p=>card(p,true)));
 watchEnd();
}
function list(){
 stopPages();results=filtered();text('count',results.length);
 $('empty').hidden=results.length>0;
 text('empty',filter==='本地导入'&&!$('search').value?'还没有本地壁纸。点击「添加本地文件」选择图片或视频。':'暂时没有匹配的壁纸');
 limit=Math.min(Math.max(40,limit),results.length);
 $('grid').replaceChildren(...results.slice(0,limit).map(p=>card(p,true)));
 $$('#filters button').forEach(e=>e.classList.toggle('active',e.textContent===filter));
 watchEnd();
}
for(const k of Object.keys(filters)){const b=document.createElement('button');b.textContent=k;b.onclick=()=>{filter=k;limit=40;list()};$('filters').append(b)}
$('search').oninput=()=>{limit=40;list()};$('load').onclick=appendPage;
$('stats').onclick=async()=>{
 const m=$('picture').querySelector('video');if(!m)return;
 const q=m.getVideoPlaybackQuality();
 function summary(d){
  const ratio=d.total?(100*d.dropped/d.total).toFixed(3)+'%':'暂无数据';
  return (d.width?d.width+' × '+d.height:'加载中')+'  ·  '+(d.paused?'已暂停':'播放中')+'\n总帧数 '+d.total+'    丢帧 '+d.dropped+'    丢帧率 '+ratio;
 }
 let t='工作台预览\n'+summary({width:m.videoWidth,height:m.videoHeight,total:q.totalVideoFrames,dropped:q.droppedVideoFrames,paused:m.paused});
 if(connected&&active===now.id)try{t+='\n\nCodex 主窗口\n'+summary(await api('stats'))}catch(e){t+='\n\n'+e.message}
 dialog('视频播放统计',t+'\n\n数据来自播放器自上次加载以来的累计计数。它不包含界面滚动和输入延迟。');
};
// Keep only navigation state, not detached cards or decoded images.
const positions=new Map();
let playBefore=false,previewFrom=null;
function restorePosition(saved){
 const y=saved?.y??0;
 const anchor=saved?.anchor;
 const index=anchor?results.findIndex(p=>p.id===anchor.id):-1;
 const card=index>=0?$('grid').children[index]:null;
 if(!card||!Number.isFinite(anchor.top)){
  window.scrollTo(0,y);return;
 }
 // Preserve the clicked row even if the grid changed column count in preview.
 const rect=card.getBoundingClientRect();
 const top=anchor.top>=window.innerHeight||anchor.top+rect.height<=0
  ? Math.max(0,(window.innerHeight-rect.height)/2) : anchor.top;
 window.scrollTo(0,window.scrollY+rect.top-top);
}
function view(name,anchor=null){
 if(tab!=='studio'){
  positions.set(tab,{filter,search:$('search').value,limit,y:window.scrollY??0,anchor});
  previewFrom=anchor?tab:null;
 }
 tab=name;
 $$('nav button').forEach(b=>b.classList.toggle('active',b.id===name));
 document.querySelector('.columns').hidden=name!=='studio';$('collection').hidden=name==='studio';
 const m=$('picture').querySelector('video');
 if(name!=='studio'){
  const saved=positions.get(name);
  filter=saved?.filter??'全部';$('search').value=saved?.search??'';limit=saved?.limit??40;
  if(m&&!m.paused){playBefore=true;m.pause()}
  text('libraryTitle',name==='gallery'?'壁纸库':'我的收藏');list();
  restorePosition(saved);
 }else{
  if(m&&playBefore&&active!==now.id)m.play().catch(()=>{});playBefore=false;
  stopPages();results=[];$('grid').replaceChildren();strip();
  window.scrollTo(0,0);
 }
}
$$('nav button').forEach(b=>b.onclick=()=>view(b.id));$('more').onclick=()=>view('gallery');
function select(p,persist=true){
 const changed=p.id!==state.id;
 clearTimeout(debounce);debounce=0;rev++;text('syncState','');
 now=p;state.id=p.id;
 state.look={...defaults,...(changed?state.profiles[p.id]:state.look)};
 layout?.stop();layout=null;
 if(persist)save(true);
 if(connected&&active===p.id){
  text('syncState','正在确认已应用的参数…');
  verify('check',rev);
 }
 style();starred();strip();text('name',p.title);$('name').title=p.title;
 let meta=p.kind==='art'?'内置风景  ·  矢量壁纸':(p.source==='Workshop'?'Wallpaper Engine':'本地文件')+'  ·  '+names[p.kind]+'  ·  '+p.ext.toUpperCase();
 text('meta',meta);text('notice',cover(p)?'使用工坊预览图，不运行场景或网页脚本。':'');
 const old=$('picture').firstChild;if(old?.tagName==='VIDEO'){old.pause();old.removeAttribute('src');old.load()}
 const video=p.kind==='video',m=document.createElement(video?'video':'img');
 $('picture').replaceChildren(m);broken=false;$('error').hidden=true;$('play').hidden=$('stats').hidden=!video;playBefore=false;
 m.onerror=()=>{if(m!==$('picture').firstChild)return;broken=true;text('error','此素材无法解码或文件已移动，请尝试其他素材。');$('error').hidden=false};
 if(video){
  m.loop=m.muted=m.playsInline=true; m.preload=active===p.id?'metadata':'auto';
  m.onplay=m.onpause=()=>{if(m===$('picture').firstChild){$('play').innerHTML=icon(m.paused?'play':'pause');$('play').title=m.paused?'播放视频':'暂停视频'}};
  $('play').onclick=()=>m.paused?m.play().catch(()=>toast('播放失败')):m.pause();
 }
 layout=bindFit($('picture'),m,state.look.fit,(fit,w,h)=>{
  const size=w&&h?w+' × '+h:'';
  text('meta',size?meta+'  ·  '+size:meta);
  const label=fitButtons.find(b=>b.dataset.fit===fit)?.textContent;
  text('fitStatus',state.look.fit==='auto'?(size?'自动 · '+label:'自动'):label);
 });
 m.src=source(p);
 if(video&&active===p.id){m.preload="metadata";$("play").innerHTML=icon("play");$("play").title="播放视频"}else if(video)m.play().catch(()=>{if(m===$('picture').firstChild)$('play').innerHTML=icon('play')});
}
for(const k of ['home','thread','clean'])$(k).onclick=()=>{
 for(const s of ['home','thread','clean']){$(s).classList.toggle('active',s===k);$('stage').classList.toggle(s,s===k)}mode=k;style();
};
function zoom(on){document.body.classList.toggle('zoom',on);$('exit').hidden=!on}
$('expand').onclick=()=>zoom(true);$('exit').onclick=()=>zoom(false);
function step(n){select(items[(items.indexOf(now)+n+items.length)%items.length])}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
document.addEventListener('keydown',e=>{
 if($('modal').open||$('preferences').open||tab!=='studio')return;
 if(e.key!=='Escape'&&e.target.matches('input,textarea'))return;
 if(e.key==='Escape'){
  if(document.body.classList.contains('zoom'))zoom(false);
  else if(previewFrom&&!e.repeat)view(previewFrom);
 }
 if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1);
});
async function load(op='library'){
 try{
  const data=await api(op);items=[...arts,...data.items];
  if(data.desktop)$('startup').hidden=false;
  if(op==='library'){if(data.state)state=data.state;reflectTray(data,true)}
  const p=items.find(p=>p.id===(data.picked||state.id))||items[0];
  select(p,!!data.picked);if(data.picked)view('studio');else if(tab!=='studio'){view(tab);$('picture').querySelector('video')?.pause()}
  if(op==='refresh')toast('已找到 '+data.items.length+' 个外部素材');
 }catch(e){dialog('读取素材失败',e.message)}
}
$('refresh').onclick=()=>load('refresh');$('add').onclick=$('import').onclick=()=>load('pick');
$('about').onclick=$('connection').onclick=()=>dialog('使用说明 · 0.2.0','从壁纸库选择素材。用 ← → 切换壁纸，Esc 退出放大或返回刚才浏览的位置。工作台模拟深色界面，建议客户端也使用深色主题。阅读模式让空白新对话保持清晰，输入或阅读时模糊。应用一次后，当前壁纸的参数会自动同步。在「启动与后台」中配置主题恢复与桌面快捷方式。关闭工作台后可从托盘再次打开。\n\n点击「应用到 Codex」前，请先保存工作并完全退出官方客户端。确认后将以本机调试模式打开 ChatGPT，主题作用于当前主窗口，切换 Chat 或 Work 也可能可见。\n\n管理器关闭后主题仍可播放。重新打开管理器可以还原外观。仅完全退出官方客户端才能关闭调试端口。下次从官方图标启动会恢复原样。');
async function apply(op='apply'){
 if(busy)return;
 if(broken){toast('请先选择能正常显示的素材');return}
 const plan={id:state.id,look:{...state.look}};
 detach();text('syncState','');busy=true;$('apply').disabled=true;text('apply','正在等待 Codex…');
 const hint=setTimeout(()=>toast('切到 Codex 工作区并保持主窗口可见'),1200);
 $('restore').disabled=true;
 try{
  const r=await api(op,plan);
  if(r.confirm){dialog('启动临时主题会话','请先保存工作并完全退出官方 ChatGPT（含托盘）。确认后会使用原账户配置启动官方客户端，在本机开启随机调试端口并应用所选素材。\n\n同一台电脑上的其他程序可能通过此端口读取或控制客户端。主题作用于主窗口，可能也影响 Chat 和 Work。仅还原外观不会关闭端口，使用完请完全退出官方客户端。','确认并启动',()=>apply('launch'));return}
  if(plan.id!==state.id||JSON.stringify(plan.look)!==JSON.stringify(state.look)){toast('已应用之前的设置，当前预览尚未应用');return}
  confirmed=plan.id;updateStatus(r);text('syncState','已同步 · 后续调整自动生效');
  $('picture').querySelector('video')?.pause();toast(now.kind==='video'?'视频主题已加载，工作台暂停播放':'主题已加载到客户端');
 }catch(e){const windowError=/^W0[1-8] /.test(e.message);
  const note=e.message+'\n\n结束使用时，请完全退出官方客户端以关闭调试端口。';
  if(windowError)dialog('暂时无法定位主窗口',note,'重试',()=>apply());
  else dialog('未能应用主题',note)}
 finally{clearTimeout(hint);$('restore').disabled=false;busy=false;$('apply').disabled=false;$('apply').innerHTML=icon('check')+'应用到 Codex'}
}
$('apply').onclick=()=>apply();
$('restore').onclick=async()=>{detach();text('syncState','');try{const v=await api('restore');updateStatus({connected:v.connected,active:null});dialog('已停止主题恢复','重新应用一次主题后可继续恢复。完全退出官方客户端才能关闭本机调试端口。')}catch(e){dialog('还原外观',e.message+'\n\n完全退出 ChatGPT 并从官方图标正常启动，也可恢复外观。')}};
const prefs=$('preferences');
let approved=false,hasTheme=false;
const fields=Object.fromEntries($$('#preferences input').map(el=>[el.name,el]));
function refreshPrefs(){
 approved=false;
 text('savePrefs','保存设置');text('prefsError','');
 fields.silent.disabled=!fields.login.checked;
 if(!fields.resume.checked)fields.launch.checked=false;
 fields.launch.disabled=!fields.resume.checked;
 $('portWarning').hidden=!(fields.launch.checked||fields.shortcut.checked);
 const hint=!hasTheme?'请先应用一次主题。仅预览的壁纸不会用于恢复。':
  fields.launch.checked?'启动 Glass 时会尝试打开 Codex 并恢复主题。已正常运行的官方客户端不会被关闭。':
  fields.resume.checked?'仅恢复已连接的会话。想从桌面直接打开带主题的 Codex，可启用快捷方式。':
  '启动 Glass 时不恢复。主题版快捷方式仍会使用最后应用的主题。';
 text('prefsHint',hint+' 移动或更新 EXE 后请重新保存快捷方式设置。');
}
prefs.onchange=refreshPrefs;
$('closePrefs').onclick=$('dismissPrefs').onclick=()=>prefs.close();
$('startup').onclick=async()=>{
 try{
  const v=await api('startup');hasTheme=v.saved;
  for(const [k,field] of Object.entries(fields))field.checked=v.options[k];
  refreshPrefs();prefs.showModal();
 }catch(e){dialog('无法读取启动设置',e.message)}
};
$('savePrefs').onclick=async()=>{
 const options=Object.fromEntries(Object.entries(fields).map(([k,el])=>[k,el.checked]));
 $('savePrefs').disabled=true;
 try{
  const v=await api('configure',{options,consent:approved});
  if(v.confirm){
   approved=true;text('savePrefs','确认并启用');
   text('prefsError','请确认已了解调试端口风险。');return;
  }
  prefs.close();toast('启动设置已保存');
 }catch(e){text('prefsError',e.message)}
 finally{$('savePrefs').disabled=false}
};
select(arts[0],false);load();
if(document.title?.startsWith("Codex Glass 0.2.0 · "))setTimeout(()=>document.title="Codex Glass 0.2.0",6500);
setInterval(()=>fetch('alive').then(r=>r.json()).then(v=>{updateStatus(v);reflectTray(v)}).catch(()=>{text('saved','连接已断开，请重新打开')}),15000);
window.addEventListener('focus',()=>{
 if(!$('startup').hidden&&!busy)fetch('alive').then(r=>r.json()).then(v=>{updateStatus(v);reflectTray(v)}).catch(()=>{});
});
window.addEventListener('pagehide',()=>{
 const send=(op,data)=>fetch('api/'+op,{method:'POST',headers:{'Content-Type':'application/json','X-Glass':'1'},body:JSON.stringify(data),keepalive:true}).catch(()=>{});
 if(saveTimer)send('save',state);
 if(confirmed===state.id && debounce)send('sync',{id:state.id,look:state.look});
 send('closed',{});
});

})();
