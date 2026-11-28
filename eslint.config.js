import globals from 'globals'
import neostandard from 'neostandard'

export default [
  ...neostandard({ ignores: ['dist/**'] }),
  {
    files: ['src/**/*.js'],
    languageOptions: { globals: globals.browser }
  }
]
