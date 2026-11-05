import { describe, it, expect } from 'vitest'
import { cartReducer } from '../context/CartContext.jsx'

const product = { id: 1, title: 'Phone', price: 100, thumbnail: 'x.png' }

describe('cartReducer (test unitaire)', () => {
  it('ajoute un nouveau produit avec une quantité de 1', () => {
    const state = cartReducer([], { type: 'ADD', product })
    expect(state).toHaveLength(1)
    expect(state[0].quantity).toBe(1)
  })

  it('incrémente la quantité si le produit existe déjà', () => {
    let state = cartReducer([], { type: 'ADD', product })
    state = cartReducer(state, { type: 'ADD', product })
    expect(state).toHaveLength(1)
    expect(state[0].quantity).toBe(2)
  })

  it('modifie la quantité', () => {
    let state = cartReducer([], { type: 'ADD', product })
    state = cartReducer(state, { type: 'UPDATE_QUANTITY', id: 1, quantity: 5 })
    expect(state[0].quantity).toBe(5)
  })

  it('supprime un produit', () => {
    let state = cartReducer([], { type: 'ADD', product })
    state = cartReducer(state, { type: 'REMOVE', id: 1 })
    expect(state).toHaveLength(0)
  })
})
