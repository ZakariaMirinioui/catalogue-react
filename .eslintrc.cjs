module.exports = {
  env: {
    browser: true,
    es2021: true,
    node: true,
  },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
  ],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  plugins: ['react', 'react-hooks'],
  rules: {
    'no-unused-vars': ['warn', { 'argsIgnorePattern': '^_' }],
    'react/react-hooks/rules-of-hooks': 'error',
    'react/react-hooks/exhaustive-deps': 'warn',
    'no-console': 'warn',
  },
};