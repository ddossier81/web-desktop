import { WINDOW_CLOSE_EVENT, isFocused } from './windows.js'

const USERNAME_STORAGE_KEY = 'chatUsername'
const MESSAGE_LIMIT = 20
const CHANNEL = 'agents'
const WEBSOCKET_URL = import.meta.env.VITE_CHAT_WS_URL || defaultWebSocketUrl()

let username = window.localStorage.getItem(USERNAME_STORAGE_KEY)

/**
 * Initiates a new chat window.
 * @param {Element} applicationWindow - The window that should contain the chat.
 */
export function initChatWindow (applicationWindow) {
  if (!username) {
    createUsernameWindow(applicationWindow)
    return
  }

  createChatWindow(applicationWindow)
}

/**
 * Creates the username input view.
 * @param {Element} applicationWindow - The window that should contain the username form.
 */
function createUsernameWindow (applicationWindow) {
  clearChatContent(applicationWindow)

  const chatWindow = document.createElement('div')
  chatWindow.classList.add('application-content')
  chatWindow.classList.add('application-content-chat')
  applicationWindow.appendChild(chatWindow)

  const title = document.createElement('h2')
  title.classList.add('application-chat-title')
  title.textContent = 'Chat'
  chatWindow.appendChild(title)

  const info = document.createElement('p')
  info.classList.add('application-chat-info')
  info.textContent = 'Choose a codename before joining the agent channel.'
  chatWindow.appendChild(info)

  const form = document.createElement('form')
  form.classList.add('application-chat-username-form')
  chatWindow.appendChild(form)

  const usernameInput = document.createElement('input')
  usernameInput.classList.add('application-chat-username-input')
  usernameInput.type = 'text'
  usernameInput.placeholder = 'Username'
  usernameInput.maxLength = 15
  form.appendChild(usernameInput)

  const usernameSubmit = document.createElement('button')
  usernameSubmit.type = 'submit'
  usernameSubmit.textContent = 'Join'
  form.appendChild(usernameSubmit)

  const errorMessage = document.createElement('p')
  errorMessage.classList.add('error-message')
  chatWindow.appendChild(errorMessage)

  form.addEventListener('submit', (event) => {
    event.preventDefault()

    const selectedUsername = usernameInput.value.trim()

    if (selectedUsername.length < 2) {
      errorMessage.textContent = 'Username must be at least 2 characters.'
      return
    }

    username = selectedUsername
    window.localStorage.setItem(USERNAME_STORAGE_KEY, username)
    createChatWindow(applicationWindow)
  })
}

/**
 * Creates the chat application view.
 * @param {Element} applicationWindow - The window that should contain the chat.
 */
