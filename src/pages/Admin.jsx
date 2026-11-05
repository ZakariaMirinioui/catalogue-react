import { useAuth } from '../context/AuthContext.jsx'

function Admin() {
  const { user } = useAuth()

  return (
    <section className="container">
      <h1>Administration</h1>
      <p>Bienvenue {user.username}, cette page est réservée aux utilisateurs connectés.</p>
    </section>
  )
}

export default Admin
