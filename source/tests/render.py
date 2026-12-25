"""Isolated DOM regression suite. Run one case at a time with PyQt5 and PyQtWebEngine.
python tests/render.py controls|layers|layout|preview
Use only the included trusted UI sources. Does not attach to another program.
"""
from pathlib import Path
import sys,os,tempfile

unit=Path(__file__).resolve().parent
case=sys.argv[1] if len(sys.argv)>1 else 'controls'
if case not in ('controls','layers','layout','preview'):raise ValueError(case)
root=Path(tempfile.mkdtemp(prefix='codex-glass-qa-'))
print('Local QA captures',root)
os.environ.update(QT_QPA_PLATFORM='offscreen',QT_QUICK_BACKEND='software',QTWEBENGINE_CHROMIUM_FLAGS='--disable-gpu --disable-background-networking --single-process')
from PyQt5 import QtCore as C, QtWidgets
from PyQt5.QtWebEngineWidgets import QWebEngineView as Web
app=QtWidgets.QApplication(['Unit'])
view=Web()
source=unit.parent/'ui'
import re,json
from PyQt5.QtTest import QTest
def read(path):return (source/path).read_text('utf-8-sig')
html=read('index.html')
html=html.replace('<link rel="stylesheet" href="app.css">','<style>'+read('app.css')+'</style>')
html=re.sub('<script defer.*?</script>','',html)
js="""
window.errors=[];window.sent=[];window.onerror=(m,s,l)=>{errors.push(m+' '+l)};
window.fetch=async(path,init)=>{
 sent.push(path);
 const items=Array.from({length:48},(_,i)=>({id:'mock'+i,title:i==0?'山谷·氤氲清晨 / Mountain Valley UHD 4K 这是一条很长的标题测试超长文字截断':'演示素材 '+i,kind:i%3===1?'scene':'image',source:'Workshop',ext:'jpg',url:landscape('art'+(i%6))}));
 return {ok:true,json:async()=>({items,connected:false,confirm:true})}
};
"""
import base64
js=js.replace("window.errors=[];","window.errors=[];window.addEventListener('unhandledrejection',e=>errors.push(String(e.reason))); window.testurl='data:video/webm;base64,"+base64.b64encode((unit/'test.webm').read_bytes()).decode()+"';").replace("return {ok:true","items.push({id:'vid',kind:'video',url:testurl,source:'Local',title:'视频测试',ext:'webm'});return {ok:true")
js+='\n'.join(read(p) for p in ['art.js','glass.js','app.js'])
html=html.replace('</body>','<script>'+js+'</script></body>')
if case=='preview':
 file='CodexGlass-Preview.html'
 html=next(p for p in (unit.parent.parent/file,unit.parent.parent/'out'/file,unit.parent.parent/'CodexGlass-Preview-0.1.6.html') if p.exists()).read_text('utf8')
view.resize(1366,860)
view.setHtml(html)
view.show()
def wait(ms=170):QTest.qWait(ms)
def run(js):
 a=[];view.page().runJavaScript(js,a.append)
 for j in range(750):
  if a: return a[0]
  wait(12)
 raise Exception('timeout')
def snap(name):
 wait(600)
 print(name,view.grab().save(str(root/(name+'.png'))),run('JSON.stringify([errors,document.documentElement.scrollWidth,document.documentElement.scrollHeight])'),flush=True)
def resize(w,h):
 view.resize(w,h);wait(260)
 run('document.body.offsetHeight');wait(430)
