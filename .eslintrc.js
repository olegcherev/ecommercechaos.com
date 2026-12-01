module.exports = {
  env: {
    browser: true,
    es2021: true,
    jest: true
  },
  extends: [
    'eslint-config-barecheck-base',
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:@next/next/recommended'
  ],
  plugins: ['i18next'],
  parserOptions: {
    ecmaFeatures: { jsx: true },
    ecmaVersion: 12
  },
  rules: {
    '@next/next/no-img-element': 'off',
    'react/react-in-jsx-scope': 'off',
    'react/prop-types': 1,
    'i18next/no-literal-string': [
      'warn',
      {
        markupOnly: true,
        onlyAttribute: ['']
      }
    ]
  },
  // https://github.com/jsx-eslint/eslint-plugin-react#configuration
  settings: {
    react: {
      pragma: 'React',
      version: 'detect'
    }
  }
}
