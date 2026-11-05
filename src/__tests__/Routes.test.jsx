import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../App.jsx'
import { AuthProvider } from '../context/AuthContext.jsx'
import { CartProvider } from '../context/CartContext.jsx'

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

describe('Routage', () => {
  it('affiche la page d\'accueil sur /', () => {
    renderAt('/')
    expect(screen.getByText(/bienvenue sur notre catalogue/i)).toBeInTheDocument()
  })

  it('redirige /admin vers la page de connexion si non connecté', async () => {
    renderAt('/admin')
    expect(await screen.findByRole('heading', { name: /connexion/i })).toBeInTheDocument()
  })

  it('affiche la page 404 pour une route inconnue', async () => {
    renderAt('/nimporte-quoi')
    expect(await screen.findByText(/404/)).toBeInTheDocument()
  })
})
