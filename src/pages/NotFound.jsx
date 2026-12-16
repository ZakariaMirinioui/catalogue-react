import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <section className="container notfound">
      <p className="notfound-code">404</p>
      <h1>Page non trouvée</h1>
      <p>La page que vous cherchez n'existe pas.</p>
      <Link to="/" className="btn">
        Retour à l'accueil
      </Link>
    </section>
  )
}

export default NotFound
