/**
 * Shows the current time as HH:MM and keeps it up to date.
 * @param {Element} clockElement - The element that displays the time.
 */
export function startClock (clockElement) {
  const formatter = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
  const update = () => {
    clockElement.textContent = formatter.format(new Date())
  }

  update()
  setInterval(update, 1000)
}
