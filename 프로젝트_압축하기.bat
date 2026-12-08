@echo off
chcp 65001 > nul
title ZERO WEB : ZAKOV - 프로젝트 원클릭 압축기
echo ========================================================
echo   ZERO WEB : ZAKOV 프로젝트를 압축합니다...
echo   (node_modules 등 불필요한 대용량 캐시를 제외합니다)
echo ========================================================

powershell -ExecutionPolicy Bypass -File "%~dp0Tools\pack_project.ps1"

pause
