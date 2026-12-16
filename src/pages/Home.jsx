import { Link } from 'react-router-dom'
import { ArrowRightIcon } from '../components/Icons.jsx'

function Home() {
  return (
    <section className="container hero">
      <h1>Bienvenue sur notre catalogue</h1>
      <p>Découvrez nos produits, consultez leurs détails et gérez votre panier.</p>
      <Link to="/produits" className="btn">
        Voir le catalogue
        <ArrowRightIcon />
      </Link>
    </section>
  )
}

export default Home
