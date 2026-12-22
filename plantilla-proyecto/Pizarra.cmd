@echo off
rem Copia este archivo a la carpeta de un proyecto que este junto a "pizarra-flujos"
rem (por ejemplo, MisProyectos\MiProyecto\Pizarra.cmd) y haz doble clic.
rem Si la herramienta esta en otro sitio, cambia la ruta de APP.
setlocal
set "APP=%~dp0..\pizarra-flujos"
where node >nul 2>nul
if errorlevel 1 (
  echo Necesitas Node.js ^(version 18 o superior^). Se abrira la pagina de descarga.
  start "" https://nodejs.org/es/download
  pause
  exit /b 1
)
if not exist "%APP%\server.js" (
  echo No encuentro la herramienta en "%APP%". Edita este archivo y cambia APP.
  pause
  exit /b 1
)
node "%APP%\server.js" "%~dp0."
pause
