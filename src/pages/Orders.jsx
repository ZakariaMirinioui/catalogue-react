import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getOrders } from '../services/api.js'
import { Loader, ErrorMessage } from '../components/Status.jsx'

const STATUS_LABELS = {
  pending: 'En attente',
  paid: 'Payée',
  shipped: 'Expédiée',
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('fr-FR')
}

function Orders() {
  const location = useLocation()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const orderCreated = Boolean(location.state?.orderCreated)

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const data = await getOrders()
        if (!ignore) setOrders(data)
      } catch (err) {
        if (!ignore) setError(err.message || 'Impossible de charger vos commandes.')
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [])

  if (loading) return <Loader message="Chargement de vos commandes..." />
  if (error) return <ErrorMessage message={error} />

  return (
    <section className="container">
      <h1>Mes commandes</h1>
      {orderCreated && (
        <p className="status" role="status">
          Votre commande a bien été enregistrée.
        </p>
      )}
      {orders.length === 0 ? (
        <p className="status">
          Aucune commande pour le moment. <Link to="/produits">Voir le catalogue</Link>
        </p>
      ) : (
        <ul className="order-list">
          {orders.map((order) => (
            <li key={order._id} className="order-item">
              <div className="order-header">
                <strong>Commande {order._id}</strong>
                <span>{formatDate(order.createdAt)}</span>
                <span className={`status-badge status-${order.status}`}>
                  {STATUS_LABELS[order.status] || order.status}
                </span>
              </div>
              <ul className="order-lines">
                {(order.items || []).map((item, index) => (
                  <li key={`${order._id}-${index}`}>
                    {item.title} × {item.quantity} — {item.unitPrice} Dh
                  </li>
                ))}
              </ul>
              <p>
                <strong>Total :</strong> {Number(order.total).toFixed(2)} Dh
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default Orders
