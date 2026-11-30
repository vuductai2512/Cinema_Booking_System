@echo off
setlocal
cd /d "%~dp0frontend"
if not exist node_modules (
  call npm ci
  if errorlevel 1 (
    echo Khong cai duoc dependencies. Hay kiem tra Node.js va ket noi mang.
    pause
    exit /b 1
  )
)
echo Mo http://127.0.0.1:5173/ trong trinh duyet.
call npm run dev
pause
