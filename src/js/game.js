import { WINDOW_CLOSE_EVENT, isFocused } from './windows.js'

const USERNAME_STORAGE_KEY = 'memoryGameUsername'
const SCORE_STORAGE_KEY = 'memoryGameScores'

const DIFFICULTIES = [
  {
    name: 'Easy',
    cards: 4,
    columns: 2,
    timeLimit: 30
  },
  {
    name: 'Normal',
    cards: 8,
    columns: 4,
    timeLimit: 60
  },
  {
    name: 'Hard',
    cards: 12,
    columns: 4,
    timeLimit: 90
  },
  {
    name: 'Expert',
    cards: 16,
    columns: 4,
    timeLimit: 120
  }
]

/**
 * Initiates a new memory game window.
 * @param {Element} applicationWindow - The window that should contain the game.
 */
export function initGameWindow (applicationWindow) {
  const gameWindow = document.createElement('div')
  gameWindow.classList.add('application-content')
  gameWindow.classList.add('application-content-game')
  applicationWindow.appendChild(gameWindow)

  let username = localStorage.getItem(USERNAME_STORAGE_KEY)

  if (!username) {
    renderUsernameForm(gameWindow, (newUsername) => {
      username = newUsername
      localStorage.setItem(USERNAME_STORAGE_KEY, username)
      renderDifficultyMenu(applicationWindow, gameWindow, username)
    })

    return
  }

  renderDifficultyMenu(applicationWindow, gameWindow, username)
}

/**
 * Renders the username form shown before the first game.
 * @param {Element} gameWindow - The game content container.
 * @param {Function} onSubmit - Callback that receives the selected username.
 */
function renderUsernameForm (gameWindow, onSubmit) {
  gameWindow.innerHTML = ''

  const title = document.createElement('h2')
  title.classList.add('application-game-title')
  title.textContent = 'Memory Vault'
  gameWindow.appendChild(title)

  const info = document.createElement('p')
  info.classList.add('application-game-info')
  info.textContent = 'Choose a username before playing. Your scores will be saved locally.'
  gameWindow.appendChild(info)

  const form = document.createElement('form')
  form.classList.add('application-game-username-form')
  gameWindow.appendChild(form)

  const input = document.createElement('input')
  input.classList.add('application-game-username-input')
  input.type = 'text'
  input.maxLength = 18
  input.placeholder = 'Username'
  form.appendChild(input)

  const button = document.createElement('button')
  button.type = 'submit'
  button.textContent = 'Save'
  form.appendChild(button)

  const errorMessage = document.createElement('p')
  errorMessage.classList.add('error-message')
  gameWindow.appendChild(errorMessage)

  form.addEventListener('submit', (event) => {
    event.preventDefault()

    const selectedUsername = input.value.trim()

    if (selectedUsername.length < 2) {
      errorMessage.textContent = 'Username must be at least 2 characters.'
      return
    }

    onSubmit(selectedUsername)
  })
}

/**
 * Renders the difficulty menu and local leaderboard.
 * @param {Element} applicationWindow - The parent application window.
 * @param {Element} gameWindow - The game content container.
 * @param {string} username - The current player username.
 */
function renderDifficultyMenu (applicationWindow, gameWindow, username) {
  gameWindow.innerHTML = ''

  const title = document.createElement('h2')
  title.classList.add('application-game-title')
  title.textContent = 'Memory Game'
  gameWindow.appendChild(title)

  const userRow = document.createElement('div')
  userRow.classList.add('application-game-user-row')
  gameWindow.appendChild(userRow)

  const userText = document.createElement('p')
  userText.textContent = `Player: ${username}`
  userRow.appendChild(userText)

  const changeUserButton = document.createElement('button')
  changeUserButton.type = 'button'
  changeUserButton.textContent = 'Change'
  changeUserButton.addEventListener('click', () => {
    localStorage.removeItem(USERNAME_STORAGE_KEY)
    renderUsernameForm(gameWindow, (newUsername) => {
      localStorage.setItem(USERNAME_STORAGE_KEY, newUsername)
      renderDifficultyMenu(applicationWindow, gameWindow, newUsername)
    })
  })
  userRow.appendChild(changeUserButton)

  const info = document.createElement('p')
  info.classList.add('application-game-info')
  info.textContent = 'Choose a difficulty. Match all cards before the timer reaches zero.'
  gameWindow.appendChild(info)

  const difficultyGrid = document.createElement('div')
  difficultyGrid.classList.add('application-game-difficulty-grid')
  gameWindow.appendChild(difficultyGrid)

  DIFFICULTIES.forEach((difficulty) => {
    const difficultyButton = document.createElement('button')
    difficultyButton.type = 'button'
    difficultyButton.classList.add('application-game-difficulty-button')
    difficultyButton.addEventListener('click', () => {
      startGame(applicationWindow, gameWindow, username, difficulty)
    })

    const difficultyName = document.createElement('strong')
    difficultyName.textContent = difficulty.name
    difficultyButton.appendChild(difficultyName)

    const difficultyMeta = document.createElement('span')
    difficultyMeta.textContent = `${difficulty.cards} cards · ${difficulty.timeLimit}s`
    difficultyButton.appendChild(difficultyMeta)

    difficultyGrid.appendChild(difficultyButton)
  })

  renderLeaderboard(gameWindow)
}

