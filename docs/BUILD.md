# Build and test

## Portable Windows release

On Windows x64 use PowerShell 7, the .NET 10 SDK, Node.js 20+ and a connection to NuGet.org. Run `./packaging/release.ps1` from the repository root. The script downloads the Windows runtime packs, publishes a self-contained executable, runs its offline checks, and generates a ZIP, HTML preview, license, runtime notices and SHA-256 sums in `out/release-<version>/`. The ZIP contains the same EXE. Internal bundle compression is disabled to reduce the tray process's private memory. The additional `-NoRestore` switch reuses a matching local restore. Publishing to GitHub is a separate step.

Run the EXE with `--tray-test` to exercise the tray message loop for about ten seconds under an isolated profile. The test reports process CPU time, working set and private bytes for eight idle seconds after warm-up. Redirect standard output to a file for the Windows GUI build. This excludes the workbench, client and video playback. The regular `--self-test` uses a simulated client and creates test shortcuts only in its temporary folder.

For a live test on a trusted Windows account, apply a built-in theme and preview another without applying it. Enable the themed shortcut, exit the client completely, and verify the shortcut restores the applied theme. Check the tray controls, refresh the same visible window and then restore the original appearance. Verify the theme stays removed after another reload. Test sign-in separately with and without automatic client launch. Disable both shortcuts before removing the executable. Fully quit the official client to close the debugging port.

Run `node source/tests/screenshots.cjs` with Playwright and Chromium to recreate the README previews. The test records a short WebM from the built-in artwork and loads it through a simulated Workshop entry. No personal wallpapers or account data are used.

## Windows x64

Use a complete Windows .NET SDK 7 or later with Windows Desktop and ASP.NET Core targeting packs. In PowerShell at the repository root, run the following commands.

```powershell
$major = (dotnet --version).Split('.')[0]
dotnet publish source/Glass.csproj -c Release -o out --configfile source/NuGet.Config "-p:GlassMajor=$major"
if ($LASTEXITCODE -ne 0) { throw "Build failed" }
dotnet out/CodexGlass.dll --self-test
if ($LASTEXITCODE -ne 0) { throw "Self-check failed" }
.\out\CodexGlass.exe
```

The test uses a temporary profile and simulated requests. It does not start the official client. Publishing directly skips the MSI first-run launcher.

## Front end

Run from the root with Node.js 20 or later.

```sh
node source/tests/ui.cjs
node source/tests/pages.cjs
node source/tests/windows.cjs
node source/make-preview.cjs CodexGlass-Preview.html
```

The optional browser tests require Playwright and Chromium. Set CHROME to an installed Chromium executable if needed. Run `node source/tests/reading.cjs` for nested composers and message backgrounds, `node source/tests/browser.cjs` for the manager with a simulated local service and `node source/tests/fit.cjs` for generated offline HTML, image and video fitting, resize and cleanup. These tests use isolated fixtures. The separate render.py suite uses PyQt5 and PyQtWebEngine.

Run `node source/tests/composer.cjs` to check toolbar coverage and multiline layout at three widths. With `COMPARE_017=1` and the v0.1.7 tag available, it also captures the previous behavior and the in-place upgrade in `out/`.

Run `node source/tests/gallery.cjs` to check scroll restoration in a 448-item fixture, including independent search and filter settings, favorites, expanded previews and window resizing.

Run `node source/tests/startup.cjs` to check the startup settings, consent, cancellation and tray updates with a simulated service at five window sizes.

## Optional legacy first-run MSI

Use x86-64 Linux with Bash, Python 3.11+, cryptography, libarchive.so.13, OpenSSL, GCC, GNU binutils with i386pep support and Node.js. From the root run `bash packaging/build.sh`. The script builds the Win32 GUI launcher, runs simulations, assembles the MSI, checks the cabinet and emits the MSI, offline HTML and SHA-256 sums in dist/.

The template stores MSI database tables and a bitmap. The launcher and cabinet are rebuilt from source. The build creates a temporary test signing key in memory. It does not install a trust root or ship a private key. Each build has a new certificate and package identifiers, so its hash differs. Signature verification here does not establish trusted publisher status.

To test on Windows, use a clean x64 user profile. Try a custom folder, restart the manager, verify the SDK and runtime checks, and test uninstall with non-sensitive sample media. Run live theme tests only on a trusted machine. Never publish a real session file or unredacted screenshot.
