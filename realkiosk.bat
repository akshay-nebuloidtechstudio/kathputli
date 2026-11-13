@echo off
setlocal
title Touch Kiosk Launcher

REM ============================================================================
REM  TOUCH KIOSK LAUNCHER
REM
REM  First run (double-click this file):
REM     - creates a Desktop shortcut "Touch Kiosk"
REM     - offers to turn OFF Windows touch gestures for this PC
REM       (3/4-finger swipes, edge swipes) - needs admin, then restart once
REM     - asks if you want to launch now
REM
REM  Shortcut (runs this file with "launch"):
REM     1. starts the Vite app (npm run dev)         - minimized window
REM     2. waits until http://localhost:5173 responds
REM     3. opens Chrome (or Edge) in full-screen KIOSK mode,
REM        camera permission auto-allowed
REM     4. single-finger TOUCH works (tap, scroll, drag)
REM        BLOCKED: pinch-zoom, 2/3/4-finger gestures, swipe back/forward,
REM                 pull-to-refresh, long-press menu, edge swipes
REM     5. physical keyboard + mouse are blocked
REM     6. press ESC on a keyboard -> closes kiosk, stops servers, unlocks input
REM
REM  Undo the Windows gesture changes later:
REM     open cmd in this folder and run:   Touch_Kiosk.bat restore-gestures
REM
REM  Emergency: Ctrl+Alt+Del always works (Windows does not allow blocking it).
REM ============================================================================


REM ===================== CONFIG - CHANGE THESE IF NEEDED ======================

REM >>> CHANGE THIS to the folder of this web app.
REM >>> It must be the folder that contains package.json (where you run npm run dev).
REM >>> Write ONLY the path - no space after "=", no ">" at the end.
REM >>> (If this .bat file is placed inside the project folder, it is found automatically.)
set "PROJECT_DIR=D:\WORK\Katputli"

REM >>> Command that starts the web app.
set "START_CMD=npm run dev"

REM >>> Vite dev server address. Change the port if Vite runs on a different one.
set "APP_URL=http://localhost:5173"

REM >>> Page the kiosk opens on. Use "/" for the home page.
set "APP_ROUTE=/"
set "KIOSK_URL=%APP_URL%%APP_ROUTE%"

REM >>> Name of the Desktop shortcut.
set "SHORTCUT_NAME=Touch Kiosk"

REM >>> 1 = ESC also stops npm run dev. 0 = leave it running.
set "STOP_SERVERS_ON_EXIT=1"

REM >>> Max seconds to wait for the web app to come up.
set "SERVER_WAIT_SECONDS=180"

REM >>> Internal port used to inject the no-gesture guard into the page.
REM >>> Only change if something else on this PC already uses it.
set "DEBUG_PORT=9333"

REM ============================================================================


REM ---- clean up the path: remove stray spaces, a ">" copied from the prompt, trailing "\" ----
set "PROJECT_DIR=%PROJECT_DIR:>=%"
for /f "tokens=* delims= " %%A in ("%PROJECT_DIR%") do set "PROJECT_DIR=%%A"
:trim_end
if "%PROJECT_DIR:~-1%"==" " set "PROJECT_DIR=%PROJECT_DIR:~0,-1%" & goto :trim_end
if "%PROJECT_DIR:~-1%"=="\" set "PROJECT_DIR=%PROJECT_DIR:~0,-1%" & goto :trim_end
REM fallback: if the path is wrong but this .bat sits in the project folder, use that
if not exist "%PROJECT_DIR%\package.json" if exist "%~dp0package.json" set "PROJECT_DIR=%~dp0" & goto :trim_end

REM ---- values passed to the embedded PowerShell section ----
set "TK_BAT=%~f0"
set "TK_PROJECT=%PROJECT_DIR%"
set "TK_URL=%KIOSK_URL%"
set "TK_SHORTCUT_NAME=%SHORTCUT_NAME%"
set "TK_STOP_SERVERS=%STOP_SERVERS_ON_EXIT%"
set "TK_WAIT_SECONDS=%SERVER_WAIT_SECONDS%"
set "TK_DEBUG_PORT=%DEBUG_PORT%"
REM Separate browser profile: kiosk flags always apply, normal browser untouched.
set "TK_PROFILE=%LOCALAPPDATA%\TouchKioskProfile"

