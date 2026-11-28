import { processText } from './ciphers.js'

/**
 * Initiates a new cipher tool window.
 * @param {Element} applicationWindow - The window that should contain the cipher tool.
 */
export function initCipherWindow (applicationWindow) {
  const cipherWindow = document.createElement('div')
  cipherWindow.classList.add('application-content')
  cipherWindow.classList.add('application-content-cipher')
  applicationWindow.appendChild(cipherWindow)

  const title = document.createElement('h2')
  title.classList.add('application-cipher-title')
  title.textContent = 'Cipher Tool'
  cipherWindow.appendChild(title)

  const info = document.createElement('p')
  info.classList.add('application-cipher-info')
  info.textContent = 'Encrypt or decrypt short field messages using classic ciphers.'
  cipherWindow.appendChild(info)

  const inputLabel = document.createElement('label')
  inputLabel.classList.add('application-cipher-label')
  inputLabel.textContent = 'Input text'
  cipherWindow.appendChild(inputLabel)

  const inputText = document.createElement('textarea')
  inputText.classList.add('application-cipher-textarea')
  inputText.placeholder = 'Write your secret message here...'
  inputLabel.appendChild(inputText)

  const options = document.createElement('div')
  options.classList.add('application-cipher-options')
  cipherWindow.appendChild(options)

  const algorithmLabel = document.createElement('label')
  algorithmLabel.classList.add('application-cipher-label')
  algorithmLabel.textContent = 'Cipher'
  options.appendChild(algorithmLabel)

  const algorithmSelect = document.createElement('select')
  algorithmSelect.classList.add('application-cipher-select')
  algorithmLabel.appendChild(algorithmSelect)

  addOption(algorithmSelect, 'caesar', 'Caesar Cipher')
  addOption(algorithmSelect, 'rot13', 'ROT13')
  addOption(algorithmSelect, 'vigenere', 'Vigenère Cipher')

  const keyLabel = document.createElement('label')
  keyLabel.classList.add('application-cipher-label')
  keyLabel.textContent = 'Key / shift'
  options.appendChild(keyLabel)

  const keyInput = document.createElement('input')
  keyInput.classList.add('application-cipher-key')
  keyInput.type = 'text'
  keyInput.value = '3'
  keyInput.placeholder = '3 or keyword'
  keyLabel.appendChild(keyInput)

  const actions = document.createElement('div')
  actions.classList.add('application-cipher-actions')
  cipherWindow.appendChild(actions)

  const encryptButton = document.createElement('button')
  encryptButton.type = 'button'
  encryptButton.textContent = 'Encrypt'
  encryptButton.addEventListener('click', () => {
    outputText.value = processText(
      inputText.value,
      algorithmSelect.value,
      keyInput.value,
      'encrypt'
    )
  })
  actions.appendChild(encryptButton)

  const decryptButton = document.createElement('button')
  decryptButton.type = 'button'
  decryptButton.textContent = 'Decrypt'
  decryptButton.addEventListener('click', () => {
    outputText.value = processText(
      inputText.value,
      algorithmSelect.value,
      keyInput.value,
      'decrypt'
    )
  })
  actions.appendChild(decryptButton)

  const clearButton = document.createElement('button')
  clearButton.type = 'button'
  clearButton.textContent = 'Clear'
  clearButton.addEventListener('click', () => {
    inputText.value = ''
    outputText.value = ''
  })
  actions.appendChild(clearButton)

  const outputLabel = document.createElement('label')
  outputLabel.classList.add('application-cipher-label')
  outputLabel.textContent = 'Output'
  cipherWindow.appendChild(outputLabel)

  const outputText = document.createElement('textarea')
  outputText.classList.add('application-cipher-textarea')
  outputText.readOnly = true
  outputLabel.appendChild(outputText)

  const copyButton = document.createElement('button')
  copyButton.type = 'button'
  copyButton.textContent = 'Copy output'
  copyButton.addEventListener('click', async () => {
    await copyOutput(outputText)
  })
  cipherWindow.appendChild(copyButton)

  algorithmSelect.addEventListener('change', () => {
    if (algorithmSelect.value === 'rot13') {
      keyInput.value = ''
      keyInput.disabled = true
      keyInput.placeholder = 'No key needed'
    } else if (algorithmSelect.value === 'caesar') {
      keyInput.disabled = false
      keyInput.value = '3'
      keyInput.placeholder = 'Shift number'
    } else {
      keyInput.disabled = false
      keyInput.value = 'spy'
      keyInput.placeholder = 'Keyword'
    }
  })
}

/**
 * Adds one option to a select element.
 * @param {HTMLSelectElement} select - The select element.
 * @param {string} value - The option value.
 * @param {string} text - The visible option text.
 */
function addOption (select, value, text) {
  const option = document.createElement('option')
  option.value = value
  option.textContent = text
  select.appendChild(option)
}

/**
 * Copies the output text to the clipboard.
 * @param {HTMLTextAreaElement} outputText - The output textarea.
 */
async function copyOutput (outputText) {
  if (outputText.value === '') {
    return
  }

  try {
    await navigator.clipboard.writeText(outputText.value)
  } catch {
    outputText.select()
    document.execCommand('copy')
  }
}
