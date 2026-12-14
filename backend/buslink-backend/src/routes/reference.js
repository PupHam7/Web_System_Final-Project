
const express = require('express');
const supabase = require('../config/supabase');
const authenticateAdmin = require('../middleware/authMiddleware');

const router = express.Router();

// Protect all reference and transaction endpoints
router.use(authenticateAdmin);

const resources = {
  buses: 'bus',
  routes: 'route',
  conductors: 'conductor',
  'payment-methods': 'payment_method'
};

// Pagination helper
function getPagination(query) {
  const limit = query.limit === undefined ? 50 : Number(query.limit);
  const offset = query.offset === undefined ? 0 : Number(query.offset);

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 200 ||
    !Number.isSafeInteger(offset) ||
    offset < 0
  ) {
    return null;
  }

  return { limit, offset };
}

// READ: Reference tables
for (const [path, table] of Object.entries(resources)) {
  router.get(`/${path}`, async (req, res) => {
    try {
      const pagination = getPagination(req.query);

      if (!pagination) {
        return res.status(400).json({
          success: false,
          message: 'Invalid pagination parameters.'
        });
      }

      const { limit, offset } = pagination;

      const { data, error } = await supabase
        .from(table)
        .select('*')
        .range(offset, offset + limit - 1);

      if (error) {
        console.error(`Error fetching ${table}:`, error.message);

        return res.status(500).json({
          success: false,
          message: 'Unable to retrieve records.'
        });
      }

      return res.status(200).json(data);

    } catch (error) {
      console.error(`Reference route error (${table}):`, error.message);

      return res.status(500).json({
        success: false,
        message: 'Internal server error.'
      });
    }
  });
}

// READ: Transactions
router.get('/transactions', async (req, res) => {
  try {
    const pagination = getPagination(req.query);

    if (!pagination) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination parameters.'
      });
    }

    const { limit, offset } = pagination;

    const { data, error } = await supabase
      .from('transaction')
      .select('*')
      .order('transaction_id', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Error fetching transactions:', error.message);

      return res.status(500).json({
        success: false,
        message: 'Unable to retrieve transactions.'
      });
    }

    return res.status(200).json(data);

  } catch (error) {
    console.error('Transaction route error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
});

module.exports = router;
