const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
const helmet = require('helmet');
try {
  require('dotenv').config();
} catch (e) {
  // Ignore in production containers
}

const app = express();
const PORT = process.env.PORT || 8080;

const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:8294';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://127.0.0.1:4721';
const INTERNAL_SERVICE_KEY = process.env.INTERNAL_SERVICE_KEY || '';

if (process.env.NODE_ENV === 'production' && !INTERNAL_SERVICE_KEY) {
  console.error('FATAL: INTERNAL_SERVICE_KEY must be set in production.');
  process.exit(1);
}

// Security headers (disable strict CSP to allow React frontend proxying & fonts)
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));

// Restrict CORS to explicit allowed origins
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim())
  : ['http://localhost:8080', 'http://localhost:4721', 'http://localhost:3000', 'http://127.0.0.1:8080', 'http://127.0.0.1:4721'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'API Gateway' });
});

// Log requests without exposing query strings (which could contain sensitive params)
app.use((req, res, next) => {
  const safePath = req.originalUrl.split('?')[0];
  console.log(`[GATEWAY] ${req.method} ${safePath}`);
  next();
});

// Proxy /ma-api/v1 -> Backend (all AI requests must go through authenticated backend routes)
app.use('/ma-api/v1', createProxyMiddleware({
  target: BACKEND_URL,
  changeOrigin: true,
  pathRewrite: (path) => {
    if (path === '/health' || path === '/api/health') return '/api/health';
    return path.startsWith('/api') ? path : '/api' + path;
  },
  on: {
    proxyReq: (proxyReq, req) => {
      if (INTERNAL_SERVICE_KEY) {
        proxyReq.setHeader('x-internal-token', INTERNAL_SERVICE_KEY);
      }
      const safePath = proxyReq.path.split('?')[0];
      console.log(`[PROXY -> Backend] ${req.method} -> ${BACKEND_URL}${safePath}`);
    },
  },
}));

// Block direct public access to /ma-ai/v1 (enforces JWT auth & ownership checks via Backend)
app.use('/ma-ai/v1', (req, res) => {
  res.status(403).json({
    message: 'Direct access to AI Service is disabled. Use authenticated backend endpoints.',
  });
});

// Proxy everything else (/) -> Frontend
app.use('/', createProxyMiddleware({
  target: FRONTEND_URL,
  changeOrigin: true,
  ws: true, // Proxy websockets for React hot-reloading
}));

app.listen(PORT, () => {
  console.log(`API Gateway is running on http://localhost:${PORT}`);
});
