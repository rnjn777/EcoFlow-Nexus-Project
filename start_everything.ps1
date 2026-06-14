# EcoFlow Nexus - Unified Platform Startup Script
# This script starts all three backends required for the platform.

$Root = (Get-Location).Path
Write-Host "Starting EcoFlow Nexus Platform Services..." -ForegroundColor Cyan

# 1. Start UrbanGreen Backend (Flask - Port 5001)
Write-Host "Starting UrbanGreen Backend (Port 5001)..." -ForegroundColor Green
$cmd1 = "cd `"$Root`"; `$env:PYTHONIOENCODING='utf-8'; python backend/app.py"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "$cmd1" -WindowStyle Normal

# 2. Start AquaWatch ML API (FastAPI - Port 8000)
Write-Host "Starting AquaWatch ML Detector (Port 8000)..." -ForegroundColor Blue
$cmd2 = "cd `"$Root/water_logging-main`"; `$env:PYTHONIOENCODING='utf-8'; uvicorn app:app --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "$cmd2" -WindowStyle Normal

# 3. Start AquaWatch Node Backend (Express - Port 5002)
Write-Host "Starting AquaWatch Node Backend (Port 5002)..." -ForegroundColor Yellow
$cmd3 = "cd `"$Root/water_logging-main/backend`"; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "$cmd3" -WindowStyle Normal

Write-Host "`nAll services are launching in background windows." -ForegroundColor Green
Write-Host "Unified Landing Page: file://$Root/ecoflow_nexus.html" -ForegroundColor Cyan
Write-Host "Note: Please keep the terminal windows open while using the platform." -ForegroundColor Gray
