# 🇦🇹 Österreich Bundesländer Quiz - Multiplayer

Ein Online-Multiplayer-Quiz-Spiel über österreichische Bundesländer mit KI-generierten Fragen.

## 🚀 Installation & Start

### 1. Server starten

```bash
cd server
npm install
npm start
```

Der Server läuft auf `http://localhost:3000`

### 2. Frontend starten

In einem neuen Terminal:

```bash
cd austria
npm install
npm run dev
```

Das Frontend läuft standardmäßig auf `http://localhost:5173`

## 🎮 Wie man spielt

1. **Spieler 1 (Host):**
   - Öffne das Spiel im Browser
   - Gib deinen Namen ein
   - Klicke auf "Spiel erstellen"
   - Du erhältst einen Spiel-Code (z.B. "ABC123")
   - Teile diesen Code mit Spieler 2

2. **Spieler 2:**
   - Öffne das Spiel im Browser (kann auf einem anderen Gerät sein)
   - Gib deinen Namen ein
   - Gib den Spiel-Code ein
   - Klicke auf "Spiel beitreten"

3. **Spiel starten:**
   - Der Host klickt auf "Spiel starten"
   - Abwechselnd beantworten beide Spieler Fragen
   - Bei richtiger Antwort gewinnt man das Bundesland
   - Nach 9 Fragen gewinnt der Spieler mit den meisten Bundesländern

## 🛠 Technologie

- **Frontend:** Vue 3 + Vuetify
- **Backend:** Node.js + Express + Socket.io
- **KI:** Mistral AI (mistral-large-latest)

## 📝 Hinweise

- Beide Spieler müssen mit demselben Server verbunden sein
- Der Server muss laufen, bevor das Frontend gestartet wird
- Für Online-Spiel: Server auf einem öffentlichen Server hosten und URL im Frontend anpassen

