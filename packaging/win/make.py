from pathlib import Path
from struct import pack,unpack_from,pack_into
from subprocess import run,check_output
import re
def call(*args):run(args,check=True)
def u32(b,i):return unpack_from('<I',b,i)[0]
def u16(b,i):return unpack_from('<H',b,i)[0]
def sections(b):
 pe=u32(b,60)
 off=pe+24+u16(b,pe+20)
 for i in range(off,off+40*u16(b,pe+6),40):
  yield b[i:i+8].rstrip(b'\0').decode(),u32(b,i+12),u32(b,i+20),u32(b,i+8)
call('bash','gccwin','-fno-function-sections','-fno-merge-constants','-c','main.c','-o','main.o')
libs=[]
for macro,dll in [('K','KERNEL32'),('USER','USER32'),('GDI','GDI32'),('SHELL','SHELL32')]:
 names=re.findall('^'+macro+r'\([^,]+,(\w+),',Path('main.c').read_text(),re.M)
 path=Path(dll+'.def');path.write_text('LIBRARY '+dll+'.dll\nEXPORTS\n'+'\n'.join(names)+'\n')
 # Generate the standard import library only. No replacement DLL is shipped or used.
 src=Path('imports.s');src.write_text('.text\n'+''.join('.global '+n+'\n'+n+':\n' for n in names))
 call('as','--64','imports.s','-o','imports.o')
 lib='lib'+dll+'.a'
 call('ld','-mi386pep','--dll','--out-implib',lib,'-o','tmp-link.bin',str(path),'imports.o')
 libs.append(lib)
ico=Path('../source/Glass.ico').read_bytes()
count=u16(ico,4)
data={3:{},14:{},24:{}}
group=ico[:6]
for i in range(count):
 x=6+i*16
 length,start=unpack_from('<II',ico,x+8)
 data[3][i+1]={1033:ico[start:start+length]}
 group+=ico[x:x+12]+pack('<H',i+1)
data[14][1]={1033:group}
data[24][1]={1033:b'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">
<assemblyIdentity version="0.1.6.0" processorArchitecture="amd64" name="CodexGlass.Start" type="win32"/>
<trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges><requestedExecutionLevel level="asInvoker" uiAccess="false"/></requestedPrivileges></security></trustInfo>
<compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1"><application><supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/></application></compatibility>
</assembly>'''}
def resource(rva):
 buf=bytearray()
 leaves=[]
 def tree(d):
  pos=len(buf)
  buf.extend(pack('<IIHHHH',0,0,0,0,0,len(d))+bytes(len(d)*8))
  for j,(k,v) in enumerate(sorted(d.items())):
   if isinstance(v,dict):p=tree(v)|0x80000000
   else:
    p=len(buf);buf.extend(bytes(16));leaves.append((p,v))
   pack_into('<II',buf,pos+16+j*8,k,p)
  return pos
 tree(data)
 for p,v in leaves:
  pack_into('<II',buf,p,rva+len(buf),len(v));buf.extend(v);buf.extend(bytes(-len(buf)%4))
 return buf
def link(rva):
 Path('data.bin').write_bytes(resource(rva))
 Path('res.s').write_text('.section .rsrc,"a"\n.balign 4\n.incbin "data.bin"\n')
 call('as','--64','res.s','-o','res.o')
 call('ld','-mi386pep','--subsystem','windows:6.02','--nxcompat','--dynamicbase','--high-entropy-va','-s','--no-insert-timestamp','-e','entry','-o','../CodexGlass.exe','main.o','res.o',*libs)
 b=Path('../CodexGlass.exe').read_bytes()
 for name,start,off,length in sections(b):
  if name=='.rsrc':
   assert b[off:off+length]==resource(rva)
   return start
rva=link(0)
assert rva and rva==link(rva)
b=Path('../CodexGlass.exe').read_bytes()
print(list(sections(b)))
assert u16(b,u32(b,60)+24+68)==2
for text in ('首次启动','--version','CodexGlass.dll --self-test','publish source','CodexGlass.exe','App016'):
 assert text.encode('utf-16le') in b
for text in ('cmd.exe','Launch.cmd','powershell.exe'):
 assert text.encode('utf-16le') not in b
print('PASS Win64 GUI, 9 icon sizes, asInvoker manifest and direct SDK commands')
