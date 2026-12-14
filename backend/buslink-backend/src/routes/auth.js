
const express = require('express');
const router = express.Router();

const rateLimit = require('express-rate-limit');

const { loginAdmin } = require('../authController');

// Login rate limiter
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Maximum 5 attempts
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many login attempts. Please try again after 15 minutes.'
    }
});

// Admin login endpoint
router.post('/login', loginLimiter, loginAdmin);

module.exports = router;
