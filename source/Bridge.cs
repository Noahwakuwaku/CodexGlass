using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Net;
using System.Net.Sockets;
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.Win32;

record Session(int Pid,long Started,int Port,string Exe,string? Active,string? TargetId=null);
sealed class Bridge : IThemeClient {
    readonly Profile profile;
    static readonly JsonSerializerOptions Json=new(JsonSerializerDefaults.Web);
    Session? session;
    public Bridge(Profile profile){this.profile=profile;session=profile.Read<Session>("session.json");}
    public string? TargetId=>session?.TargetId;
    public string? Active=>Alive?session?.Active:null;
    internal static string Official(){
        using var db=Registry.CurrentUser.OpenSubKey(@"Software\Classes\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppModel\Repository\Packages");
        if(db==null)throw new Exception("未找到 Microsoft Store 应用注册信息。");
        foreach(var name in db.GetSubKeyNames().Where(n=>Regex.IsMatch(n,@"^OpenAI\.Codex_[0-9.]+_x64__2p2nqsd0c76g0$")).OrderByDescending(n=>Version.Parse(n.Split('_')[1]))){
            var path=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"WindowsApps",name,"app","ChatGPT.exe");
            if(File.Exists(path))return path;
        }
        throw new Exception("未找到已支持的官方 Windows x64 统一客户端，未尝试连接其他应用。");
    }
    [DllImport("iphlpapi.dll")]
    static extern uint GetExtendedTcpTable(IntPtr table,ref int size,bool order,int family,int kind,uint reserved);
    static bool Owns(int port,int pid){
        int len=0;GetExtendedTcpTable(IntPtr.Zero,ref len,false,2,3,0);
        if(len<4||len>16000000)return false;
        var ptr=Marshal.AllocHGlobal(len);
        try{
            if(GetExtendedTcpTable(ptr,ref len,false,2,3,0)!=0)return false;
            var count=Marshal.ReadInt32(ptr);bool ok=false;
            for(int i=0;i<count;i++){
                var row=IntPtr.Add(ptr,4+24*i);
                if((ushort)IPAddress.NetworkToHostOrder(Marshal.ReadInt16(row,8))!=port)continue;
                if(Marshal.ReadInt32(row,4)!=0x0100007f || Marshal.ReadInt32(row,20)!=pid)return false;
                ok=true;
            }
            return ok;
        }finally{Marshal.FreeHGlobal(ptr);}
    }
    public bool Alive{
        get{
            try{
                if(session is not Session s)return false;
                using var p=Process.GetProcessById(s.Pid);
                return p.StartTime.ToFileTimeUtc()==s.Started && string.Equals(p.MainModule?.FileName,s.Exe,StringComparison.OrdinalIgnoreCase) &&
                    string.Equals(Official(),s.Exe,StringComparison.OrdinalIgnoreCase) && Owns(s.Port,s.Pid);
            }catch{return false;}
        }
    }
    void Save()=>profile.Write("session.json",session);
    public void Activate(){
        if(!Alive)return;
        using var process=Process.GetProcessById(session!.Pid);
        if(process.StartTime.ToFileTimeUtc()==session.Started)WindowBrand.BringForward(process.MainWindowHandle);
    }
    public async Task Open(){
        string exe=Official();
        if(Process.GetProcessesByName("ChatGPT").Any(p=>{try{return string.Equals(p.MainModule?.FileName,exe,StringComparison.OrdinalIgnoreCase);}catch{return true;}}))
            throw new Exception("官方客户端仍在运行。请先保存工作，手动完全退出 ChatGPT（含托盘），再在这里重试。未关闭任何窗口。");
        int port;var listener=new TcpListener(IPAddress.Loopback,0);
        listener.Start();try{port=((IPEndPoint)listener.LocalEndpoint).Port;}finally{listener.Stop();}
        using var p=Process.Start(new ProcessStartInfo(exe){UseShellExecute=false,WorkingDirectory=Path.GetDirectoryName(exe)!,ArgumentList={"--remote-debugging-address=127.0.0.1","--remote-debugging-port="+port}})??throw new Exception("无法启动官方客户端。");
        session=new(p.Id,p.StartTime.ToFileTimeUtc(),port,exe,null);
        for(int i=0;i<60;i++){
            await Task.Delay(250);
            if(p.HasExited)break;
            if(Alive){Save();return;}
        }
        throw new Exception("无法验证官方进程和本机调试连接，主题未应用。请完全退出刚启动的客户端再正常打开。");
    }
    static readonly string Probe=Assets.Read("window.js");
    async Task<Tab> Target(bool quick=false,string? only=null){
        if(!Alive)throw new Exception("W08  主题会话已结束。请通过管理器重新启动客户端。");
        int port=session!.Port;
        using var http=new HttpClient(new HttpClientHandler{UseProxy=false,AllowAutoRedirect=false}){Timeout=TimeSpan.FromSeconds(3),MaxResponseContentBufferSize=1024*1024};
        using var limit=new CancellationTokenSource(TimeSpan.FromSeconds(quick?3:30));
        var scan=new WindowScan();
        string? last=null;
        try{
            while(!limit.IsCancellationRequested && Alive){
                var next=new WindowScan();
                Tab? chosen=null;
                string? selected=null;
                try{
                    var list=await http.GetStringAsync("http://127.0.0.1:"+port+"/json/list",limit.Token);
                    using var doc=JsonDocument.Parse(list);
                    if(doc.RootElement.ValueKind!=JsonValueKind.Array)throw new JsonException();
                    foreach(var obj in doc.RootElement.EnumerateArray()){
                        limit.Token.ThrowIfCancellationRequested();
                        static string Field(JsonElement e,string key)=>e.ValueKind==JsonValueKind.Object && e.TryGetProperty(key,out var v) && v.ValueKind==JsonValueKind.String?v.GetString()??"":"";
                        if(Field(obj,"type")!="page")continue;
                        next.Pages++;
                        if(!Field(obj,"url").StartsWith("app://-/",StringComparison.Ordinal))continue;
                        next.Trusted++;
                        string id=Field(obj,"id");
                        if(only!=null&&id!=only)continue;
                        if(!Regex.IsMatch(id,@"\A[a-fA-F0-9-]{12,64}\z")||!Alive){next.Failed++;continue;}
                        Tab? t=new Tab();
                        try{
                            t.BeginProbe(limit.Token);
                            await t.Connect(port,id);
                            string flag=(await t.Eval(Probe)).GetString()??"";
                            next.Mark(flag);
                            if(flag=="focused" || (flag=="visible" && chosen==null)){
                                t.HoldForSelection();
                                chosen?.Dispose(); chosen=t;selected=id;t=null;
                            }
                        }catch(Exception) when(!limit.IsCancellationRequested){next.Failed++;}
                        finally{t?.Dispose();}
                    }
                    scan=next;
                    if(chosen!=null && scan.Ready && (scan.Focused==1 || selected==last) && Alive){
                        chosen.ResumeProbe();
                        string? final=(await chosen.Eval(Probe)).GetString();
                        if((final=="focused" || (final=="visible" && scan.Visible==1)) && Alive){
                            limit.Token.ThrowIfCancellationRequested();
                            chosen.EndProbe();
                            var result=chosen;chosen=null;return result;
                        }
                    }
                    last=scan.Ready?selected:null;
                }catch(Exception) when(!limit.IsCancellationRequested){
                    next.Failed++;scan=next;last=null;
                }finally{chosen?.Dispose();}
                await Task.Delay(500,limit.Token);
            }
        }catch(Exception) when(limit.IsCancellationRequested){}
        if(!Alive)throw new Exception("W08  原主题会话已断开，请重新启动主题会话。");
        throw new Exception(scan.Report());
    }
    // Never launch a client or create a wallpaper from a slider update.
    public async Task<bool> Synced(Plan p,bool adjust){
        if(Active!=p.Id)return false;
        using var t=await Target(true,TargetId);
        var json=JsonSerializer.Serialize(new {id=p.Id,look=p.Look,adjust},Json);
        var result=await t.Eval("((p)=>{const g=window.__codexGlassLocalV1;if(!location.href.startsWith('app://-/')||g?.revision!==9||g.id!==p.id||!g.live())return false;if(p.adjust)g.adjust(p.look);return g.matches(p.look)})("+json+")");
        return result.ValueKind==JsonValueKind.True && Alive;
    }
    public async Task<JsonElement> Stats(){
        using var t=await Target();
        var data=await t.Eval("(()=>{const v=window.__codexGlassLocalV1?.element?.querySelector('video');if(!v)return false;const q=v.getVideoPlaybackQuality();return {width:v.videoWidth,height:v.videoHeight,total:q.totalVideoFrames,dropped:q.droppedVideoFrames,paused:v.paused}})()");
        if(data.ValueKind!=JsonValueKind.Object)throw new Exception("当前主窗口未检测到视频主题。");
        return data.Clone();
    }
    public async Task SetPaused(bool paused){
        using var t=await Target(true,TargetId);
        var ok=await t.Eval("window.__codexGlassLocalV1?.setPaused("+ (paused?"true":"false") +")");
        if(ok.ValueKind!=(paused?JsonValueKind.True:JsonValueKind.False))throw new Exception("请重新应用视频主题。");
    }
    public async Task Restore(){
        using var t=await Target(true,TargetId);
        var ok=await t.Eval("window.__codexGlassLocalV1?.remove()===true");
        if(ok.ValueKind!=JsonValueKind.True)throw new Exception("当前窗口没有检测到主题。完全退出并正常打开 ChatGPT 可恢复所有窗口。");
        session=session! with{Active=null,TargetId=null};Save();
    }
    public async Task<string> Apply(Plan p,Piece? piece,string? only=null){
        using var t=await Target(only!=null,only);
        string data=JsonSerializer.Serialize(new {id=p.Id,look=p.Look,video=piece?.Kind=="video"},Json);
        var script="(async (pick)=>{if(!location.href.startsWith('app://-/'))throw Error();"+Assets.Read("art.js")+"\n"+Assets.Read("glass.js")+"\nreturn await installGlass("+data+",pick);})";
        JsonElement res;
        if(piece==null)res=await t.Eval(script+"(null)");
        else{
            if(!File.Exists(piece.File)||File.GetAttributes(piece.File).HasFlag(FileAttributes.ReparsePoint))throw new Exception("素材已被移动或不再可用。");
            var input=await t.Send("Runtime.evaluate",new{expression="(()=>{const e=document.createElement('input');e.type='file';return e})()"});
            var oid=input.GetProperty("result").GetProperty("objectId").GetString();
            await t.Send("DOM.setFileInputFiles",new{objectId=oid,files=new[]{piece.File}});
            var response=await t.Send("Runtime.callFunctionOn",new{objectId=oid,functionDeclaration="function(){return "+script+"(this)}",awaitPromise=true,returnByValue=true});
            res=Tab.Value(response);
        }
        var result=res.GetString()??"";
        if(result!="ok")throw new Exception("客户端未确认壁纸显示。请确认当前页面或更换可解码的素材。");
        session=session! with{Active=p.Id,TargetId=t.Id};Save();return result;
    }
    public async Task Watch(string id,Func<Task> loaded,CancellationToken stop){
        if(!Alive || TargetId!=id || !Regex.IsMatch(id,@"\A[a-fA-F0-9-]{12,64}\z"))return;
        using var t=new Tab();
        t.BeginProbe(stop);
        await t.Connect(session!.Port,id);
        await t.Send("Page.enable",new{});
        while(await t.Loaded(stop)){
            await Task.Delay(300,stop);
            if(!Alive || TargetId!=id)return;
            await loaded();
        }
    }
}
sealed class Tab:IDisposable {
    readonly ClientWebSocket ws=new();
    public string Id {get;private set;}="";
    CancellationTokenSource timer=new(TimeSpan.FromSeconds(22));int seq;
    public void BeginProbe(CancellationToken limit){
        timer.Dispose();
        timer=CancellationTokenSource.CreateLinkedTokenSource(limit);
        timer.CancelAfter(TimeSpan.FromSeconds(3));
    }
    public void HoldForSelection()=>timer.CancelAfter(Timeout.Infinite);
    public void ResumeProbe()=>timer.CancelAfter(TimeSpan.FromSeconds(3));
    public void EndProbe(){
        timer.Token.ThrowIfCancellationRequested();
        timer.Dispose();
        timer=new CancellationTokenSource(TimeSpan.FromSeconds(22));
    }
    public Task Connect(int port,string id){
        Id=id;
        ws.Options.Proxy=null;
        ws.Options.KeepAliveInterval=Timeout.InfiniteTimeSpan;
        return ws.ConnectAsync(new Uri("ws://127.0.0.1:"+port+"/devtools/page/"+id),timer.Token);
    }
    // Only a top-level page load matters. Ignore frame traffic, including large messages.
    readonly byte[] eventBytes=new byte[2048];
    public async Task<bool> Loaded(CancellationToken stop){
        for(;;){
            int size=0;
            bool large=false;
            WebSocketReceiveResult frame;
            do{
                frame=await ws.ReceiveAsync(new ArraySegment<byte>(eventBytes,size,eventBytes.Length-size),stop);
                if(frame.MessageType==WebSocketMessageType.Close)return false;
                size+=frame.Count;
                if(size==eventBytes.Length){size=0;large=true;}
            }while(!frame.EndOfMessage);
            if(large)continue;
            using var doc=JsonDocument.Parse(eventBytes.AsMemory(0,size));
            if(doc.RootElement.TryGetProperty("method",out var name)&&name.ValueEquals("Page.loadEventFired"))return true;
        }
    }
    public static JsonElement Value(JsonElement r){
        if(r.TryGetProperty("exceptionDetails",out _)||!r.GetProperty("result").TryGetProperty("value",out var val))throw new Exception("客户端未能加载样式或媒体。请检查素材格式与客户端版本。");
        return val;
    }
    public async Task<JsonElement> Eval(string expression)=>Value(await Send("Runtime.evaluate",new{expression,awaitPromise=true,returnByValue=true}));
    public async Task<JsonElement> Send(string method,object args){
        var request=JsonSerializer.SerializeToUtf8Bytes(new{id=++seq,method,@params=args});
        await ws.SendAsync(new ArraySegment<byte>(request),WebSocketMessageType.Text,true,timer.Token);
        var buf=new byte[16384];
        for(;;){
            using var ms=new MemoryStream();
            WebSocketReceiveResult frame;
            do{
                frame=await ws.ReceiveAsync(new ArraySegment<byte>(buf),timer.Token);
                if(frame.MessageType==WebSocketMessageType.Close||ms.Length+frame.Count>1048576)throw new Exception("官方窗口的连接已中断。");
                ms.Write(buf,0,frame.Count);
            }while(!frame.EndOfMessage);
            using var msg=JsonDocument.Parse(ms.ToArray());
            var root=msg.RootElement;
            if(!root.TryGetProperty("id",out var n)||n.GetInt32()!=seq)continue;
            if(root.TryGetProperty("error",out _))throw new Exception("此客户端不支持所需的本地主题操作。");
            return root.GetProperty("result").Clone();
        }
    }
    public void Dispose(){ws.Dispose();timer.Dispose();}
}
