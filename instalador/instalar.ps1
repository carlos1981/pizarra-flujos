# Pizarra de flujos · instalador con ventana. Lo abre Instalar.vbs.
# PIZARRA_PRUEBA=1: ensayo, no instala ni copia nada.
# PIZARRA_CAPTURA=ruta.png: (solo pruebas) instala sin pulsar, guarda una foto de la ventana y la cierra.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$script:app = Split-Path -Parent $PSScriptRoot
$script:dest = Join-Path $env:USERPROFILE 'Flujos\pizarra-flujos'
$script:log = Join-Path $env:TEMP 'pizarra-instalacion.log'
$script:prueba = [bool]$env:PIZARRA_PRUEBA
$script:claude = ''
$script:trabajando = $false
"Instalación $(Get-Date)`r`nDesde: $script:app" | Set-Content $script:log -Encoding UTF8

function Write-Registro($t) { Add-Content $script:log $t -Encoding UTF8 }

function Wait-Ventana($ms) {
  $fin = (Get-Date).AddMilliseconds($ms)
  do { [System.Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 40 } while ((Get-Date) -lt $fin)
}

# Ejecuta un programa sin ventana y sin congelar esta. Devuelve su código y lo que escribió.
function Invoke-Oculto($exe, $argumentos) {
  $o = [IO.Path]::GetTempFileName(); $e = [IO.Path]::GetTempFileName()
  try {
    $p = Start-Process -FilePath $exe -ArgumentList $argumentos -WindowStyle Hidden -PassThru -RedirectStandardOutput $o -RedirectStandardError $e
    $null = $p.Handle
    while (-not $p.HasExited) { Wait-Ventana 100 }
    $sale = [string](Get-Content $o -Raw -Encoding UTF8); $err = [string](Get-Content $e -Raw -Encoding UTF8)
    Write-Registro "> $exe $argumentos  [$($p.ExitCode)]`r`n$sale$err"
    return @{ codigo = $p.ExitCode; salida = $sale }
  } catch {
    Write-Registro "> $exe $argumentos  no se ha podido ejecutar: $_"
    return @{ codigo = -1; salida = '' }
  } finally { Remove-Item $o, $e -ErrorAction SilentlyContinue }
}

function Update-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User') + ';' + $env:Path
}

