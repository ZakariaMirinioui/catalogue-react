// db.js — connexion unique à MongoDB (Mongoose).
// Appelé par server.js, les scripts (seed, benchmark…) et tests/setup.js.
const mongoose = require('mongoose');

// Connexion unique à MongoDB. En cas d'échec, l'appelant (server.js) arrête le processus.
async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error('MONGO_URI est manquant dans la configuration.');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    autoIndex: process.env.NODE_ENV !== 'production',
    serverSelectionTimeoutMS: 10000,
  });

  return mongoose.connection;
}

module.exports = connectDB;
