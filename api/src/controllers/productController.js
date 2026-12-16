// Contrôleur des produits (CRUD, filtrage, tri, pagination).
// Routes : GET /api/v1/products, GET /api/v1/products/categories,
// GET /api/v1/products/:id, POST/PUT/DELETE /api/v1/products (admin uniquement).

const Product = require('../models/Product');
const httpError = require('../utils/httpError');

// Tri autorisés : price, -price, rating, -rating, createdAt, -title, title
const VALID_SORTS = ['price', '-price', 'rating', '-rating', 'createdAt', '-createdAt', 'title', '-title'];

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsePrice(value, name) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    throw httpError(400, `Le paramètre ${name} doit être un nombre positif.`);
  }
  return number;
}

// GET /api/v1/products
exports.list = async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const filter = {};

  if (req.query.category) {
    filter.category = String(req.query.category);
  }

  // Recherche par motif (n'importe où dans le titre), caractères échappés.
  // L'utilisateur peut entrer "phone" pour trouver "iPhone", "Telephone", etc.
  // On utilise des caractères échappés pour éviter les interprétations Regex inattendues.
  if (req.query.q) {
    filter.title = { $regex: '.*' + escapeRegex(req.query.q) + '.*', $options: 'i' };
  }

  if (req.query.minPrice !== undefined) {
    filter.price = { ...(filter.price || {}), $gte: parsePrice(req.query.minPrice, 'minPrice') };
  }
  if (req.query.maxPrice !== undefined) {
    filter.price = { ...(filter.price || {}), $lte: parsePrice(req.query.maxPrice, 'maxPrice') };
  }
  if (filter.price && filter.price.$gte !== undefined && filter.price.$lte !== undefined && filter.price.$gte > filter.price.$lte) {
    throw httpError(400, 'minPrice doit être inférieur ou égal à maxPrice.');
  }

  if (req.query.inStock !== undefined) {
    if (req.query.inStock !== 'true' && req.query.inStock !== 'false') {
      throw httpError(400, 'inStock doit valoir true ou false.');
    }
    if (req.query.inStock === 'true') {
      filter.stock = { $gt: 0 };
    }
  }

  const sort = (req.query.sort && VALID_SORTS.includes(req.query.sort)) ? req.query.sort : '-createdAt';

  const [data, total] = await Promise.all([
    Product.find(filter)
      .select('title description category price stock rating ratingCount thumbnail')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return res.json({
    data,
    page,
    total,
    pages: Math.ceil(total / limit),
  });
};

// GET /api/v1/products/categories
exports.categories = async (req, res) => {
  const data = await Product.distinct('category');
  return res.json({ data: data.sort() });
};

// GET /api/v1/products/:id
exports.getById = async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  if (!product) {
    throw httpError(404, 'Produit introuvable.');
  }
  return res.json({ data: product });
};

// POST /api/v1/products (admin)
exports.create = async (req, res) => {
  const product = await Product.create(req.body);
  return res.status(201).json({ data: product });
};

// PUT /api/v1/products/:id (admin)
exports.update = async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!product) {
    throw httpError(404, 'Produit introuvable.');
  }
  return res.json({ data: product });
};

// DELETE /api/v1/products/:id (admin)
exports.remove = async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    throw httpError(404, 'Produit introuvable.');
  }
  return res.status(204).end();
};
