// routes/moduleRoutes.js
const express = require('express');
const router = express.Router();
const moduleController = require('../controllers/moduleController');
const documentController = require('../controllers/documentController');
const auth = require('../middlewares/auth');
const { aiChatLimiter, uploadLimiter } = require('../middlewares/loginLimiter');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = './uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB max
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isPdfMime = file.mimetype === 'application/pdf';
    if (ext === '.pdf' && isPdfMime) {
      return cb(null, true);
    }
    return cb(new Error('Only PDF files up to 25 MB are allowed.'));
  },
});

// Protect all routes
router.use(auth);

// Module CRUD
router.get('/', moduleController.getAllModules);
router.post('/', moduleController.createModule);
router.get('/:id', moduleController.getModule);
router.put('/:id', moduleController.updateModule);
router.delete('/:id', moduleController.deleteModule);

// Document routes
router.post('/:moduleId/documents', uploadLimiter, (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return res.status(status).json({ message: err.message || 'Invalid file upload' });
    }
    next();
  });
}, documentController.uploadDocument);
router.get('/:moduleId/documents/:documentId', documentController.getDocument);
router.delete('/:moduleId/documents/:documentId', documentController.deleteDocument);

// Chat routes
const chatController = require('../controllers/chatController');
router.post('/ai-chat', aiChatLimiter, chatController.proxyAiChat);
router.get('/:moduleId/sessions', chatController.getSessions);
router.post('/:moduleId/sessions', chatController.createSession);
router.get('/:moduleId/sessions/:sessionId/chat', chatController.getChatHistory);
router.post('/:moduleId/sessions/:sessionId/chat', chatController.addMessage);
router.delete('/:moduleId/sessions/:sessionId/messages/:messageId/truncate', chatController.truncateChat);
router.delete('/:moduleId/sessions/:sessionId', chatController.deleteSession);

module.exports = router;
