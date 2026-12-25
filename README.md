<p align="center"><img src="docs/images/logo.png" width="76" alt="Codex Glass"></p>
<h1 align="center">Codex Glass</h1>
<p align="center">新对话看风景，开始打字就让背景柔下来。</p>
<p align="center"><a href="https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.6/CodexGlass-Setup-0.1.6-x64.msi"><b>下载 Windows x64 安装包</b></a>　·　<a href="https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.6/CodexGlass-Preview-0.1.6.html">离线体验</a>　·　<a href="README.en.md">English</a></p>

![工作台，清晰的暮色湖畔背景和柔雾玻璃侧栏](docs/images/studio.png)

Codex Glass 是一款独立开发的 Windows 壁纸管理器。它能预览本地图片、循环视频和 Wallpaper Engine 素材，并在兼容的 ChatGPT / Codex 桌面窗口里临时应用玻璃效果。项目与 OpenAI、Wallpaper Engine 均无隶属关系。

> **v0.1.6 实验版**　首次启动需要 [Windows x64 .NET SDK](https://dotnet.microsoft.com/download) 7 或更高版本，建议优先使用受支持的稳定版。安装包采用测试自签名，Windows 可能提示未知发布者。尚未在真实 Windows 客户端完成端到端验证。

## 先试试阅读模式

下载上面的离线 HTML 并用浏览器打开。切换「首页」和「对话」，或拖动「对话背景模糊」滑块。离线版不启动服务，也不连接客户端。

| 状态 | 默认效果 |
| --- | --- |
| 新对话，没有草稿 | 背景清晰。点击输入框不会触发模糊 |
| 开始输入、已有消息或正在回复 | 只模糊背景，默认 10 px。删除未发送的草稿后短暂等待，以免发送时闪烁 |
| 关闭阅读模式 | 使用固定的背景模糊强度 |
| 调整毛玻璃 | 单独控制侧栏和输入框，文字保持清晰 |

![对话预览，阅读模式下的青屿微光壁纸](docs/images/conversation.png)

## 壁纸库

六款内置矢量风景可直接使用。也可以导入 PNG、JPEG、WebP、MP4 和 WebM，按来源筛选、搜索、收藏。滚动时每次追加 40 张卡片。每张壁纸单独保存遮罩、模糊、透明度和构图。

![壁纸库中的六款内置风景](docs/images/library.png)

以上截图来自管理器前端的离屏渲染，使用内置壁纸与模拟会话。实际客户端界面会因版本、主题和窗口结构而异。

| Wallpaper Engine 本地项目 | 使用方式 |
| --- | --- |
| Video | 使用本地视频文件，静音循环。解码能力取决于宿主 |
| Scene / Web | 仅使用可用的封面，不执行项目脚本或载入 scene.pkg |
| 其他 | 尝试读取提供的图片封面。没有可用封面的项目会跳过 |

## 安装和使用

1. 安装完整的 x64 .NET SDK。只有运行时无法完成首次构建。关闭旧管理器，运行 MSI，选择磁盘和文件夹。选择 D 盘的 Apps 目录后会安装到 `D:\Apps\CodexGlass`。
2. 从开始菜单打开 Codex Glass。图形启动器在本机完成编译和离线自检。编译失败可查看安装目录下的 `App016\FirstRun.log`。
3. 选择一张壁纸。先保存工作，完全退出官方客户端，包括托盘。点击「应用到 Codex」，阅读提示并决定是否启动临时主题会话。主窗口出现后，切到目标工作区并保持可见。
4. 看到「已同步」后，在同一壁纸上拖动滑块会自动同步。更换壁纸需要再次应用。关闭管理器后，已加载的主题仍可运行。重新打开管理器会检查之前的主题。
5. 「还原外观」移除当前窗口的临时样式。**关闭本机调试端口必须完全退出官方客户端**。从官方图标正常打开后，主题不会自动恢复。

> **使用前须知**　应用主题时，工具会按用户确认启动带本机调试端口的桌面客户端。同机程序可能通过该端口读取或控制客户端。只在可信的个人设备上使用。壁纸也会对目标窗口可用，请勿选择敏感素材。关闭管理器或还原外观都不会关闭调试端口。

## 兼容范围与排查

- 仅支持符合代码中包身份、路径和本机端口检查的 Windows x64 Microsoft Store 统一客户端。目前识别 OpenAI.Codex 包内的 ChatGPT.exe。客户端更新可能导致匹配失效。主题可能同时影响同一窗口的 Chat 或 Work 页面。
- 主界面没有变化时，先检查「本地预览」「会话已连接」和「已同步」的区别。完全退出或刷新客户端后，请重新应用一次。调整对话模糊时请在有消息的页面观察。
- 看到 W04 时还原主窗口，W06 时切回目标窗口，W07 表示界面结构未识别。反馈时请附版本、错误码和脱敏后的统计行，避免上传聊天记录、调试地址、素材路径或会话文件。
- 导入路径、偏好和连接记录在 `%LOCALAPPDATA%\CodexGlass`。卸载后保留个人配置及原始素材。

[构建与测试](docs/BUILD.md) · [版本记录](CHANGELOG.md) · [发布附件](https://github.com/Noahwakuwaku/CodexGlass/releases/tag/v0.1.6)
