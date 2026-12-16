// server.js — point d'entrée du serveur : connexion à MongoDB, puis écoute HTTP.
// Appelé par `npm start` (ou nodemon en développement). Séparé de app.js pour les tests.
require('dotenv').config();

const app = require('./app');
const connectDB = require('./src/config/db');

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  try {
    // Le serveur n'écoute qu'après la connexion réussie à MongoDB.
    await connectDB();
    app.listen(PORT, () => {
      console.log(`API démarrée sur http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Impossible de démarrer l’API :', error.message);
    process.exit(1);
  }
}

start();
