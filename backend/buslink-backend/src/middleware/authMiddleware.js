
const jwt = require('jsonwebtoken');
const supabase = require('../config/supabase');

const authenticateAdmin = async (req, res, next) => {
  try {
    // Check JWT configuration
    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not configured.');
      return res.status(500).json({
        success: false,
        message: 'Authentication service is unavailable.'
      });
    }

    // Get Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token is required.'
      });
    }

    // Extract Bearer token
    const match = authHeader.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authorization format.'
      });
    }

    const token = match[1];

    // Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ['HS256'] }
    );

    // Validate token claims
    if (
      !decoded ||
      typeof decoded !== 'object' ||
      decoded.role !== 'admin' ||
      !Number.isInteger(decoded.adminId) ||
      decoded.adminId < 1 ||
      typeof decoded.exp !== 'number'
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token.'
      });
    }

    // Confirm administrator still exists and is active
    const { data: admin, error } = await supabase
      .from('admin')
      .select('admin_id, full_name, username, status')
      .eq('admin_id', decoded.adminId)
      .maybeSingle();

    if (error) {
      console.error('Admin verification failed:', error.message);

      return res.status(500).json({
        success: false,
        message: 'Unable to verify administrator.'
      });
    }

    if (
      !admin ||
      String(admin.status).trim().toUpperCase() !== 'ACTIVE'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Administrator account is inactive or unavailable.'
      });
    }

    // Attach administrator to request
    req.admin = {
      admin_id: admin.admin_id,
      full_name: admin.full_name,
      username: admin.username
    };

    next();

  } catch (error) {

    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError' ||
      error.name === 'NotBeforeError'
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication token.'
      });
    }

    console.error('Authentication middleware error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

module.exports = authenticateAdmin;
