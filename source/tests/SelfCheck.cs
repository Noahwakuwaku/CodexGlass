using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Http.Features;

internal static class SelfCheck {
    sealed class FakeClient:IThemeClient {
        public bool Alive {get;set;}
        public string? Active {get;set;}
        public string? TargetId {get;set;}
        public int Opens,Applied;
        public bool Fail,Paused;
        public Plan? Showing;
        public Func<Task>? Reload;
        public CancellationToken Stop;
        public Task Open(){Opens++;Alive=true;return Task.CompletedTask;}
        public Task<string> Apply(Plan p,Piece? item,string? only=null){
            if(Fail || (only!=null && only!=TargetId))throw new IOException("failed");
            Applied++;Active=p.Id;TargetId="fixture";Showing=p;Paused=false;return Task.FromResult("ok");
        }
        public Task<bool> Synced(Plan p,bool adjust){
            if(Showing?.Id==p.Id&&adjust)Showing=p;
            return Task.FromResult(Showing==p);
        }
        public Task Restore(){Showing=null;Active=null;return Task.CompletedTask;}
        public Task SetPaused(bool value){Paused=value;return Task.CompletedTask;}
        public Task Watch(string id,Func<Task> loaded,CancellationToken stop){
            Reload=loaded;Stop=stop;return Task.Delay(Timeout.Infinite,stop);
        }
    }
    sealed class Body : IHttpRequestBodyDetectionFeature { public bool CanHaveBody=>true; }
    public static async Task Run(WebApplication app,string key,string origin,string home){
        var pipeline=((IApplicationBuilder)app).Build();
        int count=0;
        void Assert(bool value,string test){if(!value)throw new Exception(test);Console.WriteLine("PASS "+test);count++;}
        async Task<(int code,string text)> Call(string name,string? body=null,bool valid=true,string? range=null){
            using var s=app.Services.CreateScope();
            var c=new DefaultHttpContext{RequestServices=s.ServiceProvider};
            c.Request.Scheme="http";c.Request.Host=new HostString(new Uri(origin).Authority);
            c.Request.Path=key+"/"+name;c.Request.Method=body==null?"GET":"POST";
            if(body!=null){
                c.Features.Set<IHttpRequestBodyDetectionFeature>(new Body());
                c.Request.Headers.Origin=valid?origin:"https://example.invalid";
                c.Request.Headers["X-Glass"]="1";c.Request.ContentType="application/json";
                c.Request.Body=new MemoryStream(Encoding.UTF8.GetBytes(body));c.Request.ContentLength=c.Request.Body.Length;
            }
            if(range!=null)c.Request.Headers.Range=range;
            var output=new MemoryStream();c.Response.Body=output;
            await pipeline(c);
            return (c.Response.StatusCode,Encoding.UTF8.GetString(output.ToArray()));
        }
        Assert(Assets.Read("window.js").Contains("data-app-shell-main-surface"),"embedded window probe");
        using(var stream=typeof(WindowBrand).Assembly.GetManifestResourceStream("Glass.ico")!)
        using(var icon=new System.Drawing.Icon(stream,16,16))
            Assert(icon.Width==16,"embedded window icon");
        var w=new WindowScan();
        Assert(!w.Ready && w.Reason().StartsWith("W01"),"no pages");
        w.Pages=1;
        Assert(!w.Ready && w.Reason().StartsWith("W02"),"no application pages");
        w.Trusted=1;w.Mark("unknown");
        Assert(!w.Ready && w.Reason().StartsWith("W07"),"unrecognized layout");
        w.Mark("loading");
        Assert(!w.Ready && w.Reason().StartsWith("W03"),"loading");
        w.Mark("hidden");
        Assert(!w.Ready && w.Reason().StartsWith("W04"),"hidden");
        w=new WindowScan();w.Mark("visible");
        Assert(w.Ready,"one visible");
        w.Mark("visible");
        Assert(!w.Ready && w.Reason().StartsWith("W06"),"multiple visible");
        w.Mark("focused");
        Assert(w.Ready,"one foreground");
        w.Mark("focused");
        Assert(!w.Ready,"ambiguous foreground");
        w=new WindowScan();w.Mark("failure");
        Assert(!w.Ready && w.Reason().StartsWith("W05"),"probe timeout");
        Assert((await Call("")).text.Contains("Codex Glass"),"HTML");
        foreach(var f in new[]{"app.css","app.js","glass.js","art.js"})Assert((await Call(f)).text.Length>450,f);
        Assert((await Call("api/library","{}",false)).code==403,"reject foreign origins");
        Assert((await Call("api/save","{}")).code==400,"reject incomplete preferences");
        var body="""{"id":"art1","stars":["art1"],"profiles":{},"look":{"shade":30,"soft":2,"side":48,"glass":21,"input":58,"x":50,"y":50}}""";
        Assert((await Call("api/save",body.Replace("21","210"))).code==400,"reject invalid glass radius");
        Assert((await Call("api/save",body)).code==200,"save profile");
        var lib=await Call("api/library","{}");
        Assert(lib.text.Contains("art1")&&!lib.text.Contains(home),"read preferences without exposing paths");
        Assert(lib.text.Contains("\"fit\":\"auto\""),"older settings default to adaptive fit");
        var fitBody="""{"id":"art0","stars":[],"profiles":{"art1":{"fit":"scale-down"}},"look":{"fit":"contain"}}""";
        Assert((await Call("api/save",fitBody.Replace("contain","stretch"))).code==400,"reject unknown fit");
        Assert((await Call("api/save",fitBody.Replace("scale-down","stretch"))).code==400,"reject unknown profile fit");
        Assert((await Call("api/save",fitBody)).code==200,"save fit preferences");
        var saved=JsonSerializer.Deserialize<Save>(File.ReadAllText(Path.Combine(home,"settings.json")),new JsonSerializerOptions(JsonSerializerDefaults.Web));
        Assert(saved?.Look.Fit=="contain" && saved.Profiles["art1"].Fit=="scale-down","read back fit per wallpaper");
        var root=Path.Combine(home,"projects");var dir=Path.Combine(root,"test");
        Directory.CreateDirectory(dir);
        File.WriteAllText(Path.Combine(dir,"project.json"),"""{"type":"video","file":"loop.mp4","preview":"cover.jpg","title":"local"}""");
        File.WriteAllText(Path.Combine(dir,"loop.mp4"),"abcdefgh");File.WriteAllText(Path.Combine(dir,"cover.jpg"),"cover");
        var project=Shelf.Read(new[]{root},Array.Empty<string>()).Single();
        Assert(project.Kind=="video" && project.Size==8,"workshop media");
        var workshop=Theme.From(new Plan(project.Id,new Look()),project);
        Assert(workshop.Resolve()==project,"resolve a single saved Workshop project");
        File.WriteAllText(Path.Combine(dir,"project.json"),"""{"type":"scene","file":"scene.json","preview":"cover.jpg"}""");
        bool changed=false;
        try{workshop.Resolve();}catch(InvalidDataException){changed=true;}
        Assert(changed,"do not silently switch the applied file after a Workshop update");
        Assert(Shelf.Read(new[]{root},Array.Empty<string>()).Single().Kind=="scene","scene preview only");
        File.WriteAllText(Path.Combine(dir,"project.json"),"""{"type":"web","file":"index.html","preview":"../cover.jpg"}""");
        Assert(Shelf.Read(new[]{root},Array.Empty<string>()).Length==0,"reject path traversal");
        var file=Path.Combine(home,"fixture.mp4");
        var id=Shelf.Id(file);
        var clip=await Call("asset/"+id+"/file",range:"bytes=2-4");
        Assert(clip.code==206&&clip.text=="cde","206 video seeking");
        Assert((await Call("asset/unknown/file")).code==404,"unknown asset");
        Assert(!new Look(-1).Valid() && new Look().Valid(),"parameter validation");
        Assert((await Call("api/configure","{}")).code==403,"no OS changes from self-test service");
        Assert((await Call("api/configure","{}",false)).code==403,"reject foreign configuration changes");
        var profile=new Profile(home);
        var fake=new FakeClient();
        var shortcuts=new Shortcuts(Path.Combine(home,"Glass test.exe"),home,home);
        File.WriteAllText(Path.Combine(home,"Glass test.exe"),"test");
        using(var themes=new Themes(profile,fake,shortcuts)){
            var startup=themes.Options;
            Assert(!startup.Login&&!startup.Launch&&!startup.Shortcut,"no automatic launch on upgrade");
            Assert(new Startup(Launch:true).NeedsConsent(startup)&&new Startup(Shortcut:true).NeedsConsent(startup)
                &&new Startup(Login:true,Launch:true).NeedsConsent(new Startup(Launch:true)),"confirm before enabling debugging session launch");
            Assert(!new Startup(Login:true).NeedsConsent(startup)&&!new Startup(Login:true).CanLaunch("--login"),"tray-only login does not start official client");
            var plan=new Plan(id,new Look(Shade:42));
            fake.Alive=true;
            await themes.Apply(plan,Shelf.Local(file));
            Assert(themes.Last!.Resolve()?.File==file,"restore one imported video directly");
            await themes.Pause();
            fake.Showing=null;
            await fake.Reload!();
            Assert(fake.Applied==2&&fake.Paused&&fake.Showing==plan,"reload restores paused video");
            await fake.Reload!();
            Assert(fake.Applied==2,"no redundant apply on duplicate events");
            fake.TargetId="wrong";fake.Showing=null;await fake.Reload!();
            Assert(fake.Applied==2,"ignore a different window");
            fake.TargetId="fixture";fake.Showing=plan;
            fake.Fail=true;
            try{await themes.Apply(new Plan("art3",new()),null);}catch(IOException){}
            fake.Fail=false;
            Assert(themes.Last?.Plan==plan,"failed apply preserves previous choice");
            await themes.Adjust(plan with{Look=plan.Look with{Shade=55}});
            Assert(themes.TrayRevision==1,"notify open manager of tray adjustment");
            themes.Configure(startup with{Reload=false});
            Assert(fake.Stop.IsCancellationRequested,"disable watcher immediately");
            Assert(!shortcuts.Matches(true)&&!shortcuts.Matches(false),"no shortcut written for disabled options");
        }
        fake=new FakeClient();
        using(var themes=new Themes(profile,fake,shortcuts)){
            Assert(themes.Last?.Plan.Id==id&&themes.Last.Plan.Look.Shade==55,"saved theme survives restart independently of preview");
            await themes.Start("--login");await themes.Start("");
            Assert(fake.Opens==0,"login and manual launch require opt-in");
            try{await themes.Start("--theme");}catch(Exception){}
            Assert(fake.Opens==0,"shortcut argument alone does not grant permission");
            themes.Configure(new Startup(Login:true,Launch:true,Shortcut:true));
            Assert(shortcuts.Matches(true)&&shortcuts.Matches(false),"create and verify both links in temporary folders");
            Assert(themes.Actual()==new Startup(Login:true,Launch:true,Shortcut:true),"read back settings");
            await themes.Start("--login");
            Assert(fake.Opens==1&&fake.Showing==themes.Last?.Plan,"opted-in login opens once and reapplies");
            await themes.Start("--theme");
            Assert(fake.Opens==1&&fake.Applied==1,"shortcut reuses session");
            await themes.Restore();
            Assert(fake.Stop.IsCancellationRequested&&themes.Last==null&&profile.Read<Theme>("applied.json")==null,"manual restore cancels pending work and clears persistence");
            fake.Alive=false;await themes.Start("--login");
            Assert(fake.Opens==1,"sign-in after restore does not reopen debugging");
            themes.Configure(new Startup());
            Assert(!File.Exists(shortcuts.PathFor(true))&&!File.Exists(shortcuts.PathFor(false)),"remove owned links on opt-out");
            var foreign=shortcuts.PathFor(false);
            File.WriteAllText(foreign,"foreign");
            try{themes.Configure(new Startup(Login:true,Shortcut:true));}catch(Exception){}
            Assert(File.ReadAllText(foreign)=="foreign"&&!File.Exists(shortcuts.PathFor(true))&&!themes.Options.Login,"preserve unrelated shortcut and roll back failed login enable");
            await themes.Apply(new Plan(id,new Look()),Shelf.Local(file));
            File.Delete(file);fake.Alive=false;
            try{await themes.Start("--theme",true);}catch(InvalidDataException){}
            Assert(fake.Opens==1,"missing media does not launch a client");
        }
        Console.WriteLine("Passed "+count+" offline checks");
    }
}
