# Austria Game Server

Multiplayer Server für das Österreich Bundesländer Quiz.

## Installation

```bash
cd server
npm install
```

## Starten

```bash
npm start
```

Für Entwicklung mit Auto-Reload:
```bash
npm run dev
```

Der Server läuft standardmäßig auf Port 3000.

## API

Der Server verwendet Socket.io für Echtzeit-Kommunikation.

### Events

**Client → Server:**
- `createGame` - Erstellt ein neues Spiel
- `joinGame` - Tritt einem Spiel bei
- `startGame` - Startet das Spiel (nur Host)
- `submitAnswer` - Sendet eine Antwort
- `nextQuestion` - Nächste Frage laden

**Server → Client:**
- `gameCreated` - Spiel wurde erstellt
- `joinError` - Fehler beim Beitreten
- `playerJoined` - Spieler ist beigetreten
- `gameStarted` - Spiel hat begonnen
- `answerSubmitted` - Antwort wurde abgegeben
- `nextQuestion` - Neue Frage
- `gameOver` - Spiel beendet
- `playerLeft` - Spieler hat verlassen

