# Codex Glass 本地开发

想直接使用，请在 [Releases](https://github.com/Noahwakuwaku/CodexGlass/releases/latest) 下载 Windows x64 EXE 或离线 HTML。GitHub 的 Source code 压缩包只包含源码。

## 从源码运行

1. 在 Windows x64 安装完整的 .NET SDK，建议使用 .NET 10。用 `dotnet --list-sdks` 确认。
2. 双击 `Run-Local.cmd` 编译、自检并启动管理器。下次可以直接打开 `out\CodexGlass.exe`。修改前端或 C# 后需关闭之前的本地版本并重新编译。
3. 只编译和自检时，在项目根目录运行 `.\Run-Local.cmd --test`。前端测试和离线 HTML 构建需要 Node.js 20 或更高版本，见 [测试说明](docs/BUILD.md)。
4. 开发版与发布版共用 `%LOCALAPPDATA%\CodexGlass` 下的用户配置，请避免同时运行。真实应用主题会开启本机调试端口，请先阅读 [使用说明](README.md)。完全退出官方客户端才会关闭该端口。

## 开发与验证

- `source/ui/glass.js` 处理壁纸适配、阅读模式、输入框玻璃与主题清理。`source/ui/app.js` 管理壁纸库与参数同步。前端作为资源嵌入程序集。
- `source/Bridge.cs` 和 `source/Program.cs` 负责客户端连接及本地服务。`source/tests` 包含离线测试。`packaging/release.ps1` 生成 Windows 单文件发布版和离线预览。
- 真机验证时请试空白新对话、中文输入、清空草稿、快速切换已有会话、长对话滚动及重新应用。分别使用静态图片和视频，记录模糊值与客户端版本。
- 分享错误码或脱敏统计即可。请勿提交私人壁纸、调试地址、会话文件或密钥。
