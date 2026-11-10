@echo off
rem Katputli kiosk launcher: rebuilds the app, serves dist, opens the browser full screen.
setlocal
cd /d "%~dp0.."

set PORT=4173
set URL=http://localhost:%PORT%
set PROFILE=%LOCALAPPDATA%\KatputliKiosk

if not exist node_modules (
  echo Installing packages...
  call npm install || goto :fail
)

rem Always rebuild, so the kiosk never shows an old copy of the app.
echo Building...
call npx vite build || goto :fail

echo Starting server on %URL% ...
start "Katputli server" /min cmd /c "npx vite preview --port %PORT% --strictPort"

set TRIES=0
:wait
timeout /t 1 /nobreak >nul
curl -s -o nul %URL% && goto :ready
set /a TRIES+=1
if %TRIES% lss 30 goto :wait
echo Server did not start.
goto :fail

:ready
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

start "" %BROWSER% --kiosk "%URL%/?v=%RANDOM%" ^
  --user-data-dir="%PROFILE%" ^
  --no-first-run --no-default-browser-check ^
  --disable-session-crashed-bubble --disable-infobars ^
  --use-fake-ui-for-media-stream ^
  --autoplay-policy=no-user-gesture-required ^
  --enable-unsafe-swiftshader ^
  --overscroll-history-navigation=0 --disable-pinch
exit /b 0

:fail
pause
exit /b 1
