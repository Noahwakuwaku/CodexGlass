# Codex Glass v0.1.6

### 阅读模式与玻璃效果

- 空白新对话保持清晰，输入或打开已有对话时柔化背景。可切回固定模糊。
- 同一素材调整参数时复用现有播放器。拖动停止 280 毫秒后合并同步，避免每个滑块事件都触发一次连接。
- 针对嵌套输入框容器只保留一层圆角玻璃，减少方形深色底板。
- 重新打开管理器后核对已应用主题，连接断开时提示重新应用。

### 下载与兼容性

Windows x64 安装包首次启动需要 .NET SDK 7 或更高版本。离线 HTML 可在浏览器中体验工作台。SHA256SUMS.txt 提供两个附件的校验值。

MSI 使用测试自签名。已检查安装包结构并运行离线模拟测试，尚未在真实 Windows 客户端验证。启用主题后必须完全退出官方客户端才能关闭本机调试端口。

### English

Reading mode preserves a sharp background in empty chats and softens it while typing or reading. This build adjusts nested composer styling and syncs slider changes after a successful Apply. First launch requires the x64 .NET SDK 7 or later. The MSI is test-signed. The live Windows integration remains experimental. Fully exit the official client to close the local debugging port.