function Test-Node { (Invoke-Oculto 'node' '-e "process.exit(+process.versions.node.split(''.'')[0] >= 18 ? 0 : 1)"').codigo -eq 0 }
# Python se ejecuta de verdad: Windows trae un "python" falso que solo abre la tienda.
function Test-Python {
  $c = '-c "import sys; sys.exit(sys.version_info < (3, 8))"'
  ((Invoke-Oculto 'python' $c).codigo -eq 0) -or ((Invoke-Oculto 'py' "-3 $c").codigo -eq 0)
}
function Find-Claude {
  $env:PIZARRA_APP = $script:app
  $r = Invoke-Oculto 'node' '-p "require(require(''path'').join(process.env.PIZARRA_APP, ''chat.js'')).findClaude() || ''''"'
  $script:claude = $r.salida.Trim()
  [bool]$script:claude
}
function Install-Programa($id) {
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { throw 'Este Windows no tiene winget, así que no puedo instalarlo solo.' }
  $null = Invoke-Oculto 'winget' "install -e --id $id --silent --accept-source-agreements --accept-package-agreements"
  Update-Path
}

# --- los pasos ---
$pasos = @(
  @{ t = 'Node.js (hace funcionar la pizarra)'; vital = $true; web = 'https://nodejs.org'; run = {
      if (Test-Node) { return 'ya lo tenías' }
      if ($script:prueba) { return 'se instalaría' }
      Install-Programa 'OpenJS.NodeJS.LTS'
      if (-not (Test-Node)) { throw 'No se ha podido instalar Node.js.' }
      'instalado' } },
  @{ t = 'Python (lo usa Claude para dibujar)'; vital = $false; web = 'https://www.python.org/downloads/'; run = {
      if (Test-Python) { return 'ya lo tenías' }
      if ($script:prueba) { return 'se instalaría' }
      Install-Programa 'Python.Python.3.13'
      if (-not (Test-Python)) { throw 'No se ha podido instalar Python.' }
      'instalado' } },
  @{ t = 'Claude Code'; vital = $false; web = 'https://code.claude.com'; run = {
      if (Find-Claude) { return 'ya lo tenías' }
      if ($script:prueba) { return 'se instalaría' }
      Install-Programa 'Anthropic.ClaudeCode'
      if (-not (Find-Claude)) { throw 'No se ha podido instalar Claude Code.' }
      'instalado' } },
  @{ t = 'La pizarra'; vital = $true; run = {
      if ($script:app -notmatch '\\(Downloads|Descargas|Temp)(\\|$)') { return 'en su sitio' }
      if ($script:prueba) { return "se copiaría a $script:dest" }
      $r = Invoke-Oculto 'robocopy' "`"$script:app`" `"$script:dest`" /E /XD .git /XF proyectos.json /NFL /NDL /NJH /NJS /NP"
      if ($r.codigo -ge 8 -or $r.codigo -lt 0) { throw "No se ha podido copiar la pizarra a $script:dest" }
      $script:app = $script:dest
      'copiada a tu carpeta Flujos' } },
  @{ t = 'Las skills de Claude'; vital = $false; run = {
      if ($script:prueba) { return 'se instalarían' }
      # una instalación anterior como plugin se quita, para no tenerlas dos veces
      if ($script:claude) { $null = Invoke-Oculto $script:claude 'plugin uninstall pizarra-flujos@pizarra-flujos' }
      $r = Invoke-Oculto 'node' "`"$(Join-Path $script:app 'skills.js')`""
      if ($r.codigo -ne 0) { throw 'No se han podido instalar las skills.' }
      'instaladas y comprobadas' } },
  @{ t = 'Icono en el escritorio'; vital = $false; run = {
      if ($script:prueba) { return 'se crearía' }
      $r = Invoke-Oculto 'cscript' "//nologo `"$(Join-Path $script:app 'crear-acceso-directo.vbs')`" /silencio"
      if ($r.codigo -ne 0) { throw 'No se ha podido crear el icono.' }
      'creado' } }
)

# --- la ventana ---
function New-Texto($texto, $x, $y, $w, $h, $tam, $estilo) {
  $l = New-Object System.Windows.Forms.Label
  $l.Text = $texto; $l.SetBounds($x, $y, $w, $h)
  $l.Font = New-Object System.Drawing.Font('Segoe UI', $tam, [System.Drawing.FontStyle]$estilo)
  $f.Controls.Add($l); $l
}

$f = New-Object System.Windows.Forms.Form
$f.Text = 'Instalar la Pizarra de flujos'
$f.ClientSize = New-Object System.Drawing.Size(560, 500)
$f.StartPosition = 'CenterScreen'; $f.FormBorderStyle = 'FixedDialog'; $f.MaximizeBox = $false
$f.BackColor = [System.Drawing.Color]::White
$f.AutoScaleDimensions = New-Object System.Drawing.SizeF(96, 96); $f.AutoScaleMode = 'Dpi'
$ico = Join-Path $script:app 'pizarra.ico'
if (Test-Path $ico) { $f.Icon = New-Object System.Drawing.Icon($ico) }

$null = New-Texto 'Pizarra de flujos' 32 24 500 36 18 'Bold'
$null = New-Texto 'Vamos a dejarlo todo listo. Tarda unos minutos.' 34 64 500 24 10 'Regular'

$filas = @(); $y = 108
foreach ($p in $pasos) {
  $marca = New-Texto ([string][char]0x25CB) 34 $y 26 26 12 'Regular'
  $nombre = New-Texto $p.t 62 ($y + 2) 270 24 10 'Regular'
  $estado = New-Texto '' 336 ($y + 3) 200 40 9 'Regular'
  $estado.ForeColor = [System.Drawing.Color]::Gray
  $filas += @{ marca = $marca; estado = $estado }
  $y += 40
}

$barra = New-Object System.Windows.Forms.ProgressBar
$barra.SetBounds(34, 356, 492, 8); $barra.Maximum = $pasos.Count; $f.Controls.Add($barra)
$aviso = New-Texto 'Si Windows pide permiso para instalar algo, pulsa «Sí».' 34 374 492 46 9.5 'Regular'

$boton = New-Object System.Windows.Forms.Button
$boton.Text = 'Instalar'; $boton.SetBounds(336, 432, 190, 42)
$boton.Font = New-Object System.Drawing.Font('Segoe UI', 10.5, [System.Drawing.FontStyle]::Bold)
$boton.FlatStyle = 'Flat'; $boton.FlatAppearance.BorderSize = 0
$boton.BackColor = [System.Drawing.Color]::FromArgb(37, 99, 235); $boton.ForeColor = [System.Drawing.Color]::White
$f.Controls.Add($boton); $f.AcceptButton = $boton

$detalles = New-Object System.Windows.Forms.LinkLabel
$detalles.Text = 'Ver detalles'; $detalles.SetBounds(34, 460, 120, 24); $detalles.Visible = $false
$detalles.add_LinkClicked({ Start-Process notepad.exe "`"$script:log`"" })
$f.Controls.Add($detalles)

# El chat normal de Claude guarda las skills en la cuenta, no en el ordenador: se suben a mano.
$chat = New-Object System.Windows.Forms.LinkLabel
$chat.Text = 'Usarlo también en el chat de Claude'; $chat.SetBounds(34, 432, 290, 24); $chat.Visible = $false
$chat.add_LinkClicked({
  $dist = Join-Path $script:app 'dist'
  $uno = Join-Path $dist 'pizarra-flujos.skill'
  if (-not (Test-Path $uno)) { $null = [System.Windows.Forms.MessageBox]::Show('No encuentro los archivos de las skills. Descarga otra vez la pizarra.', 'Pizarra de flujos'); return }
  Start-Process explorer.exe "/select,`"$uno`""
  $pasosChat = "Se ha abierto la carpeta con los archivos. Se suben una sola vez:`r`n`r`n" +
    "1. En Claude, entra en Plugins > Añadir > Subir (puede estar en el apartado Skills).`r`n" +
    "2. Sube pizarra-flujos.skill y después disenar-en-pizarra.skill.`r`n" +
    "3. Abre un chat nuevo y pide tu flujo con tus palabras.`r`n`r`n" +
    "En el chat normal el flujo llega como enlace o como archivo para importar. En la pestaña Code aparece directamente en tu pizarra."
  $null = [System.Windows.Forms.MessageBox]::Show($pasosChat, 'Usarlo en el chat de Claude')
})
$f.Controls.Add($chat)

$script:fase = 'instalar'
function Start-Instalacion {
  $script:trabajando = $true; $boton.Enabled = $false; $boton.Text = 'Instalando…'; $detalles.Visible = $false; $chat.Visible = $false
  $fallos = @(); $barra.Value = 0
  Update-Path
  for ($i = 0; $i -lt $pasos.Count; $i++) {
    $p = $pasos[$i]; $fila = $filas[$i]
    $fila.marca.Text = [string][char]0x25CF; $fila.marca.ForeColor = $boton.BackColor; $fila.estado.Text = 'un momento…'
    Wait-Ventana 150
    try {
      $fila.estado.Text = [string](& $p.run)
      $fila.marca.Text = [string][char]0x2714; $fila.marca.ForeColor = [System.Drawing.Color]::SeaGreen
    } catch {
      Write-Registro "ERROR en $($p.t): $_"
      $fila.marca.Text = [string][char]0x2716; $fila.marca.ForeColor = [System.Drawing.Color]::Firebrick
      $fila.estado.Text = 'no se ha podido'
      $fallos += @{ paso = $p; error = "$($_.Exception.Message)" }
      if ($p.vital) { break }
    }
    $barra.Value = $i + 1
  }
  $script:trabajando = $false; $boton.Enabled = $true
  if ($fallos) {
    $detalles.Visible = $true
    $web = $fallos[0].paso.web
    $aviso.Text = $fallos[0].error + $(if ($web) { " Instálalo desde $web y vuelve a abrir este instalador." } else { ' Vuelve a intentarlo.' })
    $aviso.ForeColor = [System.Drawing.Color]::Firebrick
  } else {
    $aviso.Text = 'Todo listo. Si tienes abierta la app de Claude, ciérrala y vuelve a abrirla para que vea las skills.'
  }
  if (@($fallos | Where-Object { $_.paso.vital }).Count) { $script:fase = 'instalar'; $boton.Text = 'Reintentar' }
  else { $script:fase = 'abrir'; $boton.Text = 'Abrir mi pizarra'; $chat.Visible = $true }
}

$boton.add_Click({
  if ($script:fase -eq 'instalar') { Start-Instalacion; return }
  if (-not $script:prueba) { Start-Process wscript.exe "`"$(Join-Path $script:app 'iniciar-pizarra.vbs')`"" }
  $f.Close()
})
$f.add_FormClosing({ if ($script:trabajando) { $_.Cancel = $true } })

if ($env:PIZARRA_CAPTURA) {
  $f.add_Shown({
    Start-Instalacion; Wait-Ventana 500
    $b = New-Object System.Drawing.Bitmap($f.Width, $f.Height)
    $f.DrawToBitmap($b, (New-Object System.Drawing.Rectangle(0, 0, $f.Width, $f.Height)))
    $b.Save($env:PIZARRA_CAPTURA); $f.Close()
  })
}
$null = $f.ShowDialog()
