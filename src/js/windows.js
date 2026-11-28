// Window manager: creates, moves, focuses and closes application windows.

/** Event dispatched on a window element right before it is removed. */
export const WINDOW_CLOSE_EVENT = 'window-close'

const MIN_VISIBLE_PIXELS = 48
const CASCADE_OFFSET = 28
const CASCADE_STEPS = 6

const desktop = document.querySelector('.desktop')

let focusedWindow
let highestZIndex = 10
let openedWindows = 0

/**
 * Creates a new window element with a given name.
 * @param {string} name - Name of the window.
 * @returns {Element} The new window.
 */
export function createWindow (name) {
  const newWindow = document.createElement('div')
  newWindow.classList.add('application-window')
  desktop.appendChild(newWindow)

  const newWindowHeader = document.createElement('div')
  newWindowHeader.classList.add('application-window-header')
  newWindow.appendChild(newWindowHeader)

  const newWindowHeaderTitle = document.createElement('p')
  newWindowHeaderTitle.classList.add('application-window-header-title')
  newWindowHeaderTitle.textContent = name
  newWindowHeader.appendChild(newWindowHeaderTitle)

  const newWindowHeaderClose = document.createElement('button')
  newWindowHeaderClose.type = 'button'
  newWindowHeaderClose.classList.add('application-window-header-close')
  newWindowHeaderClose.textContent = '×'
  newWindowHeaderClose.setAttribute('aria-label', 'Close window')
  newWindowHeaderClose.addEventListener('click', () => {
    closeWindow(newWindow)
  })
  newWindowHeader.appendChild(newWindowHeaderClose)

  newWindow.addEventListener('pointerdown', () => {
    focusWindow(newWindow)
  }, { capture: true })

  newWindowHeader.addEventListener('pointerdown', (event) => {
    if (event.target === newWindowHeaderClose) {
      return
    }

    startMovingWindow(event, newWindow)
  })

  focusWindow(newWindow)

  return newWindow
}

/**
 * Positions a window near the center of the desktop. Call it once the
 * application has rendered its content, so the final size is known.
 * @param {HTMLElement} windowElement - The window to center.
 */
export function centerWindow (windowElement) {
  const desktopRect = desktop.getBoundingClientRect()
  const windowRect = windowElement.getBoundingClientRect()

  // Offset each new window a little so that windows do not hide each other.
  const offset = (openedWindows++ % CASCADE_STEPS) * CASCADE_OFFSET
  const left = (desktopRect.width - windowRect.width) / 2 + offset
  const top = (desktopRect.height - windowRect.height) / 2 + offset

  windowElement.style.left = `${Math.max(left, 0)}px`
  windowElement.style.top = `${Math.max(top, 0)}px`
}

/**
 * Starts moving a window using pointer events.
 * @param {PointerEvent} event - The pointer event that started the move.
 * @param {HTMLElement} windowElement - The window to move.
 */
function startMovingWindow (event, windowElement) {
  event.preventDefault()
  focusWindow(windowElement)

  const startX = event.clientX
  const startY = event.clientY
  const startLeft = windowElement.offsetLeft
  const startTop = windowElement.offsetTop

  document.addEventListener('pointermove', moveWindow)
  document.addEventListener('pointerup', stopMovingWindow)

  /**
   * Moves the window while the pointer is held down.
   * @param {PointerEvent} moveEvent - The pointer move event.
   */
  function moveWindow (moveEvent) {
    const nextLeft = startLeft + moveEvent.clientX - startX
    const nextTop = startTop + moveEvent.clientY - startY

    // Keep the header reachable so a window can never be dragged out of sight.
    const maxLeft = desktop.clientWidth - MIN_VISIBLE_PIXELS
    const maxTop = desktop.clientHeight - MIN_VISIBLE_PIXELS
    const minLeft = MIN_VISIBLE_PIXELS - windowElement.offsetWidth

    windowElement.style.left = `${Math.min(Math.max(nextLeft, minLeft), maxLeft)}px`
    windowElement.style.top = `${Math.min(Math.max(nextTop, 0), maxTop)}px`
  }

  /**
   * Stops moving the window and removes pointer listeners.
   */
  function stopMovingWindow () {
    document.removeEventListener('pointermove', moveWindow)
    document.removeEventListener('pointerup', stopMovingWindow)
  }
}

/**
 * Changes focused window.
 * @param {Element} windowElement - The window to focus on.
 */
function focusWindow (windowElement) {
  if (focusedWindow === windowElement) {
    return
  }

  focusedWindow = windowElement
  highestZIndex++
  focusedWindow.style.zIndex = highestZIndex
}

/**
 * Closes a window. Applications can listen for the `window-close` event on
 * their window to release timers, sockets and global listeners.
 * @param {Element} windowElement - The window to close.
 */
function closeWindow (windowElement) {
  windowElement.dispatchEvent(new CustomEvent(WINDOW_CLOSE_EVENT))
  windowElement.remove()

  if (focusedWindow === windowElement) {
    focusedWindow = undefined
  }
}

/**
 * Checks whether a window is focused.
 * @param {Element} applicationWindow window to check
 * @returns {boolean} true if the window is focused, otherwise false
 */
export function isFocused (applicationWindow) {
  return applicationWindow === focusedWindow
}
