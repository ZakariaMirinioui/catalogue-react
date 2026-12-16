require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Order = require('../models/Order');

const REVENUE_STATUSES = ['paid', 'shipped'];

async function main() {
  await connectDB();

  // --- Version pipeline d'agrégation (celle de statsController.js) ---
  const aggregateResult = await Order.aggregate([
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
      $project: {
        _id: 0,
        userId: { $toString: '$_id' },
        totalSpent: { $round: ['$totalSpent', 2] },
        ordersCount: 1,
      },
    },
  ]);

  // --- Version JavaScript : find() de tous les documents puis reduce() ---
  const orders = await Order.find({ status: { $in: REVENUE_STATUSES } })
    .select('user total')
    .lean();

  const totalsByUser = orders.reduce((map, order) => {
    const key = String(order.user);
    const current = map.get(key) || { totalSpent: 0, ordersCount: 0 };
    current.totalSpent += order.total;
    current.ordersCount += 1;
    map.set(key, current);
    return map;
  }, new Map());

  const reduceResult = [...totalsByUser.entries()]
    .map(([userId, values]) => ({
      userId,
      totalSpent: Math.round(values.totalSpent * 100) / 100,
      ordersCount: values.ordersCount,
    }))
    .sort((a, b) => b.totalSpent - a.totalSpent || b.ordersCount - a.ordersCount)
    .slice(0, 5);

  const normalize = (rows) =>
    rows.map((row) => ({
      userId: String(row.userId),
      totalSpent: row.totalSpent,
      ordersCount: row.ordersCount,
    }));
  const normalizedAggregate = normalize(aggregateResult);
  const normalizedReduce = normalize(reduceResult);

  console.log(
    JSON.stringify(
      {
        documentsCommandesTransferesParFind: orders.length,
        aggregation: normalizedAggregate,
        findReduce: normalizedReduce,
        resultatsIdentiques:
          JSON.stringify(normalizedAggregate) === JSON.stringify(normalizedReduce),
      },
      null,
      2
    )
  );

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('Erreur :', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