/**
 * Starts a new memory game using the selected difficulty.
 * @param {Element} applicationWindow - The parent application window.
 * @param {Element} gameWindow - The game content container.
 * @param {string} username - The current player username.
 * @param {object} difficulty - The selected difficulty settings.
 */
function startGame (applicationWindow, gameWindow, username, difficulty) {
  gameWindow.innerHTML = ''

  let pairsFound = 0
  let attempts = 0
  let timeLeft = difficulty.timeLimit
  let firstCard
  let secondCard
  let currentCardIndex = 0
  let currentCard
  let isBoardLocked = false
  let gameFinished = false

  const timerInterval = setInterval(() => {
    timeLeft--
    timerText.textContent = `Time: ${formatTime(timeLeft)}`

    if (timeLeft <= 10) {
      timerText.classList.add('application-game-timer-warning')
    }

    if (timeLeft <= 0) {
      loseGame()
    }
  }, 1000)

  const topMenu = document.createElement('div')
  topMenu.classList.add('application-game-top-menu')
  gameWindow.appendChild(topMenu)

  const difficultyText = document.createElement('p')
  difficultyText.textContent = difficulty.name
  topMenu.appendChild(difficultyText)

  const timerText = document.createElement('p')
  timerText.textContent = `Time: ${formatTime(timeLeft)}`
  topMenu.appendChild(timerText)

  const attemptsText = document.createElement('p')
  attemptsText.textContent = 'Attempts: 0'
  topMenu.appendChild(attemptsText)

  const cardsSpace = document.createElement('div')
  cardsSpace.classList.add('application-game-cards-space')
  cardsSpace.style.gridTemplateColumns = `repeat(${difficulty.columns}, 1fr)`
  gameWindow.appendChild(cardsSpace)

  const cardPictureIds = createCardPictureIds(difficulty.cards)

  for (let i = 0; i < difficulty.cards; i++) {
    const newCard = document.createElement('button')
    newCard.type = 'button'
    newCard.classList.add('application-game-card')
    newCard.classList.add('application-game-card-unknown')
    newCard.setAttribute('data-card-index', i.toString())
    newCard.setAttribute('aria-label', 'Hidden memory card')
    newCard.addEventListener('click', () => {
      turnCard(newCard)
    })
    cardsSpace.appendChild(newCard)
  }

  const bottomMenu = document.createElement('div')
  bottomMenu.classList.add('application-game-bottom-menu')
  gameWindow.appendChild(bottomMenu)

  const statusText = document.createElement('p')
  statusText.textContent = 'Use mouse or arrow keys + Enter.'
  bottomMenu.appendChild(statusText)

  const restartButton = document.createElement('button')
  restartButton.type = 'button'
  restartButton.textContent = 'Restart'
  restartButton.addEventListener('click', () => {
    cleanupGame()
    startGame(applicationWindow, gameWindow, username, difficulty)
  })
  bottomMenu.appendChild(restartButton)

  const menuButton = document.createElement('button')
  menuButton.type = 'button'
  menuButton.textContent = 'Menu'
  menuButton.addEventListener('click', () => {
    cleanupGame()
    renderDifficultyMenu(applicationWindow, gameWindow, username)
  })
  bottomMenu.appendChild(menuButton)

  document.addEventListener('keydown', handleKeyboardEvent)
  applicationWindow.addEventListener(WINDOW_CLOSE_EVENT, cleanupGame)
  updateCurrentCard()

  /**
   * Handles keyboard movement and card selection.
   * @param {KeyboardEvent} event - The keyboard event.
   */
  function handleKeyboardEvent (event) {
    if (!isFocused(applicationWindow) || gameFinished) {
      return
    }

    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault()
        moveCard(-1)
        break
      case 'ArrowRight':
        event.preventDefault()
        moveCard(1)
        break
      case 'ArrowUp':
        event.preventDefault()
        moveCard(-difficulty.columns)
        break
      case 'ArrowDown':
        event.preventDefault()
        moveCard(difficulty.columns)
        break
      case 'Enter':
        event.preventDefault()
        turnCard(currentCard)
        break
    }
  }

  /**
   * Moves keyboard selection between cards.
   * @param {number} direction - The direction offset.
   */
  function moveCard (direction) {
    const nextCardIndex = currentCardIndex + direction

    if (nextCardIndex < 0 || nextCardIndex >= difficulty.cards) {
      return
    }

    currentCardIndex = nextCardIndex
    updateCurrentCard()
  }

  /**
   * Updates which card is visually selected for keyboard control.
   */
  function updateCurrentCard () {
    if (currentCard) {
      currentCard.classList.remove('application-game-card-selected')
    }

    currentCard = cardsSpace.querySelectorAll('.application-game-card').item(currentCardIndex)

    if (currentCard) {
      currentCard.classList.add('application-game-card-selected')
      currentCard.focus()
    }
  }

  /**
   * Handles turning a card.
   * @param {Element} card - The selected card.
   */
  function turnCard (card) {
    if (
      !card ||
      gameFinished ||
      isBoardLocked ||
      card.classList.contains('application-game-card-locked') ||
      firstCard === card
    ) {
      return
    }

    if (!firstCard) {
      attempts++
      attemptsText.textContent = `Attempts: ${attempts}`
      firstCard = card
      revealCard(firstCard)
      currentCardIndex = Number(card.getAttribute('data-card-index'))
    } else if (!secondCard) {
      secondCard = card
      revealCard(secondCard)
      currentCardIndex = Number(card.getAttribute('data-card-index'))

      if (cardsMatch()) {
        lockMatchedCards()
      } else {
        hideUnmatchedCards()
      }
    }

    updateCurrentCard()
  }

  /**
   * Locks two matching cards in place.
   */
  function lockMatchedCards () {
    firstCard.classList.add('application-game-card-locked')
    secondCard.classList.add('application-game-card-locked')
    firstCard.setAttribute('aria-label', 'Matched memory card')
    secondCard.setAttribute('aria-label', 'Matched memory card')

    firstCard = undefined
    secondCard = undefined
    pairsFound++

    if (pairsFound === difficulty.cards / 2) {
      winGame()
    }
  }

  /**
   * Temporarily shows and then hides two unmatched cards.
   */
  function hideUnmatchedCards () {
    isBoardLocked = true

    setTimeout(() => {
      hideCard(firstCard)
      hideCard(secondCard)
      firstCard = undefined
      secondCard = undefined
      isBoardLocked = false
    }, 650)
  }

  /**
   * Reveals the image of a hidden card.
   * @param {Element} card - The card to reveal.
   */
  function revealCard (card) {
    card.classList.remove('application-game-card-unknown')
    const cardPictureId = cardPictureIds[Number(card.getAttribute('data-card-index'))]
    card.classList.add(`application-game-card-${cardPictureId}`)
    card.setAttribute('aria-label', 'Revealed memory card')
  }

  /**
   * Hides the image of a revealed card.
   * @param {Element} card - The card to hide.
   */
  function hideCard (card) {
    if (!card) {
      return
    }

    const cardPictureId = cardPictureIds[Number(card.getAttribute('data-card-index'))]
    card.classList.remove(`application-game-card-${cardPictureId}`)
    card.classList.add('application-game-card-unknown')
    card.setAttribute('aria-label', 'Hidden memory card')
  }

  /**
   * Checks whether the two revealed cards match.
   * @returns {boolean} True if the cards match.
   */
  function cardsMatch () {
    return (
      cardPictureIds[Number(firstCard.getAttribute('data-card-index'))] ===
      cardPictureIds[Number(secondCard.getAttribute('data-card-index'))]
    )
  }

  /**
   * Handles the winning state.
   */
  function winGame () {
    gameFinished = true
    cleanupGame()

    const timeUsed = difficulty.timeLimit - timeLeft
    const score = calculateScore(difficulty, attempts, timeUsed)

    saveScore({
      username,
      difficulty: difficulty.name,
      cards: difficulty.cards,
      attempts,
      timeUsed,
      timeLimit: difficulty.timeLimit,
      score,
      date: new Date().toISOString()
    })

    renderResult(
      applicationWindow,
      gameWindow,
      username,
      difficulty,
      `You won! Score: ${score}`,
      `Completed in ${formatTime(timeUsed)} with ${attempts} attempts.`
    )
  }

  /**
   * Handles the losing state.
   */
  function loseGame () {
    gameFinished = true
    cleanupGame()

    renderResult(
      applicationWindow,
      gameWindow,
      username,
      difficulty,
      'Time is up!',
      `You found ${pairsFound} of ${difficulty.cards / 2} pairs.`
    )
  }

  /**
   * Removes game listeners and timers.
   */
  function cleanupGame () {
    clearInterval(timerInterval)
    document.removeEventListener('keydown', handleKeyboardEvent)
    applicationWindow.removeEventListener(WINDOW_CLOSE_EVENT, cleanupGame)
  }
}

