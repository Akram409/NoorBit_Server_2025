import { openaiService } from '../services/openaiService.js';
import { geminiService } from '../services/geminiService.js';
import aiConfig from '../config/ai-config.js';
import { cleanupFile } from '../middleware/upload.js';

// Store conversation history (in production, use a database)
const conversationHistories = new Map();

export const chatController = {
  // Main chat endpoint
  async sendMessage(req, res) {
    let imagePath = null;
    let audioPath = null;

    try {
      const { message, provider, conversationId } = req.body;
      const files = req.files;

      // Validate input
      if (!message && (!files || files.length === 0)) {
        return res.status(400).json({
          success: false,
          error: 'Please provide a message, image, or voice input'
        });
      }

      // Get or create conversation history
      const convId = conversationId || Date.now().toString();
      if (!conversationHistories.has(convId)) {
        conversationHistories.set(convId, []);
      }
      const history = conversationHistories.get(convId);

      // Determine AI provider
      const aiProvider = provider || aiConfig.defaultProvider;
      const service = aiProvider === 'gemini' ? geminiService : openaiService;

      let aiResponse;
      let finalMessage = message;

      // Handle file uploads
      if (files && files.length > 0) {
        for (const file of files) {
          if (file.mimetype.startsWith('image/')) {
            imagePath = file.path;
          } else if (file.mimetype.startsWith('audio/')) {
            audioPath = file.path;
          }
        }
      }

      // Process voice first if present
      if (audioPath) {
        console.log('Transcribing audio...');
        
        if (aiProvider === 'gemini') {
          return res.status(400).json({
            success: false,
            error: 'Gemini does not support audio transcription. Please use OpenAI provider for voice messages.'
          });
        }

        const transcription = await service.transcribeAudio(audioPath);
        
        if (transcription.success) {
          finalMessage = transcription.text;
          console.log('Transcription:', finalMessage);
        }

        // Clean up audio file
        cleanupFile(audioPath);
      }

      // Process message with or without image
      if (imagePath) {
        console.log('Processing image with message...');
        aiResponse = await service.sendImageMessage(finalMessage, imagePath, history);
        
        // Clean up image file
        cleanupFile(imagePath);
      } else {
        console.log('Processing text message...');
        aiResponse = await service.sendTextMessage(finalMessage, history);
      }

      // Update conversation history
      history.push(
        { role: 'user', content: finalMessage },
        { role: 'assistant', content: aiResponse.message }
      );

      // Limit history to last 10 messages (20 total including responses)
      if (history.length > 20) {
        history.splice(0, history.length - 20);
      }

      return res.json({
        success: true,
        message: aiResponse.message,
        conversationId: convId,
        provider: aiProvider,
        transcription: audioPath ? finalMessage : null,
        usage: aiResponse.usage || null
      });

    } catch (error) {
      console.error('Chat Controller Error:', error);

      // Clean up files on error
      if (imagePath) cleanupFile(imagePath);
      if (audioPath) cleanupFile(audioPath);

      return res.status(500).json({
        success: false,
        error: error.message || 'An error occurred while processing your request'
      });
    }
  }, // <-- Added comma here

  // Get conversation history
  async getHistory(req, res) {
    try {
      const { conversationId } = req.params;

      if (!conversationId || !conversationHistories.has(conversationId)) {
        return res.status(404).json({
          success: false,
          error: 'Conversation not found'
        });
      }

      const history = conversationHistories.get(conversationId);

      return res.json({
        success: true,
        history: history,
        conversationId: conversationId
      });
    } catch (error) {
      console.error('Get History Error:', error);
      return res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }, // <-- Added comma here

  // Clear conversation history
  async clearHistory(req, res) {
    try {
      const { conversationId } = req.params;

      if (conversationId) {
        conversationHistories.delete(conversationId);
        return res.json({
          success: true,
          message: 'Conversation cleared'
        });
      } else {
        conversationHistories.clear();
        return res.json({
          success: true,
          message: 'All conversations cleared'
        });
      }
    } catch (error) {
      console.error('Clear History Error:', error);
      return res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }, // <-- Added comma here

  // Test endpoint
  async testConnection(req, res) {
    try {
      const { provider } = req.query;
      const aiProvider = provider || aiConfig.defaultProvider;
      const service = aiProvider === 'gemini' ? geminiService : openaiService;

      const response = await service.sendTextMessage('Hello, this is a test message. Please respond with "Connection successful!"');

      return res.json({
        success: true,
        message: 'AI connection test successful',
        provider: aiProvider,
        response: response.message
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        error: error.message
      });
    }
  } // <-- No comma on last method
};
