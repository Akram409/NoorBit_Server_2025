import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";
import aiConfig from "../config/ai-config.js";

// Validate API key on initialization
if (
  !aiConfig.gemini.apiKey ||
  aiConfig.gemini.apiKey === process.env.GEMINI_API_KEY
) {
  console.warn("⚠️  WARNING: Gemini API key is not configured properly!");
  console.warn("Please add your Gemini API key to the .env file");
}

const genAI = new GoogleGenerativeAI(aiConfig.gemini.apiKey);

// System prompt for Gemini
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

export const geminiService = {
  // Text-only chat
  async sendTextMessage(message, conversationHistory = []) {
    try {
      // Use gemini-pro for text-only
      const model = genAI.getGenerativeModel({
        model: process.env.GEMINI_MODEL,
        generationConfig: {
          maxOutputTokens: aiConfig.gemini.maxTokens,
          temperature: aiConfig.gemini.temperature,
        },
      });

      // Prepend system prompt to first message
      const historyWithSystem =
        conversationHistory.length === 0
          ? [
              { role: "user", content: SYSTEM_PROMPT },
              {
                role: "model",
                content:
                  "Understood. I am now acting as an expert Space Engineer with vast knowledge in aerospace and space exploration. How can I assist you today?",
              },
            ]
          : conversationHistory;

      // Build conversation history
      const chat = model.startChat({
        history: historyWithSystem.map((msg) => ({
          role: msg.role === "user" ? "user" : "model",
          parts: [{ text: msg.content }],
        })),
      });

      const result = await chat.sendMessage(message);
      const response = await result.response;

      return {
        success: true,
        message: response.text(),
      };
    } catch (error) {
      console.error("Gemini Text Error:", error);

      // Provide more helpful error messages
      if (error.status === 503) {
        throw new Error(
          "Gemini service is temporarily overloaded. Please try again in a moment."
        );
      } else if (error.status === 429) {
        throw new Error(
          "Rate limit exceeded. Please wait a moment before trying again."
        );
      } else if (error.status === 400) {
        throw new Error(
          "Invalid request to Gemini API. Please check your message."
        );
      } else if (error.message.includes("API_KEY_INVALID")) {
        throw new Error(
          "Invalid Gemini API key. Please check your .env configuration."
        );
      }

      throw new Error(`Gemini Error: ${error.message}`);
    }
  },

  // Image + Text chat
  async sendImageMessage(message, imagePath, conversationHistory = []) {
    try {
      // Use gemini-pro-vision for image analysis
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-pro",
        generationConfig: {
          maxOutputTokens: aiConfig.gemini.maxTokens,
          temperature: aiConfig.gemini.temperature,
        },
      });

      // Read image and convert to base64
      const imageBuffer = fs.readFileSync(imagePath);
      const base64Image = imageBuffer.toString("base64");
      const mimeType = this.getMimeType(imagePath);

      const imagePart = {
        inlineData: {
          data: base64Image,
          mimeType: mimeType,
        },
      };

      const prompt = `${SYSTEM_PROMPT}\n\n${
        message ||
        "What do you see in this image? Analyze it from a space engineering perspective."
      }`;

      const result = await model.generateContent([prompt, imagePart]);
      const response = await result.response;

      return {
        success: true,
        message: response.text(),
      };
    } catch (error) {
      console.error("Gemini Vision Error:", error);

      if (error.status === 503) {
        throw new Error(
          "Gemini vision service is temporarily overloaded. Please try again in a moment."
        );
      } else if (error.status === 400) {
        throw new Error(
          "Invalid image format or request. Please try a different image."
        );
      }

      throw new Error(`Gemini Vision Error: ${error.message}`);
    }
  },

  // Note: Gemini doesn't have built-in speech-to-text
  async transcribeAudio(audioPath) {
    throw new Error(
      "Gemini does not support audio transcription. Please switch to OpenAI provider for voice messages."
    );
  },

  // Helper function to get MIME type
  getMimeType(filePath) {
    const ext = filePath.split(".").pop().toLowerCase();
    const mimeTypes = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      gif: "image/gif",
      webp: "image/webp",
    };
    return mimeTypes[ext] || "image/jpeg";
  },
};
