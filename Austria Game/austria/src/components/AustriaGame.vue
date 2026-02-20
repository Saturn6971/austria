<template>
  <v-container class="fill-height" max-width="1400" fluid>
    <v-row class="fill-height" no-gutters>
      <!-- Left Side: Game Area -->
      <v-col cols="12" md="8">
        <v-card class="pa-4" elevation="2" rounded="lg">
          <v-card-title class="text-h5 mb-3 d-flex align-center">
            <v-icon class="mr-2" size="28">mdi-map-marker</v-icon>
            Österreich Bundesländer Quiz
          </v-card-title>

          <!-- Connection Status -->
          <v-alert v-if="!connected" type="warning" density="compact" class="mb-3">
            <div class="text-caption">Verbindung zum Server wird hergestellt...</div>
            <div v-if="errorMessage" class="text-caption mt-1 text-error">{{ errorMessage }}</div>
          </v-alert>
          <v-alert v-if="connected" type="success" density="compact" class="mb-3">
            <v-icon size="16" class="mr-1">mdi-check-circle</v-icon>
            <span class="text-caption">Verbunden</span>
          </v-alert>

          <!-- Lobby: Create or Join Game -->
          <div v-if="connected && !inRoom && !gameStarted">
            <v-row dense>
              <v-col cols="12" md="6">
                <v-card color="primary" variant="tonal" class="h-100">
                  <v-card-title class="text-subtitle-1 pb-2">Spiel erstellen</v-card-title>
                  <v-card-text class="pt-0">
                    <v-text-field
                      v-model="myName"
                      label="Dein Name"
                      prepend-inner-icon="mdi-account"
                      variant="outlined"
                      density="compact"
                      class="mb-3"
                    />
                    <v-btn color="success" block @click="createGame" :disabled="!connected || !myName.trim()" :loading="!connected" size="small">
                      Erstellen
                    </v-btn>
                  </v-card-text>
                </v-card>
              </v-col>
              <v-col cols="12" md="6">
                <v-card color="secondary" variant="tonal" class="h-100">
                  <v-card-title class="text-subtitle-1 pb-2">Spiel beitreten</v-card-title>
                  <v-card-text class="pt-0">
                    <v-text-field
                      v-model="joinName"
                      label="Dein Name"
                      prepend-inner-icon="mdi-account"
                      variant="outlined"
                      density="compact"
                      class="mb-2"
                    />
                    <v-text-field
                      v-model="roomCodeInput"
                      label="Spiel-Code"
                      prepend-inner-icon="mdi-key"
                      variant="outlined"
                      density="compact"
                      class="mb-3"
                      placeholder="ABC123"
                      @keyup.enter="joinGame"
                    />
                    <v-btn color="info" block @click="joinGame" :disabled="!connected || !joinName.trim() || !roomCodeInput.trim()" :loading="!connected" size="small">
                      Beitreten
                    </v-btn>
                  </v-card-text>
                </v-card>
              </v-col>
            </v-row>
          </div>

          <!-- Room Lobby -->
          <div v-if="inRoom && !gameStarted">
            <v-card color="success" variant="tonal" class="mb-3">
              <v-card-title class="text-subtitle-1 pb-2">
                <v-icon size="18" class="mr-1">{{ isHost ? 'mdi-crown' : 'mdi-clock-outline' }}</v-icon>
                {{ isHost ? 'Du bist der Host' : 'Warte auf Host...' }}
              </v-card-title>
              <v-card-text class="pt-0">
                <div v-if="isHost" class="mb-3">
                  <div class="text-caption mb-1 text-medium-emphasis">Spiel-Code:</div>
                  <v-card class="pa-3 text-center" color="primary" variant="flat">
                    <div class="text-h4 font-weight-bold letter-spacing-2">{{ roomCode }}</div>
                    <v-btn
                      size="x-small"
                      variant="text"
                      class="mt-1"
                      @click="copyCode"
                    >
                      <v-icon size="14" class="mr-1">mdi-content-copy</v-icon>
                      Kopieren
                    </v-btn>
                  </v-card>
                </div>
                
                <div class="text-caption mb-2 text-medium-emphasis">Spieler ({{ players.length }}/2):</div>
                <div class="d-flex mb-3">
                  <v-chip
                    v-for="(player, index) in players"
                    :key="index"
                    :prepend-icon="index === 0 ? 'mdi-crown' : 'mdi-account'"
                    size="small"
                    color="primary"
                    class="mr-2"
                  >
                    {{ player.name }}
                  </v-chip>
                </div>

                <v-btn
                  v-if="isHost"
                  color="success"
                  block
                  @click="startGame"
                  :disabled="players.length < 2"
                  size="small"
                >
                  <v-icon size="16" class="mr-1">mdi-play</v-icon>
                  Spiel starten
                </v-btn>
                <div v-else class="text-caption text-center text-medium-emphasis">
                  Warte auf Host...
                </div>
              </v-card-text>
            </v-card>
          </div>

          <!-- Game Area -->
          <div v-if="gameStarted">
            <!-- Current Question -->
            <v-card v-if="currentQuestion && !loading" class="mb-3" color="surface-variant" variant="flat">
              <v-card-title class="text-subtitle-1 pb-2 d-flex align-center justify-space-between">
                <span>Frage {{ questionNumber }} / 9</span>
                <v-chip v-if="questionStartTime && !answered && !eliminated" size="x-small" color="primary" variant="flat">
                  <v-icon size="12" class="mr-1">mdi-timer</v-icon>
                  {{ currentTime }}s
                </v-chip>
              </v-card-title>
              <v-card-text class="pt-0">
                <div class="text-body-1 mb-3 font-weight-medium">{{ currentQuestion.question }}</div>
                <v-alert v-if="eliminated" type="error" density="compact" class="mb-2">
                  <span class="text-caption">❌ Du bist raus!</span>
                </v-alert>
                <v-alert v-if="questionEnded && !eliminated && !answered" type="success" density="compact" class="mb-2">
                  <span class="text-caption">✅ Dein Gegner ist raus - du kannst antworten!</span>
                </v-alert>
                
                <v-row dense>
                  <v-col
                    v-for="(answer, index) in currentQuestion.answers"
                    :key="index"
                    cols="12"
                    sm="6"
                  >
                    <v-btn
                      :color="getAnswerColor(index)"
                      :disabled="answered || eliminated || questionEnded || loading"
                      block
                      size="small"
                      variant="outlined"
                      class="text-body-2"
                      @click="selectAnswer(index)"
                    >
                      <span class="font-weight-bold mr-2">{{ String.fromCharCode(65 + index) }}.</span>
                      {{ answer }}
                    </v-btn>
                  </v-col>
                </v-row>

                <!-- Meine Antwort -->
                <v-alert
                  v-if="myAnswer"
                  :type="myAnswer.isCorrect ? 'success' : 'error'"
                  density="compact"
                  class="mt-3"
                >
                  <div class="text-caption">
                    <strong>Du:</strong> 
                    <span v-if="myAnswer.isCorrect">
                      ✅ Richtig! <strong>{{ lastAnswerBundesland }}</strong> gewonnen!
                      <span v-if="isWinner" class="font-weight-bold">🏆 Schnellster!</span>
                    </span>
                    <span v-else>
                      ❌ Falsch!
                      <span v-if="showCorrectAnswer"> Richtige Antwort: {{ lastCorrectAnswer }}</span>
                    </span>
                  </div>
                </v-alert>

                <!-- Gegner Antwort -->
                <v-alert
                  v-if="opponentAnswer"
                  :type="opponentAnswer.isCorrect ? 'success' : 'error'"
                  density="compact"
                  variant="tonal"
                  class="mt-2"
                >
                  <div class="text-caption">
                    <strong>{{ opponentAnswer.playerName }}:</strong> 
                    <span v-if="opponentAnswer.isCorrect">
                      ✅ Richtig! <strong>{{ lastAnswerBundesland }}</strong> gewonnen!
                      <span v-if="!isWinner" class="font-weight-bold">⚠️ Schneller!</span>
                    </span>
                    <span v-else>
                      ❌ Falsch!
                      <span v-if="showCorrectAnswer"> Richtige Antwort: {{ lastCorrectAnswer }}</span>
                    </span>
                  </div>
                </v-alert>

                <div v-if="questionEnded && !loading" class="text-caption mt-3 text-center text-success">
                  <v-icon size="14" class="mr-1">mdi-loading</v-icon>
                  Nächste Frage wird geladen...
                </div>
                <div v-else-if="answered && !questionEnded" class="text-caption mt-3 text-center text-medium-emphasis">
                  Warte auf andere Spieler...
                </div>
              </v-card-text>
            </v-card>

            <!-- Loading -->
            <v-card v-if="loading" class="mb-3">
              <v-card-text class="text-center py-4">
                <v-progress-circular indeterminate color="primary" size="40" />
                <div class="text-caption mt-3 text-medium-emphasis">Frage wird generiert...</div>
              </v-card-text>
            </v-card>
          </div>

          <!-- Game Over -->
          <v-card v-if="gameOver" color="success" variant="tonal" class="mb-3">
            <v-card-title class="text-h6 pb-2">
              <v-icon class="mr-2">mdi-trophy</v-icon>
              Spiel beendet!
            </v-card-title>
            <v-card-text class="pt-0">
              <div class="text-subtitle-1 mb-3">
                Gewinner: <strong>{{ winner }}</strong>
              </div>
              <div class="mb-3">
                <div v-for="player in players" :key="player.name" class="mb-1">
                  <v-chip size="small" class="mr-2">{{ player.states.length }}</v-chip>
                  <strong>{{ player.name }}</strong>
                </div>
              </div>
              <v-btn color="primary" block size="small" @click="resetGame">
                Neues Spiel
              </v-btn>
            </v-card-text>
          </v-card>

          <!-- Error Messages -->
          <v-alert v-if="errorMessage" type="error" class="mt-4" @click="errorMessage = ''">
            {{ errorMessage }}
          </v-alert>
        </v-card>
      </v-col>

      <!-- Right Side: Scoreboard -->
      <v-col cols="12" md="4">
        <v-card class="pa-3" elevation="2" rounded="lg">
          <v-card-title class="text-subtitle-1 mb-3 d-flex align-center">
            <v-icon size="18" class="mr-2">mdi-map</v-icon>
            Bundesländer
          </v-card-title>

          <div v-if="players.length > 0">
            <!-- Player 1 -->
            <v-card 
              class="mb-2" 
              :color="currentPlayer === players[0]?.name ? 'primary' : 'surface-variant'" 
              variant="tonal"
              density="compact"
            >
              <v-card-title class="text-body-2 pb-1">
                <v-icon size="14" class="mr-1">mdi-account</v-icon>
                {{ players[0]?.name || 'Spieler 1' }}
                <v-chip size="x-small" class="ml-2" color="primary" variant="flat">
                  {{ players[0]?.states?.length || 0 }}
                </v-chip>
              </v-card-title>
              <v-card-text class="pt-0 pb-2">
                <div v-if="players[0]?.states && players[0].states.length > 0" class="d-flex flex-wrap">
                  <v-chip
                    v-for="state in players[0].states"
                    :key="state"
                    size="x-small"
                    color="primary"
                    variant="flat"
                    class="ma-1"
                  >
                    {{ state }}
                  </v-chip>
                </div>
                <div v-else class="text-caption text-medium-emphasis">
                  Noch keine
                </div>
              </v-card-text>
            </v-card>

            <!-- Player 2 -->
            <v-card 
              v-if="players.length > 1"
              :color="currentPlayer === players[1]?.name ? 'primary' : 'surface-variant'" 
              variant="tonal"
              density="compact"
            >
              <v-card-title class="text-body-2 pb-1">
                <v-icon size="14" class="mr-1">mdi-account</v-icon>
                {{ players[1]?.name || 'Spieler 2' }}
                <v-chip size="x-small" class="ml-2" color="secondary" variant="flat">
                  {{ players[1]?.states?.length || 0 }}
                </v-chip>
              </v-card-title>
              <v-card-text class="pt-0 pb-2">
                <div v-if="players[1]?.states && players[1].states.length > 0" class="d-flex flex-wrap">
                  <v-chip
                    v-for="state in players[1].states"
                    :key="state"
                    size="x-small"
                    color="secondary"
                    variant="flat"
                    class="ma-1"
                  >
                    {{ state }}
                  </v-chip>
                </div>
                <div v-else class="text-caption text-medium-emphasis">
                  Noch keine
                </div>
              </v-card-text>
            </v-card>
          </div>

          <!-- Austria Map -->
          <v-divider class="my-3" />
          <div class="text-caption mb-2 text-medium-emphasis">Österreich Karte:</div>
          <div class="austria-map-container" style="width: 100%; max-width: 400px; margin: 0 auto;">
            <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" style="width: 100%; height: auto;">
              <!-- Vorarlberg (ganz im Westen, klein) -->
              <path
                id="Vorarlberg"
                d="M 20 120 L 60 110 L 70 140 L 50 160 L 10 150 Z"
                :fill="getMapStateColor('Vorarlberg')"
                stroke="#333"
                stroke-width="1.5"
                class="state-path"
              />
              <text x="40" y="135" font-size="10" text-anchor="middle" :fill="getMapTextColor('Vorarlberg')" font-weight="bold" style="text-shadow: 1px 1px 2px rgba(0,0,0,0.5);">V</text>
              
              <!-- Tirol (westlich, erstreckt sich nach Süden) -->
              <path
                id="Tirol"
                d="M 60 110 L 140 90 L 150 130 L 160 180 L 140 200 L 100 190 L 70 160 L 50 140 Z"
                :fill="getMapStateColor('Tirol')"
                stroke="#333"
                stroke-width="1.5"
                class="state-path"
              />
              <text x="110" y="150" font-size="11" text-anchor="middle" :fill="getMapTextColor('Tirol')" font-weight="bold" style="text-shadow: 1px 1px 2px rgba(0,0,0,0.5);">T</text>
              
              <!-- Salzburg (östlich von Tirol) -->
              <path
                id="Salzburg"
                d="M 140 90 L 220 70 L 230 110 L 240 150 L 220 170 L 160 180 L 150 130 Z"
                :fill="getMapStateColor('Salzburg')"
                stroke="#333"
                stroke-width="1.5"
                class="state-path"
              />
              <text x="190" y="130" font-size="11" text-anchor="middle" :fill="getMapTextColor('Salzburg')" font-weight="bold" style="text-shadow: 1px 1px 2px rgba(0,0,0,0.5);">S</text>
              
              <!-- Oberösterreich (im Norden, über Salzburg) -->
              <path
                id="Oberösterreich"
                d="M 220 70 L 300 50 L 310 90 L 320 130 L 300 150 L 240 150 L 230 110 Z"
                :fill="getMapStateColor('Oberösterreich')"
                stroke="#333"
                stroke-width="1.5"
                class="state-path"
              />
              <text x="270" y="110" font-size="10" text-anchor="middle" :fill="getMapTextColor('Oberösterreich')" font-weight="bold" style="text-shadow: 1px 1px 2px rgba(0,0,0,0.5);">OÖ</text>
              
              <!-- Niederösterreich (östlich von Oberösterreich, groß) -->
              <path
                id="Niederösterreich"
                d="M 300 50 L 380 40 L 390 80 L 400 120 L 390 160 L 370 200 L 350 220 L 320 200 L 310 150 L 320 130 L 310 90 Z"
                :fill="getMapStateColor('Niederösterreich')"
                stroke="#333"
                stroke-width="1.5"
                class="state-path"
              />
              <text x="350" y="130" font-size="10" text-anchor="middle" :fill="getMapTextColor('Niederösterreich')" font-weight="bold" style="text-shadow: 1px 1px 2px rgba(0,0,0,0.5);">NÖ</text>
              
              <!-- Wien (kleine Enklave innerhalb von Niederösterreich) -->
              <circle
                id="Wien"
                cx="360"
                cy="100"
                r="16"
                :fill="getMapStateColor('Wien')"
                stroke="#333"
                stroke-width="1.5"
                class="state-path"
              />
              <text x="360" y="106" font-size="10" text-anchor="middle" :fill="getMapTextColor('Wien')" font-weight="bold" style="text-shadow: 1px 1px 2px rgba(0,0,0,0.5);">W</text>
              
              <!-- Kärnten (im Süden, südlich von Salzburg und Tirol) -->
              <path
                id="Kärnten"
                d="M 100 190 L 160 180 L 180 220 L 200 250 L 180 270 L 140 260 L 120 240 L 100 220 Z"
                :fill="getMapStateColor('Kärnten')"
                stroke="#333"
                stroke-width="1.5"
                class="state-path"
              />
              <text x="150" y="230" font-size="11" text-anchor="middle" :fill="getMapTextColor('Kärnten')" font-weight="bold" style="text-shadow: 1px 1px 2px rgba(0,0,0,0.5);">K</text>
              
              <!-- Steiermark (östlich von Salzburg und Kärnten, größter Staat) -->
              <path
                id="Steiermark"
                d="M 220 170 L 320 150 L 340 190 L 360 230 L 350 260 L 320 270 L 280 260 L 240 250 L 200 250 L 180 220 Z"
                :fill="getMapStateColor('Steiermark')"
                stroke="#333"
                stroke-width="1.5"
                class="state-path"
              />
              <text x="280" y="220" font-size="11" text-anchor="middle" :fill="getMapTextColor('Steiermark')" font-weight="bold" style="text-shadow: 1px 1px 2px rgba(0,0,0,0.5);">ST</text>
              
              <!-- Burgenland (ganz im Osten, schmal) -->
              <path
                id="Burgenland"
                d="M 370 200 L 390 190 L 400 220 L 400 250 L 380 260 L 360 250 L 350 230 L 360 220 Z"
                :fill="getMapStateColor('Burgenland')"
                stroke="#333"
                stroke-width="1.5"
                class="state-path"
              />
              <text x="375" y="230" font-size="10" text-anchor="middle" :fill="getMapTextColor('Burgenland')" font-weight="bold" style="text-shadow: 1px 1px 2px rgba(0,0,0,0.5);">B</text>
            </svg>
          </div>
          
          <!-- Legend -->
          <div class="mt-3 d-flex flex-wrap justify-center gap-2">
            <div class="d-flex align-center">
              <div style="width: 16px; height: 16px; background-color: #2196F3; border: 1px solid #333; margin-right: 4px;"></div>
              <span class="text-caption">Gewonnen</span>
            </div>
            <div class="d-flex align-center">
              <div style="width: 16px; height: 16px; background-color: #F44336; border: 1px solid #333; margin-right: 4px;"></div>
              <span class="text-caption">Verloren</span>
            </div>
            <div class="d-flex align-center">
              <div style="width: 16px; height: 16px; background-color: #9E9E9E; border: 1px solid #333; margin-right: 4px;"></div>
              <span class="text-caption">Neutral</span>
            </div>
          </div>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { io } from 'socket.io-client'

