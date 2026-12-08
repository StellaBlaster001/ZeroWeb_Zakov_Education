@echo off
chcp 65001 > nul
title ZERO WEB : ZAKOV - 처음 설치 및 환경 구성
echo ========================================================
echo   ZERO WEB : ZAKOV 환경 구성 및 의존성 패키지를 설치합니다...
echo   (인터넷 연결이 필요하며, 약 10~30초 소요됩니다)
echo ========================================================

set "PATH=%~dp0Tools\node;%PATH%"
cd /d "%~dp0"

echo [1/3] npm 패키지 설치 진행 중...
call "%~dp0Tools\node\npm.cmd" install

echo.
echo ========================================================
echo [2/3] TypeScript 컴파일 검사 진행 중...
echo ========================================================
powershell -ExecutionPolicy Bypass -File "%~dp0Tools\verify_compile.ps1"

echo.
echo ========================================================
echo [3/3] 프로젝트 무결성 검증 진행 중...
echo ========================================================
powershell -ExecutionPolicy Bypass -File "%~dp0Tools\check_integrity.ps1"

echo.
echo ========================================================
echo   ★ 초기 환경 구성이 성공적으로 완료되었습니다! ★
echo   '게임실행.bat'을 더블 클릭하면 브라우저에서 즉시 실행됩니다.
echo ========================================================
pause
