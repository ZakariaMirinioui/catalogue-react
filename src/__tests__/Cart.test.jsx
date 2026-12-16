import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext.jsx'
import { CartProvider, useCart } from '../context/CartContext.jsx'
import Cart from '../pages/Cart.jsx'

const product = { id: 1, title: 'Phone', price: 100, thumbnail: 'x.png' }

// Petit composant de test qui ajoute un produit au panier via le contexte
function AddButton() {
  const { addToCart } = useCart()
  return <button onClick={() => addToCart(product)}>add</button>
}

function setup() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <CartProvider>
          <AddButton />
          <Cart />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('Panier (test d\'intégration)', () => {
  it('affiche "panier vide" au départ', () => {
    setup()
    expect(screen.getByText(/votre panier est vide/i)).toBeInTheDocument()
  })

  it('ajoute un produit, modifie la quantité et calcule le total', async () => {
    const user = userEvent.setup()
    setup()

    await user.click(screen.getByText('add'))
    expect(screen.getByTestId('total-items')).toHaveTextContent('1')
    expect(screen.getByTestId('total-price')).toHaveTextContent('100.00')

    await user.click(screen.getByLabelText(/augmenter la quantité/i))
    expect(screen.getByTestId('total-items')).toHaveTextContent('2')
    expect(screen.getByTestId('total-price')).toHaveTextContent('200.00')
  })

  it('supprime un produit du panier', async () => {
    const user = userEvent.setup()
    setup()

    await user.click(screen.getByText('add'))
    await user.click(screen.getByText('Supprimer'))
    expect(screen.getByText(/votre panier est vide/i)).toBeInTheDocument()
  })
})
