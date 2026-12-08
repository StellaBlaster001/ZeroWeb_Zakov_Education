@echo off
chcp 65001 > nul
title ZERO WEB : ZAKOV
echo ===================================================
echo   ZERO WEB : ZAKOV Starting Game Server...
echo ===================================================

set "PATH=%~dp0Tools\node;%PATH%"
cd /d "%~dp0"

if not exist "%~dp0node_modules\" (
    echo [Info] node_modules folder missing. Installing dependencies...
    call "%~dp0Tools\node\npm.cmd" install
)

echo Opening browser at http://localhost:5173/
start http://localhost:5173/

call "%~dp0Tools\node\npx.cmd" vite --port 5173 --host
pause
