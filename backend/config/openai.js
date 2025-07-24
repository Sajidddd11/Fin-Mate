const dotenv = require('dotenv');
const { OpenAI } = require('openai');

dotenv.config();

// Initialize OpenAI with API key from environment variables
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Export the OpenAI instance
module.exports = { openai }; 