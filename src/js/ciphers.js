// Classic substitution ciphers. Pure functions, no DOM access.

/**
 * Processes text using the selected cipher.
 * @param {string} text - The input text.
 * @param {string} algorithm - The selected cipher algorithm.
 * @param {string} key - The key or shift value.
 * @param {string} mode - Either encrypt or decrypt.
 * @returns {string} The processed text.
 */
export function processText (text, algorithm, key, mode) {
  if (algorithm === 'caesar') {
    const shift = Number.parseInt(key, 10)

    if (Number.isNaN(shift)) {
      return 'Error: Caesar Cipher needs a numeric shift.'
    }

    return caesarCipher(text, mode === 'encrypt' ? shift : -shift)
  }

  if (algorithm === 'rot13') {
    return caesarCipher(text, 13)
  }

  if (algorithm === 'vigenere') {
    const cleanKey = key.trim()

    if (cleanKey === '' || !/[a-z]/i.test(cleanKey)) {
      return 'Error: Vigenère Cipher needs a keyword.'
    }

    return vigenereCipher(text, cleanKey, mode)
  }

  return text
}

/**
 * Encrypts or decrypts text using a Caesar shift.
 * @param {string} text - The input text.
 * @param {number} shift - The alphabet shift.
 * @returns {string} The processed text.
 */
export function caesarCipher (text, shift) {
  return text
    .split('')
    .map((character) => shiftCharacter(character, shift))
    .join('')
}

/**
 * Encrypts or decrypts text using the Vigenère cipher.
 * @param {string} text - The input text.
 * @param {string} key - The cipher keyword.
 * @param {string} mode - Either encrypt or decrypt.
 * @returns {string} The processed text.
 */
export function vigenereCipher (text, key, mode) {
  const cleanKey = key.toLowerCase().replace(/[^a-z]/g, '')
  let keyIndex = 0

  return text
    .split('')
    .map((character) => {
      if (!/[a-z]/i.test(character)) {
        return character
      }

      const keyCharacter = cleanKey[keyIndex % cleanKey.length]
      const shift = keyCharacter.charCodeAt(0) - 97
      keyIndex++

      return shiftCharacter(character, mode === 'encrypt' ? shift : -shift)
    })
    .join('')
}

/**
 * Shifts one alphabetic character.
 * @param {string} character - The character to shift.
 * @param {number} shift - The shift amount.
 * @returns {string} The shifted character.
 */
function shiftCharacter (character, shift) {
  const code = character.charCodeAt(0)
  const isUppercase = code >= 65 && code <= 90
  const isLowercase = code >= 97 && code <= 122

  if (!isUppercase && !isLowercase) {
    return character
  }

  const base = isUppercase ? 65 : 97
  const normalizedShift = ((shift % 26) + 26) % 26
  const shiftedCode = ((code - base + normalizedShift) % 26) + base

  return String.fromCharCode(shiftedCode)
}
