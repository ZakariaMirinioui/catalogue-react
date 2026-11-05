import { Component } from 'react'

// Error Boundary : seul un composant de CLASSE peut intercepter
// les erreurs de rendu des composants enfants (getDerivedStateFromError / componentDidCatch).
// Attention : il n'intercepte PAS les erreurs async (fetch) ni celles des event handlers.
class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    // Met à jour l'état pour afficher l'UI de secours au prochain rendu
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary a intercepté une erreur :', error, info)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container error-box" role="alert">
          <h2>Oups, une erreur est survenue</h2>
          <p>{this.state.error?.message}</p>
          <button className="btn" onClick={this.handleReset}>
            Réessayer
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

export default ErrorBoundary
