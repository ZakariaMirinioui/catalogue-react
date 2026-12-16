const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');
const Review = require('../src/models/Review');

beforeAll(async () => {
  await connectDB(process.env.MONGO_URI_TEST);
  // S'assure que les index (dont l'index unique des avis) existent avant les tests.
  await Promise.all([User.init(), Product.init(), Order.init(), Review.init()]);
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.close();
});
