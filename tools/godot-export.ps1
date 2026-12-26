<#
  Minigolf 3D (in prihodnje Godot igre): testi + spletni izvoz.

    powershell -ExecutionPolicy Bypass -File tools/godot-export.ps1                 # testi, nato izvoz
    powershell -ExecutionPolicy Bypass -File tools/godot-export.ps1 -Solve          # najprej reši luknje (holes/solutions.json)
    powershell -ExecutionPolicy Bypass -File tools/godot-export.ps1 -SkipTests      # samo izvoz
    powershell -ExecutionPolicy Bypass -File tools/godot-export.ps1 -Godot C:\pot\godot.exe

  Godot poišče v tem vrstnem redu: -Godot, $env:GODOT, godot / godot4 v PATH, Steam (D:\Igre\Steam, C:\Program Files (x86)\Steam).
  Rabi Godot 4.8 z nameščenimi izvoznimi predlogami (Editor → Manage Export Templates).
  Izvoz gre v games/minigolf3d/engine/ (index.js, index.wasm, index.pck, …) + engine/manifest.json (velikosti za napredek).
  Ob neuspelem testu se izvoz NE zgodi (izhodna koda 1).
#>
param(
  [string]$Project = 'godot/minigolf3d',
  [string]$Out = 'games/minigolf3d/engine',
  [string]$Godot = '',
  [switch]$SkipTests,
  [switch]$Solve
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$proj = Join-Path $root $Project
$outDir = Join-Path $root $Out

function Find-Godot {
  if ($Godot -and (Test-Path $Godot)) { return $Godot }
  if ($env:GODOT -and (Test-Path $env:GODOT)) { return $env:GODOT }
  foreach ($n in 'godot', 'godot4', 'godot.exe') {
    $c = Get-Command $n -ErrorAction SilentlyContinue
    if ($c) { return $c.Source }
  }
  foreach ($d in 'D:\Igre\Steam\steamapps\common\Godot Engine', 'C:\Program Files (x86)\Steam\steamapps\common\Godot Engine',
                 'C:\Program Files\Steam\steamapps\common\Godot Engine') {
    $e = Get-ChildItem -Path $d -Filter 'godot*.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($e) { return $e.FullName }
  }
  throw 'Godota ni mogoče najti. Podaj -Godot <pot do godot.exe> ali nastavi $env:GODOT.'
}

# Godot z --log-file (konzolni izpis Windows različice brez _console.exe se sicer izgubi).
function Invoke-Godot([string[]]$GodotArgs, [string]$Log) {
  $logFile = Join-Path $proj ".godot\$Log.log"
  New-Item -ItemType Directory -Force (Join-Path $proj '.godot') | Out-Null
  $a = @('--headless', '--path', "`"$proj`"", '--log-file', "`"$logFile`"") + $GodotArgs
  $p = Start-Process -FilePath $exe -ArgumentList $a -Wait -PassThru -WindowStyle Hidden
  $text = if (Test-Path $logFile) { Get-Content -LiteralPath $logFile -Encoding UTF8 } else { @() }
  return @{ Code = $p.ExitCode; Log = $text }
}

# Napredek za Orodjarno (.napredek/, enaka oblika kot tools/lib/napredek.mjs). Napaka pri zapisu izvoza ne ustavi.
$napMapa = if ($env:MG_NAPREDEK_MAPA) { $env:MG_NAPREDEK_MAPA } else { Join-Path $root '.napredek' }
function Get-Ms { [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() }
$nap = [ordered]@{ id = "$(Get-Ms)-$PID"; pid = $PID; vrsta = 'godot'; ime = "Godot izvoz: $(Split-Path -Leaf $Project)"; args = "$(if ($Solve) { 'solve ' })$(if ($SkipTests) { 'skiptests' })".Trim()
  zacetek = (Get-Ms); prej = $null; n = 0; od = 2 + [int][bool]$Solve + [int](-not $SkipTests); zdaj = 'iskanje Godota'; zdajOd = (Get-Ms) }
function Save-Napredek {
  try {
    New-Item -ItemType Directory -Force $napMapa | Out-Null
    [IO.File]::WriteAllText((Join-Path $napMapa "$($nap.id).json"), ($nap | ConvertTo-Json -Depth 4 -Compress), (New-Object Text.UTF8Encoding $false))
  } catch { }
}
function Step-Napredek([string]$Zdaj, [int]$Narejeno) { $nap.n = $Narejeno; $nap.zdaj = $Zdaj; $nap.zdajOd = Get-Ms; Save-Napredek }
function Stop-Napredek([string]$Izid, [string]$Povzetek) { $nap.konec = Get-Ms; $nap.izid = $Izid; $nap.povzetek = $Povzetek; Save-Napredek }
try {
  $nap.prej = Get-ChildItem $napMapa -Filter '*-*.json' -ErrorAction Stop | Sort-Object Name -Descending | ForEach-Object { Get-Content $_.FullName -Raw -Encoding UTF8 | ConvertFrom-Json } |
    Where-Object { $_.izid -eq 'ok' -and $_.ime -eq $nap.ime -and $_.args -eq $nap.args } | Select-Object -First 1 | ForEach-Object { $_.konec - $_.zacetek }
} catch { }
Save-Napredek
trap { $nap.napake = @("$_"); Stop-Napredek 'napaka' "$_"; break }

$exe = Find-Godot
$korak = 0
Write-Host "Godot: $exe"

Write-Host '1) Uvoz virov …'
Step-Napredek 'uvoz virov' 0
$r = Invoke-Godot @('--import') 'export-import'
if ($r.Code -ne 0) { $r.Log | Select-Object -Last 30; throw 'Uvoz ni uspel.' }
$korak++

if ($Solve) {
  Write-Host '2) Reševanje lukenj (traja nekaj minut) …'
  Step-Napredek 'reševanje lukenj' $korak
  $idx = Get-Content (Join-Path $proj 'holes\index.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  $procs = @()
  foreach ($h in $idx.holes) {
    $log = Join-Path $proj ".godot\solve_$($h.id).log"
    $a = @('--headless', '--fixed-fps', '120', '--path', "`"$proj`"", '--log-file', "`"$log`"", '--script', 'res://tools/solve_holes.gd', '--', $h.id)
    $procs += Start-Process -FilePath $exe -ArgumentList $a -PassThru -WindowStyle Hidden
  }
  $procs | Wait-Process
  $all = [ordered]@{}
  foreach ($h in $idx.holes) {
    $f = Join-Path $proj ".godot\solution_$($h.id).json"
    if (-not (Test-Path $f)) { throw "Ni rešitve za $($h.id)." }
    $s = Get-Content $f -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($s.strokes -gt $h.par) { throw "$($h.id): najboljša rešitev ima $($s.strokes) udarcev (par $($h.par))." }
    $all[$h.id] = $s.shots
    Write-Host ("   {0}: {1} udarcev (par {2}, robustnost {3}/8)" -f $h.id, $s.strokes, $h.par, $s.robust)
  }
  $json = $all | ConvertTo-Json -Depth 5
  [IO.File]::WriteAllText((Join-Path $proj 'holes\solutions.json'), $json + "`n", (New-Object Text.UTF8Encoding $false))
  Write-Host '   uradni ghost → games/minigolf3d/dev-ghost.json'
  $r = Invoke-Godot @('--fixed-fps', '120', '--script', 'res://tools/make_ghost.gd') 'export-ghost'
  if ($r.Code -ne 0) { $r.Log | Select-Object -Last 20; throw 'Ghost ni uspel.' }
  $korak++
}

if (-not $SkipTests) {
  Write-Host '3) Testi …'
  Step-Napredek 'testi' $korak
  $r = Invoke-Godot @('--fixed-fps', '120', '--script', 'res://tests/run_tests.gd') 'export-tests'
  $r.Log | Where-Object { $_ -match '^(✔|✘)|uspešnih' } | ForEach-Object { Write-Host "   $_" }
  if ($r.Code -ne 0) { throw "Testi niso uspeli ($($r.Code)). Izvoza ni." }
  $korak++
}

Write-Host "4) Izvoz v $Out …"
Step-Napredek 'izvoz za splet' $korak
New-Item -ItemType Directory -Force $outDir | Out-Null
Get-ChildItem $outDir -File | Remove-Item -Force
$r = Invoke-Godot @('--export-release', 'Web', "`"$(Join-Path $outDir 'index.html')`"") 'export-web'
if ($r.Code -ne 0 -or -not (Test-Path (Join-Path $outDir 'index.wasm'))) { $r.Log | Select-Object -Last 30; throw 'Izvoz ni uspel.' }
# Godotova lupina (index.html, ikone) ni potrebna: stran je games/minigolf3d/index.html.
Get-ChildItem $outDir -File | Where-Object { $_.Extension -in '.html', '.png', '.svg' } | Remove-Item -Force

$files = [ordered]@{}
foreach ($f in Get-ChildItem $outDir -File) { $files["engine/$($f.Name)"] = $f.Length }
$manifest = [ordered]@{ version = 1; built = (Get-Date -Format 'yyyy-MM-ddTHH:mm:ss'); files = $files }
[IO.File]::WriteAllText((Join-Path $outDir 'manifest.json'), ($manifest | ConvertTo-Json -Depth 4) + "`n", (New-Object Text.UTF8Encoding $false))
Get-ChildItem $outDir -File | ForEach-Object { Write-Host ("   {0,-28} {1,8:N1} MB" -f $_.Name, ($_.Length / 1MB)) }
$nap.n = $nap.od
Stop-Napredek 'ok' 'izvoženo'
Write-Host 'Končano.'