REM ---- admin-only modes (Windows gesture settings) ----
if /i "%~1"=="gestures-off" (
    call :ps gestures_off
    timeout /t 8
    exit /b 0
)
if /i "%~1"=="restore-gestures" goto :restore_gestures
if /i "%~1"=="gestures-on" (
    call :ps gestures_on
    timeout /t 8
    exit /b 0
)

REM ---- sanity checks ----
if not exist "%PROJECT_DIR%\package.json" (
    set "TK_ALERT=package.json was not found in: %PROJECT_DIR%   -   Edit PROJECT_DIR at the top of Touch_Kiosk.bat"
    goto :fail
)

REM ---- find a browser: Chrome first, then Edge ----
set "TK_BROWSER="
for %%P in (
    "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
    "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
    "%LocalAppData%\Google\Chrome\Application\chrome.exe"
    "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
    "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
) do (
    if not defined TK_BROWSER if exist %%P set "TK_BROWSER=%%~P"
)
if not defined TK_BROWSER (
    set "TK_ALERT=Neither Google Chrome nor Microsoft Edge was found on this PC."
    goto :fail
)

if /i "%~1"=="launch" goto :launch


REM ============================ SETUP MODE ====================================
echo Creating Desktop shortcut "%SHORTCUT_NAME%" ...
call :ps shortcut
echo.
echo Windows has its own touch gestures (3/4-finger swipes, swipe from the
echo screen edges) that work on top of ANY app. To stop them on this PC,
echo they must be turned off once (asks for admin, then restart the PC once).
choice /c YN /m "Turn OFF Windows touch gestures now"
if errorlevel 2 goto :ask_launch
set "TK_ELEVATE_ARG=gestures-off"
call :ps elevate
echo.
echo IMPORTANT: restart the PC once so the gesture changes take effect.
echo.

:ask_launch
choice /c YN /m "Launch the kiosk now"
if errorlevel 2 exit /b 0


REM ============================ LAUNCH MODE ===================================
:launch
echo Cleaning up any previous touch kiosk session...
call :ps cleanup

echo Starting Vite dev server...
start "Touch Kiosk - Web" /min /d "%PROJECT_DIR%" cmd /k "set TOUCHKIOSK_TAG=web& %START_CMD%"

echo Waiting for %KIOSK_URL% ...
call :ps wait
if errorlevel 1 goto :server_failed

echo Opening touch kiosk browser...
start "" "%TK_BROWSER%" --kiosk "%KIOSK_URL%" --edge-kiosk-type=fullscreen --user-data-dir="%TK_PROFILE%" --remote-debugging-port=%DEBUG_PORT% --use-fake-ui-for-media-stream --no-first-run --no-default-browser-check --disable-session-crashed-bubble --disable-pinch --overscroll-history-navigation=0 --pull-to-refresh=0 --disable-touch-drag-drop --disable-features=TranslateUI,TouchpadOverscrollHistoryNavigation,OverscrollHistoryNavigation --autoplay-policy=no-user-gesture-required

REM give the kiosk window time to appear and take focus
timeout /t 4 /nobreak >nul

echo Touch kiosk running. Keyboard/mouse locked. Press ESC to exit.
call :ps lock

echo Kiosk closed.
exit /b 0


:server_failed
call :ps cleanup
set "TK_ALERT=%KIOSK_URL% did not respond within %SERVER_WAIT_SECONDS% seconds. Run npm run dev manually in %PROJECT_DIR% to see the error."
goto :fail


REM ---- show an error as a popup (visible even when the window is minimized) ----
:fail
echo.
echo ERROR: %TK_ALERT%
call :ps alert
exit /b 1


:restore_gestures
echo Restoring Windows touch gestures (asks for admin)...
set "TK_ELEVATE_ARG=gestures-on"
call :ps elevate
echo Restart the PC once so the change takes effect.
pause
exit /b 0


REM ---- runs the PowerShell section at the bottom of this file ----
:ps
set "TK_MODE=%~1"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=[IO.File]::ReadAllText($env:TK_BAT); $m='##'+'PS_START##'; iex $s.Substring($s.IndexOf($m)+$m.Length)"
exit /b %errorlevel%


REM ============================================================================
REM  Everything below is PowerShell, read by the :ps routine above.
REM  cmd never executes it. Do not edit unless you know what you are doing.
REM ============================================================================
##PS_START##
$ErrorActionPreference = 'SilentlyContinue'

function Get-ProcsWithCmd {
    Get-CimInstance Win32_Process | Where-Object { $_.CommandLine }
}