/**
 * Renders the end result after a win or loss.
 * @param {Element} applicationWindow - The parent application window.
 * @param {Element} gameWindow - The game content container.
 * @param {string} username - The current player username.
 * @param {object} difficulty - The selected difficulty settings.
 * @param {string} titleText - Main result text.
 * @param {string} detailText - Extra result text.
 */
function renderResult (
  applicationWindow,
  gameWindow,
  username,
  difficulty,
  titleText,
  detailText
) {
  gameWindow.innerHTML = ''

  const title = document.createElement('h2')
  title.classList.add('application-game-title')
  title.textContent = titleText
  gameWindow.appendChild(title)

  const detail = document.createElement('p')
  detail.classList.add('application-game-info')
  detail.textContent = detailText
  gameWindow.appendChild(detail)

  const actions = document.createElement('div')
  actions.classList.add('application-game-result-actions')
  gameWindow.appendChild(actions)

  const againButton = document.createElement('button')
  againButton.type = 'button'
  againButton.textContent = 'Play again'
  againButton.addEventListener('click', () => {
    startGame(applicationWindow, gameWindow, username, difficulty)
  })
  actions.appendChild(againButton)

  const menuButton = document.createElement('button')
  menuButton.type = 'button'
  menuButton.textContent = 'Difficulty menu'
  menuButton.addEventListener('click', () => {
    renderDifficultyMenu(applicationWindow, gameWindow, username)
  })
  actions.appendChild(menuButton)

  renderLeaderboard(gameWindow)
}

