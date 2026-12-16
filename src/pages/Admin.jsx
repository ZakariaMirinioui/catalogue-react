// Administration : CRUD produits (créer, modifier, supprimer).
// Tableau avec produits, formulaire d'édition/suppression.
// Bouton "Voir les statistiques" vers /admin/stats.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from '../services/api.js'
import { Loader, ErrorMessage } from '../components/Status.jsx'
import { useToast } from '../components/Toast.jsx'

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  price: '',
  stock: '',
  thumbnail: '',
}

function Admin() {
  const { show } = useToast()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function loadProducts() {
    try {
      const data = await getProducts({ page: 1, limit: 50, sort: 'title' })
      setProducts(data.data)
      setError('')
    } catch (err) {
      setError(err.message || 'Impossible de charger les produits.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadProducts() }, [])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setFormError('')
  }

  function startEdit(product) {
    setEditingId(product.id)
    setForm({
      title: product.title || '',
      description: product.description || '',
      category: product.category || '',
      price: product.price ?? '',
      stock: product.stock ?? '',
      thumbnail: product.thumbnail || '',
    })
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
      thumbnail: form.thumbnail.trim(),
    }
    try {
      if (editingId) {
        await updateProduct(editingId, payload)
        show('Produit mis à jour')
      } else {
        await createProduct(payload)
        show('Produit créé')
      }
      resetForm()
      await loadProducts()
    } catch (err) {
      setFormError(err.message || 'Enregistrement impossible.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    setError('')
    try {
      await deleteProduct(id)
      show('Produit supprimé')
      if (editingId === id) resetForm()
      await loadProducts()
    } catch (err) {
      setError(err.message || 'Suppression impossible.')
    }
  }

  if (loading) return <Loader message="Chargement de l'administration..." />

  return (
    <section className="container">
      <h1>Administration</h1>
      <p>
        Gestion des produits du catalogue. <Link to="/admin/stats">Voir les statistiques</Link>
      </p>

      {error && <ErrorMessage message={error} />}

      <form className="form admin-form" onSubmit={handleSubmit}>
        <h2>{editingId ? 'Modifier le produit' : 'Ajouter un produit'}</h2>
        <label>
          Titre
          <input name="title" value={form.title} onChange={handleChange} required />
        </label>
        <label>
          Description
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={2}
            required
          />
        </label>
        <label>
          Catégorie
          <input name="category" value={form.category} onChange={handleChange} required />
        </label>
        <label>
          Prix
          <input
            name="price"
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          Stock
          <input
            name="stock"
            type="number"
            min="0"
            step="1"
            value={form.stock}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          Miniature (URL)
          <input name="thumbnail" value={form.thumbnail} onChange={handleChange} />
        </label>
        {formError && (
          <p className="status error" role="alert">
            {formError}
          </p>
        )}
        <div className="cart-actions">
          <button className="btn" type="submit" disabled={saving}>
            {saving ? 'Enregistrement...' : editingId ? 'Mettre à jour' : 'Créer'}
          </button>
          {editingId && (
            <button type="button" className="btn danger" onClick={resetForm}>
              Annuler
            </button>
          )}
        </div>
      </form>

      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Catégorie</th>
              <th>Prix</th>
              <th>Stock</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>{product.title}</td>
                <td>{product.category}</td>
                <td>{product.price} Dh</td>
                <td>{product.stock}</td>
                <td className="admin-actions">
                  <button type="button" className="btn secondary btn-sm" onClick={() => startEdit(product)}>
                    Modifier
                  </button>
                  <button
                    type="button"
                    className="btn danger btn-sm"
                    onClick={() => handleDelete(product.id)}
                  >
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default Admin
