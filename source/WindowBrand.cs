using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Drawing;

internal static class WindowBrand {
    // Only touch this manager's app-mode window, never the Codex client.
    private delegate bool Visit(IntPtr hwnd, IntPtr state);
    [DllImport("user32.dll")] static extern bool EnumWindows(Visit visit, IntPtr state);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr hwnd,StringBuilder text,int max);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr hwnd,StringBuilder text,int max);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd,out uint pid);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr SendMessageTimeout(IntPtr hwnd,uint msg,IntPtr w,IntPtr l,uint flags,uint timeout,out IntPtr result);
    static Icon? small,large;
    static IntPtr handle;
    static uint process;
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr hwnd,int cmd);
    internal static void BringForward(IntPtr h){
        if(h==IntPtr.Zero)return;
        if(IsIconic(h))ShowWindowAsync(h,9);
        SetForegroundWindow(h);
    }
    public static bool Focus(){
        var h=handle;
        if(h==IntPtr.Zero)return false;
        GetWindowThreadProcessId(h,out var pid);
        var text=new StringBuilder(512);
        if(pid!=process||GetWindowText(h,text,text.Capacity)==0||!text.ToString().StartsWith("Codex Glass ",StringComparison.Ordinal))return false;
        BringForward(h);
        return true;
    }
    internal static async Task Apply(string title,string browser){
        try{
            using var ico=typeof(WindowBrand).Assembly.GetManifestResourceStream("Glass.ico")!;
            small??=new Icon(ico,16,16);
            ico.Position=0;
            large??=new Icon(ico,48,48);
            for(int i=0;i<24;i++){
                await Task.Delay(250);
                bool applied=false;
                EnumWindows((h,_)=>{
                    try {
                        var s=new StringBuilder(512);
                        if(GetWindowText(h,s,s.Capacity)==0||!s.ToString().StartsWith(title,StringComparison.Ordinal))return true;
                        if(GetClassName(h,s,s.Capacity)==0||s.ToString()!="Chrome_WidgetWin_1")return true;
                        GetWindowThreadProcessId(h,out var pid);
                        using var p=Process.GetProcessById((int)pid);
                        if(!string.Equals(p.MainModule?.FileName,browser,StringComparison.OrdinalIgnoreCase))return true;
                        SendMessageTimeout(h,0x0080,IntPtr.Zero,small.Handle,2,300,out var r1);
                        SendMessageTimeout(h,0x0080,new IntPtr(1),large.Handle,2,300,out var r2);
                        process=pid;handle=h;applied=true;
                        return false;
                    }catch{return true;}
                },IntPtr.Zero);
                if(applied && i>=8)return;
            }
        }catch{ /* Favicon and shortcut remain available on unsupported hosts. */ }
    }
}
