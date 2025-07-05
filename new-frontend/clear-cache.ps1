# Clear Vite cache
Write-Host "Clearing Vite cache..." -ForegroundColor Yellow
if (Test-Path "node_modules\.vite") {
    Remove-Item -Recurse -Force "node_modules\.vite"
    Write-Host "✓ Vite cache cleared" -ForegroundColor Green
}

# Clear node_modules cache
Write-Host "Clearing node_modules cache..." -ForegroundColor Yellow
if (Test-Path "node_modules\.cache") {
    Remove-Item -Recurse -Force "node_modules\.cache"
    Write-Host "✓ Node modules cache cleared" -ForegroundColor Green
}

# Clear package-lock.json to force fresh install
Write-Host "Removing package-lock.json..." -ForegroundColor Yellow
if (Test-Path "package-lock.json") {
    Remove-Item "package-lock.json"
    Write-Host "✓ Package lock removed" -ForegroundColor Green
}

# Reinstall dependencies
Write-Host "Reinstalling dependencies..." -ForegroundColor Yellow
npm install
Write-Host "✓ Dependencies reinstalled" -ForegroundColor Green

# Start development server
Write-Host "Starting development server..." -ForegroundColor Yellow
npm run dev 