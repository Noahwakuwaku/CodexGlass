import re,subprocess
from pathlib import Path
s=Path('simulate.c').read_text()
with open('mock.c','w') as f:
 f.write('#include "simulate.c"\n')
 for ret,n,a in re.findall(r'^(?:K|GDI|USER|SHELL)\((\w+),(\w+),\((.*?)\)\);',Path('main.c').read_text(),re.M):
  if re.search(r'^'+ret+' '+n+r'\(',s,re.M):continue
  args=','.join(x+' var'+str(i) for i,x in enumerate(a.split(','))) if a!='void' else a
  val='96' if n=='GetDpiForSystem' else '1'
  body='abort();' if ret=='void' else 'return ('+ret+')'+val+';'
  f.write(ret+' '+n+'('+args+'){'+body+'}\n')
subprocess.run(['gcc','-std=c11','-O2','-fshort-wchar','mock.c','-o','sim'],check=True)
for i in range(10):subprocess.run(['./sim',str(i)],check=True)
