<p align="center"><img src="docs/images/logo.png" width="72" alt="Codex Glass"></p>
<h1 align="center">Codex Glass</h1>
<p align="center">Adaptive wallpaper and frosted glass for Codex on Windows. Local images, video and Wallpaper Engine previews.</p>
<p align="center">
  <a href="https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.7/CodexGlass-0.1.7-win-x64.exe"><strong>Download for Windows x64</strong></a> ·
  <a href="https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.7/CodexGlass-Preview-0.1.7.html">Offline demo</a> ·
  <a href="https://github.com/Noahwakuwaku/CodexGlass/releases/latest">Releases</a> ·
  <a href="README.md">简体中文</a>
</p>

![Studio with a clear dusk wallpaper, a translucent sidebar and independent glass controls](docs/images/studio.png)

Open a new chat to see the landscape. Start typing or open a conversation and the background softens. Clear the unsent draft and the view returns. Turn off 阅读模式 to use a fixed blur.

| Empty chat | Reading a conversation |
| :---: | :---: |
| ![Sharp wallpaper](docs/images/home.png) | ![Soft wallpaper with sharp text](docs/images/conversation.png) |

Screenshots use built-in artwork and simulated messages. The interface is in Simplified Chinese. Actual client layouts vary by version.

## Try it

- **Preview only** — Open the downloaded HTML in Chrome or Edge. Switch between 首页, 对话 and 纯壁纸. The demo runs locally without connecting to the desktop client. Imported files last until the page closes.
- **Windows x64** — Run the standalone EXE. The .NET runtime is bundled. The file is unsigned, so Windows may show an unknown publisher warning. Check the [SHA-256 sums](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.7/SHA256SUMS.txt) before running it.

![Six original built-in landscapes in the library](docs/images/library.png)

Add PNG, JPEG, WebP, MP4 or WebM files. Videos loop silently where supported. Wallpaper Engine Video projects use local video files. Scene and Web projects use covers only. Project scripts never run.

Under 画面适配与位置, Auto shows the full image when filling the window would crop more than 25% of its area. Choose 铺满 to fill, 完整 to fit or 原大 to prevent upscaling. Each wallpaper remembers its settings. Paths, preferences and session metadata are stored under `%LOCALAPPDATA%\CodexGlass`.

## Apply and restore

> [!WARNING]
> Live integration is experimental. Confirming a session starts the official client with a local debugging port. Other programs on the same machine could use it to read or control the client. Use only on a trusted personal device. **Fully quit the official client to close the port.** Restoring the appearance or closing the manager leaves the port open.

1. Choose a wallpaper, save your work and fully quit the official client, including the tray process.
2. Click 应用到 Codex and review the prompt. Keep the intended workspace visible. Once 已同步 appears, adjustments to that wallpaper sync automatically.
3. Apply again after changing wallpapers or upgrading. 还原外观 removes the temporary theme. Fully quit the official client, then reopen it normally.

Only compatible Windows x64 Microsoft Store builds using ChatGPT.exe in the OpenAI.Codex package are targeted. Changes may also appear in Chat and Work within the same window. Tests cover offline fixtures and simulated pages. End-to-end testing with a live client is still pending.

[Build and test](docs/BUILD.md) · [Release notes](CHANGELOG.md) · [Report a problem](https://github.com/Noahwakuwaku/CodexGlass/issues)

Please omit private conversations, session files, debugging addresses and media paths from reports. This independent project is unaffiliated with OpenAI and Wallpaper Engine.
