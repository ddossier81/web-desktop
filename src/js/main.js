import { initChatWindow } from './chat.js'
import { initCipherWindow } from './cipher.js'
import { startClock } from './clock.js'
import { initGameWindow } from './game.js'
import { initWeatherWidget } from './weather.js'
import { centerWindow, createWindow } from './windows.js'

/** Launcher buttons and the application each one opens. */
const applications = [
  { launcher: '.application-icon-game', title: 'Memory Vault', init: initGameWindow },
  { launcher: '.application-icon-chat', title: 'Agent Channel', init: initChatWindow },
  { launcher: '.application-icon-cipher', title: 'Cipher Desk', init: initCipherWindow }
]

for (const { launcher, title, init } of applications) {
  document.querySelector(launcher).addEventListener('click', () => {
    const applicationWindow = createWindow(title)

    init(applicationWindow)
    centerWindow(applicationWindow)
  })
}

startClock(document.querySelector('.desktop-clock-text'))
initWeatherWidget(document.querySelector('.desktop'))