# Kill only the kiosk browser (identified by its private profile folder)
function Stop-KioskBrowser {
    $p = $env:TK_PROFILE
    Get-ProcsWithCmd |
        Where-Object { $_.CommandLine.IndexOf($p, [StringComparison]::OrdinalIgnoreCase) -ge 0 } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
}

# Kill only the windows this launcher started (tagged), plus their children
function Stop-Servers {
    Get-ProcsWithCmd |
        Where-Object { $_.CommandLine.IndexOf('TOUCHKIOSK_TAG=', [StringComparison]::OrdinalIgnoreCase) -ge 0 } |
        ForEach-Object { taskkill.exe /PID $_.ProcessId /T /F | Out-Null }
}

# Set a DWORD without wiping other values in the key
function Set-Dword($path, $name, $value) {
    if (-not (Test-Path $path)) { New-Item -Path $path -Force -ErrorAction Stop | Out-Null }
    New-ItemProperty -Path $path -Name $name -Value $value -PropertyType DWord -Force -ErrorAction Stop | Out-Null
}

switch ($env:TK_MODE) {

    'shortcut' {
        $desktop = [Environment]::GetFolderPath('Desktop')
        $lnkPath = Join-Path $desktop ($env:TK_SHORTCUT_NAME + '.lnk')
        $wsh = New-Object -ComObject WScript.Shell
        $lnk = $wsh.CreateShortcut($lnkPath)
        $lnk.TargetPath       = $env:TK_BAT
        $lnk.Arguments        = 'launch'
        $lnk.WorkingDirectory = $env:TK_PROJECT
        $lnk.WindowStyle      = 7   # minimized launcher window
        $lnk.Description      = 'Launch touch kiosk (ESC to exit)'
        if ($env:TK_BROWSER) { $lnk.IconLocation = "$($env:TK_BROWSER),0" }
        $lnk.Save()
        Write-Host "Shortcut created: $lnkPath"
    }

    'elevate' {
        try {
            Start-Process -FilePath $env:TK_BAT -ArgumentList $env:TK_ELEVATE_ARG -Verb RunAs -Wait -ErrorAction Stop
        } catch {
            Write-Host 'Admin permission was not given - Windows gesture settings were NOT changed.'
        }
    }

    'gestures_off' {
        try {
            # 3- and 4-finger touch gestures (Settings > Bluetooth & devices > Touch)
            Set-Dword 'HKCU:\Control Panel\Desktop' 'TouchGestureSetting' 0
            # swipe in from screen edges (Widgets / Notification Center / Task View)
            Set-Dword 'HKCU:\Software\Policies\Microsoft\Windows\EdgeUI' 'AllowEdgeSwipe' 0
            Set-Dword 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' 'AllowEdgeSwipe' 0
            Set-Dword 'HKLM:\SOFTWARE\Microsoft\PolicyManager\default\LockDown\AllowEdgeSwipe' 'value' 0
            Write-Host 'Windows touch gestures turned OFF. Restart the PC once.'
        } catch {
            Write-Host "FAILED to change gesture settings: $($_.Exception.Message)"
        }
    }

    'gestures_on' {
        try {
            Set-Dword 'HKCU:\Control Panel\Desktop' 'TouchGestureSetting' 1
            Remove-ItemProperty -Path 'HKCU:\Software\Policies\Microsoft\Windows\EdgeUI' -Name 'AllowEdgeSwipe' -ErrorAction SilentlyContinue
            Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' -Name 'AllowEdgeSwipe' -ErrorAction SilentlyContinue
            Set-Dword 'HKLM:\SOFTWARE\Microsoft\PolicyManager\default\LockDown\AllowEdgeSwipe' 'value' 1
            Write-Host 'Windows touch gestures restored. Restart the PC once.'
        } catch {
            Write-Host "FAILED to restore gesture settings: $($_.Exception.Message)"
        }
    }

    'alert' {
        Add-Type -AssemblyName System.Windows.Forms
        [System.Windows.Forms.MessageBox]::Show($env:TK_ALERT, 'Touch Kiosk - error', 'OK', 'Error') | Out-Null
    }

    'cleanup' {
        Stop-KioskBrowser
        Stop-Servers
    }

    'wait' {
        $deadline = (Get-Date).AddSeconds([int]$env:TK_WAIT_SECONDS)
        while ((Get-Date) -lt $deadline) {
            try {
                # first request also warms up the Vite dev server, so the kiosk opens on a ready page
                $req = [Net.WebRequest]::Create($env:TK_URL)
                $req.Timeout = 120000
                $resp = $req.GetResponse()
                $resp.Close()
                exit 0
            } catch [Net.WebException] {
                if ($_.Exception.Response) { exit 0 }   # server answered (even 404/500) = it is up
            } catch {}
            Start-Sleep -Seconds 2
        }
        exit 1
    }

    'lock' {
        # ---------- 1. In-page guard: kills multi-finger gestures inside the browser ----------
        # Injected through the browser's local debugging port, so the web app code is untouched.
        $guardJs = @'
(function () {
  if (window.__touchKioskGuard) return;
  window.__touchKioskGuard = true;

  function addStyle() {
    var s = document.createElement('style');
    s.textContent =
      'html, body { touch-action: pan-x pan-y !important; overscroll-behavior: none !important; ' +
      '-webkit-user-select: none; user-select: none; -webkit-touch-callout: none; } ' +
      'input, textarea, [contenteditable="true"] { -webkit-user-select: text; user-select: text; }';
    (document.head || document.documentElement).appendChild(s);
  }
  if (document.documentElement) { addStyle(); }
  else { document.addEventListener('DOMContentLoaded', addStyle); }

  // any touch with 2+ fingers is cancelled before the page or browser can use it
  function blockMulti(e) {
    if (e.touches && e.touches.length > 1) { e.preventDefault(); e.stopImmediatePropagation(); }
  }
  var opts = { capture: true, passive: false };
  window.addEventListener('touchstart', blockMulti, opts);
  window.addEventListener('touchmove', blockMulti, opts);

  // pinch (Safari-style gesture events), long-press menu, image/link dragging
  ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dragstart'].forEach(function (t) {
    window.addEventListener(t, function (e) { e.preventDefault(); }, opts);
  });

  // ctrl+wheel / trackpad pinch zoom
  window.addEventListener('wheel', function (e) { if (e.ctrlKey) e.preventDefault(); }, opts);
})();
'@
        $cdp = $null
        try {
            $target = $null
            for ($i = 0; $i -lt 30 -and -not $target; $i++) {
                $list = Invoke-RestMethod -Uri "http://127.0.0.1:$($env:TK_DEBUG_PORT)/json/list" -TimeoutSec 2
                $target = @($list) | Where-Object { $_.type -eq 'page' -and $_.webSocketDebuggerUrl } | Select-Object -First 1
                if (-not $target) { Start-Sleep -Milliseconds 500 }
            }
            if (-not $target) { throw 'kiosk page not found on debug port' }

            $cdp = New-Object System.Net.WebSockets.ClientWebSocket
            $cdp.ConnectAsync([Uri]$target.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()

            $send = {
                param($id, $method, $params)
                $json  = @{ id = $id; method = $method; params = $params } | ConvertTo-Json -Depth 5 -Compress
                $bytes = [Text.Encoding]::UTF8.GetBytes($json)
                $seg   = New-Object 'System.ArraySegment[byte]' -ArgumentList @(, $bytes)
                $cdp.SendAsync($seg, [Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait()
            }
            # every page load / reload / route change from now on
            & $send 1 'Page.addScriptToEvaluateOnNewDocument' @{ source = $guardJs }
            # the page that is already open
            & $send 2 'Runtime.evaluate' @{ expression = $guardJs }
            Write-Host 'In-page gesture guard active.'
        } catch {
            Write-Host "Warning: in-page gesture guard could not be applied ($($_.Exception.Message)). Browser flags still apply."
        }

        # ---------- 2. Block physical keyboard + mouse, allow touch, ESC exits ----------
        $cs = @'
using System;
using System.Runtime.InteropServices;

public static class TouchKioskLock {
    private delegate IntPtr HookProc(int nCode, IntPtr wParam, IntPtr lParam);

    [StructLayout(LayoutKind.Sequential)]
    private struct KBDLLHOOKSTRUCT { public uint vkCode; public uint scanCode; public uint flags; public uint time; public IntPtr dwExtraInfo; }

    [StructLayout(LayoutKind.Sequential)]
    private struct MSLLHOOKSTRUCT { public int x; public int y; public uint mouseData; public uint flags; public uint time; public IntPtr dwExtraInfo; }

    [StructLayout(LayoutKind.Sequential)]
    private struct MSG { public IntPtr hwnd; public uint message; public IntPtr wParam; public IntPtr lParam; public uint time; public int ptX; public int ptY; }

    [DllImport("user32.dll", SetLastError = true)] private static extern IntPtr SetWindowsHookEx(int idHook, HookProc fn, IntPtr hMod, uint threadId);
    [DllImport("user32.dll")] private static extern bool UnhookWindowsHookEx(IntPtr hhk);
    [DllImport("user32.dll")] private static extern IntPtr CallNextHookEx(IntPtr hhk, int nCode, IntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll")] private static extern int GetMessage(out MSG msg, IntPtr hWnd, uint min, uint max);
    [DllImport("user32.dll")] private static extern bool TranslateMessage(ref MSG msg);
    [DllImport("user32.dll")] private static extern IntPtr DispatchMessage(ref MSG msg);
    [DllImport("user32.dll")] private static extern void PostQuitMessage(int code);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] private static extern IntPtr GetModuleHandle(string name);

    private const int WH_KEYBOARD_LL = 13;
    private const int WH_MOUSE_LL = 14;
    private const int WM_KEYDOWN = 0x100;
    private const int WM_SYSKEYDOWN = 0x104;
    private const uint VK_ESCAPE = 0x1B;
    private const uint LLKHF_INJECTED = 0x10;
    // Windows marks mouse messages generated from touch/pen with this signature
    private const long TOUCH_SIGNATURE_MASK = 0xFFFFFF00L;
    private const long TOUCH_SIGNATURE = 0xFF515700L;

    private static HookProc kbProc = KeyboardHook;
    private static HookProc msProc = MouseHook;
    private static IntPtr kbHook = IntPtr.Zero;
    private static IntPtr msHook = IntPtr.Zero;

    private static IntPtr KeyboardHook(int nCode, IntPtr wParam, IntPtr lParam) {
        if (nCode >= 0) {
            KBDLLHOOKSTRUCT k = (KBDLLHOOKSTRUCT)Marshal.PtrToStructure(lParam, typeof(KBDLLHOOKSTRUCT));
            int msg = wParam.ToInt32();
            bool injected = (k.flags & LLKHF_INJECTED) != 0;
            if (!injected && k.vkCode == VK_ESCAPE && (msg == WM_KEYDOWN || msg == WM_SYSKEYDOWN)) {
                PostQuitMessage(0);      // physical ESC = exit kiosk
                return (IntPtr)1;
            }
            if (injected) {
                // on-screen touch keyboard types via injected keys - let it through
                return CallNextHookEx(kbHook, nCode, wParam, lParam);
            }
            return (IntPtr)1;            // swallow every physical key
        }
        return CallNextHookEx(kbHook, nCode, wParam, lParam);
    }

    private static IntPtr MouseHook(int nCode, IntPtr wParam, IntPtr lParam) {
        if (nCode >= 0) {
            MSLLHOOKSTRUCT m = (MSLLHOOKSTRUCT)Marshal.PtrToStructure(lParam, typeof(MSLLHOOKSTRUCT));
            long extra = m.dwExtraInfo.ToInt64();
            if ((extra & TOUCH_SIGNATURE_MASK) == TOUCH_SIGNATURE) {
                return CallNextHookEx(msHook, nCode, wParam, lParam);   // came from touch - allow
            }
            return (IntPtr)1;            // real mouse - block
        }
        return CallNextHookEx(msHook, nCode, wParam, lParam);
    }

    public static void Run() {
        IntPtr hMod = GetModuleHandle(null);
        kbHook = SetWindowsHookEx(WH_KEYBOARD_LL, kbProc, hMod, 0);
        msHook = SetWindowsHookEx(WH_MOUSE_LL, msProc, hMod, 0);

        MSG msg;
        while (GetMessage(out msg, IntPtr.Zero, 0, 0) > 0) {
            TranslateMessage(ref msg);
            DispatchMessage(ref msg);
        }

        if (kbHook != IntPtr.Zero) UnhookWindowsHookEx(kbHook);
        if (msHook != IntPtr.Zero) UnhookWindowsHookEx(msHook);
    }
}
'@
        Add-Type -TypeDefinition $cs -Language CSharp
        [TouchKioskLock]::Run()      # blocks here until physical ESC is pressed

        if ($cdp) { try { $cdp.Dispose() } catch {} }
        Stop-KioskBrowser
        if ($env:TK_STOP_SERVERS -eq '1') { Stop-Servers }
    }
}