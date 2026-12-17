# Draws the original generic football mark and generates the committed PNGs.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$icons = Join-Path (Split-Path -Parent $PSScriptRoot) 'icons'

function Point([double]$radius, [double]$angle) {
  $radians = $angle * [Math]::PI / 180
  [Drawing.PointF]::new((50 + $radius * [Math]::Cos($radians)), (50 + $radius * [Math]::Sin($radians)))
}

function Save-Icon([int]$size, [double]$fill, [string]$name) {
  $bitmap = [Drawing.Bitmap]::new($size, $size)
  $g = [Drawing.Graphics]::FromImage($bitmap)
  $ink = [Drawing.Color]::FromArgb(30, 34, 39)
  $brush = [Drawing.SolidBrush]::new($ink)
  $pen = [Drawing.Pen]::new($ink, 3.2)
  try {
    $g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear($ink)
    $margin = ($size - $size * $fill) / 2
    $g.TranslateTransform($margin, $margin)
    $g.ScaleTransform(($size * $fill / 100), ($size * $fill / 100))
    $g.FillEllipse([Drawing.Brushes]::White, 1, 1, 98, 98)
    $center = [Drawing.PointF[]]@(0..4 | ForEach-Object { Point 20 (-90 + $_ * 72) })
    $g.FillPolygon($brush, $center)
    for ($i = 0; $i -lt 5; $i++) {
      $angle = -90 + $i * 72
      $outer = Point 39 $angle
      $g.DrawLine($pen, $center[$i], $outer)
      $panel = [Drawing.PointF[]]@($outer; (Point 48 ($angle - 15)); (Point 48 ($angle + 15)))
      $g.FillPolygon($brush, $panel)
    }
    $bitmap.Save((Join-Path $icons $name), [Drawing.Imaging.ImageFormat]::Png)
    Write-Host "Wrote icons/$name"
  } finally {
    $pen.Dispose(); $brush.Dispose(); $g.Dispose(); $bitmap.Dispose()
  }
}

Save-Icon 180 0.72 'apple-touch-icon-180.png'
Save-Icon 192 0.72 'icon-192.png'
Save-Icon 512 0.72 'icon-512.png'
Save-Icon 512 0.62 'icon-512-maskable.png'
Save-Icon 64 0.82 'favicon-64.png'
