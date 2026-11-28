# Web Desktop

> A spy-themed desktop that runs in the browser: draggable windows, a memory game, real-time chat,
> a cipher tool and a live weather widget. No framework, just the platform.

![The desktop with the memory game and the chat open](docs/screenshot.png)

Web Desktop (branded *Agent Desktop* in the UI, to match its spy theme) is a single-page
application written in vanilla JavaScript. A small window manager lets you open any number of
application windows, drag them around and stack them; each application
is an ES module that renders itself into the window it is given.

## Features

**Desktop**

- Open several instances of every app, drag windows by their title bar, click to bring to front
- Keyboard input only reaches the focused window, so two games can run side by side
- Windows release their timers, listeners and sockets when they are closed

**Memory Vault** – memory game

- Four difficulty levels with a countdown, attempt counter and score
- Fully playable with arrow keys and Enter
- Local leaderboard stored in `localStorage`

**Agent Channel** – chat

- Real-time messaging over WebSocket with connection status
- Remembers your username, emoji picker, Enter to send
- Ships with its own relay server, so it works locally out of the box

**Cipher Desk** – encryption tool

- Caesar, ROT13 and Vigenère, encrypt and decrypt, copy to clipboard

**Weather widget**

- Current conditions for your location from [Open-Meteo](https://open-meteo.com/), with an
  expandable detail view. No API key needed.

## Tech stack

| Area | Tools |
| --- | --- |
| Client | Vanilla JavaScript (ES modules), HTML, CSS |
| Server | Node.js, [`ws`](https://github.com/websockets/ws) |
| Tooling | Vite, ESLint (neostandard), Stylelint, Node test runner |
| External APIs | Open-Meteo (weather), BigDataCloud (place name), Geolocation API |

## Getting started

Requires Node.js 22.22 or newer.

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually <http://localhost:5173>). The chat server runs inside the dev
server. Open the page in two tabs to chat with yourself.

To run the production build:

```bash
npm run build
npm start        # serves dist/ and the chat relay on http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload and the chat relay on `/chat` |
| `npm run build` | Production bundle in `dist/` |
| `npm start` | Node server for the built client and the chat relay (`PORT` to change the port) |
| `npm test` | Unit tests for the ciphers and the chat server |
| `npm run lint` | ESLint and Stylelint |

### Configuration

The app needs no configuration. To connect the chat to a different WebSocket server, copy
`.env.example` to `.env` and set `VITE_CHAT_WS_URL`.

The weather widget asks for your location; if you decline, it shows a retry button and the rest of
the desktop works as usual.

## Project structure

```text
src/
├── index.html
├── css/                 # one stylesheet per app plus the desktop shell
├── img/                 # memory card artwork
└── js/
    ├── main.js          # wires launchers to applications
    ├── windows.js       # window manager: create, drag, focus, close
    ├── game.js          # Memory Vault
    ├── chat.js          # Agent Channel
    ├── cipher.js        # Cipher Desk UI
    ├── ciphers.js       # cipher algorithms (pure functions)
    ├── weather.js       # weather widget
    └── clock.js         # desktop clock
server/
├── chat-server.js       # WebSocket relay, attachable to any HTTP server
└── index.js             # production server: static files + chat
test/
```

## How it fits together

```text
index.html ── main.js ──┬── windows.js   createWindow() → empty window element
                        ├── game.js      initGameWindow(window)
                        ├── chat.js      initChatWindow(window) ── WebSocket ── server/chat-server.js
                        ├── cipher.js    initCipherWindow(window) ── ciphers.js
                        ├── weather.js   desktop widget ── Open-Meteo
                        └── clock.js
```

- **Applications do not know about each other.** Adding an app means writing a module with an
  `init(windowElement)` function and adding one line to the launcher table in `main.js`.
- **Cleanup is event based.** The window manager dispatches a `window-close` event before it
  removes a window; apps use it to stop intervals, close sockets and drop `document` listeners.
- **Chat protocol.** Clients send `{ "type": "message", "data", "username", "channel" }` as JSON.
  The server validates and trims each message and broadcasts it to every connection, sender
  included, so the UI only ever renders what the server confirmed.
- **One chat server, three hosts.** `attachChatServer(httpServer)` is used by the Vite dev server,
  the Vite preview server and the production server.

## Limitations

- The chat keeps no history and has no accounts: usernames are self-chosen and messages only
  reach clients that are connected at that moment.
- The layout targets desktop screens; windows are not resizable.
