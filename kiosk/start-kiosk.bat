@echo off
rem Katputli kiosk launcher: rebuilds the app, serves dist, opens the browser full screen.
rem It is meant to run with nobody there, so it cleans up leftovers from an earlier run and
rem opens the browser again if it crashes.
setlocal
cd /d "%~dp0.."

set PORT=4173
set URL=http://localhost:%PORT%
set PROFILE=%LOCALAPPDATA%\KatputliKiosk

if not exist node_modules (
  echo Installing packages...
  call npm install || goto :fail
)

rem A server or kiosk browser left over from an earlier run (for example when this window was
rem closed instead of the kiosk) would block the port or swallow the new browser window.
call :stopserver
call :closekiosk

rem Keeps the hand and face models on this PC, so the kiosk doesn't need the internet to start.
rem Only missing ones are downloaded, before the build so they go into dist. With no internet it
rem carries on, and the app loads them online instead (src/hands.ts tries the local copy first).
set MODELS=public\hand-tracking\models
if not exist "%MODELS%" mkdir "%MODELS%"
call :getmodel hand_landmarker.task https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
call :getmodel blaze_face_short_range.tflite https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite

rem Always rebuild, so the kiosk never shows an old copy of the app. If the build fails, the last good build is used.
echo Building...
call npx vite build
if errorlevel 1 (
  if not exist dist\index.html goto :fail
  echo Build failed, using the last build.
)

set BROWSER=
for %%B in (
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe"
  "%LOCALAPPDATA%\BraveSoftware\Brave-Browser\Application\brave.exe"
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
) do if not defined BROWSER if exist %%B set BROWSER=%%B

if not defined BROWSER (
  echo Chrome, Brave or Edge not found.
  goto :fail
)

:launch
call :startserver || goto :fail
call :closekiosk

rem /wait: this window waits here until the kiosk browser is closed (staff exit or Alt+F4).
rem --use-fake-ui-for-media-stream allows the camera with no prompt, every time.
rem Only add flags that have been tried: --auto-accept-camera-and-microphone-capture made Chrome crash at start (2026-11-10).
start "" /wait %BROWSER% --kiosk "%URL%/?v=%RANDOM%" ^
  --user-data-dir="%PROFILE%" ^
  --no-first-run --no-default-browser-check ^
  --disable-session-crashed-bubble --disable-infobars ^
  --use-fake-ui-for-media-stream ^
  --autoplay-policy=no-user-gesture-required ^
  --enable-unsafe-swiftshader ^
  --overscroll-history-navigation=0 --disable-pinch
set CODE=%ERRORLEVEL%

rem A normal close (staff exit or Alt+F4) ends with code 0. Anything else is a crash, so open it again.
if not "%CODE%"=="0" (
  echo Browser stopped unexpectedly ^(code %CODE%^), opening it again in 5 seconds...
  call :sleep 5
  goto :launch
)

rem The browser is closed, so stop the server too.
echo Stopping server...
call :stopserver
exit /b 0

rem Starts the server unless it is already answering, and waits up to 30 seconds for it
:startserver
curl -s -o nul %URL% && exit /b 0
echo Starting server on %URL% ...
start "Katputli server" /min cmd /c "npx vite preview --port %PORT% --strictPort"
set TRIES=0
:waitserver
call :sleep 1
curl -s -o nul %URL% && exit /b 0
set /a TRIES+=1
if %TRIES% lss 30 goto :waitserver
echo Server did not start.
exit /b 1

rem Stops the server: by window title, by its command line (node/cmd running "vite preview --port 4173"),
rem then by whatever still holds the port. The command-line one is the sure one; the others are backups.
:stopserver
taskkill /fi "WINDOWTITLE eq Katputli server*" /t /f >nul 2>&1
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(node|cmd)\.exe$' -and $_.CommandLine -like '*vite*preview*--port %PORT%*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /r /c:":%PORT% .*LISTENING"') do taskkill /pid %%P /t /f >nul 2>&1
exit /b 0

rem Closes any browser still running on the kiosk profile (only that profile, never the normal browser)
:closekiosk
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(chrome|brave|msedge)\.exe$' -and $_.CommandLine -like '*KatputliKiosk*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
exit /b 0

rem Downloads model %1 from %2 into %MODELS% if it isn't there yet. A half download (.part) is never used.
:getmodel
if exist "%MODELS%\%~1" exit /b 0
echo Downloading %~1...
curl -fsSL -m 180 -o "%MODELS%\%~1.part" "%~2"
if errorlevel 1 (
  del "%MODELS%\%~1.part" 2>nul
  echo Could not download %~1, the app will load it from the internet.
  exit /b 0
)
move /y "%MODELS%\%~1.part" "%MODELS%\%~1" >nul
exit /b 0

rem Waits N seconds. ping instead of timeout, because timeout quits at once when there is no keyboard input.
:sleep
ping -n %1 127.0.0.1 >nul
ping -n 2 127.0.0.1 >nul
exit /b 0

:fail
pause
exit /b 1
