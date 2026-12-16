import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App.jsx'
import { AuthProvider } from '../context/AuthContext.jsx'
import { CartProvider } from '../context/CartContext.jsx'
import * as api from '../services/api.js'

vi.mock('../services/api.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    getToken: vi.fn(),
    setToken: vi.fn(),
    clearToken: vi.fn(),
    getMe: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    getProducts: vi.fn(),
    getCategories: vi.fn(),
    getFavorites: vi.fn(),
    addFavorite: vi.fn(),
    removeFavorite: vi.fn(),
    getOrders: vi.fn(),
    createOrder: vi.fn(),
    getTopCustomers: vi.fn(),
    getSalesByCategory: vi.fn(),
    getMonthlyRevenue: vi.fn(),
  }
})

const produit = {
  id: 'p1',
  title: 'Casque audio',
  category: 'audio',
  price: 250,
  stock: 12,
  rating: 4.5,
  ratingCount: 2,
  thumbnail: 'casque.png',
}

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('Favoris', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    window.localStorage.setItem('catalogue_token', 'jeton-test')
    api.getToken.mockReturnValue('jeton-test')
    api.getMe.mockResolvedValue({
      user: {
        id: 'u1',
        name: 'Alice',
        email: 'alice@catalogue.test',
        role: 'user',
        favorites: [],
      },
    })
    api.getProducts.mockResolvedValue({ data: [produit], page: 1, total: 1, pages: 1 })
    api.getCategories.mockResolvedValue(['audio'])
    api.addFavorite.mockResolvedValue({ data: ['p1'] })
    api.removeFavorite.mockResolvedValue(null)
    api.getFavorites.mockResolvedValue([{ id: 'p1', title: 'Casque audio', price: 250, thumbnail: 'casque.png' }])
  })

  it('ajoute puis retire un favori depuis une carte produit', async () => {
    const user = userEvent.setup()
    renderAt('/produits')

    expect(await screen.findByText('Casque audio')).toBeInTheDocument()
    expect(await screen.findByText(/Déconnexion \(Alice\)/)).toBeInTheDocument()

    const ajouter = await screen.findByRole('button', { name: 'Ajouter aux favoris' })
    await user.click(ajouter)

    await waitFor(() => expect(api.addFavorite).toHaveBeenCalledWith('p1'))
    const retirer = await screen.findByRole('button', { name: 'Retirer des favoris' })
    expect(retirer).toHaveAttribute('aria-pressed', 'true')

    await user.click(retirer)
    await waitFor(() => expect(api.removeFavorite).toHaveBeenCalledWith('p1'))
    expect(await screen.findByRole('button', { name: 'Ajouter aux favoris' })).toBeInTheDocument()
  })

  it('redirige vers /login si /favoris est ouvert sans être connecté', async () => {
    window.localStorage.clear()
    api.getToken.mockReturnValue(null)
    renderAt('/favoris')

    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument()
    expect(api.getFavorites).not.toHaveBeenCalled()
  })
})
