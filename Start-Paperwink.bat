@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if not errorlevel 1 (
  py -3 run.py
) else (
  python run.py
)
if errorlevel 1 (
  echo Paperwink needs Python 3.9 or later and a free local port. See README.md.
  pause
)

