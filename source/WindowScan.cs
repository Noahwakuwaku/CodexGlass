// One inventory per poll. Hidden windows are never selected implicitly.
internal sealed class WindowScan {
    public int Pages, Trusted, Loading, Hidden, Unknown, Failed, Visible, Focused;
    public void Mark(string state){
        switch(state){
            case "loading": Loading++;break;
            case "hidden": Hidden++;break;
            case "unknown": Unknown++;break;
            case "focused": Focused++;Visible++;break;
            case "visible": Visible++;break;
            default: Failed++;break;
        }
    }
    public bool Ready => Focused==1 || (Visible==1 && Focused==0 && Loading==0 && Failed==0);
    public string Reason() {
        if(Visible>1)return "W06  有多个主窗口。点重试后切到需要更换壁纸的窗口，保持几秒。";
        if(Hidden>0 && Visible==0)return "W04  主窗口处于隐藏状态。请还原 Codex 并与管理器并排，再重试。";
        if(Failed>0)return "W05  窗口连接中断或无响应。请等客户端恢复后重试。";
        if(Pages==0)return "W01  客户端尚未提供页面。请先打开 Codex 主窗口，再重试。";
        if(Trusted==0)return "W02  找不到受支持的应用页面。请确认已进入 Windows 桌面版 Codex 工作区。";
        if(Visible==1 && Loading==0)return "W03  窗口正在切换。请保持同一主窗口可见，稍后重试。";
        if(Loading>0)return "W03  页面仍在加载。等输入框出现后再重试。";
        return "W07  当前页面缺少可识别的主界面标记。请切到 Codex 对话页再试。";
    }
    public string Report()=>Reason()+$"\n\n页面 {Pages} · 应用页 {Trusted} · 可见 {Visible} · 隐藏 {Hidden} · 加载中 {Loading} · 未匹配 {Unknown} · 失败 {Failed}";
}
