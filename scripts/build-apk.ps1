param(
  [ValidateSet('debug', 'release')]
  [string]$Variant = 'debug'
)

$ErrorActionPreference = 'Stop'

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$AndroidDir = Join-Path $ProjectRoot 'android'
$OutputDir = Join-Path $ProjectRoot 'output'

$env:ANDROID_HOME = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { 'C:\Users\Eyzen\AppData\Local\Android\Sdk' }
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:JAVA_HOME = if ($env:JAVA_HOME) { $env:JAVA_HOME } else { 'C:\Program Files\Android\Android Studio\jbr' }
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"

if (-not (Test-Path "$AndroidDir\gradlew.bat")) {
  Write-Host "android/ yok. Once: npm run prebuild"
  exit 1
}

if (-not (Test-Path $OutputDir)) {
  New-Item -ItemType Directory -Path $OutputDir | Out-Null
}

# Eski uzun-yol .cxx cache. C:\rn sadece cmake ara cikti.
if (Test-Path 'C:\rn') { Remove-Item 'C:\rn' -Recurse -Force -ErrorAction SilentlyContinue }
Get-ChildItem (Join-Path $ProjectRoot 'node_modules') -Directory -ErrorAction SilentlyContinue | ForEach-Object {
  $cxx = Join-Path $_.FullName 'android\.cxx'
  if (Test-Path $cxx) { Remove-Item $cxx -Recurse -Force -ErrorAction SilentlyContinue }
}
$appCxx = Join-Path $AndroidDir 'app\.cxx'
if (Test-Path $appCxx) { Remove-Item $appCxx -Recurse -Force -ErrorAction SilentlyContinue }

# SDK ninja (1.10) 260 karakterde patlar. 1.12 longPathAware olanini kullan.
$Ninja = Join-Path $ProjectRoot 'tools\ninja.exe'
$SdkNinja = Join-Path $env:ANDROID_HOME 'cmake\3.22.1\bin\ninja.exe'
if ((Test-Path $Ninja) -and (Test-Path $SdkNinja)) {
  $bak = Join-Path $env:ANDROID_HOME 'cmake\3.22.1\bin\ninja-sdk-orig.exe'
  if (-not (Test-Path $bak)) {
    try { Copy-Item $SdkNinja $bak } catch { Write-Host "ninja backup skip: $_" }
  }
  try {
    Copy-Item $Ninja $SdkNinja -Force
    Write-Host "ninja -> long path ($(& $Ninja --version))"
  } catch {
    Write-Host "ninja replace skipped (locked): $_"
  }
}

Set-Location $AndroidDir
$Task = if ($Variant -eq 'release') { 'assembleRelease' } else { 'assembleDebug' }
Write-Host "Building $Task ..."
& .\gradlew.bat $Task --no-daemon "-PreactNativeArchitectures=arm64-v8a"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$ApkDir = Join-Path $AndroidDir "app\build\outputs\apk\$Variant"
$Apk = Get-ChildItem -Path $ApkDir -Filter '*.apk' -Recurse -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 1

if (-not $Apk) {
  Write-Host "APK bulunamadi: $ApkDir"
  exit 1
}

$Dest = Join-Path $OutputDir "Zing-$Variant.apk"
Copy-Item $Apk.FullName $Dest -Force
Write-Host ""
Write-Host "OK -> $Dest"
Write-Host "Size: $([math]::Round($Apk.Length / 1MB, 1)) MB"