def click(sel):
 c=run("(()=>{const e=document.querySelector("+json.dumps(sel)+");if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
 if not c:raise ValueError(sel)
 wait(60)
 QTest.mouseClick(view.focusProxy() or view,C.Qt.LeftButton,C.Qt.NoModifier,C.QPoint(*map(int,c)));wait(90)
def readjs(expr):print(expr,run(expr),flush=True)
def check(expr,title):
 if not run(expr):raise AssertionError(title)
 else:print('PASS',title,flush=True)
wait(850)
if case=='preview':run('window.errors=[];0')
if not run("document.getElementById('stage')!==null"):raise RuntimeError("Page load failed")
run("window.id=k=>document.getElementById(k);window.one=k=>document.querySelector(k); window.vis=e=>!!(e&&e.offsetWidth&&e.offsetHeight);0")
def key(k):
 QTest.keyClick(view.focusProxy() or view,k);wait(115)

if case=='controls':
 check("vis(id('stage')) && id('stage').clientHeight>=250 && one('#picture img').naturalWidth>0","home image decoded and stage visible")
 click('#thread');check("vis(one('.talk'))&&!vis(one('.welcome'))","thread preview")
 click('#clean');check("!vis(id('shell'))","wallpaper-only view")
 click('#home');check("vis(one('.welcome'))","home view")
 click('#next');check("id('name').textContent==='青屿微光'","next")
 click('#presets button:nth-child(3)');check("id('r-glass').value==='30'","deep preset")
 click('#r-glass');check("id('r-glass').value==='24'","click slider")
 key(C.Qt.Key_Right);check("id('r-glass').value==='25'&&id('name').textContent==='青屿微光'","keyboard on slider")
 click('summary');check("vis(id('r-x'))","focal controls")
 click('summary')
 click('#prev');check("id('r-glass').value==='20'","other wallpaper unaffected")
 key(C.Qt.Key_Right);check("id('r-glass').value==='25'","per-image setting restored")
 click('#reset');wait(350);check("id('r-glass').value==='20'&&sent.includes('api/save')","reset saved")
 click('#star');click('#favorites');check("id('grid').children.length===1","add to favorites")
 click('#grid .like');check("id('grid').children.length===0&&vis(id('empty'))","remove favorite")
 click('#gallery');check("id('grid').children.length===40&&vis(id('load'))","first page")
 click('#load');check("id('grid').children.length===55&&!vis(id('load'))","load more")
 click('#search');QTest.keyClicks(view.focusProxy() or view,'mountain');wait(300)
 check("id('grid').children.length===1","case insensitive search")
 click('#grid .thumb');check("id('name').textContent.includes('Mountain') && id('name').getBoundingClientRect().right < id('star').getBoundingClientRect().left","long title kept inside row")
 click('#expand');check("document.body.classList.contains('zoom')","zoom")
 key(C.Qt.Key_Escape);check("!document.body.classList.contains('zoom')","exit zoom")
 click('#apply');check("id('modal').open&&sent.includes('api/apply')","connection consent")
 click('#back');check("!id('modal').open&&!sent.includes('api/launch')","cancel does not launch")
 click('#gallery');click('#filters button:nth-child(3)');click('#grid .thumb')
 check("id('notice').textContent.length>0","scene preview warning")
 click('#gallery');click('#filters button:nth-child(2)');click('#grid .thumb');wait(750)
 readjs("[one('video')?.videoWidth,one('video')?.currentTime,one('video')?.error?.message]")
 check("one('video')?.videoWidth===320&&one('video').currentTime>0","WebM decoding")
 click('#play');check("one('video').paused","pause")
 click('#play');wait(270);check("!one('video').paused","play")
 click('#stats');check("id('modal').open&&id('body').textContent.includes('320')","video statistics")
 if run("id('modal').open"):click('#confirm')
 click('#gallery');check("one('video').paused","pause in library")
 click('#studio');check("!one('video').paused","resume in studio")
 click('#prev');check("!one('video')","release media after switch")
 readjs("JSON.stringify(errors)")
 
if case=='layers':
 run("""document.body.innerHTML='<div id="root" style="height:100vh;background-color:#141821"><div data-app-shell-surface-backing></div><div data-app-shell-leading-sidebar style="height:100%;width:25%"><strong>Test</strong></div><div data-composer-surface-variant style="position:absolute;left:30%;top:55%;height:90px;width:50%;border-radius:12px"></div></div>';window.opts={id:'art0',look:{shade:30,soft:0,side:40,glass:18,input:59,x:50,y:50}};window.result=''; installGlass(opts,null).then(r=>window.result=r).catch(e=>errors.push(String(e)));0""")
 wait(650);snap('layer')
 check("result==='ok' && one('#cg-wall-v1 img').naturalWidth>0","Decoded wallpaper in test shell")
 readjs("[getComputedStyle(id('root')).backgroundColor,CSS.supports('selector(:is(div))'),CSS.supports('selector(:has(div))'),getComputedStyle(one('[data-composer-surface-variant]')).backgroundColor]")
 check("getComputedStyle(id('root')).backgroundColor==='rgba(0, 0, 0, 0)'","Wallpaper visible through shell")
 check("getComputedStyle(one('[data-composer-surface-variant]')).backgroundColor.includes('0.59')","Translucent composer")
 run("window.inputMock={files:[new File([Uint8Array.from(atob(testurl.split(',')[1]),c=>c.charCodeAt(0))],'clip.webm',{type:'video/webm'})]};opts.id='m';opts.video=true;installGlass(opts,inputMock).catch(e=>errors.push(String(e)));0")
 wait(640)
 check("one('#cg-wall-v1 video')?.currentTime>0","Video via blob")
 run("window.oldMedia=one('#cg-wall-v1 video');opts.look.glass=9;installGlass(opts,inputMock);0")
 wait(270)
 check("oldMedia===one('#cg-wall-v1 video') && oldMedia?.currentTime>0 && document.documentElement.style.getPropertyValue('--cg-glass')==='9px'","same video retained, new blur applied")
 check("window.__codexGlassLocalV1?.remove()===true && !one('#cg-wall-v1') && !one('[data-cg-v1]') && getComputedStyle(id('root')).backgroundColor==='rgb(20, 24, 33)'","restore styles")
 readjs("JSON.stringify(errors)")
 
if case=='preview':
 check("!vis(id('restore'))&&id('total').textContent==='6' && vis(id('stage'))","Design-only mode")
 click('#next')
 check("id('name').textContent==='青屿微光'","Next design")
 click('#presets button:first-child');wait(400)
 check("!id('saved').textContent.includes('失败')","Storage fallback")
 check("id('r-shade').value==='22'","Light preset")
 click('#apply')
 check("document.body.classList.contains('zoom')","Preview instead of launch")
 key(C.Qt.Key_Escape)
 click('#about')
 check("id('modal').open && id('modalTitle').textContent==='离线体验版'","Info")
 click('#confirm')
 import base64
 data=base64.b64encode((unit/'test.webm').read_bytes()).decode()
 run("""window.imported=0;
 HTMLInputElement.prototype.click=function(){
  if(this.type!=='file')return;
  let dt=new DataTransfer();
  const raw=Uint8Array.from(atob('"""+data+"""'),c=>c.charCodeAt(0));
  dt.items.add(new File([raw],'test.webm',{type:'video/webm'}));this.files=dt.files;
  this.dispatchEvent(new Event('change'));imported++;
 };0""")
 click('#import');wait(550)
 check("window.imported===1&&one('video')?.videoWidth===320","File selection callback and playback")
 click('#gallery');click('#filters button:last-child')
 check("id('grid').children.length===1&&id('count').textContent==='1'","Import filter")
 click('#grid .thumb');wait(280)
 check("one('video')?.currentTime>0","Reselect import")
 
if case=='layout':
 def geometry():
  data=run("""(()=>{const rect=e=>{const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)]};
  const st=rect(id("stage")),inner=rect(one(".inner")),panel=rect(id("panel")),header=rect(one("header")),apply=rect(id("apply"));
  return [innerWidth,innerHeight,document.documentElement.scrollWidth,document.documentElement.clientWidth,st,inner,panel,apply,Math.round(parseFloat(getComputedStyle(id('shell')).fontSize)*10)/10,stage.scrollHeight-stage.clientHeight]
 })()""")
  print("layout",data,flush=True)
  assert data[2]==data[3] and data[4][3]>data[4][1] and data[4][0]<=data[5][0] and data[4][2]>=data[5][2] and data[4][3]>=data[5][3]
  if data[0]>940: assert data[7][3]<=data[1], 'Apply outside viewport'
 def size(w,h):
  resize(w,h)
  run("window.scrollTo(0,0)");wait(260)
  geometry()
 snap('home'); click('#thread')
 geometry()
 for w,h in [(1920,1080),(1440,900),(1280,720),(1040,700),(960,680),(800,720),(420,850),(360,720)]:
  size(w,h)
  if w in [1280,800,420]:snap('screen'+str(w))
 
if case!='preview': assert run("errors.length") == 0
print('PASS',case)
app.quit()
