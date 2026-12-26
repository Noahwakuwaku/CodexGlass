using System.Diagnostics;
using System.Security.Principal;

// One server per open workbench. A tray-only login never creates Kestrel or scans Steam.
internal sealed class ManagerPage : IDisposable {
    readonly System.Threading.Timer idle;
    public readonly TaskCompletionSource End=new(TaskCreationOptions.RunContinuationsAsynchronously);
    public Action? Show;
    long opened;
    public ManagerPage(){idle=new(_=>End.TrySetResult());}
    public void Touch()=>idle.Change(105000,Timeout.Infinite);
    public void Closed(){opened=0;idle.Change(3000,Timeout.Infinite);}
    public void Open(){
        if(Show==null || (opened!=0 && (Environment.TickCount64-opened<3000||WindowBrand.Focus())))return;
        opened=Environment.TickCount64;
        Touch();Show();
    }
    public void Dispose()=>idle.Dispose();
}

internal sealed class TrayHost:ApplicationContext {
    readonly Control ui=new();
    readonly NotifyIcon tray;
    readonly ContextMenuStrip menu=new();
    readonly Icon icon;
    readonly Themes themes;
    readonly Bridge bridge;
    readonly Profile profile;
    ManagerPage? page;
    bool working;
    const string Warning="主题会话会开启本机调试端口，同机程序可能读取或控制客户端。仅在可信设备上使用，完全退出官方客户端才能关闭端口。继续启动吗？";

