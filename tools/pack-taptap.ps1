# 打包上传包：先构建，再把 dist 压成 zip
# 用法：powershell -ExecutionPolicy Bypass -File tools\pack-taptap.ps1

param(
  [string]$OutDir = ""
)

$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..")
if (-not $OutDir) { $OutDir = Join-Path $root "release" }

Write-Host "==> 构建" -ForegroundColor Cyan
& node (Join-Path $root "tools\build.mjs")
if ($LASTEXITCODE -ne 0) { throw "构建失败，未生成 package" }

$dist = Join-Path $root "dist"
if (-not (Test-Path -LiteralPath (Join-Path $dist "index.html"))) { throw "dist/index.html 不存在" }

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmm"
$zip = Join-Path $OutDir "h5-game-$stamp.zip"
if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }

Compress-Archive -Path (Join-Path $dist "*") -DestinationPath $zip -CompressionLevel Optimal

$size = [math]::Round((Get-Item -LiteralPath $zip).Length / 1KB, 1)
Write-Host "==> 打包完成：$zip（$size KB）" -ForegroundColor Green
if ($size -gt 20480) { Write-Warning "包体超过 20 MB，H5 弱网首屏可能很慢，考虑压缩图片与音频" }
