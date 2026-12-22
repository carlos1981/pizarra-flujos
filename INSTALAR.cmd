@echo off
chcp 65001 >nul
title Instalar la Pizarra de flujos
setlocal
set "APP=%~dp0"
echo.
echo   Pizarra de flujos - instalacion
echo   -------------------------------
echo   Tus flujos se guardaran en: %APP%..
echo.
where node >nul 2>nul
if errorlevel 1 goto nonode
for /f "tokens=1 delims=." %%v in ('node -p "process.versions.node"') do set "NV=%%v"
if %NV% LSS 18 (
  echo   Tienes Node.js %NV%, y hace falta la version 18 o posterior.
  goto nonode
)
echo   Node.js encontrado.
rem Python lo usan las skills de Claude para dibujar; la app no lo necesita.
rem Se ejecuta de verdad porque Windows trae un "python" falso que solo abre la Store.
python -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul
if not errorlevel 1 goto conpython
py -3 -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul
if not errorlevel 1 goto conpython
echo.
echo   Falta Python 3.8 o posterior. La pizarra funciona sin el, pero Claude lo necesita para dibujar en ella.
choice /c SN /m "  Instalarlo ahora con winget"
if errorlevel 2 goto sinpython
winget install -e --id Python.Python.3.13 --accept-source-agreements --accept-package-agreements
if errorlevel 1 goto sinpython
echo   Python instalado. Si tienes Claude abierto, cierralo y vuelve a abrirlo.
goto trasPython
:sinpython
echo   Puedes instalarlo mas tarde desde https://www.python.org/downloads/
goto trasPython
:conpython
echo   Python encontrado.
:trasPython
cscript //nologo "%APP%crear-acceso-directo.vbs"
echo.
echo   Listo. Tienes "Pizarra de flujos" en el escritorio y en el menu Inicio.
echo   Para anclarla a la barra de tareas: abrela, clic derecho en su icono y "Anclar a la barra de tareas".
echo.
where claude >nul 2>nul
if errorlevel 1 goto abrir
echo.
choice /c SN /m "  Tienes Claude Code. Instalar tambien el plugin con las skills (pizarra-flujos y disenar-en-pizarra)"
if errorlevel 2 goto abrir
call claude plugin marketplace add "%APP%."
call claude plugin install pizarra-flujos@pizarra-flujos
:abrir
echo   Abriendo la pizarra...
start "" wscript.exe "%APP%iniciar-pizarra.vbs"
timeout /t 4 >nul
exit /b 0

:nonode
echo.
echo   Falta Node.js (version 18 o posterior). Es gratuito.
choice /c SN /m "  Instalarlo ahora con winget"
if errorlevel 2 goto manual
winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
echo.
echo   Cuando termine, cierra esta ventana y vuelve a hacer doble clic en INSTALAR.cmd.
pause
exit /b 1
:manual
echo   Descargalo de https://nodejs.org (version LTS), instalalo y vuelve a abrir INSTALAR.cmd.
pause
exit /b 1
