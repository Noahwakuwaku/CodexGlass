from storage import *
import re
def guid():return '{'+str(uuid.uuid4()).upper()+'}'
mods=set()
def tab(n):mods.add(n);return rows[n]
ver='0.1.8'
for row in tab('Property'):
 if row[0]=='ProductCode':row[1]=guid()
 if row[0]=='ProductVersion':row[1]=ver
 if row[0]=='SecureCustomProperties':row[1]+=';CGBASE;INSTALLDIR'
for r in tab('Upgrade'):
 for i in [1,2]:
  if r[i]:r[i]=ver
for r in tab('Directory'):
 if r[0]=='UserPrograms':r[0]='CGBASE'
 if r[1]=='UserPrograms':r[1]='CGBASE'
 if r[0]=='INSTALLDIR':r[2]='CGLASS|CodexGlass'
tab('Directory').extend([['SrcDir','INSTALLDIR','source'],['UiDir','SrcDir','ui'],['AppDir','INSTALLDIR','App018']])
tab('Component')[0][1]=guid()
tab('Registry')[0][4]=ver
tab('Shortcut')[0][4]='[#Launch]'
tab('File').clear()
cabfiles=[]
def addfile(key,component,path,short):
 p=Path(path);b=p.read_bytes()
 assert len(short.split('.')[0])<=8 and len(short.split('.')[-1])<=3
 cabfiles.append((key,b))
 tab('File').append([key,component,short+'|'+p.name,len(b),None,None,512,len(cabfiles)])
addfile('Launch','UserApp','CodexGlass.exe','CGSTART.EXE')
for dirid,component,folder in [('SrcDir','GlassSource','source'),('UiDir','GlassUI','source/ui')]:
 reg=component+'Key'
 tab('Component').append([component,guid(),dirid,260,None,reg])
 tab('Registry').append([reg,1,'Software\\CodexGlass\\Setup',component,ver,component])
 tab('FeatureComponents').append(['Main',component])
 tab('RemoveFile').append(['Clean'+component,component,None,dirid,2])
 files=sorted(x for x in Path(folder).iterdir() if x.is_file() and x.suffix!=".cjs")
 if dirid=='SrcDir':files.append(Path('source/tests/SelfCheck.cs'))
 for i,p in enumerate(files):
  addfile(component+str(i),component,p,'CG%02d.'%i+p.suffix.upper()[1:4])
tab('Media')[0][1]=len(cabfiles)
for i,name in enumerate(['CodexGlass.exe','CodexGlass.dll','CodexGlass.runtimeconfig.json','CodexGlass.deps.json','Glass.ico','ready.txt','FirstRun.log','web.config','CodexGlass.staticwebassets.endpoints.json']):
 tab('RemoveFile').append(['RuntimeFile'+str(i),'UserApp','GLR%02d.'%i+name.split('.')[-1][:3].upper()+'|'+name,'AppDir',2])
tab('RemoveFile').append(['RemoveAppDir','UserApp',None,'AppDir',2])
for r in tab('Dialog'):r[6]='Codex Glass  '+ver
tab('Dialog').append(['Location',50,50,404,290,3,'Codex Glass  '+ver,'Drives','Install','Back'])
for r in tab('Control'):
 if r[0]=='Welcome':
  if r[1]=='Go':r[9]='下一步'
  if r[1]=='Description':r[9]='浏览本地壁纸，实时预览背景与玻璃效果。下一步可选择磁盘和安装目录。'
  if r[1]=='Details':r[9]=r'{\Hint}首次启动将在本机编译，需要 Windows x64 .NET SDK 7 或更高版本。仅为当前用户安装。'
 if r[0]=='Completed' and r[1]=='Description':r[9]='在开始菜单打开 Codex Glass。首次启动会显示准备进度，之后直接进入工作台。'
def control(k,kind,x,y,width,height,value=None,prop=None,nxt=None,attrs=3):
 tab('Control').append(['Location',k,kind,x,y,width,height,attrs,prop,value,nxt,None])
# The browser selects a parent. Resolve the installation folder before validating its path.
tab('UIText').append(['NewFolder','NEWFLDR|新建文件夹'])
control('Title','Text',18,12,366,24,r'{\Heading}选择安装位置')
control('Info','Text',19,39,366,16,'双击进入文件夹，或在下方直接输入路径。')
control('Drives','DirectoryCombo',19,59,209,95,None,'CGBASE','Up',131075)
control('Up','PushButton',234,57,67,21,'上一级',None,'NewFolder')
control('NewFolder','PushButton',307,57,78,21,'新建文件夹',None,'Folders')
control('Folders','DirectoryList',19,83,366,101,None,'CGBASE','Path')
control('Path','PathEdit',19,191,366,19,None,'CGBASE','Install')
control('Detail','Text',19,217,366,27,r'{\Hint}默认在所选位置创建 CodexGlass 文件夹。如果选中的文件夹已叫 CodexGlass，将直接使用该文件夹。')
control('Line','Line',19,248,366,1,attrs=1)
control('Back','PushButton',161,257,70,22,'上一步',None,'Cancel')
control('Install','PushButton',238,257,70,22,'安装',None,'Back')
control('Cancel','PushButton',315,257,70,22,'取消',None,'Drives')
for r in tab('ControlEvent'):
 if r[:2]==['Welcome','Go']:r[2:4]=['NewDialog','Location']
same=r'(CGBASE ~>> "\CodexGlass\" OR CGBASE ~>> "\CodexGlass")'
slash=r'(CGBASE >> "\")'
tab('ControlEvent').extend([
 ['Location','Up','DirectoryListUp','0','1',1],
 ['Location','NewFolder','DirectoryListNew','0','1',1],
 ['Location','Install','SetTargetPath','CGBASE','1',1],
 ['Location','Install','[INSTALLDIR]','[CGBASE]',same,2],
 ['Location','Install','[INSTALLDIR]','[CGBASE]CodexGlass\\','NOT '+same+' AND '+slash,3],
 ['Location','Install','[INSTALLDIR]','[CGBASE]\\CodexGlass\\','NOT '+same+' AND NOT '+slash,4],
 ['Location','Install','SetTargetPath','INSTALLDIR','1',5],
 ['Location','Install','EndDialog','Return','1',6],
 ['Location','Back','NewDialog','Welcome','1',1],
 ['Location','Cancel','EndDialog','Exit','1',1]
])
st=tables(mods)
st['Glass.cab']=cab(cabfiles)
st['Icon.Glass.ico']=Path('source/Glass.ico').read_bytes()
summary='\x05SummaryInformation'
st[summary]=re.sub(rb'\{[A-F0-9-]{36}\}',guid().encode(),st[summary])
if __name__=='__main__':
 Path('Glass.cab').write_bytes(st['Glass.cab'])
 Path('unsigned.msi').write_bytes(cfb(st))
 print(len(cabfiles),len(st['Glass.cab']))