    public static void Run(string mode,Profile profile,Bridge bridge,Themes themes){
        var test=mode=="--tray-test";
        if(mode=="--login"&&!themes.Options.Login)return;
        string name=@"Local\CodexGlass."+ (test?Guid.NewGuid().ToString("N"):WindowsIdentity.GetCurrent().User!.Value);
        using var manager=new EventWaitHandle(false,EventResetMode.AutoReset,name+".manager",out var first);
        using var theme=new EventWaitHandle(false,EventResetMode.AutoReset,name+".theme");
        if(!first){
            if(mode=="--theme")theme.Set();
            else if(mode!="--login")manager.Set();
            return;
        }
        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);
        Application.EnableVisualStyles();
        using var host=new TrayHost(profile,bridge,themes);
        RegisteredWaitHandle Listen(WaitHandle handle,Action action)=>ThreadPool.RegisterWaitForSingleObject(
            handle,(_,_)=>host.Post(action),null,Timeout.Infinite,false);
        var show=Listen(manager,host.ShowManager);
        var start=Listen(theme,()=>host.RunCommand(()=>host.StartTheme(false)));
        try{
            if(test)host.menu.Enabled=false;
            host.Post(()=>host.Begin(mode));
            Application.Run(host);
        } finally {show.Unregister(null);start.Unregister(null);}
    }

    TrayHost(Profile profile,Bridge bridge,Themes themes){
        this.profile=profile;this.themes=themes;this.bridge=bridge;
        ui.CreateControl();
        using var stream=typeof(TrayHost).Assembly.GetManifestResourceStream("Glass.ico")!;
        icon=new Icon(stream,32,32);
        tray=new NotifyIcon{Icon=icon,Text="Codex Glass 0.2.0",ContextMenuStrip=menu,Visible=true};
        themes.Notify+=Notice;
        tray.DoubleClick+=(_,_)=>ShowManager();
        var status=menu.Items.Add("未连接");
        status.Enabled=false;
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("工作台与设置",null,(_,_)=>ShowManager());
        var next=menu.Items.Add("下一张壁纸",null,(_,_)=>RunCommand(themes.Next));
        var pause=menu.Items.Add("暂停动态壁纸",null,(_,_)=>RunCommand(themes.Pause));
        var reading=new ToolStripMenuItem("自动阅读模式");
        reading.Click+=(_,_)=>RunCommand(async ()=>{
            if(themes.Last?.Plan is Plan p)await themes.Adjust(p with{Look=p.Look with{AutoRead=p.Look.AutoRead==false}});
        });
        menu.Items.Add(reading);
        menu.Items.Add(new ToolStripSeparator());
        var launch=menu.Items.Add("启动 Codex 主题版",null,(_,_)=>{
            bool confirm=!bridge.Alive&&!themes.Options.Shortcut&&!themes.Options.Launch;
            if(confirm && MessageBox.Show(Warning,"Codex Glass",MessageBoxButtons.YesNo,MessageBoxIcon.Warning,
                MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
            RunCommand(()=>StartTheme(true));
        });
        var restore=menu.Items.Add("还原外观并停止恢复",null,(_,_)=>RunCommand(async ()=>{
            await themes.Restore();Notice("已停止恢复。完全退出官方客户端才能关闭调试端口。");
        }));
        var quit=menu.Items.Add("退出 Glass",null,(_,_)=>ExitThread());
        menu.Opening+=(_,_)=>{
            bool available=!working&&themes.Gate.CurrentCount>0;
            bool live=bridge.Active!=null;
            bool active=live&&themes.Last?.Plan.Id==bridge.Active;
            var title=themes.Name.Replace("&","&&");
            status.Text=!available?"正在处理…":active?"已应用 · "+(title.Length>25?title[..25]+"…":title):live?"主题会话已连接":"Codex Glass · 待机";
            next.Enabled=available&&active;
            pause.Enabled=available&&active&&themes.Video;
            pause.Text=themes.Paused?"继续播放":"暂停动态壁纸";
            reading.Enabled=available&&active;
            reading.Checked=active&&themes.Last!.Plan.Look.AutoRead!=false;
            launch.Enabled=available&&themes.Last!=null;
            restore.Enabled=available&&(live||themes.Last!=null);
            quit.Enabled=available;
        };
    }
    void Post(Action action){
        try{if(!ui.IsDisposed)ui.BeginInvoke(action);}catch(InvalidOperationException){}
    }
    void Notice(string message)=>Post(()=>tray.ShowBalloonTip(5000,"Codex Glass",message,ToolTipIcon.Info));
    Task StartTheme(bool confirmed){
        if(confirmed||themes.Options.Shortcut)bridge.Activate();
        return themes.Start("--theme",confirmed);
    }
    void Begin(string mode){
        if(mode=="--tray-test"){SmokeTest();return;}
        bool show=mode!="--theme"&&(mode!="--login"||!themes.Options.Silent);
        RunCommand(()=>mode=="--theme"?StartTheme(false):themes.Start(mode),show);
    }
    async void RunCommand(Func<Task> action,bool show=false){
        if(working)return;
        working=true;
        try{
            await Task.Run(async ()=>{
                await themes.Gate.WaitAsync();
                try{await action();}finally{themes.Gate.Release();}
            });
        } catch(Exception e){Notice(e.Message);if(themes.Last==null)show=true;}
        finally{working=false;}
        if(show)ShowManager();
    }
    async void ShowManager(){
        if(!menu.Enabled)return;
        try{
            if(page!=null && !page.End.Task.IsCompleted){page.Open();return;}
            using var current=new ManagerPage();
            page=current;
            try{await Task.Run(()=>Program.Manager(profile,bridge,themes,current));}
            finally{if(page==current)page=null;}
            if(page==null&&!themes.Options.Tray)ExitThread();
        }catch(Exception e){Notice(e.Message);}
    }
    async void SmokeTest(){
        // Only called with a unique instance name and an isolated temporary profile.
        await Task.Delay(1500);
        using var p=Process.GetCurrentProcess();
        var cpu=p.TotalProcessorTime;
        var clock=Stopwatch.StartNew();
        await Task.Delay(8000);
        p.Refresh();
        Console.WriteLine($"Tray idle {clock.ElapsedMilliseconds} ms, CPU {(p.TotalProcessorTime-cpu).TotalMilliseconds:F1} ms, working set {p.WorkingSet64/1048576.0:F1} MiB, private {p.PrivateMemorySize64/1048576.0:F1} MiB");
        if(!tray.Visible||page!=null||menu.Items.Count<9)Environment.ExitCode=1;
        ExitThread();
    }
    protected override void Dispose(bool disposing){
        if(disposing){
            themes.Notify-=Notice;
            page?.End.TrySetResult();
            tray.Visible=false;tray.Dispose();menu.Dispose();icon.Dispose();ui.Dispose();
        }
        base.Dispose(disposing);
    }
}
