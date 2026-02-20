# 🚀 Schnellstart für Online-Spiel

## Option 1: ngrok (5 Minuten Setup)

### Schritt 1: Server starten
```bash
cd server
npm start
```

### Schritt 2: ngrok installieren & starten
1. Download: https://ngrok.com/download
2. Installieren
3. Neues Terminal: `ngrok http 3000`
4. Kopiere die HTTPS URL (z.B. `https://abc123.ngrok.io`)

### Schritt 3: Frontend konfigurieren
1. Erstelle Datei `austria/.env`:
   ```
   VITE_SERVER_URL=https://abc123.ngrok.io
   ```
   (Ersetze mit deiner ngrok URL!)

2. Frontend starten:
   ```bash
   cd austria
   npm run dev
   ```

3. Frontend auch über ngrok verfügbar machen:
   - Neues Terminal: `ngrok http 5173`
   - Kopiere die HTTPS URL

### Schritt 4: Spielen!
- Beide Spieler öffnen die ngrok Frontend-URL im Browser
- Spieler 1 erstellt Spiel → teilt Code
- Spieler 2 tritt bei → Spiel starten!

---

## Option 2: Lokales Netzwerk (Gleiches WLAN)

### Schritt 1: IP-Adresse finden
- Windows: `ipconfig` → IPv4 Adresse (z.B. 192.168.1.100)
- Mac/Linux: `ifconfig` → inet Adresse

### Schritt 2: Server starten
```bash
cd server
npm start
```

### Schritt 3: Frontend konfigurieren
1. Erstelle Datei `austria/.env`:
   ```
   VITE_SERVER_URL=http://192.168.1.100:3000
   ```
   (Ersetze mit deiner IP!)

2. Frontend starten:
   ```bash
   cd austria
   npm run dev
   ```

### Schritt 4: Spielen!
- Beide Geräte öffnen: `http://192.168.1.100:5173`
- (Ersetze mit deiner IP!)

---

## Wichtig:
- `.env` Datei muss im `austria/` Ordner sein
- Server muss laufen bevor Frontend startet
- Bei ngrok: URLs ändern sich nach Neustart (kostenloser Plan)

Für dauerhafte Lösung siehe `DEPLOY.md` (Railway + Vercel)