function createChatWindow (applicationWindow) {
  clearChatContent(applicationWindow)

  const chatWindow = document.createElement('div')
  chatWindow.classList.add('application-content')
  chatWindow.classList.add('application-content-chat')
  applicationWindow.appendChild(chatWindow)

  const header = document.createElement('div')
  header.classList.add('application-chat-header')
  chatWindow.appendChild(header)

  const userInfo = document.createElement('div')
  header.appendChild(userInfo)

  const title = document.createElement('h2')
  title.classList.add('application-chat-title')
  title.textContent = 'Secret Spy Chat'
  userInfo.appendChild(title)

  const usernameText = document.createElement('p')
  usernameText.classList.add('application-chat-info')
  usernameText.textContent = `Logged in as ${username}`
  userInfo.appendChild(usernameText)

  const changeUserButton = document.createElement('button')
  changeUserButton.type = 'button'
  changeUserButton.textContent = 'Change Agent'
  changeUserButton.addEventListener('click', () => {
    cleanupChat()
    window.localStorage.removeItem(USERNAME_STORAGE_KEY)
    username = ''
    createUsernameWindow(applicationWindow)
  })
  header.appendChild(changeUserButton)

  const connectionStatus = document.createElement('p')
  connectionStatus.classList.add('application-chat-status')
  connectionStatus.textContent = 'Connecting...'
  chatWindow.appendChild(connectionStatus)

  const messages = document.createElement('div')
  messages.classList.add('application-chat-messages')
  chatWindow.appendChild(messages)

  const userArea = document.createElement('div')
  userArea.classList.add('application-chat-user-area')
  chatWindow.appendChild(userArea)

  const textArea = document.createElement('textarea')
  textArea.classList.add('application-chat-text-area')
  textArea.placeholder = 'Write a message...'
  userArea.appendChild(textArea)

  const buttonsArea = document.createElement('div')
  buttonsArea.classList.add('application-chat-buttons-area')
  userArea.appendChild(buttonsArea)

  const emojiButton = document.createElement('button')
  emojiButton.type = 'button'
  emojiButton.classList.add('application-chat-icon-button')
  emojiButton.textContent = '☺'
  emojiButton.setAttribute('aria-label', 'Open emoji menu')
  emojiButton.addEventListener('click', openEmojiMenu)
  buttonsArea.appendChild(emojiButton)

  const submitButton = document.createElement('button')
  submitButton.type = 'button'
  submitButton.classList.add('application-chat-icon-button')
  submitButton.textContent = '➤'
  submitButton.setAttribute('aria-label', 'Send message')
  submitButton.addEventListener('click', sendMessage)
  buttonsArea.appendChild(submitButton)

  const websocket = new WebSocket(WEBSOCKET_URL)

  document.addEventListener('keydown', handleKeyPress)
  applicationWindow.addEventListener(WINDOW_CLOSE_EVENT, cleanupChat)

  websocket.addEventListener('open', () => {
    connectionStatus.textContent = 'Connected'
    connectionStatus.classList.add('application-chat-status-connected')
    connectionStatus.classList.remove('application-chat-status-disconnected')
  })

  websocket.addEventListener('close', () => {
    connectionStatus.textContent = 'Disconnected'
    connectionStatus.classList.add('application-chat-status-disconnected')
    connectionStatus.classList.remove('application-chat-status-connected')
  })

  websocket.addEventListener('error', () => {
    connectionStatus.textContent = 'Connection error'
    connectionStatus.classList.add('application-chat-status-disconnected')
    connectionStatus.classList.remove('application-chat-status-connected')
  })

  websocket.addEventListener('message', (event) => {
    let message

    try {
      message = JSON.parse(event.data)
    } catch {
      return
    }

    // Other message types, such as server heartbeats, are ignored.
    if (message.type === 'message') {
      receiveMessage(message.username, message.data)
    }
  })

  let emojisMenuOpen = false
  const emojiMenu = getEmojiMenu()

  /**
   * Sends the message in the focused chat window when the user presses Enter.
   * @param {KeyboardEvent} event - The keyboard event.
   */
  function handleKeyPress (event) {
    if (event.key !== 'Enter' || event.shiftKey) {
      return
    }

    if (!isFocused(applicationWindow)) {
      return
    }

    event.preventDefault()
    sendMessage()
  }

  /**
   * Sends the message in the textarea through the websocket.
   */
  function sendMessage () {
    const messageText = textArea.value.trim()

    if (messageText === '') {
      return
    }

    if (websocket.readyState !== WebSocket.OPEN) {
      receiveMessage('System', 'Message could not be sent. Chat is not connected.')
      return
    }

    textArea.value = ''

    const message = {
      type: 'message',
      data: messageText,
      username,
      channel: CHANNEL
    }

    websocket.send(JSON.stringify(message))
  }

  /**
   * Visualizes a received message.
   * @param {string} sender - The username of the sender.
   * @param {string} message - The message text.
   */
  function receiveMessage (sender, message) {
    const newMessage = document.createElement('p')
    newMessage.classList.add('application-chat-message')
    newMessage.textContent = `[${getCurrentTime()}] ${sender}: ${message}`
    messages.appendChild(newMessage)

    while (messages.children.length > MESSAGE_LIMIT) {
      messages.removeChild(messages.firstElementChild)
    }

    messages.scrollTop = messages.scrollHeight
  }

  /**
   * Opens or closes the emoji menu.
   */
  function openEmojiMenu () {
    if (emojisMenuOpen) {
      userArea.removeChild(emojiMenu)
      emojisMenuOpen = false
      return
    }

    emojisMenuOpen = true
    userArea.appendChild(emojiMenu)
  }

  /**
   * Cleans up listeners and websocket connection when leaving the chat view.
   */
  function cleanupChat () {
    document.removeEventListener('keydown', handleKeyPress)
    applicationWindow.removeEventListener(WINDOW_CLOSE_EVENT, cleanupChat)

    if (websocket.readyState === WebSocket.OPEN || websocket.readyState === WebSocket.CONNECTING) {
      websocket.close()
    }
  }

  /**
   * Creates the emoji menu.
   * @returns {Element} The emoji menu element.
   */
  function getEmojiMenu () {
    const emojiMenu = document.createElement('div')
    emojiMenu.classList.add('application-chat-emoji-menu')

    const emojiList = [
      '\u{1F642}',
      '\u{1F600}',
      '\u{1F601}',
      '\u{1F923}',
      '\u{1F61B}',
      '\u{1F610}',
      '\u{1F614}',
      '\u{1F635}',
      '\u{1F641}',
      '\u{1F62E}',
      '\u{1F627}',
      '\u{1F62D}',
      '\u{1F620}',
      '\u{1F621}'
    ]

    emojiList.forEach((emoji) => {
      addEmoji(emoji)
    })

    /**
     * Adds an emoji to the emoji menu.
     * @param {string} emojiCode - The emoji character to add.
     */
    function addEmoji (emojiCode) {
      const emoji = document.createElement('button')
      emoji.type = 'button'
      emoji.addEventListener('click', () => {
        addEmojiToText(emojiCode)
      })
      emoji.classList.add('application-chat-emoji')
      emoji.textContent = emojiCode
      emojiMenu.appendChild(emoji)
    }

    /**
     * Adds the clicked emoji to the textarea.
     * @param {string} emojiCode - The emoji character to add.
     */
    function addEmojiToText (emojiCode) {
      textArea.value = `${textArea.value}${emojiCode}`
      textArea.focus()
    }

    return emojiMenu
  }
}

/**
 * Builds the address of the chat server that ships with this project, which
 * listens on the same host and port as the page.
 * @returns {string} The WebSocket URL.
 */
function defaultWebSocketUrl () {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'

  return `${protocol}//${window.location.host}/chat`
}

/**
 * Removes only the chat content without removing the window header.
 * @param {Element} applicationWindow - The chat application window.
 */
function clearChatContent (applicationWindow) {
  const oldContent = applicationWindow.querySelector('.application-content-chat')

  if (oldContent) {
    applicationWindow.removeChild(oldContent)
  }
}

/**
 * Returns the current time as HH:MM:SS.
 * @returns {string} The formatted current time.
 */
function getCurrentTime () {
  const currTime = new Date()
  const hours = currTime.getHours().toString().padStart(2, '0')
  const minutes = currTime.getMinutes().toString().padStart(2, '0')
  const seconds = currTime.getSeconds().toString().padStart(2, '0')

  return `${hours}:${minutes}:${seconds}`
}
