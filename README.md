<p align="center"><img src="docs/images/logo.png" width="72" alt="Codex Glass"></p>
<h1 align="center">Codex Glass</h1>
<p align="center"><strong>打开新对话，看清风景。开始打字，让背景安静下来。</strong></p>
<p align="center">Windows x64 · 本地图片与视频 · Wallpaper Engine · 自适应阅读模式</p>
<p align="center">
  <a href="https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.7/CodexGlass-0.1.7-win-x64.exe"><strong>下载 Windows 免安装版</strong></a> 　
  <a href="https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.7/CodexGlass-Preview-0.1.7.html">下载离线体验版</a> 　
  <a href="https://github.com/Noahwakuwaku/CodexGlass/releases/latest">发布记录</a> 　
  <a href="README.en.md">English</a>
</p>

![Codex Glass 工作台，暮色湖畔壁纸与清透玻璃，右侧可分别调整背景、侧栏和输入框](docs/images/studio.png)

Codex Glass 是一个独立的 Windows 壁纸管理器。选一张照片、一段循环视频，或从六幅内置风景开始。你可以在工作台里预览玻璃效果，再决定是否把它临时应用到兼容的 Codex 桌面窗口。

## 同一张壁纸，两种阅读状态

| 空白新对话 | 输入或阅读时 |
| :---: | :---: |
| ![青屿微光，山脊与湖面清晰可见](docs/images/home.png) | ![同一壁纸在对话中变柔，气泡、文字和代码保持清晰](docs/images/conversation.png) |
| 点击输入框，背景仍然清晰 | 输入文字或打开已有对话，背景自动柔化 |

清空未发送的草稿后，背景会短暂停留再恢复清晰。喜欢固定效果，可以关闭「阅读模式」。侧栏和输入框的不透明度可以分开调整，消息气泡沿用客户端外观。

> 图片均为工作台截图，使用内置壁纸和模拟对话。官方客户端的实际效果取决于版本、主题和窗口布局。

## 先试一下

**只看效果**　下载 [离线 HTML](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.7/CodexGlass-Preview-0.1.7.html)，用 Edge 或 Chrome 打开。切换「首页」「对话」「纯壁纸」，再试试「清透」「柔雾」「深邃」。离线版不会连接客户端，导入的文件只在当前页面使用。

**直接运行**　下载 [Windows x64 EXE](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.7/CodexGlass-0.1.7-win-x64.exe)，双击打开管理器。运行时已包含，无需安装 .NET 或 SDK。文件未签名，Windows 可能提示未知发布者。可对照 [SHA-256 校验值](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.7/SHA256SUMS.txt) 核对下载文件。

## 从壁纸库到桌面

![内置壁纸库，从暮色湖畔、青屿微光到雾隐远山](docs/images/library.png)

- **本地素材**　支持 PNG、JPEG、WebP、MP4 和 WebM。视频静音循环，实际解码能力取决于浏览器和客户端。
- **Wallpaper Engine**　可读取本地 Video 项目的视频。Scene 和 Web 项目只使用可用封面，不执行项目脚本。
- **构图**　打开「画面适配与位置」。自动模式在铺满需要裁掉超过 25% 的面积时改为完整显示。也可以选「铺满」调整焦点、「完整」保留全图，或选「原大」避免放大小图。
- **收藏和参数**　每张壁纸单独保存构图与玻璃设置。导入路径、偏好和会话记录保存在 `%LOCALAPPDATA%\CodexGlass`。

## 应用和还原

> [!WARNING]
> **客户端联动是实验功能。** 确认启动后，官方客户端会开放本机调试端口。同机程序可能通过它读取或控制客户端。请仅在可信的个人设备上使用，避免选择敏感壁纸。**只有完全退出官方客户端才会关闭端口。** 还原外观或关闭管理器都不会关闭端口。

1. 在管理器中选好壁纸。保存工作，然后完全退出官方客户端，包括托盘进程。
2. 点击「应用到 Codex」，阅读提示并确认。窗口出现后，切到目标工作区并保持可见。
3. 看到「已同步」后，调整当前壁纸的滑块会自动生效。更换壁纸或升级管理器后，请重新应用一次。
4. 点击「还原外观」移除临时样式。结束使用时完全退出官方客户端，再从官方图标正常打开。

目前仅尝试连接 Windows x64 Microsoft Store 的 `OpenAI.Codex` 包内受支持的 `ChatGPT.exe`。样式可能同时影响同一窗口的 Chat 和 Work 页面。版本更新可能改变页面结构。当前版本经过离线自检和模拟页面回归测试，尚未完成真实客户端端到端验证。

<details>
<summary>连接失败、模糊不生效或想反馈问题</summary>

- 「本地预览」仅影响工作台。「会话已连接」表示连接可用。「已同步」表示当前壁纸参数已确认。
- W04 请还原主窗口，W06 请切回目标窗口，W07 请确认已进入 Codex 对话页。刷新客户端后请重新应用。
- 如果对话仍然清晰，检查「阅读模式」和「对话背景模糊」是否大于 0 px。固定模糊可以作为临时替代。
- 如果滚动或打字变慢，先换成静态图片，将「毛玻璃模糊」调到 0 px 关闭侧栏和输入框的背景滤镜，再逐步调高。
- [提交问题](https://github.com/Noahwakuwaku/CodexGlass/issues) 时请注明版本、错误码和复现步骤。请遮盖对话、账号、私人素材和路径，不要上传调试地址或会话文件。

</details>

[本地开发](START-HERE.md) · [构建和测试](docs/BUILD.md) · [更新记录](CHANGELOG.md)

Codex Glass 与 OpenAI 和 Wallpaper Engine 均无隶属关系。
