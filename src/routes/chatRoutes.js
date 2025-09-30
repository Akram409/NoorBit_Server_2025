import express from 'express';
import { chatController } from '../controllers/chatController.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// Main chat endpoint - handles text, image, and voice
router.post('/message', upload.any(), chatController.sendMessage);

// Get conversation history
router.get('/history/:conversationId', chatController.getHistory);

// Clear specific conversation history
router.delete('/history/:conversationId', chatController.clearHistory);

// Clear all conversation histories
router.delete('/history', chatController.clearHistory);

// Test AI connection
router.get('/test', chatController.testConnection);

export default router;