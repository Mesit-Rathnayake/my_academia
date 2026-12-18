const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const auth = require('../middlewares/auth');
const { loginLimiter, registerLimiter } = require('../middlewares/loginLimiter');
const { validateRegistration, validateLogin } = require('../middlewares/validation');

// User registration with rate limiting and input validation
router.post('/register', registerLimiter, validateRegistration, authController.register);

// Login with rate limiting and input validation
router.post('/login', loginLimiter, validateLogin, authController.login);

// Protected route with JWT authentication
router.get('/me', auth, authController.getCurrentUser);

module.exports = router;
