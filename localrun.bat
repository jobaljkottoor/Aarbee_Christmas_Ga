@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  if exist "C:\Program Files\nodejs\node.exe" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
  ) else (
    echo [ERROR] Node.js was not found. Please install Node.js LTS first.
    pause
    exit /b 1
  )
)

if not exist "node_modules" (
  echo Installing dependencies for first-time setup...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

echo.
echo ===================================================
echo   Starting Local Dev Server...
echo   Player Game : http://localhost:5173/
echo   R^&D Studio  : http://localhost:5173/#/studio
echo   Press Ctrl+C to stop the server.
echo ===================================================
echo.

call npm run dev -- --open
if errorlevel 1 (
  echo.
  echo [ERROR] Failed to start local server.
  pause
  exit /b 1
)
