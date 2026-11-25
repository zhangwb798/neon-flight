$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$assetDir = Join-Path $PSScriptRoot '..\assets'
New-Item -ItemType Directory -Force $assetDir | Out-Null
$bg = [System.Drawing.ColorTranslator]::FromHtml('#07111f')
$cyan = [System.Drawing.ColorTranslator]::FromHtml('#43e4f2')
$lime = [System.Drawing.ColorTranslator]::FromHtml('#b6f45c')

function Draw-Ship($g, [float]$cx, [float]$cy, [float]$size) {
  $state = $g.Save()
  $g.TranslateTransform($cx, $cy)
  $g.ScaleTransform($size / 512, $size / 512)
  $g.TranslateTransform(-256, -256)
  $ring = [System.Drawing.Pen]::new([System.Drawing.ColorTranslator]::FromHtml('#24465b'), 2)
  $g.DrawEllipse($ring, 95, 95, 322, 322)
  $points = [System.Drawing.PointF[]]@([System.Drawing.PointF]::new(256,109), [System.Drawing.PointF]::new(363,373), [System.Drawing.PointF]::new(256,305), [System.Drawing.PointF]::new(149,373))
  $brush = [System.Drawing.SolidBrush]::new($bg)
  $g.FillPolygon($brush, $points)
  $pen = [System.Drawing.Pen]::new($cyan, 11)
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $g.DrawPolygon($pen, $points)
  $inner = [System.Drawing.PointF[]]@([System.Drawing.PointF]::new(256,180),[System.Drawing.PointF]::new(299,308),[System.Drawing.PointF]::new(256,277),[System.Drawing.PointF]::new(213,308))
  $pen.Color = $lime; $pen.Width = 7
  $g.DrawPolygon($pen, $inner)
  $pen.Color = [System.Drawing.ColorTranslator]::FromHtml('#ffb43e'); $pen.Width = 9
  $g.DrawLine($pen, 256, 335, 256, 408)
  $brush.Dispose(); $pen.Dispose(); $ring.Dispose(); $g.Restore($state)
}

function New-Art([int]$w, [int]$h, [bool]$icon) {
  $bitmap = [System.Drawing.Bitmap]::new($w, $h, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bitmap)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear($bg)
  $scale = $w / 390
  $grid = [System.Drawing.Pen]::new([System.Drawing.ColorTranslator]::FromHtml('#102438'), [Math]::Max(1, $scale / 2))
  $step = [int]($w / 10)
  for ($x = 0; $x -lt $w; $x += $step) { $g.DrawLine($grid, $x, 0, $x, $h) }
  for ($y = 0; $y -lt $h; $y += $step) { $g.DrawLine($grid, 0, $y, $w, $y) }
  if ($icon) {
    Draw-Ship $g ($w / 2) ($h / 2) ($w * .92)
  } else {
    Draw-Ship $g ($w / 2) ($h * .38) ($w * .60)
    $align = [System.Drawing.StringFormat]::new()
    $align.Alignment = [System.Drawing.StringAlignment]::Center
    $titleFont = [System.Drawing.Font]::new('Segoe UI', [float](34 * $scale), [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $smallFont = [System.Drawing.Font]::new('Segoe UI', [float](10 * $scale), [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
    $creditFont = [System.Drawing.Font]::new('Microsoft YaHei', [float](12 * $scale), [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
    $brush = [System.Drawing.SolidBrush]::new($cyan)
    $g.DrawString('NEON FLIGHT', $titleFont, $brush, [System.Drawing.RectangleF]::new(0, $h * .55, $w, 55 * $scale), $align)
    $brush.Color = $lime
    $g.DrawString('BREAK  /  GROW  /  SURVIVE', $smallFont, $brush, [System.Drawing.RectangleF]::new(0, $h * .55 + 53 * $scale, $w, 24 * $scale), $align)
    $brush.Color = [System.Drawing.ColorTranslator]::FromHtml('#9bb4c7')
    $g.DrawString('本游戏由找网吧游戏工作室制作', $creditFont, $brush, [System.Drawing.RectangleF]::new(0, $h * .84, $w, 30 * $scale), $align)
    $align.Dispose(); $titleFont.Dispose(); $smallFont.Dispose(); $creditFont.Dispose(); $brush.Dispose()
  }
  $grid.Dispose(); $g.Dispose()
  return $bitmap
}

foreach ($size in @(180, 192, 512)) {
  $bitmap = New-Art $size $size $true
  $bitmap.Save((Join-Path $assetDir "icon-$size.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $bitmap.Dispose()
}
# CSS device dimensions and device pixel ratio; portrait iPhone launch images.
$devices = @(@(320,568,2),@(375,667,2),@(414,736,3),@(375,812,3),@(414,896,2),@(414,896,3),@(390,844,3),@(428,926,3),@(393,852,3),@(430,932,3),@(402,874,3),@(440,956,3),@(420,912,3))
foreach ($device in $devices) {
  $w = $device[0] * $device[2]; $h = $device[1] * $device[2]
  $bitmap = New-Art $w $h $false
  $bitmap.Save((Join-Path $assetDir "launch-$w`x$h.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $bitmap.Dispose()
}
Write-Output 'Generated 3 opaque app icons and 13 iPhone launch screens.'
