import dotenv from 'dotenv';

dotenv.config();

export const aiConfig = {
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    visionModel: 'gpt-4-vision-preview',
    whisperModel: 'whisper-1',
    maxTokens: 4096,
    temperature: 0.7,
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL | 'gemini-2.5-pro', 
    visionModel: 'gemini-pro-vision',
    maxTokens: 2048,
    temperature: 0.7,
  },
  defaultProvider: process.env.DEFAULT_AI_PROVIDER || 'gemini-2.5-pro',
  maxFileSize: 10 * 1024 * 1024, // 10MB
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  allowedAudioTypes: ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav'],
};

export default aiConfig;
