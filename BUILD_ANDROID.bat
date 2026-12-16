@echo off
setlocal
cd /d "%~dp0"
if not exist "gradlew.bat" (
  where gradle >nul 2>nul
  if errorlevel 1 (
    echo Gradle 9.5.0 is not on PATH and no Gradle wrapper exists yet.
    echo Install Gradle 9.5.0, then run GENERATE_WRAPPER.bat once.
    pause
    exit /b 1
  )
  echo Generating the Gradle wrapper...
  gradle wrapper --gradle-version 9.5.0 --distribution-type bin
  if errorlevel 1 exit /b 1
)
call gradlew.bat :app:assembleDebug
if errorlevel 1 exit /b 1
echo.
echo APK created at: app\build\outputs\apk\debug\app-debug.apk
pause
