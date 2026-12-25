@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
set "major="
for /f "tokens=1 delims=." %%V in ('dotnet --version 2^>nul') do set "major=%%V"
if not defined major goto sdk
if %major% LSS 7 goto sdk
echo Building Codex Glass for Windows x64...
dotnet publish "source\Glass.csproj" -c Release -o "out" --configfile "source\NuGet.Config" "-p:GlassMajor=%major%"
if errorlevel 1 goto fail
echo Running offline self-test...
dotnet "out\CodexGlass.dll" --self-test
if errorlevel 1 goto fail
if /i "%~1"=="--test" goto done
start "" "%CD%\out\CodexGlass.exe"
if errorlevel 1 goto fail
:done
popd
exit /b 0
:sdk
echo Install the full Windows x64 .NET SDK 7 or later from https://dotnet.microsoft.com/download
:fail
echo Build or self-test failed. Check the SDK and close any previous local build.
popd
if /i not "%~1"=="--test" pause
exit /b 1
