require('dotenv').config();

// Les tests utilisent toujours la base de test dédiée, jamais la base de développement.
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.MONGO_URI_TEST;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'secret-de-test-uniquement';
process.env.JWT_EXPIRES = process.env.JWT_EXPIRES || '1h';
process.env.BCRYPT_ROUNDS = process.env.BCRYPT_ROUNDS || '4';
process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
