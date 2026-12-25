# Build and test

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
node source/make-preview.cjs CodexGlass-Preview-0.1.6.html
```

The optional browser tests require Playwright and Chromium. Set CHROME to an installed Chromium executable if needed. Run `node source/tests/reading.cjs` for a nested composer fixture and `node source/tests/browser.cjs` for the manager with a simulated local service. Neither test targets a real account. The separate render.py suite uses PyQt5 and PyQtWebEngine.

## Package the first-run MSI

Use x86-64 Linux with Bash, Python 3.11+, cryptography, libarchive.so.13, OpenSSL, GCC, GNU binutils with i386pep support and Node.js. From the root run `bash packaging/build.sh`. The script builds the Win32 GUI launcher, runs simulations, assembles the MSI, checks the cabinet and emits the MSI, offline HTML and SHA-256 sums in dist/.

The template stores MSI database tables and a bitmap. The launcher and cabinet are rebuilt from source. The build creates a temporary test signing key in memory. It does not install a trust root or ship a private key. Each build has a new certificate and package identifiers, so its hash differs. Signature verification here does not establish trusted publisher status.

To test on Windows, use a clean x64 user profile. Try a custom folder, restart the manager, verify the SDK and runtime checks, and test uninstall with non-sensitive sample media. Run live theme tests only on a trusted machine. Never publish a real session file or unredacted screenshot.
