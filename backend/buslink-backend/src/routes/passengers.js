const express = require('express');
const supabase = require('../config/supabase');
const authenticateAdmin = require('../middleware/authMiddleware');
const crypto = require('crypto');

const router = express.Router();

// Protect all passenger endpoints
router.use(authenticateAdmin);

// Format rules (mirrors frontend/js/utils/validators.js)
const FULL_NAME_PATTERN = /^\p{L}[\p{L}\s.'’-]*$/u;
const CONTACT_NO_PATTERN = /^\d{11}$/;
const STUDENT_ID_PATTERN = /^PSU-\d{4}-\d{4}$/;

const allowedFields = [
  'full_name',
  'contact_no',
  'passenger_type',
  'student_id',
  'enrollment_status',
  'balance',
  'status'
];

function pickAllowedFields(body) {
  return Object.fromEntries(
    Object.entries(body || {}).filter(([key]) => allowedFields.includes(key))
  );
}

// Generate fixed-width numeric identifiers using a cryptographically secure RNG.
function generateNumericIdentifier(prefix, digits) {
  const number = crypto.randomInt(0, 10 ** digits);
  return `${prefix}${String(number).padStart(digits, '0')}`;
}

function generatePassengerIdentifiers() {
  return {
    card_number: generateNumericIdentifier('BLC-', 10),
    qr_code: generateNumericIdentifier('BLQR-', 8)
  };
}

// Supabase/PostgREST may expose the violated constraint in different error fields.
function isGeneratedIdentifierCollision(error) {
  if (!error || error.code !== '23505') return false;

  const diagnostic = [error.constraint, error.details, error.message]
    .filter(Boolean)
    .join(' ');

  return /uq_passenger_(card|qr)/i.test(diagnostic);
}

function getPagination(query) {
  const limit = query.limit === undefined ? 50 : Number(query.limit);
  const offset = query.offset === undefined ? 0 : Number(query.offset);

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 200 ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    offset > Number.MAX_SAFE_INTEGER - limit
  ) {
    return null;
  }

  return { limit, offset };
}

