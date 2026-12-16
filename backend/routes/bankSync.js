const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabaseClient');
const auth = require('../middleware/auth');
const requireSubscription = require('../middleware/requireSubscription');
const subscriptionService = require('../services/subscriptionService');
const openaiSmsService = require('../services/openaiSmsService');
const dotenv = require('dotenv');

dotenv.config();

// Get SMS processing method from environment variables and convert to lowercase for case-insensitive comparison
const SMS_PROCESSING_METHOD = (process.env.SMS_PROCESSING_METHOD || 'regex').toLowerCase();

/**
 * @swagger
 * components:
 *   schemas:
 *     BankSMSFormat:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Format ID
 *         bank_name:
 *           type: string
 *           description: Name of the bank
 *         sms_format:
 *           type: string
 *           description: Human-readable SMS format description
 *         regex_pattern:
 *           type: string
 *           description: Regular expression pattern to match SMS
 *         transaction_type:
 *           type: string
 *           enum: [income, expense]
 *           description: Type of transaction (income or expense)
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Creation timestamp
 *     BankSMSSender:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Sender ID
 *         sender_name:
 *           type: string
 *           description: SMS sender name or number
 *         bank_name:
 *           type: string
 *           description: Associated bank name
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Creation timestamp
 *     ProcessSMSResponse:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *           description: Success message
 *         transaction:
 *           type: object
 *           description: Created transaction details
 *         new_balance:
 *           type: number
 *           format: float
 *           description: Updated account balance
 *         transaction_type:
 *           type: string
 *           enum: [income, expense]
 *           description: Type of transaction
 *         amount:
 *           type: number
 *           format: float
 *           description: Transaction amount
 *         matched_format:
 *           type: string
 *           description: SMS format that matched
 *         extracted_data:
 *           type: object
 *           description: Data extracted from SMS
 */

/**
 * Process SMS using regex patterns from the database
 * @param {string} sms - SMS content to process
 * @param {Array} formats - Array of regex format objects
 * @returns {Object} - Matched format and extracted data or null
 */
async function processWithRegex(sms, formats) {
  // Try to match SMS with one of the formats
  let matchedFormat = null;
  let extractedData = null;
  
  for (const format of formats) {
    try {
      const regex = new RegExp(format.regex_pattern);
      const match = regex.exec(sms);
      
      if (match && match.groups) {
        matchedFormat = format;
        extractedData = match.groups;
        break;
      }
    } catch (err) {
      console.error(`Error with regex pattern ${format.regex_pattern}:`, err);
      // Continue to next format
    }
  }
  
  return { matchedFormat, extractedData };
}

/**
 * Process SMS using OpenAI
 * @param {string} sms - SMS content to process
 * @param {string} bankName - Name of the bank
 * @returns {Object} - Transaction data extracted by OpenAI
 */
async function processWithLLM(sms, bankName) {
  const result = await openaiSmsService.processSms(sms, bankName);
  
  if (!result.success) {
    throw new Error(`OpenAI processing failed: ${result.message}`);
  }
  
  return result.data;
}

/**
 * @swagger
 * /bank-sync/formats:
 *   get:
 *     summary: Get all bank SMS formats
 *     tags: [BankSync]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of bank SMS formats
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/BankSMSFormat'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Get all bank SMS formats
router.get('/formats', auth, requireSubscription, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('bank_sms_formats')
      .select('*');
      
    if (error) throw error;
    
    res.json(data);
  } catch (err) {
    console.error('Error fetching bank formats:', err);
    res.status(500).json({ message: 'Failed to fetch bank formats' });
  }
});

/**
 * @swagger
 * /bank-sync/senders:
 *   get:
 *     summary: Get all bank SMS senders
 *     tags: [BankSync]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of bank SMS senders
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/BankSMSSender'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Get all bank SMS senders (NEW ENDPOINT for mobile app)
router.get('/senders', auth, requireSubscription, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('bank_sms_senders')
      .select('*');
      
    if (error) throw error;
    
    res.json(data);
  } catch (err) {
    console.error('Error fetching bank senders:', err);
    res.status(500).json({ message: 'Failed to fetch bank senders' });
  }
});

/**
 * @swagger
 * /bank-sync/account/{apiKey}:
 *   get:
 *     summary: Get account by API key
 *     tags: [BankSync]
 *     parameters:
 *       - in: path
 *         name: apiKey
 *         required: true
 *         schema:
 *           type: string
 *         description: Account API key
 *     responses:
 *       200:
 *         description: Account details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   format: uuid
 *                 name:
 *                   type: string
 *                 balance:
 *                   type: number
 *                   format: float
 *                 is_bank_account:
 *                   type: boolean
 *                 bank_name:
 *                   type: string
 *                 api_key:
 *                   type: string
 *                 user_id:
 *                   type: string
 *                   format: uuid
 *                 users:
 *                   type: object
 *       404:
 *         description: Account not found
 *       500:
 *         description: Server error
 */
