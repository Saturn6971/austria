import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'

const app = express()
const httpServer = createServer(app)

// CORS für Express
app.use(cors({
  origin: '*',
  credentials: true
}))
app.use(express.json())

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Socket.io mit besserer CORS-Konfiguration
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: true,
    allowedHeaders: ['*']
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true
})

// Mistral API Key
const MISTRAL_API_KEY = 'WbiFt6ucAjTj0RMdlTqmo3CivaS97QwH'

// Game rooms storage
const rooms = new Map()

// Austrian states
const allStates = [
  'Burgenland',
  'Kärnten',
  'Niederösterreich',
  'Oberösterreich',
  'Salzburg',
  'Steiermark',
  'Tirol',
  'Vorarlberg',
  'Wien'
]

// Generate random room code
function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

// Create a new game room
function createRoom(hostId, hostName) {
  const roomCode = generateRoomCode()
  const room = {
    code: roomCode,
    hostId: hostId,
    hostName: hostName,
    players: [
      { id: hostId, name: hostName, states: [] }
    ],
    currentPlayerIndex: 0,
    questionNumber: 0,
    currentQuestion: null,
    usedStates: [],
    gameStarted: false,
    gameOver: false,
    loading: false,
    questionStartTime: null,
    answeredPlayers: [],
    winner: null
  }
  rooms.set(roomCode, room)
  return room
}

// Get room by code
function getRoom(roomCode) {
  return rooms.get(roomCode)
}

