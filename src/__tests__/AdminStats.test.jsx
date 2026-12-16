import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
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

function connecter(role) {
  window.localStorage.setItem('catalogue_token', 'jeton-test')
  api.getToken.mockReturnValue('jeton-test')
  api.getMe.mockResolvedValue({
    user: {
      id: role === 'admin' ? 'a1' : 'u1',
      name: role === 'admin' ? 'Administrateur' : 'Alice',
      email: role === 'admin' ? 'admin@catalogue.test' : 'alice@catalogue.test',
      role,
      favorites: [],
    },
  })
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

describe("Page /admin/stats", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    api.getToken.mockReturnValue(null)
    api.getTopCustomers.mockResolvedValue([
      {
        userId: 'u45',
        name: 'Client Test',
        email: 'client@catalogue.test',
        totalSpent: 1234.5,
        ordersCount: 6,
      },
    ])
    api.getSalesByCategory.mockResolvedValue([
      { category: 'electronics', revenue: 5000.25, itemsSold: 12, ordersCount: 4 },
    ])
    api.getMonthlyRevenue.mockResolvedValue([
      { month: '2026-01', revenue: 900, ordersCount: 3 },
    ])
  })

  it('refuse l’accès à un compte user', async () => {
    connecter('user')
    renderAt('/admin/stats')

    expect(await screen.findByRole('heading', { name: 'Accès refusé' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/réservée aux administrateurs/i)
    expect(api.getTopCustomers).not.toHaveBeenCalled()
    expect(api.getSalesByCategory).not.toHaveBeenCalled()
    expect(api.getMonthlyRevenue).not.toHaveBeenCalled()
  })

  it('affiche les trois tableaux pour un administrateur', async () => {
    connecter('admin')
    renderAt('/admin/stats')

    expect(await screen.findByRole('heading', { name: 'Statistiques' })).toBeInTheDocument()
    expect(await screen.findByText('Client Test')).toBeInTheDocument()
    expect(screen.getByText('client@catalogue.test')).toBeInTheDocument()
    expect(screen.getByText('1234.50 Dh')).toBeInTheDocument()
    expect(screen.getByText('electronics')).toBeInTheDocument()
    expect(screen.getByText('5000.25 Dh')).toBeInTheDocument()
    expect(screen.getByText('2026-01')).toBeInTheDocument()
    expect(screen.getByText('900.00 Dh')).toBeInTheDocument()
    expect(api.getTopCustomers).toHaveBeenCalled()
    expect(api.getSalesByCategory).toHaveBeenCalled()
    expect(api.getMonthlyRevenue).toHaveBeenCalled()
  })
})