// Get account by API key
router.get('/account/:apiKey', async (req, res) => {
  try {
    const { apiKey } = req.params;
    
    const { data, error } = await supabase
      .from('accounts')
      .select('*, users:user_id(*)')
      .eq('api_key', apiKey)
      .single();
      
    if (error) throw error;
    
    if (!data) {
      return res.status(404).json({ message: 'Account not found' });
    }
    
    res.json(data);
  } catch (err) {
    console.error('Error fetching account by API key:', err);
    res.status(500).json({ message: 'Failed to fetch account' });
  }
});

/**
 * @swagger
 * /bank-sync/process-mobile:
 *   post:
 *     summary: Process bank SMS (Mobile version with JWT auth)
 *     tags: [BankSync]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - account_id
 *               - sms
 *             properties:
 *               account_id:
 *                 type: string
 *                 format: uuid
 *                 description: Bank account ID
 *               sms:
 *                 type: string
 *                 description: SMS content to process
 *     responses:
 *       201:
 *         description: Transaction processed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProcessSMSResponse'
 *       400:
 *         description: Invalid input or SMS format not recognized
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Account not found or no SMS formats found
 *       500:
 *         description: Server error
 */
// Process bank SMS (MOBILE VERSION - uses JWT auth)
router.post('/process-mobile', auth, requireSubscription, async (req, res) => {
  try {
    const userId = req.user.id;
    const { account_id, sms } = req.body;
    
    // Validate request
    if (!account_id) {
      return res.status(400).json({ message: 'Account ID is required' });
    }
    
    if (!sms) {
      return res.status(400).json({ message: 'SMS content is required' });
    }
    
    // Get account by ID and verify ownership
    const { data: account, error: accountError } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', account_id)
      .eq('user_id', userId)
      .eq('is_bank_account', true)
      .single();
      
    if (accountError || !account) {
      return res.status(404).json({ message: 'Account not found or not a bank account' });
    }

    // Enforce active Fin-Mate Pro subscription for API-key Bank Sync
    const subscription = await subscriptionService.getUserSubscription(account.user_id);
    if (!subscription.isSubscribed) {
      return res.status(403).json({
        message: 'An active Fin-Mate Pro subscription (BDT 1.39/day) is required for Bank Synchronization.',
        code: 'SUBSCRIPTION_REQUIRED',
        subscriptionStatus: subscription.status,
      });
    }
    
    // Process SMS based on the configured method
    let transactionData;
    let extractedData;
    let matchedFormat = null;
    
    if (SMS_PROCESSING_METHOD === 'llm') {
      // Process with OpenAI
      console.log('Processing SMS with OpenAI LLM');
      
      const llmResult = await processWithLLM(sms, account.bank_name);
      
      // Convert LLM result to transaction data
      transactionData = {
        type: llmResult.transaction_type,
        // Use the BDT amount if available, otherwise use the original amount
        amount: llmResult.amount_in_bdt || parseFloat(llmResult.amount),
        description: llmResult.description || 'Bank transaction',
        category: llmResult.category || (llmResult.transaction_type === 'income' ? 'bank_deposit' : 'bank_withdrawal'),
        date: llmResult.date || new Date().toISOString(),
        // Remove notes field since it doesn't exist in the database schema
      };
      
      extractedData = llmResult;
    } else {
      // Process with regex (default)
      console.log('Processing SMS with regex patterns');
      
      // Get bank SMS formats
      const { data: formats, error: formatsError } = await supabase
        .from('bank_sms_formats')
        .select('*')
        .eq('bank_name', account.bank_name);
        
      if (formatsError) throw formatsError;
      
      if (!formats || formats.length === 0) {
        return res.status(404).json({ message: 'No SMS formats found for this bank' });
      }
      
      // Try to match SMS with regex patterns
      const regexResult = await processWithRegex(sms, formats);
      matchedFormat = regexResult.matchedFormat;
      extractedData = regexResult.extractedData;
      
      if (!matchedFormat || !extractedData) {
        return res.status(400).json({ message: 'SMS format not recognized' });
      }
      
      console.log('Matched format:', matchedFormat);
      console.log('Extracted data:', extractedData);
      
      // Process the transaction based on the matched format
      let amount = 0;
      
      // Handle different amount formats ($ or TK)
      if (extractedData.amount) {
        // Remove currency symbols and commas
        const cleanAmount = extractedData.amount.replace(/[$,TK\s]/g, '');
        amount = parseFloat(cleanAmount);
      }
      
      if (isNaN(amount) || amount <= 0) {
        return res.status(400).json({ message: 'Invalid or zero amount in SMS' });
      }
      
      // Create transaction description based on SMS type
      let description = '';
      if (extractedData.merchant) {
        description = `Payment to ${extractedData.merchant}`;
      } else if (sms.includes('credited')) {
        description = 'Deposit to account';
      } else if (sms.includes('transferred')) {
        description = extractedData.recipient ? 
          `Transfer to ${extractedData.recipient}` : 'Transfer from account';
      } else if (sms.includes('failed')) {
        description = `Refund from ${extractedData.merchant || 'transaction'}`;
      } else {
        description = `Bank transaction: ${sms.substring(0, 50)}...`;
      }
      
      // Create transaction data
      transactionData = {
        type: matchedFormat.transaction_type,
        amount,
        description,
        category: matchedFormat.transaction_type === 'income' ? 'bank_deposit' : 'bank_withdrawal',
        date: new Date().toISOString(),
      };
    }
    
    // Set account IDs based on transaction type
    if (transactionData.type === 'income') {
      transactionData.to_account_id = account.id;
    } else if (transactionData.type === 'expense') {
      transactionData.from_account_id = account.id;
    }
    
    // Insert transaction
    const { data: transaction, error: transactionError } = await supabase
      .from('transactions')
      .insert(transactionData)
      .select()
      .single();
      
    if (transactionError) throw transactionError;
    
    // Update account balance
    const newBalance = transactionData.type === 'income'
      ? account.balance + transactionData.amount
      : account.balance - transactionData.amount;
      
    const { error: updateError } = await supabase
      .from('accounts')
      .update({ balance: newBalance })
      .eq('id', account.id);
      
    if (updateError) throw updateError;
    
    res.status(201).json({
      message: 'Transaction processed successfully',
      transaction: {
        id: transaction.id,
        type: transaction.type,
        amount: transaction.amount,
        description: transaction.description,
        category: transaction.category,
        date: transaction.date
      },
      new_balance: newBalance,
      transaction_type: transactionData.type,
      amount: transactionData.amount,
      // Include only necessary information about the processing
      processing_method: SMS_PROCESSING_METHOD,
      // Add currency information if available in a simplified format
      ...(extractedData.original_currency && extractedData.original_currency !== 'BDT' && {
        currency_info: {
          original_currency: extractedData.original_currency,
          original_amount: extractedData.amount,
          converted_amount: extractedData.amount_in_bdt
        }
      })
    });
  } catch (err) {
    console.error('Error processing mobile bank SMS:', err);
    res.status(500).json({ message: 'Failed to process bank SMS', error: err.message });
  }
});

