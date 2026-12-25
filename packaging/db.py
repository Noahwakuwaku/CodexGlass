from pathlib import Path
from struct import pack,unpack,unpack_from
import math,uuid
P=lambda n:pack('<I',n)
def u(b,i=0):return unpack_from('<I',b,i)[0]
def w(b,i=0):return unpack_from('<H',b,i)[0]
def ints(b):return unpack('<%dI'%(len(b)//4),b)
F=0xffffffff;E=F-1;A=F-2
abc='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz._'
def dec(n):
 s=''
 for c in n:
  x=ord(c)-0x3800
  if 0<=x<4096:s+=abc[x%64]+abc[x//64]
  elif 4096<=x<4160:s+=abc[x-4096]
  elif x==4160:s+='!'
  else:s+=c
 return s
def enc(s):
 pref='\u4840' if s.startswith('!') else ''
 if pref:s=s[1:]
 if s.startswith(chr(5)):return s
 return pref+''.join(chr(0x3800+abc.index(s[i])+64*(abc.index(s[i+1]) if i+1<len(s) else 64)) for i in range(0,len(s),2))
def read(b):
 sec=lambda i:b[4096*(i+1):4096*(i+2)]
 fat=ints(b''.join(sec(i) for i in ints(b[76:512])[:u(b,44)]))
 def chain(i,f=fat,fn=sec):
  out=[]
  while i<0xfffffff0:
   assert len(out)<len(f)
   out.append(fn(i));i=f[i]
  return b''.join(out)
 d=chain(u(b,48));mf=ints(chain(u(b,60)));mini=chain(u(d,116))
 files={}
 for i in range(128,len(d),128):
  if d[i+66]!=2:continue
  name=dec(d[i:i+w(d,i+64)-2].decode('utf-16le'));idx=u(d,i+116);size=u(d,i+120)
  files[name]=(chain(idx) if size>=4096 else chain(idx,mf,lambda x:mini[x*64:(x+1)*64]))[:size]
 return files
# The template contains only installer database tables, summary information and artwork.
# No executable, prior cabinet, signatures or previous installer are needed.
import json,base64
base=bytes.fromhex("d0cf11e0a1b11ae1000000000000000000000000000000003e000400feff0c00060000000000000002000000010000000100000000000000001000000200000001000000feffffff00000000")+bytes([255])*436+bytes(3584)
streams={k:base64.b64decode(v) for k,v in json.loads(Path("template/database.json").read_text()).items()}
streams['Binary.Scenery']=Path('template/scenery.bmp').read_bytes()
def readstrings(st):
 pool=st['!_StringPool'];data=st['!_StringData'];i=0
 strings=[None]
 for l in range(4,len(pool),4):
  n=w(pool,l);strings.append(data[i:i+n].decode('gbk'));i+=n
 assert i==len(data)
 return strings
strings=readstrings(streams)
def unpacktable(b,types):
 size=lambda t:2 if t&2048 or t%256==2 else 4
 m=sum(map(size,types));assert len(b)%m==0
 n=len(b)//m;out=[[] for _ in range(n)];k=0
 for t in types:
  z=size(t)
  for r in out:
   x=(w if z==2 else u)(b,k);k+=z
   r.append(None if x==0 else strings[x] if t&2048 and (t&4095)!=2304 else x-(1<<(8*z-1)) if not t&2048 else x)
 return out
schema={}
for table,num,col,t in unpacktable(streams['!_Columns'],[0xd40,0x502,0xd40,0x502]):
 schema.setdefault(table,{})[num]=(col,t)
types=lambda n:[t for c,t in sortedcols(n)]
sortedcols=lambda n:[schema[n][i] for i in sorted(schema[n])]
rows={n:unpacktable(streams.get('!'+n,b''),types(n)) for n in schema}
