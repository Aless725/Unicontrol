@echo off
title Control TV
cd /d "%~dp0"
if not exist dist (
  echo Primera vez: compilando la web...
  call npm run build
)
call npm start
pause
