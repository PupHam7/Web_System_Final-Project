
const supabase = require('./config/supabase');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const loginAdmin = async (req, res) => {
  try {
    // Validate request body
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'Invalid request body.'
      });
    }

    const { username, password } = req.body;

    // Validate input
    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required.'
      });
    }

    // Check JWT configuration
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured.');
    }

    // Find administrator
    const { data: admin, error } = await supabase
      .from('admin')
      .select('admin_id, full_name, username, password_hash, status')
      .eq('username', username.trim())
      .maybeSingle();

    if (error) {
      console.error('Admin lookup failed:', error.message);

      return res.status(500).json({
        success: false,
        message: 'Unable to process login.'
      });
    }

    // Reject unknown or inactive accounts
    if (
      !admin ||
      String(admin.status).trim().toUpperCase() !== 'ACTIVE'
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.'
      });
    }

    // Validate password hash
    if (
      typeof admin.password_hash !== 'string' ||
      !admin.password_hash
    ) {
      console.error('Administrator password hash is missing.');

      return res.status(500).json({
        success: false,
        message: 'Unable to process login.'
      });
    }

    // Verify password
    const passwordMatches = await bcrypt.compare(
      password,
      admin.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.'
      });
    }

    // Generate JWT
    const token = jwt.sign(
      {
        adminId: admin.admin_id,
        username: admin.username,
        role: 'admin'
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || '8h',
        algorithm: 'HS256'
      }
    );

    // Return safe administrator information
    return res.status(200).json({
      success: true,
      message: 'Admin login successful.',
      token,
      admin: {
        admin_id: admin.admin_id,
        full_name: admin.full_name,
        username: admin.username,
        status: admin.status
      }
    });

  } catch (error) {
    console.error('Admin login error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'An internal server error occurred.'
    });
  }
};

module.exports = {
  loginAdmin
};
