const Order = require('../models/Order');
const httpError = require('../utils/httpError');

const REVENUE_STATUSES = ['paid', 'shipped'];

// GET /api/v1/stats/top-customers — 5 meilleurs clients, sans jamais exposer le mot de passe.
exports.topCustomers = async (req, res) => {
  const data = await Order.aggregate([
    { $match: { status: { $in: REVENUE_STATUSES } } },
    {
      $group: {
        _id: '$user',
        totalSpent: { $sum: '$total' },
        ordersCount: { $sum: 1 },
      },
    },
    { $sort: { totalSpent: -1, ordersCount: -1 } },
    { $limit: 5 },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: '$user' },
    {
      $project: {
        _id: 0,
        userId: '$_id',
        name: '$user.name',
        email: '$user.email',
        totalSpent: { $round: ['$totalSpent', 2] },
        ordersCount: 1,
      },
    },
  ]);

  return res.json({ data });
};

// GET /api/v1/stats/sales-by-category
exports.salesByCategory = async (req, res) => {
  const data = await Order.aggregate([
    { $match: { status: { $in: REVENUE_STATUSES } } },
    { $unwind: '$items' },
    {
      $lookup: {
        from: 'products',
        localField: 'items.product',
        foreignField: '_id',
        as: 'product',
      },
    },
    { $unwind: '$product' },
    {
      $group: {
        _id: '$product.category',
        revenue: {
          $sum: { $multiply: ['$items.unitPrice', '$items.quantity'] },
        },
        itemsSold: { $sum: '$items.quantity' },
        ordersCount: { $sum: 1 },
      },
    },
    { $sort: { revenue: -1 } },
    {
      $project: {
        _id: 0,
        category: '$_id',
        revenue: { $round: ['$revenue', 2] },
        itemsSold: 1,
        ordersCount: 1,
      },
    },
  ]);

  return res.json({ data });
};

// GET /api/v1/stats/monthly-revenue?year=2025
exports.monthlyRevenue = async (req, res) => {
  const match = { status: { $in: REVENUE_STATUSES } };

  if (req.query.year !== undefined) {
    const year = Number(req.query.year);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      throw httpError(400, 'Le paramètre year doit être une année valide.');
    }
    match.createdAt = {
      $gte: new Date(Date.UTC(year, 0, 1)),
      $lt: new Date(Date.UTC(year + 1, 0, 1)),
    };
  }

  const data = await Order.aggregate([
    { $match: match },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        revenue: { $sum: '$total' },
        ordersCount: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        month: '$_id',
        revenue: { $round: ['$revenue', 2] },
        ordersCount: 1,
      },
    },
  ]);

  return res.json({ data });
};
