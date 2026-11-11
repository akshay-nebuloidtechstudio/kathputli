@echo off
rem Katputli desktop launcher. Copy this file to the desktop of the kiosk PC and double-click it.
rem It finds the Katputli project folder by itself and starts kiosk\start-kiosk.bat from there.
rem If it can't find the folder, put the full path between the quotes on the next line,
rem for example: set "KATPUTLI_DIR=D:\Projects\Katputli"
set "KATPUTLI_DIR="

if defined KATPUTLI_DIR if exist "%KATPUTLI_DIR%\kiosk\start-kiosk.bat" goto :found

rem Places a git clone usually ends up. The first two cover this file sitting on the desktop
rem next to the Katputli folder, and this file being run from inside the project's kiosk folder.
for %%D in (
  "%~dp0Katputli"
  "%~dp0.."
  "%USERPROFILE%\Desktop\Katputli"
  "%USERPROFILE%\OneDrive\Desktop\Katputli"
  "%USERPROFILE%\Documents\Katputli"
  "%USERPROFILE%\OneDrive\Documents\Katputli"
  "%USERPROFILE%\Katputli"
  "C:\Katputli"
  "D:\Katputli"
) do (
  if exist "%%~D\kiosk\start-kiosk.bat" (
    set "KATPUTLI_DIR=%%~fD"
    goto :found
  )
)

echo Could not find the Katputli project folder.
echo Open this file in Notepad and put the folder's full path on the line:
echo   set "KATPUTLI_DIR="
pause
exit /b 1

:found
call "%KATPUTLI_DIR%\kiosk\start-kiosk.bat"