/**
 * @swagger
 * /bank-sync/process/{apiKey}:
 *   post:
 *     summary: Process bank SMS (Web version with API key)
 *     tags: [BankSync]
 *     parameters:
 *       - in: path
 *         name: apiKey
 *         required: true
 *         schema:
 *           type: string
 *         description: Account API key
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sms
 *             properties:
 *               sms:
 *                 type: string
 *                 description: SMS content to process
 *     responses:
 *       201:
 *         description: Transaction processed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 transaction:
 *                   type: object
 *                 new_balance:
 *                   type: number
 *                   format: float
 *                 matched_format:
 *                   type: string
 *                 extracted_data:
 *                   type: object
 *       400:
 *         description: Invalid input or SMS format not recognized
 *       404:
 *         description: Account not found or no SMS formats found
 *       500:
 *         description: Server error
 */
// Process bank SMS (Original web version with API key)
router.post('/process/:apiKey', async (req, res) => {
  try {
    const { apiKey } = req.params;
    const { sms } = req.body;
    
    if (!sms) {
      return res.status(400).json({ message: 'SMS content is required' });
    }
    
    // Get account by API key
    const { data: account, error: accountError } = await supabase
      .from('accounts')
      .select('*')
      .eq('api_key', apiKey)
      .eq('is_bank_account', true)
      .single();
      
    if (accountError || !account) {
      return res.status(404).json({ message: 'Account not found or not a bank account' });
    }

    // Enforce active Fin-Mate Pro subscription for API-key Bank Sync
    const subscription = await subscriptionService.getUserSubscription(account.user_id);
    if (!subscription.isSubscribed) {
      return res.status(403).json({
        message: 'An active Fin-Mate Pro subscription (BDT 1.39/day) is required for Bank Synchronization.',
        code: 'SUBSCRIPTION_REQUIRED',
        subscriptionStatus: subscription.status,
      });
    }
    
    // Process SMS based on the configured method
    let transactionData;
    let extractedData;
    let matchedFormat = null;
    
    if (SMS_PROCESSING_METHOD === 'llm') {
      // Process with OpenAI
      console.log('Processing SMS with OpenAI LLM');
      
      const llmResult = await processWithLLM(sms, account.bank_name);
      
      // Convert LLM result to transaction data
      transactionData = {
        type: llmResult.transaction_type,
        // Use the BDT amount if available, otherwise use the original amount
        amount: llmResult.amount_in_bdt || parseFloat(llmResult.amount),
        description: llmResult.description || 'Bank transaction',
        category: llmResult.category || (llmResult.transaction_type === 'income' ? 'bank_deposit' : 'bank_withdrawal'),
        date: llmResult.date || new Date().toISOString(),
        // Remove notes field since it doesn't exist in the database schema
      };
      
      extractedData = llmResult;
    } else {
      // Process with regex (default)
      console.log('Processing SMS with regex patterns');
      
      // Get bank SMS formats
      const { data: formats, error: formatsError } = await supabase
        .from('bank_sms_formats')
        .select('*')
        .eq('bank_name', account.bank_name);
        
      if (formatsError) throw formatsError;
      
      if (!formats || formats.length === 0) {
        return res.status(404).json({ message: 'No SMS formats found for this bank' });
      }
      
      // Try to match SMS with regex patterns
      const regexResult = await processWithRegex(sms, formats);
      matchedFormat = regexResult.matchedFormat;
      extractedData = regexResult.extractedData;
      
      if (!matchedFormat || !extractedData) {
        return res.status(400).json({ message: 'SMS format not recognized' });
      }
      
      console.log('Matched format:', matchedFormat);
      console.log('Extracted data:', extractedData);
      
      // Process the transaction based on the matched format
      let amount = 0;
      
      // Handle different amount formats ($ or TK)
      if (extractedData.amount) {
        // Remove currency symbols and commas
        const cleanAmount = extractedData.amount.replace(/[$,TK\s]/g, '');
        amount = parseFloat(cleanAmount);
      }
      
      if (isNaN(amount) || amount <= 0) {
        return res.status(400).json({ message: 'Invalid or zero amount in SMS' });
      }
      
      // Create transaction description based on SMS type
      let description = '';
      if (extractedData.merchant) {
        description = `Payment to ${extractedData.merchant}`;
      } else if (sms.includes('credited')) {
        description = 'Deposit to account';
      } else if (sms.includes('transferred')) {
        description = extractedData.recipient ? 
          `Transfer to ${extractedData.recipient}` : 'Transfer from account';
      } else if (sms.includes('failed')) {
        description = `Refund from ${extractedData.merchant || 'transaction'}`;
      } else {
        description = `Bank transaction: ${sms.substring(0, 50)}...`;
      }
      
      // Create transaction data
      transactionData = {
        type: matchedFormat.transaction_type,
        amount,
        description,
        category: matchedFormat.transaction_type === 'income' ? 'bank_deposit' : 'bank_withdrawal',
        date: new Date().toISOString(),
      };
    }
    
    // Set account IDs based on transaction type
    if (transactionData.type === 'income') {
      transactionData.to_account_id = account.id;
    } else if (transactionData.type === 'expense') {
      transactionData.from_account_id = account.id;
    }

    // Ensure user_id is set from the account
    transactionData.user_id = account.user_id;

    // Insert transaction
    const { data: transaction, error: transactionError } = await supabase
      .from('transactions')
      .insert(transactionData)
      .select()
      .single();
      
    if (transactionError) throw transactionError;
    
    // Update account balance
    const newBalance = transactionData.type === 'income'
      ? account.balance + transactionData.amount
      : account.balance - transactionData.amount;
      
    const { error: updateError } = await supabase
      .from('accounts')
      .update({ balance: newBalance })
      .eq('id', account.id);
      
    if (updateError) throw updateError;
    
    res.status(201).json({
      message: 'Transaction processed successfully',
      transaction: {
        id: transaction.id,
        type: transaction.type,
        amount: transaction.amount,
        description: transaction.description,
        category: transaction.category,
        date: transaction.date
      },
      new_balance: newBalance,
      // Include only necessary information about the processing
      processing_method: SMS_PROCESSING_METHOD,
      // Add currency information if available in a simplified format
      ...(extractedData.original_currency && extractedData.original_currency !== 'BDT' && {
        currency_info: {
          original_currency: extractedData.original_currency,
          original_amount: extractedData.amount,
          converted_amount: extractedData.amount_in_bdt
        }
      })
    });
  } catch (err) {
    console.error('Error processing bank SMS:', err);
    res.status(500).json({ message: 'Failed to process bank SMS', error: err.message });
  }
});

