import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext.jsx'
import { CartProvider } from '../context/CartContext.jsx'
import ProductDetails from '../pages/ProductDetails.jsx'
import * as api from '../services/api.js'

vi.mock('../services/api.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    getToken: vi.fn(),
    setToken: vi.fn(),
    clearToken: vi.fn(),
    getMe: vi.fn(),
    getProductById: vi.fn(),
    getProductReviews: vi.fn(),
    createReview: vi.fn(),
    deleteReview: vi.fn(),
    addFavorite: vi.fn(),
    removeFavorite: vi.fn(),
  }
})

const product = {
  id: 'p1',
  title: 'Casque audio',
  description: 'Un casque confortable',
  category: 'audio',
  price: 250,
  stock: 12,
  rating: 4.5,
  ratingCount: 2,
  thumbnail: 'casque.png',
}

function connecter() {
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
}

function renderDetails() {
  return render(
    <MemoryRouter initialEntries={['/produits/p1']}>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/produits/:id" element={<ProductDetails />} />
            <Route path="/login" element={<h1>Connexion</h1>} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('Fiche produit — avis', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    api.getToken.mockReturnValue(null)
  })

  it("affiche la note moyenne, les avis et charge la suite avec nextCursor", async () => {
    const user = userEvent.setup()
    api.getProductById.mockResolvedValue(product)
    api.getProductReviews
      .mockResolvedValueOnce({
        data: [
          {
            id: 'r1',
            rating: 5,
            comment: 'Excellent produit',
            createdAt: '2026-05-01T10:00:00.000Z',
            user: { id: 'u2', name: 'Bob' },
          },
        ],
        nextCursor: 'r1',
      })
      .mockResolvedValueOnce({
        data: [
          {
            id: 'r2',
            rating: 4,
            comment: 'Très correct',
            createdAt: '2026-04-01T10:00:00.000Z',
            user: { id: 'u3', name: 'Chloé' },
          },
        ],
        nextCursor: null,
      })

    renderDetails()

    expect(await screen.findByRole('heading', { name: 'Casque audio' })).toBeInTheDocument()
    const note = () => screen.getByText(/Note moyenne :/i).closest('p').textContent
    expect(note()).toMatch(/4\.5 \/ 5/)
    expect(note()).toMatch(/2 avis/)
    expect(await screen.findByText('Excellent produit')).toBeInTheDocument()
    expect(screen.getByText('Bob')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Charger plus' }))

    expect(await screen.findByText('Très correct')).toBeInTheDocument()
    expect(api.getProductReviews).toHaveBeenLastCalledWith('p1', {
      limit: 5,
      cursor: 'r1',
    })
    expect(screen.queryByRole('button', { name: 'Charger plus' })).not.toBeInTheDocument()
  })

  it("envoie un avis pour un utilisateur connecté et rafraîchit la fiche", async () => {
    const user = userEvent.setup()
    connecter()
    api.getProductById
      .mockResolvedValueOnce(product)
      .mockResolvedValueOnce({ ...product, rating: 4, ratingCount: 1 })
    api.getProductReviews
      .mockResolvedValueOnce({ data: [], nextCursor: null })
      .mockResolvedValueOnce({
        data: [
          {
            id: 'r3',
            rating: 4,
            comment: 'Très bon casque',
            createdAt: '2026-06-01T10:00:00.000Z',
            user: { id: 'u1', name: 'Alice' },
          },
        ],
        nextCursor: null,
      })
    api.createReview.mockResolvedValue({ id: 'r3', rating: 4, comment: 'Très bon casque' })

    renderDetails()

    expect(await screen.findByRole('heading', { name: 'Casque audio' })).toBeInTheDocument()
    const submit = await screen.findByRole('button', { name: "Publier l'avis" })
    await user.selectOptions(screen.getByLabelText('Note'), '4')
    await user.type(screen.getByLabelText(/Commentaire/i), 'Très bon casque')
    await user.click(submit)

    await waitFor(() =>
      expect(api.createReview).toHaveBeenCalledWith('p1', {
        rating: 4,
        comment: 'Très bon casque',
      })
    )
    expect(await screen.findByText('Votre avis a été publié.')).toBeInTheDocument()
    await waitFor(() => expect(api.getProductReviews).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('Très bon casque', { selector: '.review-item p' })).toBeInTheDocument()
    const note = () => screen.getByText(/Note moyenne :/i).closest('p').textContent
    expect(note()).toMatch(/4\.0 \/ 5/)
    expect(note()).toMatch(/1 avis/)
  })

  it("affiche le message exact pour un doublon d'avis (409)", async () => {
    const user = userEvent.setup()
    connecter()
    api.getProductById.mockResolvedValue(product)
    api.getProductReviews.mockResolvedValue({ data: [], nextCursor: null })
    api.createReview.mockRejectedValue(
      Object.assign(new Error('Vous avez déjà noté ce produit.'), { status: 409 })
    )

    renderDetails()

    const submit = await screen.findByRole('button', { name: "Publier l'avis" })
    await user.click(submit)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Vous avez déjà noté ce produit'
    )
  })

  it("redirige vers /login quand l'envoi de l'avis renvoie 401", async () => {
    const user = userEvent.setup()
    connecter()
    api.getProductById.mockResolvedValue(product)
    api.getProductReviews.mockResolvedValue({ data: [], nextCursor: null })
    api.createReview.mockRejectedValue(
      Object.assign(new Error('Jeton expiré'), { status: 401 })
    )

    renderDetails()

    const submit = await screen.findByRole('button', { name: "Publier l'avis" })
    await user.click(submit)

    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument()
  })
})
