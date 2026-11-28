import { WebSocket, WebSocketServer } from 'ws'

const CHAT_PATH = '/chat'
const HEARTBEAT_INTERVAL_MS = 40_000
const MAX_MESSAGE_LENGTH = 500
const MAX_USERNAME_LENGTH = 15
const MAX_PAYLOAD_BYTES = 4096

/**
 * Adds a chat relay to an HTTP server. Clients connect with a WebSocket to
 * `/chat` and exchange JSON messages:
 *
 *   { "type": "message", "data": "text", "username": "name", "channel": "agents" }
 *
 * Valid messages are broadcast to every connected client, including the
 * sender. The server also sends `{ "type": "heartbeat" }` periodically to keep
 * idle connections open behind proxies.
 *
 * @param {import('node:http').Server} httpServer - Server to attach to.
 * @returns {WebSocketServer} the WebSocket server
 */
export function attachChatServer (httpServer) {
  const chat = new WebSocketServer({ noServer: true, maxPayload: MAX_PAYLOAD_BYTES })

  // Only claim upgrades for the chat path; other WebSocket users on the same
  // HTTP server (such as Vite's hot reload) keep working.
  httpServer.on('upgrade', (request, socket, head) => {
    const { pathname } = new URL(request.url, 'http://localhost')

    if (pathname === CHAT_PATH) {
      chat.handleUpgrade(request, socket, head, (client) => chat.emit('connection', client, request))
    }
  })

  chat.on('connection', (client) => {
    client.on('error', console.error)
    client.on('message', (raw) => {
      const message = parseMessage(raw)

      if (message) {
        broadcast(chat, message)
      }
    })
  })

  const heartbeat = setInterval(() => {
    broadcast(chat, { type: 'heartbeat', data: '', username: 'Server' })
  }, HEARTBEAT_INTERVAL_MS)

  httpServer.on('close', () => {
    clearInterval(heartbeat)
    chat.close()
  })

  return chat
}

/**
 * Validates and normalizes an incoming chat message.
 *
 * @param {import('ws').RawData} raw - Data received from a client.
 * @returns {object|null} the message to broadcast, or null if it is invalid
 */
export function parseMessage (raw) {
  let message

  try {
    message = JSON.parse(raw.toString())
  } catch {
    return null
  }

  const text = typeof message?.data === 'string' ? message.data.trim() : ''
  const username = typeof message?.username === 'string' ? message.username.trim() : ''

  if (message?.type !== 'message' || !text || !username) {
    return null
  }

  return {
    type: 'message',
    data: text.slice(0, MAX_MESSAGE_LENGTH),
    username: username.slice(0, MAX_USERNAME_LENGTH),
    channel: typeof message.channel === 'string' ? message.channel.slice(0, 50) : ''
  }
}

/**
 * @param {WebSocketServer} chat - WebSocket server.
 * @param {object} message - Message sent to every open connection.
 */
function broadcast (chat, message) {
  const payload = JSON.stringify(message)

  for (const client of chat.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload)
    }
  }
}
