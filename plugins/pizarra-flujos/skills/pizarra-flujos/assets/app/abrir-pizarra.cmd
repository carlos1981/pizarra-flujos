@echo off
rem Abre la pantalla de inicio con todos tus flujos.
rem Si arrastras la carpeta de un proyecto sobre este archivo, abre directamente ese flujo.
setlocal
where node >nul 2>nul
if errorlevel 1 (
  echo Necesitas Node.js ^(version 18 o superior^). Se abrira la pagina de descarga.
  start "" https://nodejs.org/es/download
  pause
  exit /b 1
)
if "%~1"=="" (
  node "%~dp0server.js"
) else (
  node "%~dp0server.js" "%~1"
)
pause