// Generate question using Mistral API
async function generateQuestion(bundesland) {
  try {
    // Verschiedene Fragetypen für mehr Abwechslung
    const questionTypes = [
      'Hauptstadt',
      'Bekannte Sehenswürdigkeiten',
      'Geschichte',
      'Geographie (Flüsse, Berge, Seen)',
      'Bevölkerung',
      'Wirtschaft',
      'Kultur und Traditionen',
      'Berühmte Persönlichkeiten',
      'Tourismus',
      'Natur und Landschaft'
    ]
    const randomType = questionTypes[Math.floor(Math.random() * questionTypes.length)]
    
    const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MISTRAL_API_KEY}`
      },
      body: JSON.stringify({
        model: 'mistral-large-latest',
        messages: [
          {
            role: 'system',
            content: 'Du bist ein Quiz-Meister für österreichische Bundesländer. Erstelle abwechslungsreiche Fragen mit genau 4 Antwortmöglichkeiten, wobei nur eine richtig ist. Die Fragen sollen über das Bundesland ' + bundesland + ' sein. Verwende verschiedene Themen wie Hauptstädte, Sehenswürdigkeiten, Geschichte, Geographie, Kultur, etc. WICHTIG: Die Antworten müssen KURZ sein - maximal 2-3 Wörter! Keine langen Sätze oder Erklärungen. Antworte NUR mit einem JSON-Objekt im Format: {"question": "Frage hier", "answers": ["Kurze Antwort 1", "Kurze Antwort 2", "Kurze Antwort 3", "Kurze Antwort 4"], "correctIndex": 0, "bundesland": "' + bundesland + '", "correctAnswer": "Kurze Antwort 1"}. Die Antworten sollten alle plausibel sein, aber nur eine ist korrekt. Sei kreativ und variiere die Fragetypen!'
          },
          {
            role: 'user',
            content: 'Erstelle eine interessante und abwechslungsreiche Frage über ' + bundesland + ' zum Thema "' + randomType + '" mit 4 kurzen Antwortmöglichkeiten (maximal 2-3 Wörter pro Antwort). Sei kreativ und vermeide Standard-Fragen wie "Was ist die Hauptstadt?". Die Antworten müssen kurz und prägnant sein!'
          }
        ],
        temperature: 1.0, // Höhere Temperature für mehr Variation
        max_tokens: 500
      })
    })

    const data = await response.json()
    
    if (data.error) {
      throw new Error(data.error.message)
    }

    const content = data.choices[0].message.content.trim()
    
    // Try to extract JSON from the response
    let jsonMatch = content.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('Keine gültige JSON-Antwort erhalten')
    }

    const questionData = JSON.parse(jsonMatch[0])
    
    return {
      question: questionData.question,
      answers: questionData.answers,
      correctIndex: questionData.correctIndex,
      bundesland: questionData.bundesland || bundesland,
      correctAnswer: questionData.correctAnswer || questionData.answers[questionData.correctIndex]
    }
  } catch (error) {
    console.error('Error generating question:', error)
    // Fallback question
    return {
      question: `Was ist die Hauptstadt von ${bundesland}?`,
      answers: ['Wien', 'Graz', 'Linz', 'Salzburg'],
      correctIndex: 0,
      bundesland: bundesland,
      correctAnswer: 'Wien'
    }
  }
}

// Load next question for a room
async function loadQuestion(room) {
  if (room.questionNumber >= 9) {
    room.gameOver = true
    return room
  }

  room.loading = true
  const availableStates = allStates.filter(s => !room.usedStates.includes(s))
  
  if (availableStates.length === 0) {
    room.gameOver = true
    room.loading = false
    return room
  }
  
  const targetState = availableStates[0]

  console.log(`Loading question ${room.questionNumber + 1} for ${targetState}`)
  
  const question = await generateQuestion(targetState)
  room.currentQuestion = question
  room.usedStates.push(targetState)
  room.questionNumber++
  room.loading = false

  console.log(`Question ${room.questionNumber} loaded successfully`)

  return room
}

io.on('connection', (socket) => {
  console.log('✅ User connected:', socket.id)
  console.log('Total connections:', io.engine.clientsCount)
  
  // Send welcome message
  socket.emit('welcome', { message: 'Connected to Austria Game Server', socketId: socket.id })

  // Create a new game
  socket.on('createGame', ({ playerName }) => {
    const room = createRoom(socket.id, playerName)
    socket.join(room.code)
    socket.emit('gameCreated', {
      roomCode: room.code,
      room: {
        code: room.code,
        hostName: room.hostName,
        players: room.players,
        gameStarted: room.gameStarted
      }
    })
    console.log(`Game created: ${room.code} by ${playerName}`)
  })

  // Join an existing game
  socket.on('joinGame', ({ roomCode, playerName }) => {
    const room = getRoom(roomCode)
    
    if (!room) {
      socket.emit('joinError', { message: 'Spiel nicht gefunden!' })
      return
    }

    if (room.players.length >= 2) {
      socket.emit('joinError', { message: 'Spiel ist bereits voll!' })
      return
    }

    if (room.gameStarted) {
      socket.emit('joinError', { message: 'Spiel hat bereits begonnen!' })
      return
    }

    // Add player to room
    room.players.push({ id: socket.id, name: playerName, states: [] })
    socket.join(roomCode)
    
    // Notify all players in room
    io.to(roomCode).emit('playerJoined', {
      room: {
        code: room.code,
        hostName: room.hostName,
        players: room.players,
        gameStarted: room.gameStarted
      }
    })
    
    console.log(`${playerName} joined game ${roomCode}`)
  })

  // Start the game
  socket.on('startGame', ({ roomCode }) => {
    const room = getRoom(roomCode)
    
    if (!room || room.hostId !== socket.id) {
      socket.emit('error', { message: 'Nur der Host kann das Spiel starten!' })
      return
    }

    if (room.players.length < 2) {
      socket.emit('error', { message: 'Es braucht 2 Spieler zum Starten!' })
      return
    }

    room.gameStarted = true
    
    // Load first question
    loadQuestion(room).then(() => {
      room.questionStartTime = Date.now()
      room.answeredPlayers = []
      room.winner = null
      io.to(roomCode).emit('gameStarted', {
        room: {
          code: room.code,
          players: room.players,
          currentQuestion: room.currentQuestion,
          questionNumber: room.questionNumber,
          gameStarted: room.gameStarted,
          questionStartTime: room.questionStartTime
        }
      })
    })
  })

  // Submit answer - beide Spieler können gleichzeitig antworten
  socket.on('submitAnswer', async ({ roomCode, answerIndex }) => {
    const room = getRoom(roomCode)
    
    if (!room || !room.gameStarted || !room.currentQuestion) {
      return
    }

    // Prüfe ob Spieler bereits geantwortet hat
    if (room.answeredPlayers.includes(socket.id)) {
      return
    }

    // Wenn bereits ein Gewinner existiert (jemand hat richtig geantwortet), keine weiteren Antworten akzeptieren
    if (room.winner) {
      return
    }

    const player = room.players.find(p => p.id === socket.id)
    if (!player) {
      return
    }

    const isCorrect = answerIndex === room.currentQuestion.correctIndex
    const answerTime = Date.now() - room.questionStartTime
    
    // Spieler hat geantwortet
    room.answeredPlayers.push(socket.id)

    // Wenn richtig antwortet, gewinnt er sofort
    if (isCorrect) {
      room.winner = {
        playerId: socket.id,
        playerName: player.name,
        answerTime: answerTime
      }
      player.states.push(room.currentQuestion.bundesland)
    }

    // Prüfe ob beide Spieler geantwortet haben (beide falsch oder einer richtig)
    const allAnswered = room.answeredPlayers.length === room.players.length
    // Frage ist beendet wenn: jemand richtig geantwortet hat ODER beide haben geantwortet (beide falsch)
    const questionEnded = room.winner !== null || allAnswered

    console.log('Answer submitted:', {
      playerName: player.name,
      isCorrect: isCorrect,
      winner: room.winner,
      questionEnded: questionEnded,
      allAnswered: allAnswered
    })

    // Bestimme ob die richtige Antwort angezeigt werden soll
    // Nur wenn: jemand richtig geantwortet hat ODER beide haben geantwortet (beide falsch)
    const showCorrectAnswer = room.winner !== null || allAnswered

    // Notify all players
    io.to(roomCode).emit('answerSubmitted', {
      playerId: socket.id,
      playerName: player.name,
      answerIndex: answerIndex,
      isCorrect: isCorrect,
      correctAnswer: showCorrectAnswer ? room.currentQuestion.correctAnswer : null, // Nur anzeigen wenn Frage beendet
      bundesland: room.currentQuestion.bundesland,
      players: room.players,
      winner: room.winner,
      answerTime: answerTime,
      allAnswered: allAnswered,
      questionEnded: questionEnded,
      playerEliminated: !isCorrect, // Spieler ist raus wenn falsch
      showCorrectAnswer: showCorrectAnswer
    })

    // Automatisch zur nächsten Frage wechseln wenn jemand richtig geantwortet hat
    if (room.winner !== null) {
      // Warte kurz damit alle Spieler das Ergebnis sehen können
      setTimeout(async () => {
        if (room.questionNumber >= 9) {
          room.gameOver = true
          io.to(roomCode).emit('gameOver', {
            players: room.players,
            winner: getWinner(room.players)
          })
          return
        }

        // Load next question
        console.log(`Auto-loading next question. Current questionNumber: ${room.questionNumber}`)
        try {
          await loadQuestion(room)
          console.log(`After loadQuestion. New questionNumber: ${room.questionNumber}`)
          
          if (room.gameOver) {
            console.log('Game over, emitting gameOver event')
            io.to(roomCode).emit('gameOver', {
              players: room.players,
              winner: getWinner(room.players)
            })
            return
          }
          
          if (!room.currentQuestion) {
            console.error('ERROR: currentQuestion is null after loadQuestion!')
            return
          }
          
          room.questionStartTime = Date.now()
          room.answeredPlayers = []
          room.winner = null
          
          console.log(`Auto-emitting nextQuestion with questionNumber: ${room.questionNumber}`)
          
          io.to(roomCode).emit('nextQuestion', {
            room: {
              code: room.code,
              players: room.players,
              currentQuestion: room.currentQuestion,
              questionNumber: room.questionNumber,
              loading: room.loading,
              questionStartTime: room.questionStartTime
            }
          })
        } catch (error) {
          console.error('Error auto-loading next question:', error)
        }
      }, 2000) // 2 Sekunden warten damit alle das Ergebnis sehen
    } else if (allAnswered) {
      // Wenn beide falsch geantwortet haben, auch automatisch zur nächsten Frage
      setTimeout(async () => {
        if (room.questionNumber >= 9) {
          room.gameOver = true
          io.to(roomCode).emit('gameOver', {
            players: room.players,
            winner: getWinner(room.players)
          })
          return
        }

        // Load next question
        console.log(`Auto-loading next question (both wrong). Current questionNumber: ${room.questionNumber}`)
        try {
          await loadQuestion(room)
          
          if (room.gameOver) {
            io.to(roomCode).emit('gameOver', {
              players: room.players,
              winner: getWinner(room.players)
            })
            return
          }
          
          if (!room.currentQuestion) {
            console.error('ERROR: currentQuestion is null after loadQuestion!')
            return
          }
          
          room.questionStartTime = Date.now()
          room.answeredPlayers = []
          room.winner = null
          
          io.to(roomCode).emit('nextQuestion', {
            room: {
              code: room.code,
              players: room.players,
              currentQuestion: room.currentQuestion,
              questionNumber: room.questionNumber,
              loading: room.loading,
              questionStartTime: room.questionStartTime
            }
          })
        } catch (error) {
          console.error('Error auto-loading next question:', error)
        }
      }, 2000) // 2 Sekunden warten
    }
  })

  // Next question - kann jeder Spieler auslösen wenn beide geantwortet haben
  socket.on('nextQuestion', async ({ roomCode }) => {
    const room = getRoom(roomCode)
    
    if (!room || !room.gameStarted) {
      return
    }

    // Prüfe ob Frage beendet ist (Gewinner oder beide haben geantwortet)
    const questionEnded = room.winner !== null || room.answeredPlayers.length === room.players.length
    if (!questionEnded) {
      return
    }

    if (room.questionNumber >= 9) {
      room.gameOver = true
      io.to(roomCode).emit('gameOver', {
        players: room.players,
        winner: getWinner(room.players)
      })
      return
    }

    // Load next question
    console.log(`Loading next question. Current questionNumber: ${room.questionNumber}`)
    try {
      await loadQuestion(room)
      console.log(`After loadQuestion. New questionNumber: ${room.questionNumber}`)
      
      if (room.gameOver) {
        console.log('Game over, emitting gameOver event')
        io.to(roomCode).emit('gameOver', {
          players: room.players,
          winner: getWinner(room.players)
        })
        return
      }
      
      if (!room.currentQuestion) {
        console.error('ERROR: currentQuestion is null after loadQuestion!')
        return
      }
      
      room.questionStartTime = Date.now()
      room.answeredPlayers = []
      room.winner = null
      
      console.log(`Emitting nextQuestion with questionNumber: ${room.questionNumber}, question: ${room.currentQuestion.question}`)
      
      io.to(roomCode).emit('nextQuestion', {
        room: {
          code: room.code,
          players: room.players,
          currentQuestion: room.currentQuestion,
          questionNumber: room.questionNumber,
          loading: room.loading,
          questionStartTime: room.questionStartTime
        }
      })
    } catch (error) {
      console.error('Error loading next question:', error)
      socket.emit('error', { message: 'Fehler beim Laden der nächsten Frage: ' + error.message })
    }
  })

  // Get winner
  function getWinner(players) {
    if (players[0].states.length > players[1].states.length) {
      return players[0].name
    } else if (players[1].states.length > players[0].states.length) {
      return players[1].name
    } else {
      return 'Unentschieden'
    }
  }

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id)
    // Remove player from rooms
    for (const [code, room] of rooms.entries()) {
      const playerIndex = room.players.findIndex(p => p.id === socket.id)
      if (playerIndex !== -1) {
        room.players.splice(playerIndex, 1)
        io.to(code).emit('playerLeft', {
          players: room.players
        })
        
        // Delete room if empty
        if (room.players.length === 0) {
          rooms.delete(code)
        }
      }
    }
  })
})

const PORT = process.env.PORT || 3000
const HOST = process.env.HOST || '0.0.0.0' // 0.0.0.0 für externe Verbindungen

httpServer.listen(PORT, HOST, () => {
  console.log(`🚀 Server running on ${HOST}:${PORT}`)
  console.log(`📡 Socket.io ready for connections`)
  console.log(`🌐 Local URL: http://localhost:${PORT}`)
  console.log(`🌐 Network URL: http://[YOUR_IP]:${PORT}`)
  console.log(`💡 Für Online-Spiel: Verwende ngrok oder deploye auf Railway/Render`)
})

