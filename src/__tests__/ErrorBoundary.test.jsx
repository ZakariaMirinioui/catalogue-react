import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import ErrorBoundary from '../components/ErrorBoundary.jsx'

function Bomb() {
  throw new Error('Boom')
}

describe('ErrorBoundary', () => {
  it('affiche une UI de secours quand un enfant plante', () => {
    // On masque console.error pour ne pas polluer la sortie des tests
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Boom')
    spy.mockRestore()
  })
})
