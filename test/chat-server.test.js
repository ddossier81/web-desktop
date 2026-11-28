import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { after, before, test } from 'node:test'
import { WebSocket } from 'ws'
import { attachChatServer, parseMessage } from '../server/chat-server.js'

let server
let url

before(async () => {
  server = createServer()
  attachChatServer(server)
  await new Promise(resolve => server.listen(0, resolve))
  url = `ws://localhost:${server.address().port}/chat`
})

after(() => {
  server.closeAllConnections()
  server.close()
})

const connect = async () => {
  const socket = new WebSocket(url)
  await once(socket, 'open')
  return socket
}

test('broadcasts a message to every client, including the sender', async () => {
  const [alice, bob] = await Promise.all([connect(), connect()])
  const received = Promise.all([once(alice, 'message'), once(bob, 'message')])

  alice.send(JSON.stringify({ type: 'message', data: ' hello ', username: 'alice', channel: 'agents' }))

  for (const [data] of await received) {
    assert.deepEqual(JSON.parse(data.toString()), {
      type: 'message', data: 'hello', username: 'alice', channel: 'agents'
    })
  }
  alice.close()
  bob.close()
})

test('drops invalid messages', () => {
  assert.equal(parseMessage('not json'), null)
  assert.equal(parseMessage(JSON.stringify({ type: 'message', data: '', username: 'a' })), null)
  assert.equal(parseMessage(JSON.stringify({ type: 'message', data: 'hi' })), null)
  assert.equal(parseMessage(JSON.stringify({ type: 'heartbeat', data: 'hi', username: 'a' })), null)
})

test('truncates oversized fields', () => {
  const message = parseMessage(JSON.stringify({
    type: 'message', data: 'x'.repeat(1000), username: 'y'.repeat(100)
  }))

  assert.equal(message.data.length, 500)
  assert.equal(message.username.length, 15)
})
