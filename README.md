# Codex Glass · Codex 主题自定义工具

**把 Wallpaper Engine 壁纸用作 Windows 版 Codex 的动态主题。**

在 Codex Glass 里选一张已下载的创意工坊壁纸，调好侧栏和输入框的透明度，再把主题应用到 Codex。打开已有对话时，背景自动虚化，文字和代码保持清晰。

**[下载 Windows x64 免安装版](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.9/CodexGlass-0.1.9-win-x64.exe)**　·　[下载离线预览](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.9/CodexGlass-Preview-0.1.9.html)　·　[更新记录](https://github.com/Noahwakuwaku/CodexGlass/releases/latest)　·　[English](README.en.md)

![Wallpaper Engine 视频主题预览](https://cdn.jsdelivr.net/gh/Noahwakuwaku/CodexGlass@v0.1.8/docs/images/workshop.webp)

*工作台预览使用自制视频和模拟工坊项目。[单独查看预览图](docs/images/workshop.webp)*

## 把创意工坊壁纸应用到 Codex

1. 在 Steam 中订阅 Wallpaper Engine 壁纸，等文件下载完成。想要动态背景，请选 **Video（视频）** 类型。
2. 双击下载的 EXE，打开「壁纸库」，点击「刷新」。在「视频」中选中壁纸，切换「首页」和「对话」查看效果。
3. 保存工作，完全退出官方客户端，包括托盘进程。点击「应用到 Codex」，阅读提示并确认。重新打开后，让目标工作区保持可见。
4. 看到「已同步」后，可直接调节当前主题。更换壁纸或升级版本后，需重新应用一次。

挑选壁纸时，按 **Esc** 返回刚才浏览的位置。壁纸库和收藏夹分别记住本次浏览的搜索词和筛选条件。放大预览时，第一次按 Esc 退出放大。

> [!WARNING]
> 应用主题会开启本机调试端口，同机程序可能借此读取或控制官方客户端。仅在可信的个人设备上使用。点击「还原外观」可移除主题，**完全退出官方客户端**才能关闭端口。

### 哪些壁纸可以用？

| 来源 | 在 Codex 里的效果 |
| --- | --- |
| Wallpaper Engine · Video | MP4、WebM 静音循环播放 |
| Wallpaper Engine · Scene / Web | 显示项目封面，不运行实时场景、交互或网页脚本。没有可用封面时会跳过 |
| 本地文件 | 支持 PNG、JPEG、WebP、MP4 和 WebM |
| 内置主题 | 六幅矢量风景，无需安装 Wallpaper Engine |

## 让主题适合长时间阅读

![对话中的背景虚化和玻璃输入框](https://cdn.jsdelivr.net/gh/Noahwakuwaku/CodexGlass@v0.1.8/docs/images/reading.webp)

- **阅读模式**　新对话保持清晰，开始输入或打开历史会话时自动虚化。关闭后可设置固定模糊强度。
- **玻璃效果**　分别调整侧栏和输入框的不透明度。输入框的玻璃底覆盖文字区和整排操作按钮。
- **画面构图**　竖图或超宽图可以选择「完整」保留全图，也可以选「铺满」再移动焦点。每张壁纸单独记住设置。

<details>
<summary>系统要求、性能与常见问题</summary>

- Windows x64 免安装版自带 .NET 运行时。程序未签名，Windows 可能提示未知发布者。[核对 SHA-256](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.9/SHA256SUMS.txt)
- 客户端联动仍属实验功能，目前仅支持部分 Microsoft Store 版本的 `OpenAI.Codex` 统一客户端。样式可能同时影响 Chat 和 Work。客户端更新后可能需要重新适配。
- 离线 HTML 可用 Edge 或 Chrome 打开，只预览内置和手动选择的文件。扫描 Steam 目录和应用主题需要 EXE。
- 如果滚动或输入变慢，先换静态图片，并将「毛玻璃模糊」设为 0 px。视频解码能力取决于浏览器和客户端。
- W04 请还原主窗口，W06 请切回目标窗口，W07 请确认已进入对话页。反馈时请隐藏私人内容、调试地址与素材路径。
- 偏好、导入路径和会话记录保存在 `%LOCALAPPDATA%\CodexGlass`。

</details>

[本地开发](START-HERE.md) · [构建与测试](docs/BUILD.md) · [反馈问题](https://github.com/Noahwakuwaku/CodexGlass/issues)

## 开源许可

Codex Glass 采用 [MIT 许可证](LICENSE) 开源。第三方壁纸仍按原作者的许可使用。Windows 版随附的 .NET 运行时许可与声明见发布页的 `DOTNET-NOTICES.txt`。

独立项目，与 OpenAI 和 Wallpaper Engine 均无隶属关系。
