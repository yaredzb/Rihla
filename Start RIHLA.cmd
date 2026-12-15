@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" goto setup
if not exist "web\out\index.html" goto setup
".venv\Scripts\python.exe" scripts\launch.py
if errorlevel 1 pause
exit /b
:setup
echo Please run the first-time setup in README.md.
pause