const socket = ref(null)
const connected = ref(false)
const myName = ref('')
const joinName = ref('')
const roomCodeInput = ref('')
const roomCode = ref('')
const inRoom = ref(false)
const isHost = ref(false)
const players = ref([])
const gameStarted = ref(false)
const gameOver = ref(false)
const loading = ref(false)
const currentQuestion = ref(null)
const questionNumber = ref(0)
const currentPlayer = ref('')
const answered = ref(false)
const answerCorrect = ref(false)
const showResult = ref(false)
const selectedAnswerIndex = ref(null)
const lastAnswerPlayer = ref('')
const lastAnswerBundesland = ref('')
const lastCorrectAnswer = ref('')
const lastAnswerTime = ref(null)
const errorMessage = ref('')
const winner = ref('')
const questionStartTime = ref(null)
const allAnswered = ref(false)
const isWinner = ref(false)
const currentTime = ref(0)
const eliminated = ref(false)
const questionEnded = ref(false)
const myAnswer = ref(null) // { isCorrect: true/false, answerIndex: 0-3 }
const opponentAnswer = ref(null) // { playerName: '', isCorrect: true/false }
const showCorrectAnswer = ref(false) // Ob die richtige Antwort angezeigt werden soll
const lostStates = ref([]) // Bundesländer, die verloren wurden (beide falsch geantwortet)
let timeInterval = null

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

