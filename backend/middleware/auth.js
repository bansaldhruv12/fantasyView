const jwt = require('jsonwebtoken');

function adminAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.isAdmin) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ success: false, error: 'Unauthorized' });
  }
}

module.exports = { adminAuth };
