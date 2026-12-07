@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 20+ لازم است. & pause & exit /b 1)
node tools\deploy-cloudflare.mjs
if errorlevel 1 pause