/**
 * @swagger
 * /bank-sync/user-bank-senders:
 *   get:
 *     summary: Get SMS sender numbers for the user's bank accounts
 *     tags: [BankSync]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of bank SMS senders for user's bank accounts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 senders:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       sender_number:
 *                         type: string
 *                       bank_name:
 *                         type: string
 *                       account_id:
 *                         type: string
 *                       api_key:
 *                         type: string
 *                 last_updated:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Get SMS sender numbers for the user's bank accounts
router.get('/user-bank-senders', auth, requireSubscription, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user's bank accounts
    const { data: accounts, error: accountsError } = await supabase
      .from('accounts')
      .select('id, bank_name, api_key')
      .eq('user_id', userId)
      .eq('is_bank_account', true);
      
    if (accountsError) throw accountsError;
    
    if (!accounts || accounts.length === 0) {
      return res.json({ 
        senders: [],
        last_updated: new Date().toISOString()
      });
    }
    
    // Get bank names from user's accounts
    const bankNames = [...new Set(accounts.map(account => account.bank_name))];
    
    // Get SMS senders for these banks
    const { data: senders, error: sendersError } = await supabase
      .from('bank_sms_senders')
      .select('sender_number, bank_name')
      .in('bank_name', bankNames);
      
    if (sendersError) throw sendersError;
    
    // Map senders to accounts
    const mappedSenders = senders.flatMap(sender => {
      // Find all accounts with this bank name
      const matchingAccounts = accounts.filter(account => account.bank_name === sender.bank_name);
      
      // Create a sender entry for each matching account
      return matchingAccounts.map(account => ({
        sender_number: sender.sender_number,
        bank_name: sender.bank_name,
        account_id: account.id,
        api_key: account.api_key
      }));
    });
    
    res.json({
      senders: mappedSenders,
      last_updated: new Date().toISOString()
    });
  } catch (err) {
    console.error('Error fetching user bank senders:', err);
    res.status(500).json({ message: 'Failed to fetch bank senders', error: err.message });
  }
});

module.exports = router; 