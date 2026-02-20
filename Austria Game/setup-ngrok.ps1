# ngrok Setup für Austria Game
Write-Host "🚀 ngrok Setup für Austria Game" -ForegroundColor Green
Write-Host ""

# Aktualisiere PATH
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

# Prüfe ob Server läuft
Write-Host "📡 Prüfe ob Server auf Port 3000 läuft..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/health" -TimeoutSec 2 -ErrorAction Stop
    Write-Host "✅ Server läuft!" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Server läuft nicht auf Port 3000!" -ForegroundColor Red
    Write-Host "💡 Starte zuerst den Server: cd server && npm start" -ForegroundColor Yellow
    Write-Host ""
    exit
}

Write-Host ""
Write-Host "🌐 Starte ngrok für Port 3000..." -ForegroundColor Yellow
Write-Host "   (ngrok wird in einem neuen Fenster geöffnet)" -ForegroundColor Gray
Write-Host ""

# Starte ngrok in neuem Fenster
Start-Process ngrok -ArgumentList "http","3000"

# Warte bis ngrok bereit ist
Write-Host "⏳ Warte auf ngrok..." -ForegroundColor Yellow
$maxAttempts = 10
$attempt = 0
$ngrokUrl = $null

while ($attempt -lt $maxAttempts -and -not $ngrokUrl) {
    Start-Sleep -Seconds 2
    $attempt++
    try {
        $tunnels = Invoke-RestMethod -Uri "http://localhost:4040/api/tunnels" -ErrorAction Stop
        $httpsUrl = ($tunnels.tunnels | Where-Object { $_.proto -eq "https" }).public_url
        if ($httpsUrl) {
            $ngrokUrl = $httpsUrl
        }
    } catch {
        # Weiter versuchen
    }
    Write-Host "." -NoNewline -ForegroundColor Gray
}

Write-Host ""
Write-Host ""

if ($ngrokUrl) {
    Write-Host "✅ ngrok läuft!" -ForegroundColor Green
    Write-Host "📡 Server URL: $ngrokUrl" -ForegroundColor Cyan
    Write-Host ""
    
    # Erstelle .env Datei
    $envPath = Join-Path $PSScriptRoot "austria\.env"
    $envContent = "VITE_SERVER_URL=$ngrokUrl"
    Set-Content -Path $envPath -Value $envContent -Force
    
    Write-Host "✅ .env Datei erstellt: $envPath" -ForegroundColor Green
    Write-Host "📝 Inhalt: $envContent" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "🎮 Nächste Schritte:" -ForegroundColor Yellow
    Write-Host "   1. Frontend starten: cd austria && npm run dev" -ForegroundColor White
    Write-Host "   2. (Optional) Frontend ngrok: ngrok http 5173" -ForegroundColor White
    Write-Host ""
    Write-Host "💡 Die ngrok URL findest du auch unter: http://localhost:4040" -ForegroundColor Gray
} else {
    Write-Host "⚠️  Konnte ngrok URL nicht automatisch abrufen." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "📋 Manuelle Schritte:" -ForegroundColor Yellow
    Write-Host "   1. Öffne http://localhost:4040 im Browser" -ForegroundColor White
    Write-Host "   2. Kopiere die HTTPS URL (z.B. https://abc123.ngrok.io)" -ForegroundColor White
    Write-Host "   3. Erstelle austria\.env mit: VITE_SERVER_URL=<deine-url>" -ForegroundColor White
}

Write-Host ""

