interface IThemeClient {
    bool Alive {get;}
    string? Active {get;}
    string? TargetId {get;}
    Task Open();
    Task<string> Apply(Plan plan,Piece? item,string? only=null);
    Task<bool> Synced(Plan plan,bool adjust);
    Task Restore();
    Task SetPaused(bool paused);
    Task Watch(string id,Func<Task> loaded,CancellationToken stop);
}

// All theme writes, tray commands and reload callbacks share one gate.
internal sealed class Themes : IDisposable {
    readonly Profile profile;
    readonly IThemeClient client;
    readonly Shortcuts links;
    public readonly SemaphoreSlim Gate=new(1);
    public Startup Options {get;private set;}
    public Theme? Last {get;private set;}
    public bool Paused {get;private set;}
    public bool Video=>Last?.File is string path && Shelf.Video(path);
    public string Name {get;private set;}="";
    public int TrayRevision {get;private set;}
    public event Action<string>? Notify;
    CancellationTokenSource? watcher;
    string? watching;
    public Themes(Profile profile,IThemeClient client,Shortcuts links){
        this.profile=profile;this.client=client;this.links=links;
        Options=profile.Read<Startup>("startup.json")??new();
        var theme=profile.Read<Theme>("applied.json");
        if(theme?.Plan?.Look?.Valid()==true && !string.IsNullOrWhiteSpace(theme.Plan.Id))Last=theme;
    }
    public Startup Actual()=>Options with{Login=Options.Login&&links.Matches(true),Shortcut=Options.Shortcut&&links.Matches(false)};
    public void Configure(Startup value){
        if(value.Launch&&!value.Resume)throw new InvalidDataException("同时启动 Codex 需要启用主题恢复。");
        var prior=Options;
        try {
            if(value.Login||prior.Login)links.Set(true,value.Login);
            if(value.Shortcut||prior.Shortcut)links.Set(false,value.Shortcut);
            profile.Write("startup.json",value);
        } catch {
            // A failed enable must not leave a newly created login link behind.
            if(!prior.Login&&value.Login)links.Set(true,false);
            if(!prior.Shortcut&&value.Shortcut)links.Set(false,false);
            throw;
        }
        Options=value;
        MonitorPage();
    }
    static readonly string[] Art={"暮色湖畔","青屿微光","落日余温","深蓝夜航","烟霞山谷","雾隐远山"};
    static string Title(Plan plan,Piece? item)=>item?.Title??Art[plan.Id[3]-'0'];
    void Remember(Theme theme){
        if(Last==theme)return;
        profile.Write("applied.json",theme);
        Last=theme;
    }
    public async Task Apply(Plan plan,Piece? item,string? only=null){
        var paused=Paused && Last?.Plan.Id==plan.Id;
        await client.Apply(plan,item,only);
        Name=Title(plan,item);
        Remember(Theme.From(plan,item));
        Paused=false;
        MonitorPage();
        if(paused && Video)await Pause();
    }
    public async Task Adjust(Plan plan){
        if(!await Sync(plan,true))throw new Exception("请先在工作台重新应用主题。");
        TrayRevision++;
    }
    public async Task<bool> Sync(Plan plan,bool adjust){
        if(!await client.Synced(plan,adjust))return false;
        if(adjust && Last?.Plan.Id==plan.Id)Remember(Last with{Plan=plan});
        return true;
    }
    public async Task Pause(){
        if(!Video||Last?.Plan.Id!=client.Active)return;
        await client.SetPaused(!Paused);
        Paused=!Paused;
    }
    public async Task Restore(){
        // Forget even when the target has already gone away. Never resurrect a removed theme.
        StopWatching();
        profile.Write("applied.json",null);
        Last=null;Name="";Paused=false;
        if(client.Alive && client.Active!=null)await client.Restore();
    }
    public async Task Start(string mode,bool confirmed=false){
        if(mode=="--login"&&!Options.Login)return;
        bool explicitStart=mode=="--theme";
        bool launch=confirmed||Options.CanLaunch(mode);
        if(explicitStart&&!launch)throw new Exception("请先在工作台启用主题版快捷方式。");
        if(Last==null){
            if(explicitStart)throw new Exception("请先在工作台应用一次主题。");
            return;
        }
        bool resume=explicitStart||Options.Resume;
        if(!launch&&!client.Alive)return;
        if(!resume){
            if(client.Active==Last.Plan.Id){
                Name=Title(Last.Plan,Last.Resolve());
                MonitorPage();
            }
            return;
        }
        Piece? item=Last.Resolve();
        if(!client.Alive){
            if(!launch)return;
            await client.Open();
        }
        var plan=Last.Plan;
        if(client.Active==plan.Id && client.TargetId!=null){
            Name=Title(plan,item);
            MonitorPage();
            if(await client.Synced(plan,false))return;
        }
        await Apply(plan,item,client.TargetId);
    }
    public async Task Next(){
        if(!client.Alive||client.Active==null)return;
        var items=Shelf.Read(Shelf.Dirs(),profile.Read<string[]>("imports.json")??Array.Empty<string>());
        var ids=Enumerable.Range(0,Art.Length).Select(i=>"art"+i).Concat(items.Select(i=>i.Id)).ToArray();
        var id=ids[(Array.IndexOf(ids,client.Active)+1)%ids.Length];
        var look=profile.Read<Save>("settings.json")?.Profiles?.GetValueOrDefault(id);
        await Apply(new(id,look?.Valid()==true?look:new Look(AutoRead:true,Reading:10)),items.FirstOrDefault(i=>i.Id==id),client.TargetId);
        TrayRevision++;
    }
    void StopWatching(){
        watching=null;watcher?.Cancel();watcher?.Dispose();watcher=null;
    }
    void MonitorPage(){
        var id=Options.Reload && Last!=null && Last.Plan.Id==client.Active?client.TargetId:null;
        if(watching==id)return;
        StopWatching();
        if(id==null)return;
        watching=id;
        watcher=new();
        _=Observe(id,watcher.Token);
    }
    async Task Observe(string id,CancellationToken stop){
        try {
            await client.Watch(id,async ()=>{
                await Gate.WaitAsync(stop);
                try {
                    if(stop.IsCancellationRequested||!Options.Reload||Last==null||client.TargetId!=id||Last.Plan.Id!=client.Active)return;
                    var plan=Last.Plan;
                    if(!await client.Synced(plan,false))await Apply(plan,Last.Resolve(),id);
                } catch(Exception e){Notify?.Invoke("刷新后未能恢复主题。"+e.Message);}
                finally {Gate.Release();}
            },stop);
        } catch(Exception) when(stop.IsCancellationRequested){}
        catch(Exception){if(client.Alive)Notify?.Invoke("窗口监听已断开，可在工作台重新应用。");}
        finally {if(!stop.IsCancellationRequested)watching=null;}
    }
    public void Dispose()=>StopWatching();
}
