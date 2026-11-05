import { createContext, useContext, useReducer, useMemo } from 'react'

const CartContext = createContext(null)

// Reducer : toutes les modifications du panier passent par ici
export function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      const existing = state.find((item) => item.id === action.product.id)
      if (existing) {
        // Produit déjà présent : on augmente la quantité
        return state.map((item) =>
          item.id === action.product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      const { id, title, price, thumbnail } = action.product
      return [...state, { id, title, price, thumbnail, quantity: 1 }]
    }
    case 'REMOVE':
      return state.filter((item) => item.id !== action.id)
    case 'UPDATE_QUANTITY':
      // Quantité < 1 : on supprime la ligne
      if (action.quantity < 1) return state.filter((item) => item.id !== action.id)
      return state.map((item) =>
        item.id === action.id ? { ...item, quantity: action.quantity } : item
      )
    case 'CLEAR':
      return []
    default:
      return state
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, [])

  const value = useMemo(
    () => ({
      items,
      addToCart: (product) => dispatch({ type: 'ADD', product }),
      removeFromCart: (id) => dispatch({ type: 'REMOVE', id }),
      updateQuantity: (id, quantity) =>
        dispatch({ type: 'UPDATE_QUANTITY', id, quantity }),
      clearCart: () => dispatch({ type: 'CLEAR' }),
      // Valeurs calculées
      totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
      totalPrice: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    }),
    [items]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// Hook personnalisé pour consommer le contexte
// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart doit être utilisé dans un <CartProvider>')
  }
  return context
}
