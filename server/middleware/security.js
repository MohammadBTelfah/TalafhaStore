// middleware/security.js
// Centralized security middleware: rate limiters + NoSQL-injection sanitizer.
const rateLimit = require('express-rate-limit');

const isProd = process.env.NODE_ENV === 'production';

// Common options. In dev we relax the limits so local testing isn't blocked,
// but the protection still exists and is strict in production.
const base = {
  standardHeaders: 'draft-7', // RateLimit-* headers
  legacyHeaders: false,
  message: { message: 'Too many requests, please try again later.' },
};

// Generous global limiter for the whole API (DoS / abuse guard).
const apiLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 300 : 2000,
});

// Strict limiter for authentication endpoints (brute-force / enumeration guard).
const authLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 10 : 100,
  skipSuccessfulRequests: true, // only failed attempts count toward the limit
  message: { message: 'Too many attempts. Please wait 15 minutes and try again.' },
});

// Limiter for endpoints that send email (password reset, contact) to stop
// mail-bombing and spam.
const emailLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: isProd ? 5 : 50,
  message: { message: 'Too many requests. Please try again in an hour.' },
});

// Recursively strip keys that enable MongoDB operator injection ($ / .) from a
// parsed object. Express 5 makes req.query a read-only getter, so we only
// sanitize req.body and req.params (both writable) — which is where this app
// reads all user-controlled query values from.
function scrub(obj) {
  if (!obj || typeof obj !== 'object') return;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete obj[key];
      continue;
    }
    const val = obj[key];
    if (val && typeof val === 'object') scrub(val);
  }
}

function mongoSanitize(req, _res, next) {
  scrub(req.body);
  scrub(req.params);
  next();
}

module.exports = { apiLimiter, authLimiter, emailLimiter, mongoSanitize };
