const mongoose = require('mongoose');
const connectDB = require('../src/config/db');

beforeAll(async () => {
  await connectDB(process.env.MONGO_URI_TEST);
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.close();
});
