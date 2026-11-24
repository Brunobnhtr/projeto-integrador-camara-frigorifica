# Exporta o 1º slide de um .pptx como PNG pelo PowerPoint (COM).
# uso: pwsh exporta_png.ps1 <entrada.pptx> <saida.png> <largura_px>
param([string]$entrada, [string]$saida, [int]$largura = 2400)
$pp = New-Object -ComObject PowerPoint.Application
try {
  $p = $pp.Presentations.Open((Resolve-Path $entrada).Path, $true, $false, $false)
  $razao = $p.PageSetup.SlideHeight / $p.PageSetup.SlideWidth
  $p.Slides.Item(1).Export($saida, 'PNG', $largura, [int]($largura * $razao))
  $p.Close()
} finally { $pp.Quit() }
Write-Output "ok $saida"
