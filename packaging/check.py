from sign import *
import db,ctypes as c, subprocess
file=Path('../CodexGlass-Setup-0.1.7-x64.msi')
b=file.read_bytes()
st=read(b);db.strings=readstrings(st)
r={n:unpacktable(st.get('!'+n,b''),types(n)) for n in schema}
assert r['Media'][0][1]==len(r['File'])
assert st['Icon.Glass.ico']==Path('source/Glass.ico').read_bytes()
assert st[sig]==Path('signature.der').read_bytes() and seq(indirect(digest(st))) in st[sig]
assert Path('content.der').read_bytes()==indirect(digest(st))
assert dict(r['Property'])['ProductVersion']=='0.1.7'
assert r['Shortcut'][0][4]=='[#Launch]'
assert r['Shortcut'][0][8]==r['Icon'][0][0]
assert r['Upgrade'][0][0]==dict(rows['Property'])['UpgradeCode']
assert not r['CustomAction']
ctrl={(x[0],x[1]):x for x in r['Control']};dialogs={x[0]:x for x in r['Dialog']}
for x in ctrl.values():
 if x[10]:assert (x[0],x[10]) in ctrl
 assert x[0] in dialogs
for x in r['ControlEvent']:
 assert (x[0],x[1]) in ctrl
 if x[2]=='NewDialog':assert x[3] in dialogs
for x in dialogs.values():
 for q in x[7:]:
  if q:assert (x[0],q) in ctrl
assert {ctrl['Location',i][8] for i in ['Path','Drives','Folders']}=={'CGBASE'}
assert ctrl['Location','Drives'][7]&131072
assert any(x[2:4]==['SetTargetPath','CGBASE'] for x in r['ControlEvent'])
assert any(x[:2]==['INSTALLDIR','CGBASE'] for x in r['Directory'])
print('PASS installer dialogs, disk picker, controls, path binding, upgrade, signature stream, icon')
buf=st['Glass.cab']
lib=c.CDLL('libarchive.so.13')
ptr=c.c_void_p
def fn(name,t,*args):
 f=getattr(lib,'archive_'+name);f.restype=t;f.argtypes=args;return f
a=fn('read_new',ptr)()
fn('read_support_format_cab',c.c_int,ptr)(a)
assert fn('read_open_memory',c.c_int,ptr,ptr,c.c_size_t)(a,buf,len(buf))==0
files={}
while True:
 entry=ptr();z=fn('read_next_header',c.c_int,ptr,c.POINTER(ptr))(a,c.byref(entry))
 if z==1:break
 assert z==0,z
 name=fn('entry_pathname',c.c_char_p,ptr)(entry).decode()
 size=fn('entry_size',c.c_int64,ptr)(entry);data=c.create_string_buffer(size)
 assert fn('read_data',c.c_ssize_t,ptr,ptr,c.c_size_t)(a,data,size)==size
 files[name]=data.raw
fn('read_free',c.c_int,ptr)(a)
assert list(files)==[x[0] for x in sorted(r['File'],key=lambda x:x[7])]
for x in r['File']:
 path={'UserApp':'','GlassSource':'source/','GlassUI':'source/ui/'}[x[1]]+x[2].split('|')[-1]
 if path=='source/SelfCheck.cs':path='source/tests/SelfCheck.cs'
 assert files[x[0]]==Path(path).read_bytes() and len(files[x[0]])==x[3]
print('PASS independent libarchive extracted and compared',len(files),'files')
print('SHA256',sha(b).hex())
import re,ntpath
assert dict(r['UIText'])['NewFolder']=='NEWFLDR|新建文件夹'
assert next(x for x in r['Directory'] if x[0]=='INSTALLDIR')[2].split('|')[-1]=='CodexGlass'
events=[x for x in r['ControlEvent'] if x[0]=='Location']
for ctrlname,evt in [('NewFolder','DirectoryListNew'),('Up','DirectoryListUp')]:
 assert ctrl['Location',ctrlname][2]=='PushButton'
 assert any(x[1:4]==[ctrlname,evt,'0'] for x in events)
dlg=dialogs['Location']
names=set(k for d,k in ctrl if d=='Location' and ctrl[d,k][10]);seen=set()
current=dlg[7]
while current not in seen:
 seen.add(current);current=ctrl['Location',current][10]
assert seen==names and current==dlg[7]
rects=[]
for (d,k),row in ctrl.items():
 if d!='Location':continue
 x,y,wid,h=row[3:7]
 if k=='Drives':h=18
 assert x>=0 and y>=0 and x+wid<=dlg[3] and y+h<=dlg[4]
 for name,a,b,c1,d1 in rects:
  assert x+wid<=a or y+h<=b or x>=c1 or y>=d1,(k,name)
 rects.append((k,x,y,x+wid,y+h))
print('PASS new folder creation and Up bindings, localized caption, tab order and control bounds')
install=sorted([e for e in events if e[1]=='Install'],key=lambda e:e[-1])
assert install[0][2:4]==['SetTargetPath','CGBASE'] and install[-2][2:4]==['SetTargetPath','INSTALLDIR'] and install[-1][2:4]==['EndDialog','Return']
def resolve(path):
 def match(m):
  candidate=path;target=m[2]
  if m[1]:candidate=candidate.casefold();target=target.casefold()
  return str(candidate.endswith(target))
 def evaluate(expr):
  expr=re.sub(r'CGBASE (~?)>> "([^"]+)"',match,expr)
  expr=expr.replace('NOT','not').replace('AND','and').replace('OR','or')
  assert re.fullmatch(r'(?:True|False|not|and|or|[() ])+',expr),expr
  return eval(expr,{'__builtins__':{}})
 options=[x[3] for x in install if x[2]=='[INSTALLDIR]' and evaluate(x[4])]
 assert len(options)==1
 return ntpath.normpath(options[0].replace('[CGBASE]',path))
for path,expected in [('D:\\','D:\\CodexGlass'),('D:\\Apps','D:\\Apps\\CodexGlass'),('D:\\Apps\\','D:\\Apps\\CodexGlass'),('E:\\工具 集\\新建文件夹','E:\\工具 集\\新建文件夹\\CodexGlass'),('C:\\Programs\\CodexGlass','C:\\Programs\\CodexGlass'),('D:\\CodexGlass\\','D:\\CodexGlass'),('E:\\CODEXGLASS','E:\\CODEXGLASS'),('E:\\myCodexGlass','E:\\myCodexGlass\\CodexGlass'),('F:\\CodexGlass\\Tools','F:\\CodexGlass\\Tools\\CodexGlass'),('D:\\Codex Glass','D:\\Codex Glass\\CodexGlass')]:
 result=resolve(path);assert result==expected,(result,expected)
 print('PASS simulated',path,'=>',result)
assert all(not row[2].lower().endswith(('.cmd','.bat','.vbs','.ps1')) for row in r['File'])
assert next(row[2] for row in r['File'] if row[0]=='Launch').endswith('|CodexGlass.exe')
pe=files['Launch'];offset=u(pe,0x3c)
assert pe[:2]==b'MZ' and pe[offset:offset+4]==b'PE\0\0'
assert w(pe,offset+4)==0x8664 and w(pe,offset+24+68)==2
for name in ['cmd.exe','powershell.exe','Launch.cmd']:assert name.encode('utf-16le') not in pe
for name in ['--version','--self-test','App017','FirstRun.log','首次启动']:assert name.encode('utf-16le') in pe
assert b'CreateProcessW\0' in pe and b'MsgWaitForMultipleObjects\0' in pe
print("PASS GUI launcher MSI shortcut, no batch scripts or shell commands")