const isMyTurn = computed(() => {
  return true // Beide können immer antworten
})

onMounted(() => {
  // Connect to server
  const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:3000'
  socket.value = io(serverUrl, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5
  })
  
  socket.value.on('connect', () => {
    connected.value = true
    console.log('✅ Connected to server:', socket.value.id)
    errorMessage.value = ''
  })

  socket.value.on('welcome', (data) => {
    console.log('📨 Welcome message:', data)
  })

  socket.value.on('disconnect', () => {
    connected.value = false
    console.log('Disconnected from server')
    errorMessage.value = 'Verbindung zum Server verloren. Bitte Seite neu laden.'
  })

  socket.value.on('connect_error', (error) => {
    console.error('❌ Connection error:', error)
    connected.value = false
    errorMessage.value = 'Verbindungsfehler: ' + error.message + '. Stelle sicher, dass der Server auf Port 3000 läuft!'
  })

  // Debug: Log all events
  socket.value.onAny((event, ...args) => {
    console.log('📡 Socket event:', event, args)
  })

  socket.value.on('gameCreated', (data) => {
    roomCode.value = data.roomCode
    inRoom.value = true
    isHost.value = true
    players.value = data.room.players
    myName.value = data.room.hostName
  })

  socket.value.on('joinError', (data) => {
    errorMessage.value = data.message
  })

  socket.value.on('playerJoined', (data) => {
    players.value = data.room.players
  })

  socket.value.on('gameStarted', (data) => {
    gameStarted.value = true
    players.value = data.room.players
    currentQuestion.value = data.room.currentQuestion
    questionNumber.value = data.room.questionNumber
    loading.value = false
    answered.value = false
    showResult.value = false
    questionStartTime.value = data.room.questionStartTime || Date.now()
    allAnswered.value = false
    isWinner.value = false
    eliminated.value = false
    questionEnded.value = false
    currentTime.value = 0
    startTimer()
  })

  socket.value.on('answerSubmitted', (data) => {
    console.log('Answer submitted:', data)
    players.value = data.players
    lastAnswerPlayer.value = data.playerName
    lastAnswerBundesland.value = data.bundesland
    lastCorrectAnswer.value = data.correctAnswer || '' // Kann null sein wenn nicht angezeigt werden soll
    lastAnswerTime.value = data.answerTime
    allAnswered.value = data.allAnswered
    questionEnded.value = data.questionEnded
    showCorrectAnswer.value = data.showCorrectAnswer || false // Ob richtige Antwort angezeigt werden soll
    
    // Wenn beide falsch geantwortet haben, Bundesland als verloren markieren
    if (data.allAnswered && !data.winner && data.bundesland) {
      if (!lostStates.value.includes(data.bundesland)) {
        lostStates.value.push(data.bundesland)
      }
    }
    
    // Wenn dieser Spieler geantwortet hat
    if (data.playerId === socket.value.id) {
      answered.value = true
      answerCorrect.value = data.isCorrect
      selectedAnswerIndex.value = data.answerIndex
      
      // Meine Antwort speichern
      myAnswer.value = {
        isCorrect: data.isCorrect,
        answerIndex: data.answerIndex
      }
      
      // Wenn falsch geantwortet, ist Spieler raus
      if (!data.isCorrect) {
        eliminated.value = true
        stopTimer()
      }
    } else {
      // Gegner hat geantwortet
      opponentAnswer.value = {
        playerName: data.playerName,
        isCorrect: data.isCorrect
      }
    }
    
    // Prüfe ob dieser Spieler der Gewinner ist
    if (data.winner && data.winner.playerId === socket.value.id) {
      isWinner.value = true
      answerCorrect.value = true
      stopTimer()
      // Entferne Bundesland aus verlorenen, wenn es gewonnen wurde
      const index = lostStates.value.indexOf(data.bundesland)
      if (index > -1) {
        lostStates.value.splice(index, 1)
      }
    } else if (data.winner && data.winner.playerId !== socket.value.id) {
      // Gegner hat gewonnen
      isWinner.value = false
      eliminated.value = false // Reset eliminated status
      stopTimer()
      // Entferne Bundesland aus verlorenen, wenn es gewonnen wurde
      const index = lostStates.value.indexOf(data.bundesland)
      if (index > -1) {
        lostStates.value.splice(index, 1)
      }
    }
    
    // Wenn Frage beendet ist, Timer stoppen
    if (data.questionEnded) {
      stopTimer()
    }
  })

  socket.value.on('nextQuestion', (data) => {
    console.log('nextQuestion received:', data)
    currentQuestion.value = data.room.currentQuestion
    questionNumber.value = data.room.questionNumber
    players.value = data.room.players
    loading.value = data.room.loading
    answered.value = false
    showResult.value = false
    selectedAnswerIndex.value = null
    questionStartTime.value = data.room.questionStartTime || Date.now()
    allAnswered.value = false
    isWinner.value = false
    eliminated.value = false
    questionEnded.value = false
    lastAnswerTime.value = null
    currentTime.value = 0
    myAnswer.value = null
    opponentAnswer.value = null
    showCorrectAnswer.value = false
    console.log('New question loaded:', {
      questionNumber: questionNumber.value,
      question: currentQuestion.value?.question
    })
    startTimer()
  })

  socket.value.on('gameOver', (data) => {
    gameOver.value = true
    players.value = data.players
    winner.value = data.winner
  })

  socket.value.on('playerLeft', (data) => {
    players.value = data.players
  })

  socket.value.on('error', (data) => {
    errorMessage.value = data.message
  })
})

