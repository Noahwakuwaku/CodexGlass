# Codex Glass

[中文](README.md) · [Windows x64 installer](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.6/CodexGlass-Setup-0.1.6-x64.msi) · [Offline preview](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.6/CodexGlass-Preview-0.1.6.html)

Keep your wallpaper sharp in an empty chat. Start typing or open a conversation and the background softens. Adjust the sidebar and composer separately. Codex Glass is an independent Windows project, unaffiliated with OpenAI or Wallpaper Engine.

![Studio with the dusk wallpaper](docs/images/studio.png)

**Experimental v0.1.6.** The MSI uses a self-signed test certificate. Windows may report an unknown publisher. The first launch compiles the app locally with the [Windows x64 .NET SDK](https://dotnet.microsoft.com/download) 7 or later. Use a supported stable SDK. The runtime alone is insufficient. No end-to-end test on a live Windows client has been completed.

## Try it

Download the standalone HTML and open it in your browser. Switch between 首页 (empty chat) and 对话 (conversation) to preview reading mode. The preview runs offline without a desktop bridge. The interface is in Simplified Chinese.

![Reading mode with a conversation](docs/images/conversation.png)

The library includes six original vector landscapes. Import PNG, JPEG, WebP, MP4 or WebM files, or browse compatible local Wallpaper Engine projects. Video projects use the original video. Scene and Web projects use covers only. Project scripts are never executed. Settings and favorites are saved per wallpaper.

![Local library](docs/images/library.png)

Screenshots show the manager rendered with built-in artwork and simulated conversations.

## Apply and restore

1. Install the SDK and MSI. Choose a writable parent directory. Open Codex Glass from the Start menu and wait for the first-run checks.
2. Save your work and quit the official client, including its tray process. Choose a wallpaper, click 应用到 Codex and review the session prompt. Keep the intended desktop window visible.
3. Once 已同步 appears, slider changes sync to that wallpaper. Switching wallpapers or restarting the official client requires a fresh Apply. Turn off 阅读模式 for fixed blur.
4. Click 还原外观 to remove the style. Fully quit the official client to close the debugging port. Launch normally to return to the standard appearance.

**Security.** The optional theme session launches the official desktop client with a loopback debugging port. Other processes on your machine may be able to read or control that client. Use only on trusted devices and avoid sensitive media. Closing the manager or restoring the style leaves the port open. Local settings, file paths and session metadata are stored under `%LOCALAPPDATA%\CodexGlass`.

The bridge targets the Microsoft Store x64 OpenAI.Codex unified package with ChatGPT.exe. Updates can change the window structure. Other views in the same window may inherit the theme. When reporting issues, include only redacted diagnostics and version information.

[Build and test](docs/BUILD.md) · [Release notes](CHANGELOG.md)
