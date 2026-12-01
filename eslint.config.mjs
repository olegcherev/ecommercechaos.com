import globals from 'globals'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import js from '@eslint/js'
import { FlatCompat } from '@eslint/eslintrc'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all
})

export default [
  {
    ignores: ['**/node_modules', '**/.next', '**/out']
  },
  ...compat.extends(
    'eslint-config-barecheck-base',
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:@next/next/recommended'
  ),
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.jest
      },

      ecmaVersion: 12,
      sourceType: 'script',

      parserOptions: {
        ecmaFeatures: {
          jsx: true
        }
      }
    },

    settings: {
      react: {
        pragma: 'React',
        version: 'detect'
      }
    },

    rules: {
      '@next/next/no-img-element': 'off',
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 0,
      'import/extensions': 0
    }
  }
]
