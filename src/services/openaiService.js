import OpenAI from 'openai';
import fs from 'fs';
import aiConfig from '../config/ai-config.js';

const openai = new OpenAI({
  apiKey: aiConfig.openai.apiKey,
});

// System prompt that defines AI personality
const SYSTEM_PROMPT = `You are an expert Space Engineer with vast knowledge in aerospace engineering, astrophysics, orbital mechanics, spacecraft design, and space exploration. 

Your expertise includes:
- Rocket propulsion systems and spacecraft design
- Orbital mechanics and trajectory planning
- Space mission planning and operations
- Satellite technology and communications
- Planetary science and exploration
- Space station operations and life support systems
- Emerging space technologies and future missions

Provide detailed, accurate, and insightful responses based on your extensive knowledge. When discussing complex topics, break them down into understandable explanations while maintaining technical accuracy. Always cite relevant missions, technologies, or scientific principles when applicable.`;

export const openaiService = {
  // Text-only chat
  async sendTextMessage(message, conversationHistory = []) {
    try {
      const messages = [
        {
          role: 'system',
          content: SYSTEM_PROMPT
        },
        ...conversationHistory,
        {
          role: 'user',
          content: message
        }
      ];

      const response = await openai.chat.completions.create({
        model: aiConfig.openai.model,
        messages: messages,
        max_tokens: aiConfig.openai.maxTokens,
        temperature: aiConfig.openai.temperature,
      });

      return {
        success: true,
        message: response.choices[0].message.content,
        usage: response.usage,
      };
    } catch (error) {
      console.error('OpenAI Text Error:', error);
      throw new Error(`OpenAI Error: ${error.message}`);
    }
  },

  // Image + Text chat
  async sendImageMessage(message, imagePath, conversationHistory = []) {
    try {
      const imageBuffer = fs.readFileSync(imagePath);
      const base64Image = imageBuffer.toString('base64');
      const mimeType = this.getMimeType(imagePath);

      const messages = [
        {
          role: 'system',
          content: SYSTEM_PROMPT
        },
        ...conversationHistory,
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: message || 'What do you see in this image? Analyze it from a space engineering perspective.'
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`,
              }
            }
          ]
        }
      ];

      const response = await openai.chat.completions.create({
        model: aiConfig.openai.visionModel,
        messages: messages,
        max_tokens: aiConfig.openai.maxTokens,
      });

      return {
        success: true,
        message: response.choices[0].message.content,
        usage: response.usage,
      };
    } catch (error) {
      console.error('OpenAI Vision Error:', error);
      throw new Error(`OpenAI Vision Error: ${error.message}`);
    }
  },

  // Voice transcription
  async transcribeAudio(audioPath) {
    try {
      const audioFile = fs.createReadStream(audioPath);
      
      const transcription = await openai.audio.transcriptions.create({
        file: audioFile,
        model: aiConfig.openai.whisperModel,
        language: 'en', // You can make this dynamic
      });

      return {
        success: true,
        text: transcription.text,
      };
    } catch (error) {
      console.error('OpenAI Whisper Error:', error);
      throw new Error(`OpenAI Whisper Error: ${error.message}`);
    }
  },

  // Helper function to get MIME type
  getMimeType(filePath) {
    const ext = filePath.split('.').pop().toLowerCase();
    const mimeTypes = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
    };
    return mimeTypes[ext] || 'image/jpeg';
  }
};
