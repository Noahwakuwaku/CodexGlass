# Build the public Windows x64 EXE and offline preview. Does not publish to GitHub.
param([switch]$NoRestore)
$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $version=([xml](Get-Content source/Glass.csproj -Raw)).Project.PropertyGroup.Version
    if ((dotnet --version) -notmatch '^10\.') {throw 'Use the .NET 10 SDK.'}
    $out=Join-Path $PWD "out/release-$version"
    $stage=Join-Path $PWD 'out/single-file'
    New-Item -ItemType Directory -Force -Path $out,$stage | Out-Null
    $options=@('-r','win-x64','-p:GlassMajor=10','-p:SelfContained=true',
        '-p:PublishSingleFile=true','-p:EnableCompressionInSingleFile=false',
        '-p:IncludeNativeLibrariesForSelfExtract=true')
    if (!$NoRestore) {
        dotnet restore source/Glass.csproj --configfile source/NuGet.Config --source https://api.nuget.org/v3/index.json @options
        if ($LASTEXITCODE) {throw 'Restore failed'}
    }
    dotnet publish source/Glass.csproj --no-restore -c Release -o $stage @options -p:DebugType=None -p:DebugSymbols=false -p:IsTransformWebConfigDisabled=true -p:UseSharedCompilation=false
    if ($LASTEXITCODE) {throw 'Publish failed'}
    $exe="CodexGlass-$version-win-x64.exe"
    $html="CodexGlass-Preview-$version.html"
    $notices='DOTNET-NOTICES.txt'
    Copy-Item -LiteralPath "$stage/CodexGlass.exe" -Destination "$out/$exe"
    $test=Start-Process -FilePath "$out/$exe" -ArgumentList '--self-test' -WorkingDirectory $out -WindowStyle Hidden -Wait -PassThru -RedirectStandardOutput "$stage/check.log" -RedirectStandardError "$stage/error.log"
    Get-Content "$stage/check.log"
    if ($test.ExitCode -ne 0) {Get-Content "$stage/error.log"; throw 'Single-file self-test failed'}
    node source/make-preview.cjs "$out/$html"
    if ($LASTEXITCODE) {throw 'Offline preview failed'}
    $assets=Get-Content source/obj/project.assets.json -Raw | ConvertFrom-Json
    $packs=@(foreach ($dep in $assets.project.frameworks.PSObject.Properties.Value.downloadDependencies) {
        if ($dep.name -match '^Microsoft\.(NETCore|AspNetCore|WindowsDesktop)\.App\.Runtime\.win-x64$') {
            $dep.name.ToLowerInvariant()+'/'+$dep.version.Split(',')[0].TrimStart('[')
        }
    })
    if ($packs.Count -ne 3) {throw 'Unexpected runtime packs'}
    $terms=foreach ($pack in $packs) {
        $folder=$assets.packageFolders.PSObject.Properties.Name | ForEach-Object {Join-Path $_ $pack} | Where-Object {Test-Path $_} | Select-Object -First 1
        $files=Get-ChildItem -LiteralPath $folder -File | Where-Object {$_.Name -match '^(LICENSE(\.txt)?|THIRD-PARTY-NOTICES\.TXT)$'}
        if (!$files) {throw "Missing notices for $pack"}
        foreach ($file in $files) {
            "$pack / $($file.Name)"
            [IO.File]::ReadAllText($file.FullName)
        }
    }
    [IO.File]::WriteAllLines("$out/$notices",[string[]]$terms,[Text.UTF8Encoding]::new($false))
    Copy-Item -LiteralPath 'LICENSE' -Destination "$out/LICENSE.txt"
    # Compress the download instead of inflating the runtime into private memory on every launch.
    $zip="CodexGlass-$version-win-x64.zip"
    Compress-Archive -LiteralPath "$out/$exe","$out/LICENSE.txt","$out/$notices" -DestinationPath "$out/$zip" -Force
    $hashes=foreach ($name in @($exe,$zip,$html,$notices,'LICENSE.txt')) {
        (Get-FileHash -LiteralPath "$out/$name" -Algorithm SHA256).Hash.ToLowerInvariant()+'  '+$name
    }
    Set-Content -LiteralPath "$out/SHA256SUMS.txt" -Value $hashes -Encoding ascii
    Write-Output $out
} finally { Pop-Location }
