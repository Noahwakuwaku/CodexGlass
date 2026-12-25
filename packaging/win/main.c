// Codex Glass Windows GUI launcher. Uses Unicode paths and never invokes a command shell.
typedef unsigned int U;
typedef unsigned short W;
typedef const W* S;
typedef void* H;
typedef unsigned long long Q;
typedef long long I;
typedef struct {int l,t,r,b;} Rect;
typedef struct {U n;H desc;int inherit;} Attr;
typedef struct {U cb;W *reserved,*desktop,*title;U x,y,w,h,xchars,ychars,fill,flags;W show,c;H more,in,out,err;} Startup;
typedef struct {H process,thread;U pid,tid;} Proc;
typedef struct {H window;U msg;Q wp;I lp;U time;int x,y;U privateField;} Msg;
typedef struct {H dc;int erase;Rect box;int restore,update;unsigned char reserved[32];} Paint;
typedef I (*Callback)(H,U,Q,I);
typedef struct {U style;Callback proc;int extra1,extra2;H module,icon,cursor,brush;S menu,name;} Class;
_Static_assert(sizeof(Startup)==104 && sizeof(Class)==72 && sizeof(Msg)==48 && sizeof(Paint)==72 && sizeof(Attr)==24,"Win64 ABI");
#define K(R,n,a) extern R n a
#define USER K
#define GDI K
#define SHELL K
K(void,ExitProcess,(U));
K(U,GetModuleFileNameW,(H,W*,U));
K(H,GetModuleHandleW,(S));
K(U,GetFileAttributesW,(S));
K(U,GetLastError,(void));
K(U,GetEnvironmentVariableW,(S,W*,U));
K(int,SetEnvironmentVariableW,(S,S));
K(U,GetTempPathW,(U,W*));
K(H,CreateFileW,(S,U,U,Attr*,U,U,H));
K(int,CreateDirectoryW,(S,H));
K(int,ReadFile,(H,H,U,U*,H));
K(int,WriteFile,(H,const void*,U,U*,H));
K(U,SetFilePointer,(H,int,int*,U));
K(int,CloseHandle,(H));
K(int,CreateProcessW,(S,W*,H,H,int,U,H,S,Startup*,Proc*));
K(int,GetExitCodeProcess,(H,U*));
K(H,CreateMutexW,(H,int,S));
K(int,SetCurrentDirectoryW,(S));
USER(int,MessageBoxW,(H,S,S,U));
USER(U,MsgWaitForMultipleObjects,(U,H*,int,U,U));
USER(int,PeekMessageW,(Msg*,H,U,U,U));
USER(int,TranslateMessage,(Msg*));
USER(I,DispatchMessageW,(Msg*));
USER(I,DefWindowProcW,(H,U,Q,I));
USER(int,SetProcessDPIAware,(void));
USER(int,GetSystemMetrics,(int));
USER(U,GetDpiForSystem,(void));
USER(H,LoadIconW,(H,S));
USER(H,LoadCursorW,(H,S));
USER(W,RegisterClassW,(const Class*));
USER(H,CreateWindowExW,(U,S,S,U,int,int,int,int,H,H,H,H));
USER(int,ShowWindow,(H,int));
USER(int,UpdateWindow,(H));
USER(int,DestroyWindow,(H));
USER(int,InvalidateRect,(H,const Rect*,int));
USER(H,BeginPaint,(H,Paint*));
USER(int,EndPaint,(H,const Paint*));
USER(int,FillRect,(H,const Rect*,H));
USER(int,DrawIconEx,(H,int,int,H,int,int,U,H,U));
USER(int,DrawTextW,(H,S,int,Rect*,U));
GDI(H,CreateSolidBrush,(U));
GDI(H,CreateFontW,(int,int,int,int,int,U,U,U,U,U,U,U,U,S));
GDI(H,SelectObject,(H,H));
GDI(U,SetTextColor,(H,U));
GDI(int,SetBkMode,(H,int));
GDI(int,DeleteObject,(H));
SHELL(H,ShellExecuteW,(H,S,S,S,S,int));
SHELL(int,SHGetFolderPathW,(H,int,H,U,W*));
#define CAP 4096
#define BAD ((H)(I)-1)
#define NO_CONSOLE 0x08000000u
#define APP L"App017\\"
#define EXE APP L"CodexGlass.exe"
#define LOG APP L"FirstRun.log"
#define READY APP L"ready.txt"
#define NAME L"Codex Glass"
static W root[CAP],app[CAP],exe[CAP],dotnet[CAP],cmd[CAP],logs[CAP],tmp[CAP],work[CAP],args[CAP],folder[CAP];
static H progress,icon,logfile,input;
static int dpi=96,stage,closed;
static U len(S s){U i=0;while(s[i])i++;return i;}
static int add(W* dst,S s){
 U i=len(dst);if(i+len(s)>=CAP)return 0;
 while(*s)dst[i++]=*s++;
 dst[i]=0;return 1;
}
static int join(W* dst,S a,S b){dst[0]=0;return add(dst,a)&&add(dst,b);}
static int exists(S s){U a=GetFileAttributesW(s);return a!=0xffffffff && !(a&16);}
static int ready(void){
 return exists(READY)&&exists(EXE)&&exists(APP L"CodexGlass.dll")&&exists(APP L"Glass.ico")&&
  exists(APP L"CodexGlass.deps.json")&&exists(APP L"CodexGlass.runtimeconfig.json");
}
static int px(int n){return (n*dpi+48)/96;}
static void rect(H dc,int x,int y,int w,int h,U color){
 Rect r={px(x),px(y),px(x+w),px(y+h)};
 H b=CreateSolidBrush(color);FillRect(dc,&r,b);DeleteObject(b);
}
static void line(H dc,int y,int height,U color,S s,int bold){
 Rect r={px(86),px(y),px(416),px(y+height+10)};
 H f=CreateFontW(-px(height),0,0,0,bold?600:400,0,0,0,1,0,0,5,0,L"Microsoft YaHei UI");
 H prev=SelectObject(dc,f);SetTextColor(dc,color);DrawTextW(dc,s,-1,&r,0x824);SelectObject(dc,prev);DeleteObject(f);
}
static I events(H hwnd,U m,Q w,I l){
 if(m==0x84)return 2; // Drag anywhere.
 if(m==0x10){closed=1;ShowWindow(hwnd,0);return 0;}
 if(m==0x0f){
  Paint p;H dc=BeginPaint(hwnd,&p);SetBkMode(dc,1);
  rect(dc,0,0,438,132,0x211916);
  DrawIconEx(dc,px(25),px(30),icon,px(43),px(43),0,0,3);
  line(dc,18,22,0xfff9f6,NAME,1);
  line(dc,55,14,0xe0d3cb,stage==0?L"首次启动 · 正在检查 .NET SDK":stage==1?L"首次启动 · 正在编译应用":L"即将完成 · 正在运行自检",0);
  for(int i=0;i<3;i++)rect(dc,28+129*i,102,124,4,i<=stage?0xffb4b2:0x433833);
  EndPaint(hwnd,&p);return 0;
 }
 return DefWindowProcW(hwnd,m,w,l);
}
static void show(int n){
 stage=n;
 if(!n){
  H self=GetModuleHandleW(0);
  dpi=(int)GetDpiForSystem();if(dpi<96)dpi=96;
  icon=LoadIconW(self,(S)1);
  Class c={0,events,0,0,self,icon,LoadCursorW(0,(S)32512),0,0,L"CodexGlassFirstRun017"};
  RegisterClassW(&c);
  int w=px(438),h=px(132);
  progress=CreateWindowExW(0x40000,c.name,NAME,0x80000000u,(GetSystemMetrics(0)-w)/2,(GetSystemMetrics(1)-h)/2,w,h,0,0,self,0);
  if(progress)ShowWindow(progress,5);
 }
 if(progress){InvalidateRect(progress,0,0);UpdateWindow(progress);}
}
static int run(S tool,S arg,int build){
 Startup s={0};Proc p={0};s.cb=sizeof(s);
 if(!join(cmd,L"\"",tool)||!add(cmd,L"\" ")||!add(cmd,arg))return 0;
 if(build){s.flags=0x100;s.in=input;s.out=s.err=logfile;}
 if(!CreateProcessW(tool,cmd,0,0,build,build?NO_CONSOLE:0,0,build?root:app,&s,&p))return 0;
 CloseHandle(p.thread);
 int ok=1;
 if(build){
  U wait,exitCode=1;
  while((wait=MsgWaitForMultipleObjects(1,&p.process,0,0xffffffff,0x04ff))==1){
   Msg msg;
   while(PeekMessageW(&msg,0,0,0,1)){TranslateMessage(&msg);DispatchMessageW(&msg);}
  }
  ok=wait==0 && GetExitCodeProcess(p.process,&exitCode) && exitCode==0;
 }
 CloseHandle(p.process);return ok;
}
static int sdk(void){
 if(SHGetFolderPathW(0,0x26,0,0,folder)==0&&join(dotnet,folder,L"\\dotnet\\dotnet.exe")&&exists(dotnet))return 1;
 U n=GetEnvironmentVariableW(L"DOTNET_ROOT_X64",folder,CAP);
 if(!n)n=GetEnvironmentVariableW(L"DOTNET_ROOT",folder,CAP);
 return n>2 && n<CAP && folder[1]==':' && folder[2]=='\\' && join(dotnet,folder,L"\\dotnet.exe")&&exists(dotnet);
}
static int getMajor(const char *data,U n){
 for(U i=0;i<n;i++){
  if(i && data[i-1]!='\n')continue;
  if(i+3<=n && (unsigned char)data[i]==239 && (unsigned char)data[i+1]==187 && (unsigned char)data[i+2]==191)i+=3;
  int v=0;
  while(i<n && data[i]>='0'&&data[i]<='9'&&v<100)v=v*10+data[i++]-'0';
  if(i<n && data[i]=='.' && v>=7 && v<100)return v;
 }
 return 0;
}
static int prepare(void){
 if(!sdk())return 1;
 if(!CreateDirectoryW(L"App017",0)&&GetLastError()!=183)return 2;
 Attr a={sizeof(a),0,1};
 input=CreateFileW(L"NUL",0x80000000u,3,&a,3,0x80,0);
 logfile=CreateFileW(logs,0xc0000000u,1,&a,2,0x80,0);
 if(logfile==BAD||input==BAD)return 2;
 SetEnvironmentVariableW(L"DOTNET_CLI_TELEMETRY_OPTOUT",L"1");
 SetEnvironmentVariableW(L"DOTNET_NOLOGO",L"1");
 SetEnvironmentVariableW(L"DOTNET_CLI_WORKLOAD_UPDATE_NOTIFY_DISABLE",L"1");
 SetEnvironmentVariableW(L"DOTNET_CLI_UI_LANGUAGE",L"en-US");
 if(!run(dotnet,L"--version",1))return 1;
 static char data[8192];U n=0;
 SetFilePointer(logfile,0,0,0);
 if(!ReadFile(logfile,data,sizeof(data),&n,0))return 2;
 SetFilePointer(logfile,0,0,2);
 int major=getMajor(data,n);if(!major)return 1;
 W digits[3]={0};if(major>=10){digits[0]='0'+major/10;digits[1]='0'+major%10;}else digits[0]='0'+major;
 n=GetTempPathW(CAP,tmp);
 if(!n||n>=CAP||!join(work,tmp,L"CodexGlass-Build-017\\"))return 2;
 show(1);
 if(!join(args,L"publish source\\Glass.csproj -c Release -o App017 --configfile source\\NuGet.Config -p:GlassMajor=",digits)||
   !add(args,L" -p:UseSharedCompilation=false -p:DebugType=None \"-p:BaseIntermediateOutputPath=")||
   !add(args,work)||!add(args,L"obj/\" \"-p:BaseOutputPath=")||!add(args,work)||!add(args,L"bin/\""))return 2;
 if(!run(dotnet,args,1)||!exists(EXE)||!exists(APP L"Glass.ico"))return 3;
 show(2);
 if(!run(dotnet,APP L"CodexGlass.dll --self-test",1))return 4;
 H flag=CreateFileW(READY,0x40000000u,0,0,2,0x80,0);
 if(flag==BAD)return 2;
 WriteFile(flag,"0.1.7",5,&n,0);CloseHandle(flag);
 return ready()?0:3;
}
static int launch(void){
 SetProcessDPIAware();
 U n=GetModuleFileNameW(0,root,CAP);
 if(!n||n>=CAP)return 5;
 while(n&&root[n-1]!='\\')n--;
 root[n]=0;
 if(!n||!SetCurrentDirectoryW(root)||!join(app,root,L"App017")||!join(exe,root,EXE)||!join(logs,root,LOG))return 5;
 if(!ready()){
  H mutex=CreateMutexW(0,0,L"Local\\CodexGlassFirstRun017");
  if(!mutex)return 5;
  if(GetLastError()==183){CloseHandle(mutex);return 6;}
  show(0);
  int error=prepare();
  if(logfile && logfile!=BAD)CloseHandle(logfile);
  if(input && input!=BAD)CloseHandle(input);
  if(progress)DestroyWindow(progress);
  CloseHandle(mutex);
  if(error||closed)return error;
 }
 return run(exe,L"",0)?0:5;
}
void entry(void){
 int e=launch();
 if(e==1){
  if(MessageBoxW(0,L"首次启动需要 Windows x64 版 .NET SDK 7 或更高版本。安装后请重新打开 Codex Glass。\n\n打开微软官方下载页？",NAME,0x34)==6)
    ShellExecuteW(0,L"open",L"https://dotnet.microsoft.com/download",0,0,1);
 }else if(e==3||e==4){
  if(MessageBoxW(0,e==3?L"应用编译失败。请检查 .NET SDK 和安装目录的写入权限。\n\n打开首次启动日志？":L"应用未通过离线自检，本次未启动。\n\n打开首次启动日志？",NAME,0x34)==6)
   ShellExecuteW(0,L"open",logs,0,0,1);
 }else if(e==2)MessageBoxW(0,L"无法写入应用或临时文件。请检查目录权限和剩余空间。",NAME,0x30);
 else if(e==5)MessageBoxW(0,L"启动失败。请通过安装包修复 Codex Glass。",NAME,0x30);
 else if(e==6)MessageBoxW(0,L"正在完成首次启动，请稍候。",NAME,0x40);
 ExitProcess(e);
}
