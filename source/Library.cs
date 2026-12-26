using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Win32;

record Piece(string Id, string Title, string Kind, string Ext, string Source, long Size,
    [property:System.Text.Json.Serialization.JsonIgnore] string File,
    [property:System.Text.Json.Serialization.JsonIgnore] string Poster);
class Shelf {
    public static readonly string Home=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"CodexGlass");
    public static string Id(string path) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(path.ToUpperInvariant())))[..24];
    public static string Ext(string file)=>Path.GetExtension(file).TrimStart('.').ToLowerInvariant();
    public static bool Image(string file)=>Ext(file) is "jpeg" or "jpg" or "png" or "webp";
    public static bool Video(string file)=>Ext(file) is "mp4" or "webm";
    public static string Mime(string file)=>Ext(file) switch{"mp4"=>"video/mp4","webm"=>"video/webm","webp"=>"image/webp","gif"=>"image/gif","png"=>"image/png",_=>"image/jpeg"};
    static string? RegistryPath(string key,string name){try{return Registry.GetValue(key,name,null) as string;}catch{return null;}}
    public static string[] Dirs(){
        var libs=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach(var d in DriveInfo.GetDrives().Where(d=>d.DriveType==DriveType.Fixed))
            foreach(var suffix in new[]{"Steam","SteamLibrary",@"installation\steam"})
            {var root=Path.Combine(d.Name,suffix);if(Directory.Exists(Path.Combine(root,"steamapps")))libs.Add(root);}
        foreach(var path in new[]{RegistryPath(@"HKEY_CURRENT_USER\Software\Valve\Steam","SteamPath"),
                RegistryPath(@"HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\Valve\Steam","InstallPath"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),"Steam")}){
            if(string.IsNullOrWhiteSpace(path)||!Directory.Exists(path)) continue;
            libs.Add(Path.GetFullPath(path));
            } foreach(var path in libs.ToArray()){
            var vdf=Path.Combine(path,"steamapps","libraryfolders.vdf");
            try{if(File.Exists(vdf)) foreach(var line in File.ReadLines(vdf)){
                var a=line.Split('"');
                if(a.Length>=5 && a[1]=="path" && Path.IsPathFullyQualified(a[3])&&!a[3].StartsWith(@"\\"))
                    libs.Add(Path.GetFullPath(a[3].Replace(@"\\",@"\")));
            }
        }catch{} }
        return libs.SelectMany(p=>new[]{Path.Combine(p,@"steamapps\workshop\content\431960"),Path.Combine(p,@"steamapps\common\wallpaper_engine\projects\myprojects"),Path.Combine(p,@"steamapps\common\wallpaper_engine\projects\backup")}).Where(Directory.Exists).ToArray();
    }
    static string Child(string dir,string file){
        if(string.IsNullOrEmpty(file)||file!=Path.GetFileName(file)||file.Contains(':'))return "";
        var p=Path.Combine(dir,file);
        return File.Exists(p)&&!File.GetAttributes(p).HasFlag(FileAttributes.ReparsePoint)&&new FileInfo(p).Length>0?p:"";
    }
    internal static Piece? Project(string dir){
        try{
            if(File.GetAttributes(dir).HasFlag(FileAttributes.ReparsePoint))return null;
            var meta=Child(dir,"project.json");
            if(meta==""||new FileInfo(meta).Length>16*1024*1024)return null;
            using var doc=JsonDocument.Parse(File.ReadAllText(meta),new JsonDocumentOptions{AllowTrailingCommas=true,CommentHandling=JsonCommentHandling.Skip});
            string Get(string key)=>doc.RootElement.TryGetProperty(key,out var v)&&v.ValueKind==JsonValueKind.String?v.GetString()??"":"";
            var name=Get("title").Trim();
            var cover=Child(dir,Get("preview"));
            var file=Child(dir,Get("file"));
            if(!Image(cover)&&Ext(cover)!="gif")cover="";
            var kind=Get("type").ToLowerInvariant();
            if(kind!="video"||!Video(file)){
                kind=kind switch{"scene"=>"scene","web"=>"web",_=>"cover"};
                file=cover;
            }
            if(file=="")return null;
            return new Piece(Id(dir),name.Length==0?Path.GetFileName(dir):name[..Math.Min(120,name.Length)],kind,Ext(file),"Workshop",new FileInfo(file).Length,file,cover);
        }catch{return null;}
    }
    public static Piece? Local(string file){
        if(!(Video(file)||Image(file))||!File.Exists(file)||file.StartsWith(@"\\")||file.IndexOf(':',2)>=0)return null;
        return new Piece(Id(file),Path.GetFileNameWithoutExtension(file),Video(file)?"video":"image",Ext(file),"Local",new FileInfo(file).Length,file,Video(file)?"":file);
    }
    public static Piece[] Read(IEnumerable<string> roots, IEnumerable<string> imports){
        var results=new List<Piece>();
        foreach(var r in roots)try{
            var dirs=Directory.GetDirectories(r);
            var projects=dirs.AsParallel().WithDegreeOfParallelism(4).Select(Project).OfType<Piece>();
            results.AddRange(projects);
        }catch(IOException){}catch(UnauthorizedAccessException){}
        foreach(var path in imports)try{if(Local(path) is Piece item)results.Add(item);}catch{}
        return results.DistinctBy(x=>x.Id).OrderBy(x=>x.Kind=="video"?0:1).ThenBy(x=>x.Title,StringComparer.OrdinalIgnoreCase).ToArray();
    }
}


