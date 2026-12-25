from db import *
import collections
H=lambda x:pack('<H',x)
cls=bytes.fromhex('84100c0000000000c000000000000046')
def cfb(st):
 header=bytearray(base[:4096]);data=[];fat=[];mf=[];mini=[]
 def put(b,arr=data,links=fat,bs=4096):
  if not b:return E
  first=len(arr);n=(len(b)+bs-1)//bs
  for j in range(n):arr.append(b[j*bs:j*bs+bs].ljust(bs,b'\0'));links.append(first+j+1)
  links[-1]=E;return first
 def ent(s,k,color,left,right,child,start,size):
  raw=(s+'\0').encode('utf-16le');assert len(raw)<=64
  return raw.ljust(64,b'\0')+H(len(raw))+bytes([k,color])+P(left)+P(right)+P(child)+(cls if k==5 else bytes(16))+bytes(20)+P(start)+pack('<Q',size)
 names=sorted(st,key=lambda s:(len(enc(s)),enc(s).upper()))
 nodes=[None]*(len(names)+1);depth=len(names).bit_length()-1
 def tree(a,b,d):
  if a>=b:return F
  m=(a+b)//2;s=names[m];v=st[s];ix=put(v) if len(v)>=4096 else put(v,mini,mf,64)
  nodes[m+1]=ent(enc(s),2,int(d==0 or d!=depth),tree(a,m,d+1),tree(m+1,b,d+1),F,ix,len(v))
  return m+1
 root=tree(0,len(names),0)
 nodes[0]=ent('Root Entry',5,1,F,F,root,put(b''.join(mini)),64*len(mini))
 mbase=put(b''.join(map(P,mf)).ljust(math.ceil(len(mf)/1024)*4096,b'\xff'))
 dbase=put(b''.join(nodes))
 assert len(fat)<1024
 idx=len(fat);fat.append(A);data.append(b''.join(map(P,fat)).ljust(4096,b'\xff'))
 header[40:52]=P(idx-dbase)+P(1)+P(dbase)
 header[60:68]=P(mbase)+P(dbase-mbase)
 header[76:80]=P(idx)
 out=bytes(header)+b''.join(data)
 assert read(out)==st
 return out
def tables(mods):
 st=dict(streams)
 refs=collections.Counter()
 index={s:i for i,s in enumerate(strings) if s}
 pool=list(strings)
 def sid(x):
  if x not in index:index[x]=len(pool);pool.append(x)
  return index[x]
 def isstring(t):return (t&2048) and (t&4095)!=2304
 def encode(n,data):
  ts=types(n)
  buf=[bytearray() for _ in ts]
  keys=set()
  for r in data:
   assert len(ts)==len(r)
   key=tuple(x for x,t in zip(r,ts) if t&8192)
   assert key not in keys,(n,key)
   keys.add(key)
   for col,(t,x) in enumerate(zip(ts,r)):
    z=2 if t&2048 or t%256==2 else 4
    if x is None:val=0
    elif isstring(t):
     assert x and (not t%256 or len(x)<=t%256),(n,col,t,x)
     val=sid(x)
    elif t&2048:val=x
    else:val=x+(1<<(8*z-1))
    buf[col]+=val.to_bytes(z,'little')
  keys=[i for i,t in enumerate(ts) if t&8192]
  widths=[2 if t&2048 or t%256==2 else 4 for t in ts]
  def piece(i,j):return buf[i][widths[i]*j:widths[i]*(j+1)]
  order=sorted(range(len(data)),key=lambda j:tuple(int.from_bytes(piece(i,j),'little') for i in keys))
  return b''.join(piece(i,j) for i in range(len(ts)) for j in order)
 for n in sorted(mods):st['!'+n]=encode(n,rows[n])
 def count(b,ts):
  ns=len(b)//sum(2 if t&2048 or t%256==2 else 4 for t in ts)
  i=0
  for t in ts:
   z=2 if t&2048 or t%256==2 else 4
   if isstring(t):refs.update(unpack('<%dH'%ns,b[i:i+2*ns]))
   i+=ns*z
  assert len(b)==i
 count(st['!_Tables'],[0xd40]);count(st['!_Columns'],[0xd40,0x502,0xd40,0x502])
 for n in schema:
  if '!'+n in st:count(st['!'+n],types(n))
 sp=bytearray(st['!_StringPool'][:4]);data=bytearray()
 for i,s in enumerate(pool[1:],1):
  a=s.encode('gbk') if refs[i] else b''
  sp+=H(len(a))+H(refs[i] | (0x8000 if not a.isascii() else 0));data+=a
 st['!_StringData']=bytes(data);st['!_StringPool']=bytes(sp)
 return st
def cab(files):
 content=b'';entries=b'';blks=[]
 for key,value in files:
  entries+=pack('<IIHHHH',len(value),len(content),0,((2026-1980)<<9)+(12<<5)+25,15<<11,32)+key.encode('ascii')+b'\0'
  content+=value
 for off in range(0,len(content),32768):
  chunk=content[off:off+32768];blks.append(pack('<IHH',0,len(chunk),len(chunk))+chunk)
 start=44+len(entries);blocks=b''.join(blks)
 return b'MSCF'+P(0)+P(start+len(blocks))+P(0)+P(44)+P(0)+bytes([3,1])+pack('<HHHHH',1,len(files),0,13,0)+pack('<IHH',start,len(blks),0)+entries+blocks
