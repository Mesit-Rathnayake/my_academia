const rateLimit = require('express-rate-limit');

// Rate limiting for login attempts (OWASP A07:2021)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    message: 'Too many login attempts from this IP, please try again after 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for account registration
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: {
    message: 'Too many registration attempts from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for AI chat queries (protects LLM quota)
const aiChatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: {
    message: 'Too many AI chat requests. Please wait a few minutes before trying again.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for PDF uploads
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    message: 'Too many file uploads. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = loginLimiter;
module.exports.loginLimiter = loginLimiter;
module.exports.registerLimiter = registerLimiter;
module.exports.aiChatLimiter = aiChatLimiter;
module.exports.uploadLimiter = uploadLimiter;
