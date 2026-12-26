# Codex Glass v0.2.0

- 新增「启动与后台」。登录 Windows 时启动 Glass、同时启动 Codex 主题版、创建桌面快捷方式均需手动开启。
- 独立保存最后成功应用的主题和同步参数。浏览其他壁纸不影响恢复。还原外观会清除恢复记录。
- 托盘支持启动主题版、切换壁纸、暂停视频、切换阅读模式和还原。关闭工作台后可保留托盘，监听已确认窗口的刷新事件。
- 单文件 EXE 关闭内部压缩以降低后台专用内存，同时提供 ZIP。升级后先应用一次主题。完全退出官方客户端才能关闭调试端口。

### English

Optional Windows sign-in, a themed desktop shortcut, tray controls and recovery after a page reload. The last applied theme is stored separately from previews. Reapply once after upgrading. The ZIP contains the same uncompressed EXE. Fully quit the official client to close the debugging port.

## Codex Glass v0.1.9

预览壁纸后返回列表，刚才点开的壁纸会留在原来的屏幕位置。壁纸库和我的收藏分别记住本次浏览的搜索词、来源筛选和已加载范围。按 Esc 可从工作台返回来源列表，放大时先退出放大。

### English

Return from a preview to the same wallpaper and scroll position. The library and favorites each remember their search, filter and loaded results for this session. Press Esc to go back, or to leave an expanded preview first.

## Codex Glass v0.1.8

- 输入框玻璃底覆盖编辑区与操作栏，保留客户端原有的单行和多行圆角。兼容稍后加载的工具栏。
- 更新中英文说明，增加 Wallpaper Engine 视频主题预览和工坊项目类型说明。
- 从 v0.1.7 升级时，请关闭旧管理器，在新版中重新应用一次主题。

### English

The composer background now includes the toolbar and respects native corner radii. The updated guide shows how to use Wallpaper Engine video projects as Codex themes. Close the previous manager and reapply your theme once after updating.

## Codex Glass v0.1.7

- Windows x64 单文件版自带 .NET 10 运行时，下载后可直接打开。新增运行时声明和 SHA-256 校验文件。
- 图片和视频支持自动、铺满、完整、原大四种模式。按壁纸保存构图，窗口缩放时重新适配。
- 修复部分消息气泡背后的整行深色方底，以及窄窗口无法还原外观的问题。
- 阅读模式响应对话导航、缓存页面切换和延迟出现的消息。缩短模糊过渡，减少连续输入时的页面扫描。毛玻璃设为 0 时关闭背景滤镜。
- 修复离线 HTML 初始化失败。内置壁纸设置保存在浏览器中，本地文件仅在当前页面使用。

### English

This release adds a standalone Windows x64 executable, four wallpaper fit modes, faster reading-mode updates on conversation changes, and fixes for message backgrounds and offline startup. The desktop integration remains experimental. Reapply once after updating.

## Codex Glass v0.1.6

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
