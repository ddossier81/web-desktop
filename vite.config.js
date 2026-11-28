import { defineConfig } from 'vite'
import { attachChatServer } from './server/chat-server.js'

/**
 * Runs the bundled chat server inside the Vite dev and preview servers, so
 * the chat works without starting a second process.
 *
 * @returns {import('vite').Plugin} Vite plugin
 */
function chatServerPlugin () {
  return {
    name: 'chat-server',
    configureServer: (server) => { attachChatServer(server.httpServer) },
    configurePreviewServer: (server) => { attachChatServer(server.httpServer) }
  }
}

export default defineConfig({
  root: 'src',
  envDir: '..',
  plugins: [chatServerPlugin()],
  build: {
    outDir: '../dist',
    emptyOutDir: true
  }
})