onUnmounted(() => {
  if (socket.value) {
    socket.value.disconnect()
  }
  stopTimer()
})

function startTimer() {
  stopTimer()
  if (questionStartTime.value) {
    timeInterval = setInterval(() => {
      if (questionStartTime.value && !answered.value) {
        currentTime.value = Math.floor((Date.now() - questionStartTime.value) / 1000)
      }
    }, 100)
  }
}

function stopTimer() {
  if (timeInterval) {
    clearInterval(timeInterval)
    timeInterval = null
  }
}

function createGame() {
  if (!myName.value.trim()) return
  socket.value.emit('createGame', { playerName: myName.value })
}

function joinGame() {
  if (!joinName.value.trim() || !roomCodeInput.value.trim()) return
  socket.value.emit('joinGame', { 
    roomCode: roomCodeInput.value.toUpperCase(), 
    playerName: joinName.value 
  })
  roomCode.value = roomCodeInput.value.toUpperCase()
  myName.value = joinName.value
}

function startGame() {
  socket.value.emit('startGame', { roomCode: roomCode.value })
  loading.value = true
}

function selectAnswer(index) {
  if (!isMyTurn.value || answered.value) return
  socket.value.emit('submitAnswer', { 
    roomCode: roomCode.value, 
    answerIndex: index 
  })
}

