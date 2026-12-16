// Liste de tous les utilisateurs (admin uniquement).
const User = require('../models/User');

exports.list = async (req, res) => {
  const data = await User.find()
    .select('name email role createdAt')
    .sort({ createdAt: -1 })
    .lean();

  return res.json({ data });
};
