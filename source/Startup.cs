using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;
using System.Text.Json;

internal record Startup(bool Login=false, bool Silent=true, bool Launch=false, bool Resume=true,
    bool Reload=true, bool Tray=true, bool Shortcut=false) {
    public bool NeedsConsent(Startup old)=>(Launch&&!old.Launch)||(Shortcut&&!old.Shortcut)||(Login&&!old.Login&&Launch);
    // A command line alone is never consent to start a debugging session.
    public bool CanLaunch(string mode)=>mode switch {
        "--login"=>Login && Launch && Resume,
        "--theme"=>Shortcut,
        ""=>Launch && Resume,
        _=>false
    };
}

internal sealed class Profile {
    readonly string home;
    public Profile(string home){this.home=home;}
    static readonly JsonSerializerOptions Json=new(JsonSerializerDefaults.Web);
    public T? Read<T>(string file) {
        try{return JsonSerializer.Deserialize<T>(File.ReadAllText(Path.Combine(home,file)),Json);}
        catch(Exception e) when(e is IOException or JsonException or UnauthorizedAccessException){return default;}
    }
    public void Write(string file,object? data) {
        var path=Path.Combine(home,file);
        File.WriteAllText(path+".part",JsonSerializer.Serialize(data,Json));
        File.Move(path+".part",path,true);
    }
}

// A preview may be saved many times without ever becoming the applied theme.
internal record Theme(Plan Plan,string? File=null,bool Workshop=false) {
    public static Theme From(Plan p,Piece? item)=>new(p,item?.File,item?.Source=="Workshop");
    public Piece? Resolve() {
        if(Plan?.Look?.Valid()!=true || string.IsNullOrWhiteSpace(Plan.Id))
            throw new InvalidDataException("请先在工作台应用一次主题。");
        if(File==null && Plan.Id.Length==4 && Plan.Id.StartsWith("art",StringComparison.Ordinal) && Plan.Id[3] is >= '0' and <= '5')return null;
        if(File!=null && Path.IsPathFullyQualified(File) && !File.StartsWith(@"\\") && File.IndexOf(':',2)<0) {
            var item=Workshop?Shelf.Project(Path.GetDirectoryName(File)!):Shelf.Local(File);
            if(item?.Id==Plan.Id && string.Equals(item.File,File,StringComparison.OrdinalIgnoreCase))return item;
        }
        throw new InvalidDataException("上次应用的壁纸已移动或更新，请打开工作台重新选择。");
    }
}

internal sealed class Shortcuts {
    readonly string exe,loginDir,desktopDir;
    public Shortcuts(string exe,string loginDir,string desktopDir){
        this.exe=exe;this.loginDir=loginDir;this.desktopDir=desktopDir;
    }
    public static Shortcuts Current()=>new(Environment.ProcessPath!,
        Environment.GetFolderPath(Environment.SpecialFolder.Startup),
        Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory));
    const string Owner="Codex Glass · 启动与后台";
    public string PathFor(bool login) {
        var folder=login?loginDir:desktopDir;
        if(string.IsNullOrEmpty(folder))throw new IOException("无法找到当前用户的快捷方式目录。");
        return Path.Combine(folder,login?"Codex Glass.lnk":"Codex 主题版.lnk");
    }
    static string Args(bool login)=>login?"--login":"--theme";
    // Do not follow, execute, overwrite or delete unrelated links.
    public bool Matches(bool login,bool requireCurrent=true) {
        var path=PathFor(login);
        if(!File.Exists(path))return false;
        if(File.GetAttributes(path).HasFlag(FileAttributes.ReparsePoint))return false;
        var link=(IShellLinkW)new ShellLink();
        try{
            ((IPersistFile)link).Load(path,0);
            var s=new StringBuilder(1024);
            link.GetDescription(s,s.Capacity);
            if(s.ToString()!=Owner)return false;
            link.GetArguments(s,s.Capacity);
            if(s.ToString()!=Args(login))return false;
            link.GetPath(s,s.Capacity,IntPtr.Zero,4);
            return !requireCurrent || string.Equals(s.ToString(),exe,StringComparison.OrdinalIgnoreCase);
        } catch(COMException){return false;}
        finally {Marshal.FinalReleaseComObject(link);}
    }
    public void Set(bool login,bool enabled) {
        var path=PathFor(login);
        if(File.Exists(path)) {
            if(!Matches(login,false)) {
                if(enabled)throw new IOException("已有同名快捷方式，未覆盖。请先将其改名。");
                return;
            }
            if(!enabled){File.Delete(path);return;}
            if(Matches(login))return;
        }
        if(!enabled)return;
        if(string.Equals(Path.GetFileName(exe),"dotnet.exe",StringComparison.OrdinalIgnoreCase))
            throw new IOException("请运行独立 EXE 后再创建快捷方式。");
        var link=(IShellLinkW)new ShellLink();
        try {
            link.SetPath(exe);
            link.SetWorkingDirectory(Path.GetDirectoryName(exe)!);
            link.SetDescription(Owner);
            link.SetArguments(Args(login));
            ((IPersistFile)link).Save(path,true);
        } finally {Marshal.FinalReleaseComObject(link);}
        if(!Matches(login))throw new IOException("快捷方式校验失败，请重试。");
    }
    [ComImport,Guid("00021401-0000-0000-C000-000000000046")] class ShellLink {}
    [ComImport,Guid("000214F9-0000-0000-C000-000000000046"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShellLinkW {
        void GetPath([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder path,int max,IntPtr data,uint flags);
        void GetIDList(out IntPtr list);
        void SetIDList(IntPtr list);
        void GetDescription([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder description,int max);
        void SetDescription([MarshalAs(UnmanagedType.LPWStr)]string description);
        void GetWorkingDirectory([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder dir,int max);
        void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)]string dir);
        void GetArguments([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder args,int max);
        void SetArguments([MarshalAs(UnmanagedType.LPWStr)]string args);
        void GetHotkey(out short value);
        void SetHotkey(short value);
        void GetShowCmd(out int value);
        void SetShowCmd(int value);
        void GetIconLocation([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder path,int max,out int index);
        void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)]string path,int index);
        void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)]string path,uint reserved);
        void Resolve(IntPtr hwnd,uint flags);
        void SetPath([MarshalAs(UnmanagedType.LPWStr)]string path);
    }
}