function nextQuestion() {
  console.log('nextQuestion button clicked')
  loading.value = true
  socket.value.emit('nextQuestion', { roomCode: roomCode.value })
}

function copyCode() {
  navigator.clipboard.writeText(roomCode.value)
  errorMessage.value = 'Code kopiert!'
  setTimeout(() => {
    errorMessage.value = ''
  }, 2000)
}

function resetGame() {
  inRoom.value = false
  isHost.value = false
  gameStarted.value = false
  gameOver.value = false
  roomCode.value = ''
  players.value = []
  currentQuestion.value = null
  questionNumber.value = 0
  answered.value = false
  showResult.value = false
  winner.value = ''
  lostStates.value = []
}

function getAnswerColor(index) {
  if (!answered.value) return 'primary'
  
  if (index === currentQuestion.value?.correctIndex) {
    return 'success'
  } else if (index === selectedAnswerIndex.value && !answerCorrect.value) {
    return 'error'
  }
  return 'default'
}

function getStateColor(state) {
  if (players.value[0]?.states?.includes(state)) return 'primary'
  if (players.value[1]?.states?.includes(state)) return 'secondary'
  return 'default'
}

function getMapStateColor(state) {
  // Blau: Bundesland wurde gewonnen (in player.states)
  if (players.value[0]?.states?.includes(state) || players.value[1]?.states?.includes(state)) {
    return '#2196F3' // Blau
  }
  // Rot: Bundesland wurde verloren (beide haben falsch geantwortet)
  if (lostStates.value.includes(state)) {
    return '#F44336' // Rot
  }
  // Grau: Neutral (noch nicht gespielt oder noch verfügbar)
  return '#9E9E9E' // Grau
}

function getMapTextColor(state) {
  const bgColor = getMapStateColor(state)
  // Für graue Hintergründe dunkler Text, für bunte Hintergründe weißer Text
  if (bgColor === '#9E9E9E') {
    return '#333'
  }
  return '#fff'
}
</script>

<style scoped>
.austria-map-container {
  background: #f5f5f5;
  border-radius: 8px;
  padding: 10px;
}

.state-path {
  transition: fill 0.3s ease, opacity 0.3s ease;
  cursor: pointer;
}

.state-path:hover {
  opacity: 0.8;
  stroke-width: 2;
}
</style>
