@echo off
REM AlumniConnect ML Service Startup Script for Windows
REM This script sets up and runs the ML FastAPI service

setlocal enabledelayexpansion

echo =====================================
echo AlumniConnect ML Service Launcher
echo =====================================
echo.

REM Get the script directory
set "SCRIPT_DIR=%~dp0"
set "ML_DIR=%SCRIPT_DIR%ml-case-study"
set "VENV_DIR=%SCRIPT_DIR%.venv"

REM Check if virtual environment exists
if not exist "%VENV_DIR%" (
    echo [!] Virtual environment not found. Creating...
    python -m venv "%VENV_DIR%"
    echo [✓] Virtual environment created
)

REM Activate virtual environment
echo [*] Activating virtual environment...
call "%VENV_DIR%\Scripts\activate.bat"

REM Install requirements if not already installed
echo [*] Checking ML dependencies...
pip show fastapi >nul 2>&1
if errorlevel 1 (
    echo [!] Installing ML dependencies...
    pip install -r "%ML_DIR%\requirements.txt"
    echo [✓] Dependencies installed
) else (
    echo [✓] Dependencies already installed
)

REM Navigate to ML directory
cd /d "%ML_DIR%"

REM Resolve configured ML service port from backend\.env
set "PORT=8001"
for /f "usebackq tokens=1,2 delims==" %%A in ("%SCRIPT_DIR%backend\.env") do (
    if /i "%%A"=="ML_SERVICE_PORT" set "PORT=%%B"
)
set "ML_SERVICE_PORT=%PORT%"

REM Start the ML service
echo.
echo =====================================
echo Starting ML Service...
echo =====================================
echo URL: http://localhost:%PORT%
echo Docs: http://localhost:%PORT%/docs
echo Health: http://localhost:%PORT%/health
echo =====================================
echo.

python ml_service.py

REM Deactivate virtual environment on exit
deactivate

endlocal
