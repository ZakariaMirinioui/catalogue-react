import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { ToastProvider } from './components/Toast.jsx'
import { Loader } from './components/Status.jsx'
import Home from './pages/Home.jsx'

// Chargement paresseux (React.lazy) : chaque page est téléchargée
// seulement quand l'utilisateur y accède => bundle initial plus léger.
const Products = lazy(() => import('./pages/Products.jsx'))
const ProductDetails = lazy(() => import('./pages/ProductDetails.jsx'))
const Cart = lazy(() => import('./pages/Cart.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const Register = lazy(() => import('./pages/Register.jsx'))
const Favorites = lazy(() => import('./pages/Favorites.jsx'))
const Orders = lazy(() => import('./pages/Orders.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))
const AdminStats = lazy(() => import('./pages/AdminStats.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

function App() {
  return (
    <ToastProvider>
      <Navbar />
      <main>
        {/* Suspense affiche un fallback pendant le chargement des pages lazy */}
        <Suspense fallback={<Loader message="Chargement de la page..." />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/produits" element={<Products />} />
            <Route path="/produits/:id" element={<ProductDetails />} />
            <Route path="/panier" element={<Cart />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/favoris"
              element={
                <ProtectedRoute>
                  <Favorites />
                </ProtectedRoute>
              }
            />
            <Route
              path="/commandes"
              element={
                <ProtectedRoute>
                  <Orders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <Admin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/stats"
              element={
                <ProtectedRoute adminOnly>
                  <AdminStats />
                </ProtectedRoute>
              }
            />
            {/* URL doublée (ex. /admin/stats/admin/stats) : on revient à la page réelle. */}
            <Route path="/admin/stats/*" element={<Navigate to="/admin/stats" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
    </ToastProvider>
  )
}

export default App
