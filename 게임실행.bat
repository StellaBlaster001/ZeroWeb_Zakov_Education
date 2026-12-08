@echo off
chcp 65001 > nul
title ZERO WEB : ZAKOV
echo ===================================================
echo   ZERO WEB : ZAKOV 게임 서버를 시작합니다...
echo ===================================================

set "PATH=%~dp0Tools\node;%PATH%"
cd /d "%~dp0"

if not exist "%~dp0node_modules\" (
    echo [안내] node_modules 폴더가 감지되지 않았습니다.
    echo 최초 1회 필수 패키지를 자동 설치합니다... (약 10~20초 소요)
    call "%~dp0Tools\node\npm.cmd" install
)

echo 서버가 준비되면 브라우저가 자동으로 열립니다... (http://localhost:5173)
call "%~dp0Tools\node\node.exe" "%~dp0node_modules\vite\bin\vite.js" --port 5173 --host --open
pause
