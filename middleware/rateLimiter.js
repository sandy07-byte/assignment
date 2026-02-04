const rateLimit = require('express-rate-limit');

// Rate limiter for note creation
// Limit: 5 requests per minute per IP
const createNoteLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5, // 5 requests per windowMs
    message: {
        error: 'Too many note creation requests. Please try again later.',
        retryAfter: '1 minute'
    },
    standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
    legacyHeaders: false, // Disable `X-RateLimit-*` headers
    handler: (req, res) => {
        res.status(429).json({
            error: 'Too many note creation requests. Please try again later.',
            retryAfter: '1 minute'
        });
    }
});

module.exports = { createNoteLimiter };
