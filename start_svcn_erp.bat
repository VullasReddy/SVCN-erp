@echo off
cd /d "%~dp0"
echo ===== SVCN ERP =====
where node >nul 2>nul || (echo Node.js is not installed. Install it from https://nodejs.org and run this again. & pause & exit /b 1)
set PY=python
where python >nul 2>nul || set PY=py -3
cd backend
if not exist venv\Scripts\python.exe (
  echo Making Python venv...
  %PY% -m venv venv || (echo Python not found & pause & exit /b 1)
)
venv\Scripts\python.exe -m pip install -q -r requirements.txt || (echo pip install failed & pause & exit /b 1)
if not exist .env copy .env.example .env >nul
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":8000 " ^| findstr LISTENING') do taskkill /F /PID %%p >nul 2>nul
start "SVCN ERP backend" cmd /k venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
cd ..\frontend
if not exist node_modules (
  echo Installing frontend packages - first time takes a few minutes...
  call npm install || (echo npm install failed & pause & exit /b 1)
)
netstat -ano | findstr ":5173 " | findstr LISTENING >nul || start "SVCN ERP frontend" cmd /k npx vite --host 127.0.0.1 --port 5173
echo.
echo ERP is starting: http://127.0.0.1:5173
timeout /t 8 >nul
start http://127.0.0.1:5173
