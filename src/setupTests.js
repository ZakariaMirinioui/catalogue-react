import '@testing-library/jest-dom/vitest'

// Node 26 expose un localStorage expérimental vide sans --localstorage-file ;
// on fournit une implémentation en mémoire pour les tests jsdom.
if (typeof window !== 'undefined' && !window.localStorage) {
  const store = new Map()
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => store.set(key, String(value)),
      removeItem: (key) => store.delete(key),
      clear: () => store.clear(),
    },
  })
}
