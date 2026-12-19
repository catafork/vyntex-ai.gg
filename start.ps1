# One-command local launcher for VYNTEX AI (Windows PowerShell)
# Usage: .\start.ps1
# Sets up Python venv, backend dependencies, local .env check, database migrations,
# frontend dependencies, then launches Django (8000) and Vite (5173).

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Backend = Join-Path $Root "backend"
$VenvPython = Join-Path $Backend ".venv\Scripts\python.exe"

Write-Host "=== VYNTEX AI Local Launcher ===" -ForegroundColor Cyan

# 1. Check Python & Node
$PythonCmd = $null
if (Get-Command python -ErrorAction SilentlyContinue) {
    $PythonCmd = "python"
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
    $PythonCmd = "py"
} else {
    Write-Error "Python 3.12+ is required. Install Python from https://www.python.org/downloads/ and re-run .\start.ps1"
    exit 1
}

if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    Write-Error "Node.js (npm) is required. Install Node.js LTS from https://nodejs.org/ and re-run .\start.ps1"
    exit 1
}

# 2. Setup backend virtual environment
if (-not (Test-Path $VenvPython)) {
    Write-Host "[1/5] Creating backend Python virtual environment..." -ForegroundColor Yellow
    if ($PythonCmd -eq "py") {
        & py -3 -m venv (Join-Path $Backend ".venv")
    } else {
        & python -m venv (Join-Path $Backend ".venv")
    }
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} else {
    Write-Host "[1/5] Backend virtual environment found." -ForegroundColor Green
}

# 3. Install backend dependencies if needed
& $VenvPython -c "import django, rest_framework, rest_framework_simplejwt, corsheaders; from google import genai" 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "[2/5] Installing backend packages (including google-genai)..." -ForegroundColor Yellow
    & $VenvPython -m pip install -r (Join-Path $Backend "requirements.txt")
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} else {
    Write-Host "[2/5] Backend packages already installed." -ForegroundColor Green
}

# 4. Check/prompt for private local backend/.env (never committed to Git)
& $VenvPython (Join-Path $Backend "setup_env.py") --check
if ($LASTEXITCODE -ne 0) {
    Write-Host "[3/5] Gemini API key is not set yet in backend/.env." -ForegroundColor Yellow
    $Choice = Read-Host "Configure your Gemini API key now (hidden input)? [Y/n]"
    if ($Choice -notin @("n", "N", "no", "NO")) {
        & $VenvPython (Join-Path $Backend "setup_env.py")
    } else {
        Write-Host "Skipping Gemini key setup. The rest of the app will run; AI Assistant will show a safe 503 error until configured." -ForegroundColor DarkYellow
    }
} else {
    Write-Host "[3/5] backend/.env is configured." -ForegroundColor Green
}

# 5. Run Django check & migrations
Push-Location $Backend
try {
    Write-Host "[4/5] Running Django checks and database migrations..." -ForegroundColor Yellow
    & $VenvPython manage.py check
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & $VenvPython manage.py migrate --noinput
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}

# 6. Install frontend dependencies if missing
if (-not (Test-Path (Join-Path $Root "node_modules"))) {
    Write-Host "[5/5] Installing frontend packages (npm ci)..." -ForegroundColor Yellow
    Push-Location $Root
    try {
        & npm.cmd ci
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    } finally {
        Pop-Location
    }
} else {
    Write-Host "[5/5] Frontend packages already installed." -ForegroundColor Green
}

# 7. Start Django backend in a new window, then Vite frontend here
Write-Host ""
Write-Host "Starting Django backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
$EscBackend = $Backend.Replace("'", "''")
$EscVenvPython = $VenvPython.Replace("'", "''")
$BackendCmd = "Set-Location '$EscBackend'; & '$EscVenvPython' manage.py runserver 127.0.0.1:8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $BackendCmd

Write-Host "Starting React frontend on http://127.0.0.1:5173 ..." -ForegroundColor Cyan
Write-Host "Open: http://127.0.0.1:5173/#/login" -ForegroundColor Green
Write-Host "Stop the frontend with Ctrl+C (close the backend window to stop Django)." -ForegroundColor DarkGray
Write-Host ""

Push-Location $Root
try {
    & npm.cmd run dev
} finally {
    Pop-Location
}
