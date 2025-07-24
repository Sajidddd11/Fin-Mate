const axios = require('axios');
const dotenv = require('dotenv');
// Remove currency-converter-lt since we're using the fallback API exclusively

dotenv.config();

/**
 * Service for processing bank SMS messages using OpenAI
 */
class OpenAISmsService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    this.model = process.env.OPENAI_MODEL || 'gpt-4-turbo';
    // Default fallback rate in case API fails
    this.usdToBdtRate = 121;
    
    if (!this.apiKey) {
      console.error('Missing OpenAI API key. Please check your .env file.');
    }
    
    // Update rates when service starts
    this.updateCurrencyRates();
  }

  /**
   * Update currency conversion rates
   */
  async updateCurrencyRates() {
    try {
      console.log('Updating currency conversion rates...');
      
      // Get latest rates from the API
      const rate = await this.getUsdToBdtRate();
      
      if (isNaN(rate) || rate <= 0) {
        throw new Error('Invalid conversion rate received');
      }
      
      this.usdToBdtRate = rate;
      console.log(`Current USD to BDT rate: ${this.usdToBdtRate}`);
    } catch (error) {
      console.error('Error updating currency rates:', error.message);
      console.log('Using fallback USD to BDT rate:', this.usdToBdtRate);
    }
  }

  /**
   * Get the current USD to BDT conversion rate
   * @returns {Promise<number>} - Current conversion rate
   */
  async getUsdToBdtRate() {
    try {
      console.log('Fetching USD to BDT rate from API...');
      const response = await axios.get('https://open.er-api.com/v6/latest/USD');
      
      if (response.data && response.data.rates && response.data.rates.BDT) {
        const rate = response.data.rates.BDT;
        console.log('API USD to BDT rate:', rate);
        return rate;
      }
      
      throw new Error('Could not find BDT rate in API response');
    } catch (error) {
      console.error('Error fetching USD to BDT rate:', error.message);
      // Return fallback rate if API fails
      console.log('Using fallback USD to BDT rate:', this.usdToBdtRate);
      return this.usdToBdtRate;
    }
  }

  /**
   * Convert currency using real-time rates
   * @param {number} amount - Amount to convert
   * @param {string} fromCurrency - Source currency code
   * @param {string} toCurrency - Target currency code (default: BDT)
   * @returns {Promise<number>} - Converted amount
   */
  async convertCurrency(amount, fromCurrency, toCurrency = 'BDT') {
    if (isNaN(amount) || amount <= 0) {
      console.error('Invalid amount for conversion:', amount);
      return 0;
    }
    
    try {
      console.log(`Converting ${amount} ${fromCurrency} to ${toCurrency}...`);
      
      // If it's already the target currency, return the amount
      if (fromCurrency === toCurrency) {
        return amount;
      }
      
      // Get the latest rates for the source currency
      const response = await axios.get(`https://open.er-api.com/v6/latest/${fromCurrency}`);
      
      if (response.data && response.data.rates && response.data.rates[toCurrency]) {
        const rate = response.data.rates[toCurrency];
        const converted = amount * rate;
        console.log(`API ${fromCurrency} to ${toCurrency} conversion: ${amount} * ${rate} = ${converted}`);
        return converted;
      }
      
      throw new Error(`Could not find ${toCurrency} rate in API response`);
    } catch (error) {
      console.error(`Error converting ${fromCurrency} to ${toCurrency}:`, error.message);
      
      // Fallback to manual calculation if it's USD to BDT
      if (fromCurrency === 'USD' && toCurrency === 'BDT') {
        const fallbackResult = amount * this.usdToBdtRate;
        console.log('Using fallback conversion:', fallbackResult);
        return fallbackResult;
      }
      
      // Otherwise return the original amount
      console.warn('Could not convert currency, returning original amount');
      return amount;
    }
  }

  /**
   * Process a bank SMS message using OpenAI
   * @param {string} sms - SMS content
   * @param {string} bankName - Name of the bank
   * @param {Date} date - Current date (optional)
   * @returns {Promise<Object>} - Extracted transaction data
   */
  async processSms(sms, bankName, date = new Date()) {
    try {
      if (!this.apiKey) {
        throw new Error('OpenAI API key is not configured');
      }

      const formattedDate = date.toISOString().split('T')[0]; // YYYY-MM-DD format
      
      // Get the latest USD to BDT rate
      const usdToBdtRate = await this.getUsdToBdtRate();
      console.log(`Using USD to BDT rate for prompt: ${usdToBdtRate}`);
      
      const prompt = this.buildPrompt(sms, bankName, formattedDate, usdToBdtRate);
      
      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: this.model,
          messages: [
            {
              role: 'system',
              content: 'You are a specialized financial assistant that extracts transaction information from bank SMS messages. You will return ONLY a JSON object with the extracted information.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.3, // Lower temperature for more deterministic outputs
          response_format: { type: 'json_object' }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`
          }
        }
      );
      
      const result = response.data.choices[0].message.content;
      
      // Parse the JSON response
      try {
        const parsedResult = JSON.parse(result);
        console.log('OpenAI extracted data:', parsedResult);
        
        // If we have a foreign currency, ensure the conversion is accurate using our API
        if (parsedResult.original_currency && 
            parsedResult.original_currency !== 'BDT' && 
            parsedResult.amount) {
          
          console.log(`Need to convert ${parsedResult.amount} ${parsedResult.original_currency} to BDT`);
          
          // Convert using our API-based currency converter
          const convertedAmount = await this.convertCurrency(
            parsedResult.amount, 
            parsedResult.original_currency
          );
          
          // Update the result with the real-time conversion
          parsedResult.amount_in_bdt = Number(convertedAmount.toFixed(2));
          
          // Add conversion rate used
          parsedResult.conversion_rate = Number((convertedAmount / parsedResult.amount).toFixed(4));
          
          console.log(`Converted amount: ${parsedResult.amount_in_bdt} BDT (rate: ${parsedResult.conversion_rate})`);
        } else if (!parsedResult.original_currency || parsedResult.original_currency === 'BDT') {
          // If it's already BDT, make sure amount_in_bdt is set
          parsedResult.original_currency = 'BDT';
          parsedResult.amount_in_bdt = parsedResult.amount;
          console.log('Transaction already in BDT, no conversion needed');
        }
        
        return {
          success: true,
          data: parsedResult
        };
      } catch (parseError) {
        console.error('Error parsing OpenAI response:', parseError);
        console.error('Raw response:', result);
        throw new Error('Failed to parse OpenAI response');
      }
    } catch (error) {
      console.error('OpenAI SMS processing error:', error);
      return {
        success: false,
        message: error.message || 'Failed to process SMS with OpenAI',
        error
      };
    }
  }

  /**
   * Build the prompt for OpenAI
   * @param {string} sms - SMS content
   * @param {string} bankName - Name of the bank
   * @param {string} date - Current date in YYYY-MM-DD format
   * @param {number} usdToBdtRate - Current USD to BDT conversion rate
   * @returns {string} - Formatted prompt
   */
  buildPrompt(sms, bankName, date, usdToBdtRate) {
    return `
Extract transaction information from the following bank SMS message.
Bank: ${bankName}
Today's Date: ${date}
Current USD to BDT conversion rate: 1 USD = ${usdToBdtRate} BDT

SMS: "${sms}"

Extract the following information and return it as a JSON object with ONLY these fields:
- transaction_type: MUST be either "income" or "expense" only
- amount: the transaction amount as a number (remove any currency symbols and commas)
- original_currency: the currency of the transaction (e.g., "USD", "BDT", etc.)
- amount_in_bdt: if the amount is in USD or any other foreign currency, convert it to BDT using the provided conversion rate. If already in BDT, use the same value as amount.
- description: a brief description of the transaction (keep it short and simple)
- category: MUST be one of these categories ONLY. if you are not sure about the category, keep it "other_expense" or "other_income" but never go outside the list:
  * For income: "salary", "freelance", "investment", "gift", "other_income"
  * For expenses: "food", "shopping", "housing", "transportation", "utilities", "entertainment", "healthcare", "education", "personal", "other_expense"
- date: IMPORTANT - Extract the transaction date from the SMS if available. If the SMS mentions a specific date for the transaction, use that date. Otherwise, use today's date provided above. Format must be YYYY-MM-DD.

Currency conversion rules:
1. If the SMS mentions USD or $ amounts, convert to BDT by multiplying by ${usdToBdtRate}
2. If the SMS mentions other foreign currencies, note this in the original_currency field
3. For BDT amounts (often shown as Tk or Taka), set original_currency to "BDT"
4. Round the converted amount to 2 decimal places

Example response format:
{
  "transaction_type": "expense",
  "amount": 123.45,
  "original_currency": "USD",
  "amount_in_bdt": 13641.22,
  "description": "Payment to Amazon",
  "category": "shopping",
  "date": "2023-05-15"
}

IMPORTANT: Return ONLY the JSON object with EXACTLY these fields and no additional fields or text.
`;
  }
}

module.exports = new OpenAISmsService(); 