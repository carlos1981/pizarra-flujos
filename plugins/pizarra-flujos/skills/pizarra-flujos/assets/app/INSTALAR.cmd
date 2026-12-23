@echo off
chcp 65001 >nul
title Instalar la Pizarra de flujos
setlocal
set "APP=%~dp0"
set "DEST=%USERPROFILE%\Flujos\pizarra-flujos"
rem PIZARRA_PRUEBA=1: ensayo. Dice lo que haria y copia la carpeta, sin instalar nada ni crear accesos directos.
echo.
echo   Pizarra de flujos - instalacion
echo   -------------------------------
if not exist "%APP%server.js" goto sinextraer

rem --- que falta ---
set "F_NODE=" & set "F_PY=" & set "F_CLAUDE="
node -e "process.exit(+process.versions.node.split('.')[0] >= 18 ? 0 : 1)" >nul 2>nul
if errorlevel 1 set "F_NODE=1"
rem Python se ejecuta de verdad porque Windows trae un "python" falso que solo abre la Store.
python -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul
if not errorlevel 1 goto hay_py
py -3 -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul
if errorlevel 1 set "F_PY=1"
:hay_py
call :buscar_claude
if not defined CLAUDE set "F_CLAUDE=1"
if not defined F_NODE if not defined F_PY if not defined F_CLAUDE goto todo_hay

echo.
echo   Hay que instalar:
if defined F_NODE   echo     - Node.js      hace funcionar la pizarra
if defined F_PY     echo     - Python       lo usa Claude para dibujar
if defined F_CLAUDE echo     - Claude Code  si ya usas la pestana Code de la app de Claude, no se instala
echo.
if defined PIZARRA_PRUEBA goto copiar
where winget >nul 2>nul
if errorlevel 1 goto sin_winget
echo   Se instalan con winget, aceptando las licencias de cada programa.
choice /c SN /m "  Instalarlo todo ahora"
if errorlevel 2 goto sin_permiso
if defined F_NODE   winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
if defined F_PY     winget install -e --id Python.Python.3.13 --accept-source-agreements --accept-package-agreements
rem Recoger el PATH nuevo sin tener que cerrar la ventana
for /f "delims=" %%p in ('powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')"') do set "PATH=%%p"
where node >nul 2>nul
if errorlevel 1 goto reintentar
call :buscar_claude
if defined CLAUDE goto copiar
winget install -e --id Anthropic.ClaudeCode --accept-source-agreements --accept-package-agreements
for /f "delims=" %%p in ('powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')"') do set "PATH=%%p"
goto copiar
:todo_hay
echo   Ya tienes Node.js, Python y Claude.

:copiar
rem Si se ejecuta desde Descargas o una carpeta temporal, se copia a un sitio fijo
echo %APP% | findstr /i /c:"\Downloads\\" /c:"\Descargas\\" /c:"\Temp\\" >nul
if errorlevel 1 goto en_sitio
echo.
echo   Copiando la pizarra a %DEST%
robocopy "%APP%." "%DEST%" /E /XD .git /XF proyectos.json /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 goto error_copia
set "APP=%DEST%\"
:en_sitio
echo   Tus flujos se guardaran en: %APP%..
if defined PIZARRA_PRUEBA goto fin_prueba

cscript //nologo "%APP%crear-acceso-directo.vbs" /silencio
echo   Creado el icono "Pizarra de flujos" en el escritorio y en el menu Inicio.

call :buscar_claude
if not defined CLAUDE goto abrir
if not exist "%APP%.claude-plugin\marketplace.json" goto sesion
echo.
echo   Instalando las skills en Claude...
"%CLAUDE%" plugin marketplace add "%APP%." >nul 2>nul
"%CLAUDE%" plugin install pizarra-flujos@pizarra-flujos
:sesion
"%CLAUDE%" auth status >nul 2>nul
if not errorlevel 1 goto abrir
echo.
echo   Ultimo paso: inicia sesion con tu cuenta de Claude en el navegador que se va a abrir.
"%CLAUDE%" auth login
:abrir
echo.
echo   Listo. Abriendo la pizarra...
start "" wscript.exe "%APP%iniciar-pizarra.vbs"
timeout /t 5 >nul
exit /b 0

:buscar_claude
rem El del PATH o el que trae la app de escritorio. Necesita Node.
set "CLAUDE="
for /f "delims=" %%c in ('node -p "require(process.env.APP + 'chat.js').findClaude() || ''" 2^>nul') do set "CLAUDE=%%c"
exit /b 0

:fin_prueba
if defined CLAUDE echo   Claude: %CLAUDE%
echo   Ensayo terminado: no se ha instalado nada.
exit /b 0
:sinextraer
echo.
echo   Antes de instalar, descomprime el archivo: clic derecho en el .zip y "Extraer todo".
pause
exit /b 1
:sin_winget
echo   Este Windows no tiene winget. Instala a mano lo de la lista y vuelve a abrir este archivo:
echo     https://nodejs.org   https://www.python.org/downloads/   https://code.claude.com
pause
exit /b 1
:sin_permiso
echo   No se ha instalado nada.
pause
exit /b 1
:reintentar
echo.
echo   Cierra esta ventana y vuelve a hacer doble clic en INSTALAR.cmd.
pause
exit /b 1
:error_copia
echo   No se ha podido copiar la carpeta a %DEST%
pause
exit /b 1