/**
 * Creates the shuffled card picture id list.
 * @param {number} cardCount - The number of cards.
 * @returns {number[]} Shuffled card picture ids.
 */
function createCardPictureIds (cardCount) {
  const cardPictureIds = []

  for (let i = 0; i < cardCount; i++) {
    cardPictureIds.push(i % (cardCount / 2))
  }

  shuffleArray(cardPictureIds)

  return cardPictureIds
}

/**
 * Calculates the final game score.
 * @param {object} difficulty - The selected difficulty settings.
 * @param {number} attempts - Number of attempts.
 * @param {number} timeUsed - Time used in seconds.
 * @returns {number} The final score.
 */
function calculateScore (difficulty, attempts, timeUsed) {
  return Math.max(
    0,
    ((difficulty.timeLimit - timeUsed) * 10) +
      (difficulty.cards * 20) -
      (attempts * 5)
  )
}

/**
 * Saves a score in localStorage.
 * @param {object} scoreRecord - The score data to save.
 */
function saveScore (scoreRecord) {
  const scores = getScores()
  scores.push(scoreRecord)
  scores.sort((a, b) => b.score - a.score)

  localStorage.setItem(SCORE_STORAGE_KEY, JSON.stringify(scores.slice(0, 20)))
}

/**
 * Reads saved scores from localStorage.
 * @returns {object[]} The saved scores.
 */
function getScores () {
  const storedScores = localStorage.getItem(SCORE_STORAGE_KEY)

  if (!storedScores) {
    return []
  }

  try {
    const scores = JSON.parse(storedScores)
    return Array.isArray(scores) ? scores : []
  } catch {
    return []
  }
}

/**
 * Renders the local leaderboard.
 * @param {Element} gameWindow - The game content container.
 */
function renderLeaderboard (gameWindow) {
  const scores = getScores().slice(0, 5)

  const leaderboard = document.createElement('div')
  leaderboard.classList.add('application-game-leaderboard')
  gameWindow.appendChild(leaderboard)

  const title = document.createElement('h3')
  title.textContent = 'Local scores'
  leaderboard.appendChild(title)

  if (scores.length === 0) {
    const emptyText = document.createElement('p')
    emptyText.textContent = 'No saved scores yet.'
    leaderboard.appendChild(emptyText)
    return
  }

  const list = document.createElement('ol')
  leaderboard.appendChild(list)

  scores.forEach((score) => {
    const item = document.createElement('li')
    item.textContent = `${score.username} · ${score.difficulty} · ${score.score} pts · ${formatTime(score.timeUsed)} · ${score.attempts} attempts`
    list.appendChild(item)
  })
}

/**
 * Formats seconds into MM:SS.
 * @param {number} secondsValue - The number of seconds.
 * @returns {string} Formatted time.
 */
function formatTime (secondsValue) {
  const minutes = Math.floor(secondsValue / 60)
    .toString()
    .padStart(2, '0')
  const seconds = (secondsValue % 60).toString().padStart(2, '0')

  return `${minutes}:${seconds}`
}

/**
 * Shuffles an array in place.
 * @param {Array} array - The array to shuffle.
 */
function shuffleArray (array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]]
  }
}
