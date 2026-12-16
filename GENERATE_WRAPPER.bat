@echo off
setlocal
cd /d "%~dp0"
where gradle >nul 2>nul
if errorlevel 1 (
  echo Install Gradle 9.5.0 and add it to PATH first.
  pause
  exit /b 1
)
gradle wrapper --gradle-version 9.5.0 --distribution-type bin
pause
