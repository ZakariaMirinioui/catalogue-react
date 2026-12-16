// Statistiques admin : trois tableaux (top clients, CA par catégorie, CA mensuel).
// Protégé par auth + authorize('admin') (géré par ProtectedRoute).

import { useEffect, useState } from 'react'
import {
  getMonthlyRevenue,
  getSalesByCategory,
  getTopCustomers,
} from '../services/api.js'
import { Loader, ErrorMessage } from '../components/Status.jsx'

function money(value) {
  return `${Number(value || 0).toFixed(2)} Dh`
}

function AdminStats() {
  const [state, setState] = useState({
    loading: true,
    error: '',
    topCustomers: [],
    salesByCategory: [],
    monthlyRevenue: [],
  })

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const [topCustomers, salesByCategory, monthlyRevenue] = await Promise.all([
          getTopCustomers(),
          getSalesByCategory(),
          getMonthlyRevenue(),
        ])
        if (!ignore) {
          setState({
            loading: false,
            error: '',
            topCustomers,
            salesByCategory,
            monthlyRevenue,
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

  return (
    <section className="container stats">
      <h1>Statistiques</h1>

      <h2>Top 5 clients</h2>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Client</th>
            <th>Email</th>
            <th>Total dépensé</th>
            <th>Commandes</th>
          </tr>
        </thead>
        <tbody>
          {state.topCustomers.map((customer) => (
            <tr key={customer.userId}>
              <td>{customer.name}</td>
              <td>{customer.email}</td>
              <td>{money(customer.totalSpent)}</td>
              <td>{customer.ordersCount}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Chiffre d'affaires par catégorie</h2>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Catégorie</th>
            <th>Chiffre d'affaires</th>
            <th>Articles vendus</th>
            <th>Commandes</th>
          </tr>
        </thead>
        <tbody>
          {state.salesByCategory.map((category) => (
            <tr key={category.category}>
              <td>{category.category}</td>
              <td>{money(category.revenue)}</td>
              <td>{category.itemsSold}</td>
              <td>{category.ordersCount}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Chiffre d'affaires mensuel</h2>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Mois</th>
            <th>Chiffre d'affaires</th>
            <th>Commandes</th>
          </tr>
        </thead>
        <tbody>
          {state.monthlyRevenue.map((month) => (
            <tr key={month.month}>
              <td>{month.month}</td>
              <td>{money(month.revenue)}</td>
              <td>{month.ordersCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export default AdminStats
