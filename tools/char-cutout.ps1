# 把六张柴犬立绘抠图、裁掉透明边、缩放到游戏用尺寸
Add-Type -AssemblyName System.Drawing

$root = "C:\Users\Administrator\Doubao\chats\2026-12-30\new-chat\game-workbench"
$out = Join-Path $root "art\char"
$raw = Join-Path $root "art\char\_raw"
New-Item -ItemType Directory -Force -Path $out, $raw | Out-Null

$jobs = @(
  @{ name = 'sneaky'; url = 'https://aka.doubaocdn.com/s/vGwq3KF4lD' },
  @{ name = 'hold';   url = 'https://aka.doubaocdn.com/s/LsrS8op2MO' },
  @{ name = 'grit';   url = 'https://aka.doubaocdn.com/s/Syi6AiMeU2' },
  @{ name = 'shock';  url = 'https://aka.doubaocdn.com/s/fSSnYLVJDV' },
  @{ name = 'joy';    url = 'https://aka.doubaocdn.com/s/SomjKbVhVp' },
  @{ name = 'cry';    url = 'https://aka.doubaocdn.com/s/80AZk0X2zc' }
)

function Get-AlphaBounds($bmp32) {
  $rect = New-Object System.Drawing.Rectangle(0, 0, $bmp32.Width, $bmp32.Height)
  $data = $bmp32.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $len = $data.Stride * $data.Height
  $bytes = New-Object byte[] $len
  [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $len)
  $bmp32.UnlockBits($data)
  $minX = $bmp32.Width; $minY = $bmp32.Height; $maxX = -1; $maxY = -1
  for ($y = 0; $y -lt $bmp32.Height; $y++) {
    $row = $y * $data.Stride
    for ($x = 0; $x -lt $bmp32.Width; $x++) {
      $a = $bytes[$row + $x * 4 + 3]
      if ($a -gt 12) {
        if ($x -lt $minX) { $minX = $x }
        if ($x -gt $maxX) { $maxX = $x }
        if ($y -lt $minY) { $minY = $y }
        if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }
  return @{ x = $minX; y = $minY; w = ($maxX - $minX + 1); h = ($maxY - $minY + 1) }
}

foreach ($j in $jobs) {
  $srcPath = Join-Path $raw ("src_" + $j.name + ".png")
  Invoke-WebRequest -Uri $j.url -OutFile $srcPath -UseBasicParsing
  $res = (mediakit-cli image remove-image-background --image-url $srcPath --scene general --output-format png) | ConvertFrom-Json
  if (-not $res.success) { Write-Output ("FAIL " + $j.name); continue }
  $cutPath = Join-Path $raw ("cut_" + $j.name + ".png")
  Invoke-WebRequest -Uri $res.image_url -OutFile $cutPath -UseBasicParsing

  $img = [System.Drawing.Image]::FromFile($cutPath)
  $b32 = New-Object System.Drawing.Bitmap($img.Width, $img.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $gb = [System.Drawing.Graphics]::FromImage($b32)
  $gb.DrawImage($img, 0, 0)
  $gb.Dispose()
  $img.Dispose()

  $bb = Get-AlphaBounds $b32
  $targetH = 560
  $scale = $targetH / $bb.h
  $targetW = [int]($bb.w * $scale)
  $final = New-Object System.Drawing.Bitmap($targetW, $targetH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $gf = [System.Drawing.Graphics]::FromImage($final)
  $gf.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $gf.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $destRect = New-Object System.Drawing.Rectangle(0, 0, $targetW, $targetH)
  $srcRect = New-Object System.Drawing.Rectangle($bb.x, $bb.y, $bb.w, $bb.h)
  $gf.DrawImage($b32, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $gf.Dispose()
  $final.Save((Join-Path $out ($j.name + ".png")), [System.Drawing.Imaging.ImageFormat]::Png)
  $final.Dispose(); $b32.Dispose()
  Write-Output ("OK " + $j.name + " " + $targetW + "x" + $targetH)
}

Get-ChildItem $out -Filter *.png | Select-Object Name, Length