// Optional list filters: ?type=STUDENT&status=ACTIVE&search=juan
function getListFilters(query) {
  const errors = [];

  const type = query.type === undefined ? null : String(query.type).toUpperCase();
  const status = query.status === undefined ? null : String(query.status).toUpperCase();

  if (type !== null && !['REGULAR', 'STUDENT'].includes(type)) {
    errors.push('type must be REGULAR or STUDENT.');
  }

  if (status !== null && !['ACTIVE', 'INACTIVE', 'BLOCKED'].includes(status)) {
    errors.push('status must be ACTIVE, INACTIVE, or BLOCKED.');
  }

  let search = typeof query.search === 'string' ? query.search.trim() : '';

  if (search.length > 100) {
    errors.push('search must not exceed 100 characters.');
  }

  // Remove characters that have special meaning in PostgREST filters and LIKE patterns.
  search = search.replace(/[,()"\\%_*]/g, ' ').trim();

  return { errors, type, status, search };
}

function validatePassenger(payload, existing = {}) {
  const passenger = { ...existing, ...payload };
  const errors = [];

  // Format rules apply to new or changed values only, so records saved in an
  // older format can still be updated without touching those fields.
  const isNewValue = key => passenger[key] !== existing[key];

  if (typeof passenger.full_name !== 'string' || !passenger.full_name.trim()) {
    errors.push('full_name is required and must be a non-empty string.');
  } else if (passenger.full_name.trim().length > 120) {
    errors.push('full_name must not exceed 120 characters.');
  } else if (isNewValue('full_name') && !FULL_NAME_PATTERN.test(passenger.full_name)) {
    errors.push('full_name may only contain letters, spaces, apostrophes, periods, and hyphens.');
  }

  if (typeof passenger.contact_no !== 'string' || !passenger.contact_no.trim()) {
    errors.push('contact_no is required and must be a non-empty string.');
  } else if (passenger.contact_no.trim().length > 20) {
    errors.push('contact_no must not exceed 20 characters.');
  } else if (isNewValue('contact_no') && !CONTACT_NO_PATTERN.test(passenger.contact_no)) {
    errors.push('contact_no must be exactly 11 digits (numbers only).');
  }

  if (typeof passenger.qr_code !== 'string' || !passenger.qr_code.trim()) {
    errors.push('qr_code is required and must be a non-empty string.');
  } else if (passenger.qr_code.trim().length > 50) {
    errors.push('qr_code must not exceed 50 characters.');
  }

  if (typeof passenger.card_number !== 'string' || !passenger.card_number.trim()) {
    errors.push('card_number is required and must be a non-empty string.');
  } else if (passenger.card_number.trim().length > 30) {
    errors.push('card_number must not exceed 30 characters.');
  }

  if (!['REGULAR', 'STUDENT'].includes(passenger.passenger_type)) {
    errors.push('passenger_type must be REGULAR or STUDENT.');
  }

  if (!['ACTIVE', 'INACTIVE', 'BLOCKED'].includes(passenger.status)) {
    errors.push('status must be ACTIVE, INACTIVE, or BLOCKED.');
  }

  if (
    typeof passenger.balance !== 'number' ||
    !Number.isFinite(passenger.balance) ||
    passenger.balance < 0
  ) {
    errors.push('balance must be a valid number greater than or equal to zero.');
  }

  if (passenger.passenger_type === 'STUDENT') {
    if (
      typeof passenger.student_id !== 'string' ||
      !passenger.student_id.trim()
    ) {
      errors.push('student_id is required for student passengers.');
    } else if (passenger.student_id.trim().length > 20) {
      errors.push('student_id must not exceed 20 characters.');
    } else if (isNewValue('student_id') && !STUDENT_ID_PATTERN.test(passenger.student_id)) {
      errors.push('student_id must follow the format PSU-YYYY-NNNN.');
    }

    if (
      !['ENROLLED', 'NOT_ENROLLED', 'GRADUATED'].includes(
        passenger.enrollment_status
      )
    ) {
      errors.push(
        'enrollment_status must be ENROLLED, NOT_ENROLLED, or GRADUATED for student passengers.'
      );
    }
  } else if (passenger.passenger_type === 'REGULAR') {
    if (
      passenger.student_id !== null &&
      passenger.student_id !== undefined
    ) {
      errors.push('Regular passengers must not have a student_id.');
    }

    if (
      passenger.enrollment_status !== null &&
      passenger.enrollment_status !== undefined
    ) {
      errors.push('Regular passengers must not have an enrollment_status.');
    }
  }

  return errors;
}

function handleDatabaseError(error, res, operation) {
  console.error(`${operation}:`, error.message);

  if (error.code === '23505') {
    const diagnostic = [error.constraint, error.details, error.message]
      .filter(Boolean)
      .join(' ');

    if (/student/i.test(diagnostic)) {
      return res.status(409).json({
        error: 'This student ID is already registered to another passenger.'
      });
    }

    return res.status(409).json({
      error: 'A passenger with one of these unique values already exists.'
    });
  }

  if (error.code === '23514' || error.code === '22P02') {
    return res.status(400).json({
      error: 'The submitted passenger data violates a database rule.'
    });
  }

  if (error.code === '23503') {
    return res.status(409).json({
      error: 'This passenger is referenced by another record and cannot be deleted.'
    });
  }

  return res.status(500).json({
    error: 'A database error occurred. Please try again.'
  });
}

// READ: Dashboard counts (must be declared before '/:id')
router.get('/stats', async (_req, res) => {
  try {
    const countWhere = (column, value) => {
      let query = supabase
        .from('passenger')
        .select('*', { count: 'exact', head: true });

      if (column) query = query.eq(column, value);
      return query;
    };

    const results = await Promise.all([
      countWhere(),
      countWhere('status', 'ACTIVE'),
      countWhere('passenger_type', 'STUDENT'),
      countWhere('passenger_type', 'REGULAR')
    ]);

    const failed = results.find(result => result.error);

    if (failed) {
      return handleDatabaseError(failed.error, res, 'Fetch passenger stats failed');
    }

    const [total, active, student, regular] = results.map(result => result.count ?? 0);

    return res.status(200).json({ total, active, student, regular });
  } catch (error) {
    console.error('Passenger stats error:', error.message);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// READ: List passengers
router.get('/', async (req, res) => {
  try {
    const pagination = getPagination(req.query);

    if (!pagination) {
      return res.status(400).json({
        error: 'Invalid pagination parameters. Limit must be 1-200 and offset must be zero or greater.'
      });
    }

    const { limit, offset } = pagination;

    const filters = getListFilters(req.query);

    if (filters.errors.length > 0) {
      return res.status(400).json({ errors: filters.errors });
    }

    let listQuery = supabase
      .from('passenger')
      .select('*', { count: 'exact' });

    if (filters.type) listQuery = listQuery.eq('passenger_type', filters.type);
    if (filters.status) listQuery = listQuery.eq('status', filters.status);

    if (filters.search) {
      const pattern = `"%${filters.search}%"`;
      listQuery = listQuery.or(
        ['full_name', 'qr_code', 'card_number', 'student_id', 'contact_no']
          .map(column => `${column}.ilike.${pattern}`)
          .join(',')
      );
    }

    const { data, error, count } = await listQuery
      .order('created_at', { ascending: false, nullsFirst: false })
      .order('passenger_id', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      return handleDatabaseError(error, res, 'Fetch passengers failed');
    }

    return res.status(200).json({ data, count, limit, offset });
  } catch (error) {
    console.error('List passengers error:', error.message);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// READ: One passenger by ID
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid passenger ID.' });
    }

    const { data, error } = await supabase
      .from('passenger')
      .select('*')
      .eq('passenger_id', id)
      .maybeSingle();

    if (error) {
      return handleDatabaseError(error, res, 'Fetch passenger failed');
    }

    if (!data) {
      return res.status(404).json({ error: 'Passenger not found.' });
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error('Get passenger error:', error.message);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// CREATE: Add passenger
router.post('/', async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'A valid JSON request body is required.' });
    }

    // Identifier fields are intentionally excluded from client input.
    const payload = pickAllowedFields(req.body);

    // Apply database defaults for validation. PostgreSQL generates passenger_id
    // because it is an IDENTITY column (GENERATED BY DEFAULT).
    const passenger = {
      passenger_type: 'REGULAR',
      student_id: null,
      enrollment_status: null,
      balance: 0,
      status: 'ACTIVE',
      ...payload
    };

    // Validate all user-supplied fields before attempting an insert.
    // Temporary valid identifier placeholders satisfy the existing shared validator;
    // actual generated identifiers replace them immediately before insertion.
    const validationErrors = validatePassenger({
      ...passenger,
      card_number: 'BLC-0000000000',
      qr_code: 'BLQR-00000000'
    });

    if (validationErrors.length > 0) {
      return res.status(400).json({ errors: validationErrors });
    }

    const maxAttempts = 5;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const identifiers = generatePassengerIdentifiers();
      const insertPayload = {
        ...passenger,
        ...identifiers
      };

      const { data, error } = await supabase
        .from('passenger')
        .insert(insertPayload)
        .select()
        .single();

      if (!error) {
        return res.status(201).json(data);
      }

      if (isGeneratedIdentifierCollision(error) && attempt < maxAttempts) {
        continue;
      }

      if (isGeneratedIdentifierCollision(error)) {
        console.error('Create passenger failed: generated identifier collision retry limit reached.');
        return res.status(503).json({
          error: 'Could not generate unique passenger identifiers. Please try again.'
        });
      }

      return handleDatabaseError(error, res, 'Create passenger failed');
    }

    return res.status(503).json({
      error: 'Could not generate unique passenger identifiers. Please try again.'
    });
  } catch (error) {
    console.error('Create passenger error:', error.message);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// UPDATE: Update passenger
router.patch('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid passenger ID.' });
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'A valid JSON request body is required.' });
    }

    const payload = pickAllowedFields(req.body);

    if (Object.keys(payload).length === 0) {
      return res.status(400).json({
        error: 'Provide at least one editable passenger field.'
      });
    }

    const { data: existing, error: fetchError } = await supabase
      .from('passenger')
      .select('*')
      .eq('passenger_id', id)
      .maybeSingle();

    if (fetchError) {
      return handleDatabaseError(fetchError, res, 'Find passenger for update failed');
    }

    if (!existing) {
      return res.status(404).json({ error: 'Passenger not found.' });
    }

    const errors = validatePassenger(payload, existing);

    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    const { data, error } = await supabase
      .from('passenger')
      .update(payload)
      .eq('passenger_id', id)
      .select()
      .maybeSingle();

    if (error) {
      return handleDatabaseError(error, res, 'Update passenger failed');
    }

    if (!data) {
      return res.status(404).json({ error: 'Passenger not found.' });
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error('Update passenger error:', error.message);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// DELETE: Delete passenger
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid passenger ID.' });
    }

    const { data, error } = await supabase
      .from('passenger')
      .delete()
      .eq('passenger_id', id)
      .select('passenger_id')
      .maybeSingle();

    if (error) {
      return handleDatabaseError(error, res, 'Delete passenger failed');
    }

    if (!data) {
      return res.status(404).json({ error: 'Passenger not found.' });
    }

    return res.status(200).json({
      message: 'Passenger deleted.',
      passenger_id: data.passenger_id
    });
  } catch (error) {
    console.error('Delete passenger error:', error.message);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;