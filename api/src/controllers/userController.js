const User = require('../models/User');

// GET /api/v1/users (admin)
exports.list = async (req, res) => {
  const data = await User.find()
    .select('name email role createdAt')
    .sort({ createdAt: -1 })
    .lean();

  return res.json({ data });
};
