# ngrok Start-Skript für Austria Game
Write-Host "🚀 Starte ngrok für Server (Port 3000)..." -ForegroundColor Green

# Starte ngrok im Hintergrund
$ngrokProcess = Start-Process -FilePath "ngrok" -ArgumentList "http", "3000" -PassThru -WindowStyle Hidden

# Warte kurz bis ngrok bereit ist
Start-Sleep -Seconds 5

# Hole die ngrok URL von der lokalen API
try {
    $tunnels = Invoke-RestMethod -Uri "http://localhost:4040/api/tunnels" -ErrorAction Stop
    $httpsUrl = ($tunnels.tunnels | Where-Object { $_.proto -eq "https" }).public_url
    
    if ($httpsUrl) {
        Write-Host "✅ ngrok läuft!" -ForegroundColor Green
        Write-Host "📡 Server URL: $httpsUrl" -ForegroundColor Cyan
        
        # Erstelle .env Datei mit der ngrok URL
        $envContent = "VITE_SERVER_URL=$httpsUrl"
        $envPath = Join-Path $PSScriptRoot "austria\.env"
        Set-Content -Path $envPath -Value $envContent -Force
        
        Write-Host "✅ .env Datei erstellt: $envPath" -ForegroundColor Green
        Write-Host "📝 Inhalt: $envContent" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "💡 ngrok läuft im Hintergrund. Zum Beenden: Stop-Process -Id $($ngrokProcess.Id)" -ForegroundColor Gray
        Write-Host ""
        Write-Host "Nächste Schritte:" -ForegroundColor Yellow
        Write-Host "1. Starte das Frontend: cd austria && npm run dev" -ForegroundColor White
        Write-Host "2. Für Frontend ngrok: ngrok http 5173 (in neuem Terminal)" -ForegroundColor White
    } else {
        Write-Host "⚠️  Konnte ngrok URL nicht abrufen. Bitte manuell prüfen: http://localhost:4040" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️  Fehler beim Abrufen der ngrok URL: $_" -ForegroundColor Red
    Write-Host "💡 Öffne http://localhost:4040 im Browser um die URL zu sehen" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Drücke eine Taste um ngrok im Vordergrund zu sehen (oder schließe dieses Fenster)..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

