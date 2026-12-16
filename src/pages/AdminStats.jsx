// Statistiques admin : résumé des commandes par état, dernières commandes,
// top clients, chiffre d'affaires par catégorie et par mois.
// Les données arrivent de l'API (/stats/* et /orders) et sont mises en forme
// avec des listes et des barres légères plutôt que de simples tableaux.
// Protégé par auth + authorize('admin') (géré par ProtectedRoute).

import { useEffect, useState } from 'react'
import {
  getMonthlyRevenue,
  getOrders,
  getSalesByCategory,
  getTopCustomers,
} from '../services/api.js'
import { Loader, ErrorMessage } from '../components/Status.jsx'

const STATUS_LABELS = { pending: 'En attente', paid: 'Payée', shipped: 'Expédiée' }
const STATUS_ORDER = ['pending', 'paid', 'shipped']
const RECENT_LIMIT = 8

function money(value) {
  return `${Number(value || 0).toFixed(2)} Dh`
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

// Plus grande valeur d'une série (jamais 0 pour éviter une division par zéro).
function maxOf(values) {
  return Math.max(1, ...values.map((value) => Number(value) || 0))
}

function StatusBadge({ status }) {
  return (
    <span className={`status-badge status-${status}`}>
      {STATUS_LABELS[status] || status}
    </span>
  )
}

function AdminStats() {
  const [state, setState] = useState({
    loading: true,
    error: '',
    topCustomers: [],
    salesByCategory: [],
    monthlyRevenue: [],
    orders: [],
  })

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const [topCustomers, salesByCategory, monthlyRevenue, orders] = await Promise.all([
          getTopCustomers(),
          getSalesByCategory(),
          getMonthlyRevenue(),
          getOrders(),
        ])
        if (!ignore) {
          setState({
            loading: false,
            error: '',
            topCustomers,
            salesByCategory,
            monthlyRevenue,
            orders: Array.isArray(orders) ? orders : [],
          })
        }
      } catch (err) {
        if (!ignore) {
          setState((previous) => ({
            ...previous,
            loading: false,
            error:
              err.status === 403
                ? 'Accès refusé : statistiques réservées aux administrateurs.'
                : err.message || 'Impossible de charger les statistiques.',
          }))
        }
      }
    }

    load()
    return () => { ignore = true }
  }, [])

  if (state.loading) return <Loader message="Chargement des statistiques..." />
  if (state.error) return <ErrorMessage message={state.error} />

  // Commandes les plus récentes d'abord, quel que soit l'ordre de l'API.
  const orders = [...state.orders].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  )
  const recent = orders.slice(0, RECENT_LIMIT)
  const statusCounts = orders.reduce((counts, order) => {
    counts[order.status] = (counts[order.status] || 0) + 1
    return counts
  }, {})

  const maxSpent = maxOf(state.topCustomers.map((customer) => customer.totalSpent))
  const maxCategory = maxOf(state.salesByCategory.map((category) => category.revenue))
  const maxMonth = maxOf(state.monthlyRevenue.map((month) => month.revenue))

  return (
    <section className="container stats">
      <h1>Statistiques</h1>

      {/* Un résumé immédiat : une pastille par état de commande. */}
      <div className="status-summary">
        {STATUS_ORDER.map((status) => (
          <div key={status} className="status-chip">
            <StatusBadge status={status} />
            <strong>{statusCounts[status] || 0}</strong>
            <span>commande{(statusCounts[status] || 0) > 1 ? 's' : ''}</span>
          </div>
        ))}
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Dernières commandes</h2>
          <span className="panel-note">{orders.length} au total</span>
        </div>
        {recent.length === 0 ? (
          <p className="panel-empty">Aucune commande pour le moment.</p>
        ) : (
          <ul className="recent-orders">
            {recent.map((order) => (
              <li key={order._id} className="recent-order">
                <span className="order-date">{formatDate(order.createdAt)}</span>
                <span className="order-ref" title={String(order._id)}>
                  #{String(order._id).slice(-6)}
                </span>
                <span className="order-items">
                  {(order.items || []).length} article{(order.items || []).length > 1 ? 's' : ''}
                </span>
                <StatusBadge status={order.status} />
                <strong className="order-total">{money(order.total)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="stats-grid">
        <section className="panel">
          <h2>Top 5 clients</h2>
          <ol className="rank-list">
            {state.topCustomers.map((customer, index) => (
              <li key={customer.userId} className="rank-item">
                <span className="rank-index">{index + 1}</span>
                <span className="rank-identity">
                  <strong>{customer.name}</strong>
                  <span className="rank-email">{customer.email}</span>
                  <span className="rank-track">
                    <span
                      className="rank-fill"
                      style={{ width: `${(customer.totalSpent / maxSpent) * 100}%` }}
                    />
                  </span>
                </span>
                <span className="rank-figures">
                  <strong>{money(customer.totalSpent)}</strong>
                  <span>{customer.ordersCount} commande{customer.ordersCount > 1 ? 's' : ''}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="panel">
          <h2>Chiffre d'affaires par catégorie</h2>
          <ul className="bar-list">
            {state.salesByCategory.map((category) => (
              <li key={category.category} className="bar-item">
                <span className="bar-label">{category.category}</span>
                <span className="bar-track">
                  <span
                    className="bar-fill"
                    style={{ width: `${(category.revenue / maxCategory) * 100}%` }}
                  />
                </span>
                <span className="bar-value">{money(category.revenue)}</span>
                <span className="bar-note">{category.itemsSold} art. · {category.ordersCount} cmd</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel">
        <h2>Chiffre d'affaires mensuel</h2>
        <ul className="bar-list">
          {state.monthlyRevenue.map((month) => (
            <li key={month.month} className="bar-item">
              <span className="bar-label">{month.month}</span>
              <span className="bar-track">
                <span
                  className="bar-fill"
                  style={{ width: `${(month.revenue / maxMonth) * 100}%` }}
                />
              </span>
              <span className="bar-value">{money(month.revenue)}</span>
              <span className="bar-note">{month.ordersCount} cmd</span>
            </li>
          ))}
        </ul>
      </section>
    </section>
  )
}

export default AdminStats
