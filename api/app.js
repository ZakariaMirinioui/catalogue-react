// app.js — assemble l'application Express : middlewares, puis routes, puis erreurs.
// Appelé par server.js (démarrage) et par les tests Jest (sans ouvrir de port).
// L'ordre des app.use ci-dessous fait partie du contrat : cors → json → sanitize → routes → 404 → erreurs.
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const sanitize = require('./src/middlewares/sanitize');
const notFound = require('./src/middlewares/notFound');
const errorHandler = require('./src/middlewares/errorHandler');

const authRoutes = require('./src/routes/authRoutes');
const productRoutes = require('./src/routes/productRoutes');
const reviewRoutes = require('./src/routes/reviewRoutes');
const orderRoutes = require('./src/routes/orderRoutes');
const favoriteRoutes = require('./src/routes/favoriteRoutes');
const userRoutes = require('./src/routes/userRoutes');
const statsRoutes = require('./src/routes/statsRoutes');

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());

// CORS limité aux origines du front-end (jamais *).
app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '10kb' }));

// Doit être placé après express.json et avant toutes les routes.
app.use(sanitize);

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'OK' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/orders', orderRoutes);
// Les favoris sont montés avant les routes utilisateurs pour ne jamais être capturés par un :id.
app.use('/api/v1/users', favoriteRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/stats', statsRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
