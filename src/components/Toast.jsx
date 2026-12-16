// Notifications éphémères (« toasts ») : un petit message après chaque action
// (ajout au panier, favori, commande, connexion, erreur...).
// Le fournisseur enveloppe l'application ; useToast() est utilisable partout.
// Hors fournisseur (tests isolés), useToast renvoie une version silencieuse.
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { AlertIcon, CheckIcon, CloseIcon } from './Icons.jsx'

const ToastContext = createContext(null)
const SILENT = { show: () => {} }

let nextId = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const dismiss = useCallback((id) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  // show('Message') par défaut en succès ; show('Message', 'error') pour une erreur.
  const show = useCallback(
    (message, tone = 'success') => {
      const id = (nextId += 1)
      // Garde au plus 4 messages empilés.
      setToasts((previous) => [...previous.slice(-3), { id, message, tone }])
      const timer = setTimeout(() => dismiss(id), tone === 'error' ? 3800 : 2600)
      timers.current.set(id, timer)
    },
    [dismiss]
  )

  const value = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toaster" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.tone}`} role="status">
            <span className="toast-icon">
              {toast.tone === 'error' ? <AlertIcon /> : <CheckIcon />}
            </span>
            <span className="toast-message">{toast.message}</span>
            <button
              type="button"
              className="toast-close"
              aria-label="Fermer le message"
              onClick={() => dismiss(toast.id)}
            >
              <CloseIcon />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext) || SILENT
}
