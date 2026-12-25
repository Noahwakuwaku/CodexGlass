# Codex Glass · Windows 本地开发

解压到可写目录，例如 D 盘的 Projects。用 Codex 打开包含本文件、`source` 和 `packaging` 的整个 `CodexGlass` 文件夹。只要预览界面就直接打开 `dist` 里的 HTML，无需安装。

## 从源码运行

1. 确认安装 Windows x64 完整 .NET SDK 7 或更高版本，优先选受支持的稳定版本。用 `dotnet --list-sdks` 确认。开发时无需先装 MSI。
2. 双击 `Run-Local.cmd` 编译、自检并启动管理器。开发脚本会显示编译窗口。下次可以直接双击 `out\CodexGlass.exe`。修改前端或 C# 后需关闭之前的本地版本并重新编译。
3. 只编译和自检时，在项目根目录的 PowerShell 运行 `.\Run-Local.cmd --test`。前端测试需要 Node.js 20 或更高版本，见 [测试说明](docs/BUILD.md)。
4. 本地版与已安装版共用 `%LOCALAPPDATA%\CodexGlass` 下的用户配置，避免同时运行。真实应用主题会开启本机调试端口，请先阅读 [使用前须知](README.md)。完全退出官方客户端才会关闭该端口。

## 继续开发

- `source/ui/glass.js` 处理清晰与模糊切换、输入框玻璃和主题清理。`source/ui/app.js` 管理壁纸库与参数同步。前端作为资源嵌入程序集。
- `source/Bridge.cs` 和 `source/Program.cs` 负责客户端连接及本地服务。`source/tests` 包含离线测试。MSI 打包脚本在 `packaging`，使用 Linux 构建环境。
- 优先在 Windows 真机复测空白新对话、中文输入、发送和回复、清空草稿、退出管理器后重新连接，再观察滑块是否生效以及输入框是否仍有深色方底。记录版本与错误码，避免分享原始会话或个人壁纸。
- `dist` 中是 v0.1.6 的离线预览、测试自签名 MSI 和校验文件。源码编译会更新 `out`，不会修改这些附件。

## Git 记录

压缩包保留了 .git，请完整解压。执行 `git status` 和 `git log -2 --oneline` 检查本地项目。`main` 在 `v0.1.6` 基础上补充了开发入口和文档。没有配置远程地址，也不会自动上传。

[同名公开仓库](https://github.com/Noahwakuwaku/CodexGlass) 目前只有独立的初始化提交。若以后决定同步，先核对两边历史并合并 README，避免强制推送。不要提交个人设置、调试会话、密钥或私有壁纸。
