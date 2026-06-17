# AlumniConnect ML Service Startup Script for Windows PowerShell

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "AlumniConnect ML Service Launcher" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Get script directory
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$MLDir = Join-Path $ScriptDir "ml-case-study"
$VenvDir = Join-Path $ScriptDir ".venv"

# Check if virtual environment exists
if (!(Test-Path $VenvDir)) {
    Write-Host "[!] Virtual environment not found. Creating..." -ForegroundColor Yellow
    python -m venv $VenvDir
    Write-Host "[✓] Virtual environment created" -ForegroundColor Green
}

# Activate virtual environment
Write-Host "[*] Activating virtual environment..." -ForegroundColor Blue
& "$VenvDir\Scripts\Activate.ps1"

# Install requirements
Write-Host "[*] Checking ML dependencies..." -ForegroundColor Blue
python -m pip show fastapi 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "[!] Installing ML dependencies..." -ForegroundColor Yellow
    pip install -r (Join-Path $MLDir "requirements.txt")
    Write-Host "[✓] Dependencies installed" -ForegroundColor Green
}
else {
    Write-Host "[✓] Dependencies already installed" -ForegroundColor Green
}

# Navigate to ML directory
Set-Location $MLDir

# Resolve configured ML service port from backend/.env
$backendEnvPath = Join-Path $ScriptDir "backend\.env"
$port = "8001"
if (Test-Path $backendEnvPath) {
    $envLines = Get-Content $backendEnvPath
    $portLine = $envLines | Select-String -Pattern "^ML_SERVICE_PORT\s*=\s*(\d+)" | Select-Object -First 1
    if ($portLine) {
        $port = $portLine.Matches[0].Groups[1].Value
        $env:ML_SERVICE_PORT = $port
    }
}

# Start the ML service
Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "Starting ML Service..." -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "URL: http://localhost:$port" -ForegroundColor Green
Write-Host "Docs: http://localhost:$port/docs" -ForegroundColor Green
Write-Host "Health: http://localhost:$port/health" -ForegroundColor Green
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

python ml_service.py
