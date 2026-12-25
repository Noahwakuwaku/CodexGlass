#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <assert.h>
#include "main.c"
static int installed,flagged,phase[3],calls,fail;
static const char* version="10.0.101\r\n";
static int eq(S a,S b){while(*a&&*a==*b){a++;b++;}return *a==*b;}
static int contains(S hay,S needle){
 while(*hay){U i=0;while(needle[i]&&needle[i]==hay[i])i++;if(!needle[i])return 1;hay++;}
 return 0;
}
U GetFileAttributesW(S s){
 if(contains(s,L"dotnet.exe"))return fail==1?0xffffffff:0;
 if(eq(s,READY))return flagged?0:0xffffffff;
 return installed?0:0xffffffff;
}
U GetModuleFileNameW(H a,W*b,U z){join(b,L"D:\\工具 & Apps\\CodexGlass\\",L"CodexGlass.exe");return len(b);}
U GetTempPathW(U n,W*b){join(b,L"D:\\Temp Folder\\",L"");return len(b);}
int SHGetFolderPathW(H h,int t,H j,U m,W*out){join(out,L"C:\\Program Files",L"");return 0;}
H CreateFileW(S p,U a,U b,Attr*c,U d,U e,H f){
 if(eq(p,READY)){assert(installed);flagged=1;}
 if(contains(p,L"FirstRun.log"))return fail==2?BAD:(H)1;
 return (H)2;
}
int ReadFile(H h,H data,U cap,U*n,H p){*n=strlen(version);memcpy(data,version,*n);return 1;}
int WriteFile(H h,const void*data,U cap,U*n,H p){*n=cap;return 1;}
U GetLastError(void){return fail==6?183:0;}
int CreateProcessW(S path,W*command,H a,H b,int inherit,U flags,H env,S dir,Startup*s,Proc*p){
 ++calls;
 assert(!contains(path,L"cmd.exe"));
 if(eq(path,dotnet)){
  assert(flags==0x08000000u&&inherit==1&&s->flags==0x100);
  assert(s->out==(H)1&&s->err==(H)1&&s->in==(H)2);
  assert(eq(dir,L"D:\\工具 & Apps\\CodexGlass\\"));
  if(calls==1){assert(contains(command,L"--version"));}
  else if(calls==2){
   assert(contains(command,L"publish source\\Glass.csproj"));
   assert(contains(command,L"-p:GlassMajor=10 "));
   assert(contains(command,L"\"-p:BaseOutputPath=D:\\Temp Folder\\CodexGlass-Build-016\\bin/\""));
   installed=1;
  } else {assert(calls==3);assert(contains(command,L"CodexGlass.dll --self-test"));}
  phase[stage]++;
 }else{
  assert(installed&&flagged&&!flags&&!inherit&&s->flags==0);
  assert(eq(path,L"D:\\工具 & Apps\\CodexGlass\\App016\\CodexGlass.exe"));
  return fail!=5;
 }
 return 1;
}
int GetExitCodeProcess(H h,U*code){*code=(fail==3&&calls==2)||(fail==4&&calls==3);return 1;}
U MsgWaitForMultipleObjects(U n,H*h,int all,U t,U mask){return 0;}
int main(int argc,char**argv){
 fail=atoi(argv[1]);int expected=fail;
 if(fail==7){installed=flagged=1;expected=0;}
 if(fail==8){version="6.0.123\r\n";expected=1;}
 if(fail==9){version="welcome\r\n10.0.101\r\n";expected=0;}
 assert(getMajor("7.0.400",7)==7);assert(getMajor("9.0.200",7)==9);
 assert(getMajor("6.0.0",5)==0);assert(getMajor("",0)==0);
 int result=launch();assert(result==expected);
 if(fail==0||fail==9)assert(calls==4&&phase[0]==1&&phase[1]==1&&phase[2]==1);
 if(fail==7)assert(calls==1&&phase[0]==0);
 if(fail==1||fail==2||fail==6)assert(!calls);
 if(fail==3||fail==4)assert(!flagged&&calls==fail-1);
 printf("PASS mock case %d, processes %d, status %d\n",fail,calls,result);
}
