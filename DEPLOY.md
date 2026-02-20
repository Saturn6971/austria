# 🚀 Online-Deployment Anleitung

## Option 1: ngrok (Schnell & Einfach für Tests)

### Server Setup:
1. Server lokal starten: `cd server && npm start`
2. ngrok installieren: https://ngrok.com/download
3. Neues Terminal: `ngrok http 3000`
4. Kopiere die HTTPS URL (z.B. `https://abc123.ngrok.io`)

### Frontend Setup:
1. Erstelle `.env` Datei in `austria/`:
   ```
   VITE_SERVER_URL=https://abc123.ngrok.io
   ```
2. Frontend starten: `cd austria && npm run dev`
3. Frontend auch über ngrok verfügbar machen:
   - Neues Terminal: `ngrok http 5173`
   - Kopiere die HTTPS URL

### Spielen:
- Beide Spieler öffnen die ngrok Frontend-URL im Browser
- Fertig! 🎮

**Hinweis:** ngrok URLs ändern sich bei kostenlosem Plan nach jedem Neustart.

---

## Option 2: Railway (Server) + Vercel (Frontend) - Dauerhaft

### Server auf Railway deployen:

1. **GitHub Repository erstellen:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   # Erstelle Repository auf GitHub und pushe
   ```

2. **Railway Setup:**
   - Gehe zu https://railway.app
   - Login mit GitHub
   - "New Project" → "Deploy from GitHub repo"
   - Wähle dein Repository
   - Wähle den `server/` Ordner als Root
   - Railway erkennt automatisch Node.js
   - Setze Environment Variable: `PORT` (wird automatisch gesetzt)
   - Kopiere die Railway URL (z.B. `https://austria-game-server.railway.app`)

3. **Frontend auf Vercel deployen:**

   - Gehe zu https://vercel.com
   - Login mit GitHub
   - "Add New Project" → Wähle dein Repository
   - Root Directory: `austria`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Environment Variables:
     ```
     VITE_SERVER_URL=https://austria-game-server.railway.app
     ```
   - Deploy!

4. **Spielen:**
   - Beide Spieler öffnen die Vercel URL
   - Fertig! 🎮

---

## Option 3: Render (Alles auf einer Plattform)

### Server auf Render:
1. Gehe zu https://render.com
2. "New +" → "Web Service"
3. Verbinde GitHub Repository
4. Settings:
   - Name: `austria-game-server`
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: `Node`
5. Kopiere die Render URL

### Frontend auf Render:
1. "New +" → "Static Site"
2. Verbinde GitHub Repository
3. Settings:
   - Root Directory: `austria`
   - Build Command: `npm install && npm run build`
   - Publish Directory: `dist`
   - Environment Variable: `VITE_SERVER_URL=https://austria-game-server.onrender.com`
4. Deploy!

---

## Lokales Netzwerk (Gleiches WLAN):

1. Finde deine lokale IP:
   - Windows: `ipconfig` → IPv4 Adresse
   - Mac/Linux: `ifconfig` → inet Adresse

2. Server starten (läuft bereits auf 0.0.0.0)

3. Frontend `.env` erstellen:
   ```
   VITE_SERVER_URL=http://[DEINE_IP]:3000
   ```
   Beispiel: `VITE_SERVER_URL=http://192.168.1.100:3000`

4. Frontend starten: `npm run dev`

5. Beide Geräte öffnen: `http://[DEINE_IP]:5173`

---

## Wichtig:

- **Server muss auf 0.0.0.0 laufen** (bereits konfiguriert ✅)
- **Frontend muss Server-URL kennen** (über Environment Variable)
- **Firewall muss Port 3000 erlauben** (bei lokalem Netzwerk)

