import assert from 'node:assert/strict'
import { test } from 'node:test'
import { caesarCipher, processText, vigenereCipher } from '../src/js/ciphers.js'

test('Caesar shifts letters and keeps case, digits and punctuation', () => {
  assert.equal(caesarCipher('Hello, World! 42', 3), 'Khoor, Zruog! 42')
  assert.equal(caesarCipher('xyz XYZ', 3), 'abc ABC')
})

test('Caesar handles negative and large shifts', () => {
  assert.equal(caesarCipher('abc', -3), 'xyz')
  assert.equal(caesarCipher('abc', 29), 'def')
})

test('Caesar decrypt reverses encrypt', () => {
  const secret = processText('Meet at Dawn', 'caesar', '7', 'encrypt')

  assert.equal(processText(secret, 'caesar', '7', 'decrypt'), 'Meet at Dawn')
})

test('ROT13 is its own inverse and ignores the key', () => {
  assert.equal(processText('Agent', 'rot13', '', 'encrypt'), 'Ntrag')
  assert.equal(processText('Ntrag', 'rot13', '', 'decrypt'), 'Agent')
})

test('Vigenère matches the textbook example', () => {
  assert.equal(vigenereCipher('ATTACKATDAWN', 'LEMON', 'encrypt'), 'LXFOPVEFRNHR')
  assert.equal(vigenereCipher('LXFOPVEFRNHR', 'LEMON', 'decrypt'), 'ATTACKATDAWN')
})

test('Vigenère only advances the key on letters', () => {
  assert.equal(vigenereCipher('at, ta', 'bc', 'encrypt'), 'bv, uc')
})

test('invalid keys produce an error message instead of garbage', () => {
  assert.match(processText('abc', 'caesar', 'x', 'encrypt'), /^Error:/)
  assert.match(processText('abc', 'vigenere', '123', 'encrypt'), /^Error:/)
})
