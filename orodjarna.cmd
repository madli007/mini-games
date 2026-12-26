@echo off
rem Zazene Orodjarno (napredek orodij in pregled assetov) in odpre stran v brskalniku. Za konec zapri to okno.
chcp 65001 >nul
title Orodjarna
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js ni namescen ali ni v PATH: https://nodejs.org/ & pause & exit /b 1)
node tools\orodjarna.mjs --odpri %*
if errorlevel 1 pause
