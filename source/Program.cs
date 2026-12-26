using System.Diagnostics;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.AspNetCore.Http.Features;

record Look(int Shade=34,int Soft=2,int Side=48,int Glass=20,int Input=58,int X=50,int Y=50,bool? AutoRead=null,int? Reading=null,string Fit="auto") {
    public bool Valid()=>Shade is >=0 and <=100 && Soft is >=0 and <=20 && Side is >=0 and <=100 && Glass is >=0 and <=48 && Input is >=0 and <=100 && X is >=0 and <=100 && Y is >=0 and <=100 && (Reading is null or >=0 and <=20)
        && Fit is "auto" or "cover" or "contain" or "scale-down";
}
record Plan(string Id,Look Look);
record Save(string Id, Look Look,string[] Stars,Dictionary<string,Look> Profiles);
static class Assets {
    public static string Read(string name){
        var a=Assembly.GetExecutingAssembly();
        using var r=new StreamReader(a.GetManifestResourceStream(a.GetManifestResourceNames().Single(x=>x.EndsWith(".ui."+name)))!);
        return r.ReadToEnd();
    }
}
class Program {
    static string Home=Shelf.Home;
    static Task<string[]> Pick(){
        var t=new TaskCompletionSource<string[]>();
        var th=new Thread(()=>{
            try{
                using var of=new OpenFileDialog{Title="加入本地壁纸",Multiselect=true,Filter="图片和视频|*.jpg;*.jpeg;*.webp;*.png;*.mp4;*.webm"};
                using var owner=new Form{TopMost=true,ShowInTaskbar=false,Opacity=0};
                owner.Show(); t.SetResult(of.ShowDialog(owner)==DialogResult.OK?of.FileNames:Array.Empty<string>());
            }catch(Exception e){t.SetException(e);}
        });th.SetApartmentState(ApartmentState.STA);th.Start();return t.Task;
    }
    [STAThread]
    static void Main(string[] args){
        try{Run(args);}catch(Exception e){
            if(args.Length!=0){Console.Error.WriteLine(e);Environment.ExitCode=1;return;}
            MessageBox.Show(e.Message,"Codex Glass",MessageBoxButtons.OK,MessageBoxIcon.Error);
        }
    }
    static void Run(string[] args){
        if(args.Contains("--probe")){
            Console.WriteLine(Path.GetFileName(Bridge.Official()));return;
        }
        if(args.Contains("--scan")){
            var scanned=Shelf.Read(Shelf.Dirs(),Array.Empty<string>());
            Console.WriteLine(JsonSerializer.Serialize(scanned.GroupBy(i=>i.Kind).ToDictionary(x=>x.Key,x=>x.Count())));
            return;
        }
        bool qa=args.Contains("--self-test")||args.Contains("--tray-test");
        if(qa)Home=Path.Combine(Path.GetTempPath(),"CodexGlassTests",Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(Home);
        var profile=new Profile(Home);
        var bridge=new Bridge(profile);
        using var themes=new Themes(profile,bridge,qa?new Shortcuts(Environment.ProcessPath!,Home,Home):Shortcuts.Current());
        if(!qa){TrayHost.Run(args.FirstOrDefault()??"",profile,bridge,themes);return;}
        try {
            if(args.Contains("--tray-test")){TrayHost.Run("--tray-test",profile,bridge,themes);return;}
            var file=Path.Combine(Home,"fixture.mp4");
            File.WriteAllText(file,"abcdefgh");profile.Write("imports.json",new[]{file});
            Manager(profile,bridge,themes,null).GetAwaiter().GetResult();
        } finally {if(Directory.GetParent(Home)?.Name=="CodexGlassTests" && Guid.TryParseExact(Path.GetFileName(Home),"N",out _))Directory.Delete(Home,true);}
    }
    public static async Task Manager(Profile profile,Bridge bridge,Themes themes,ManagerPage? page){
        bool qa=page==null;
        var builder=WebApplication.CreateBuilder(new WebApplicationOptions{Args=Array.Empty<string>(),ContentRootPath=AppContext.BaseDirectory});
        builder.Logging.ClearProviders();
        builder.WebHost.ConfigureKestrel(o=>{o.Limits.MaxRequestBodySize=256*1024;o.AddServerHeader=false;o.Listen(IPAddress.Loopback,0);});
        await using var app=builder.Build();
        var key="/"+Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
        var control=themes.Gate;
        var settings=new SemaphoreSlim(1);
        var imports=profile.Read<string[]>("imports.json")?.ToList()??new();
        var state=profile.Read<Save>("settings.json");
        Piece[] items=Array.Empty<Piece>();
        bool ready=false;
        string origin="";
        app.UseRouting();
        app.Use(async (ctx,next)=>{
            var r=ctx.Request;
            if("http://"+r.Host!=origin || !r.Path.StartsWithSegments(key) ||
                (r.Method=="POST" && (r.Headers.Origin!=origin || r.Headers["X-Glass"]!="1"))){
                ctx.Response.StatusCode=403;return;
            }
            ctx.Response.Headers["Referrer-Policy"]="same-origin";
            ctx.Response.Headers["X-Content-Type-Options"]="nosniff";
            ctx.Response.Headers["Cache-Control"]="no-store";
            ctx.Response.Headers["Content-Security-Policy"]="default-src 'none'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
            if(r.Path==key+"/alive"||r.Path==key+"/")page?.Touch();
            await next();
        });
        var title="Codex Glass 0.2.0 · "+Guid.NewGuid().ToString("N")[..8];
        string[] ui={"index.html","app.css","app.js","glass.js","art.js"};
        foreach(var file in ui){
            var content=Assets.Read(file);
            if(file=="index.html")content=content.Replace("Codex Glass 0.2.0</title>",title+"</title>");
            app.MapGet(key+"/"+(file=="index.html"?"":file),()=>Results.Text(content,file.EndsWith(".css")?"text/css":file.EndsWith(".js")?"text/javascript":"text/html",Encoding.UTF8));
        }
        app.MapGet(key+"/alive",()=>Results.Json(new{connected=bridge.Alive,active=bridge.Active,
            applied=themes.Last?.Plan,trayRevision=themes.TrayRevision}));
        app.MapGet(key+"/asset/{id}/{mode}",(string id,string mode)=>{
            var item=items.FirstOrDefault(i=>i.Id==id);
            var path=mode=="preview"?item?.Poster:item?.File;
            if(mode is not ("preview" or "file")||string.IsNullOrEmpty(path)||!File.Exists(path)||File.GetAttributes(path).HasFlag(FileAttributes.ReparsePoint))return Results.NotFound();
            return Results.File(path,Shelf.Mime(path),enableRangeProcessing:true);
        });
        app.MapPost(key+"/api/{op}",async (HttpContext ctx,string op)=>{
            var gate=op=="save"?settings:control;
            if(!await gate.WaitAsync(10000))return Results.Json(new{error="操作进行中，请稍候"});
            try{
                if(op=="closed"){page?.Closed();return Results.Ok(new{});}
                if(op is "library" or "refresh" or "pick"){
                    string? picked=null;
                    if(op=="pick" && !qa){
                        var files=await Pick();
                        foreach(var file in files) if(Shelf.Local(file) is Piece p){
                            picked??=p.Id;
                            if(!imports.Contains(file,StringComparer.OrdinalIgnoreCase))imports.Add(file);
                        }
                        profile.Write("imports.json",imports);
                    }
                    if(!ready||op!="library"){
                        items=Shelf.Read(qa?Array.Empty<string>():Shelf.Dirs(),imports);
                        ready=true;
                    }
                    return Results.Json(new{items,state,picked,connected=bridge.Alive,active=bridge.Active,qa,desktop=!qa,
                        applied=themes.Last?.Plan,trayRevision=themes.TrayRevision});
                }
                if(op=="save"){
                    var s=await ctx.Request.ReadFromJsonAsync<Save>();
                    if(s==null||s.Look==null||!s.Look.Valid()||s.Stars==null||s.Profiles==null||s.Profiles.Values.Any(p=>p==null||!p.Valid()))return Results.BadRequest();
                    profile.Write("settings.json",s);state=s;return Results.Ok(new{});
                }
                if(qa)return Results.StatusCode(403);
                if(op=="startup")return Results.Json(new{options=themes.Actual(),saved=themes.Last!=null});
                if(op=="configure"){
                    var request=await ctx.Request.ReadFromJsonAsync<ConfigureRequest>();
                    if(request?.Options==null)return Results.BadRequest();
                    var next=request.Options;
                    var old=themes.Actual();
                    if(!request.Consent && next.NeedsConsent(old))return Results.Json(new{confirm=true});
                    themes.Configure(next);
                    return Results.Ok(new{});
                }
                if(op=="stats")return Results.Json(await bridge.Stats());
                if(op=="restore"){await themes.Restore();return Results.Ok(new{connected=bridge.Alive});}
                if(op is "apply" or "launch" or "sync" or "check"){
                    var p=await ctx.Request.ReadFromJsonAsync<Plan>();
                    if(p==null||string.IsNullOrEmpty(p.Id)||p.Look==null||!p.Look.Valid())return Results.BadRequest();
                    if(op is "sync" or "check"){
                        var matched=await themes.Sync(p,op=="sync");
                        return Results.Json(new{matched,connected=bridge.Alive,active=bridge.Active});
                    }
                    var item=items.FirstOrDefault(i=>i.Id==p.Id);
                    if(item==null&&!Regex.IsMatch(p.Id,@"\Aart[0-5]\z"))return Results.Json(new{error="素材已失效，请刷新壁纸库"});
                    if(!bridge.Alive){
                        if(op!="launch")return Results.Json(new{confirm=true});
                        await bridge.Open();
                    }
                    await themes.Apply(p,item);
                    return Results.Json(new{result="ok",connected=bridge.Alive,active=bridge.Active});
                }
                return Results.NotFound();
            }catch(Exception ex){return Results.Json(new{error=ex.Message,connected=bridge.Alive,active=bridge.Active});}
            finally{gate.Release();}
        });
        #pragma warning disable ASP0014
        app.UseEndpoints(_=>{});
        #pragma warning restore ASP0014
        if(qa){
            origin="http://127.0.0.1:51234";
            await SelfCheck.Run(app,key,origin,Home);
            return;
        }
        await app.StartAsync();
        origin=app.Services.GetRequiredService<IServer>().Features.Get<IServerAddressesFeature>()!.Addresses.Single();
        page!.Show=()=>{
            var url=origin+key+"/";
            var exe=new[]{Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),@"Microsoft\Edge\Application\msedge.exe"),
               Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),@"Google\Chrome\Application\chrome.exe")}.FirstOrDefault(File.Exists);
            if(exe==null) Process.Start(new ProcessStartInfo(url){UseShellExecute=true});
            else{
                var start=new ProcessStartInfo(exe){UseShellExecute=false};
                start.ArgumentList.Add("--app="+url);start.ArgumentList.Add("--window-size=1380,894");
                Process.Start(start);
                _=WindowBrand.Apply(title,exe);
            }
        };
        page.Open();
        await page.End.Task;
        await app.StopAsync();
    }
}
record ConfigureRequest(Startup Options,bool Consent=false);


