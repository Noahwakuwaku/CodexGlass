# Codex Glass · Theme editor for Codex

**Use Wallpaper Engine video wallpapers as animated themes in Codex for Windows.**

Pick a downloaded Steam Workshop wallpaper, adjust the transparency of the sidebar and composer, then apply the theme to Codex. Reading mode softens the background when you start typing or open a conversation, keeping text and code sharp.

**[Download for Windows x64](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.9/CodexGlass-0.1.9-win-x64.exe)** · [Offline demo](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.9/CodexGlass-Preview-0.1.9.html) · [Release notes](https://github.com/Noahwakuwaku/CodexGlass/releases/latest) · [简体中文](README.md)

![Wallpaper Engine video theme in Codex Glass](https://cdn.jsdelivr.net/gh/Noahwakuwaku/CodexGlass@v0.1.8/docs/images/workshop.webp)

*Studio preview using an original video and a simulated Workshop project. [View the image separately](docs/images/workshop.webp).*

## Apply a Wallpaper Engine theme

1. Subscribe to a wallpaper in Steam Workshop and wait for it to download. Choose a **Video** project for motion.
2. Run the portable EXE. Open 壁纸库 (Library), click 刷新 (Refresh) and choose a wallpaper from 视频 (Videos). Switch between 首页 (Home) and 对话 (Conversation) to preview both states.
3. Save your work and fully exit the official client, including the tray process. Click 应用到 Codex (Apply), review the prompt and confirm. Keep the target workspace visible as it opens.
4. Once 已同步 (Synced) appears, adjustments to the current theme sync automatically. Apply again when switching wallpapers or upgrading versions.

Press **Esc** to return to the wallpaper you just opened. The library and favorites keep their own search and filter settings for this session. If the preview is expanded, the first Esc closes the expanded view.

> [!WARNING]
> Applying a theme opens a local debugging port. Other programs on the computer could use it to read or control the official client. Use only on a trusted personal device. 还原外观 (Restore) removes the theme. **Fully quit the official client to close the port.**

### Supported sources

| Source | In Codex |
| --- | --- |
| Wallpaper Engine · Video | MP4 or WebM, muted and looped |
| Wallpaper Engine · Scene / Web | Cover image only. No live scenes, interactions or scripts. Projects without a usable cover are skipped |
| Local files | PNG, JPEG, WebP, MP4 and WebM |
| Built-in themes | Six vector landscapes, no Wallpaper Engine required |

## Tune the theme for reading

![Reading mode with a softer wallpaper and a translucent composer](https://cdn.jsdelivr.net/gh/Noahwakuwaku/CodexGlass@v0.1.8/docs/images/reading.webp)

- **Reading mode** keeps empty chats clear and softens the background as you type or read. Turn it off to use a fixed blur.
- **Glass controls** adjust sidebar and composer opacity separately. One continuous panel surrounds the editor and its controls.
- **Framing** lets you fit the entire image or fill the window and reposition the crop. Each wallpaper remembers its own settings.

<details>
<summary>Requirements and troubleshooting</summary>

- The Windows x64 EXE includes the .NET runtime. The app is unsigned. Windows may show an unknown publisher warning. [Verify SHA-256](https://github.com/Noahwakuwaku/CodexGlass/releases/download/v0.1.9/SHA256SUMS.txt)
- Desktop integration is experimental. Only compatible Microsoft Store versions of the unified `OpenAI.Codex` package are supported. The theme can also appear in Chat and Work. Client updates may change the layout.
- Open the offline HTML in Chrome or Edge to preview built-in and manually selected files. Steam discovery and desktop integration require the EXE. The interface is in Simplified Chinese.
- For slower devices try a static image and set 毛玻璃模糊 to 0 px. Video support depends on the host decoder.
- W04 means the main window is hidden. For W06, focus the desired workspace. For W07, open a Codex conversation. Omit private messages, file paths and debugging addresses from reports.
- Preferences, imported paths and session metadata are stored in `%LOCALAPPDATA%\CodexGlass`.

</details>

[Build and test](docs/BUILD.md) · [Report an issue](https://github.com/Noahwakuwaku/CodexGlass/issues)

## License

Codex Glass is open source under the [MIT License](LICENSE). Third-party wallpapers remain subject to their creators’ terms. See `DOTNET-NOTICES.txt` in each Windows release for the bundled .NET runtime licenses and notices.

Independent project, unaffiliated with OpenAI or Wallpaper Engine.
