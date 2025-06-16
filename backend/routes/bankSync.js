const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabaseClient');
const auth = require('../middleware/auth');

// Get all bank SMS formats
router.get('/formats', auth, async (req, res) => {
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

// Get all bank SMS senders (NEW ENDPOINT for mobile app)
router.get('/senders', auth, async (req, res) => {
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

// Process bank SMS (MOBILE VERSION - uses JWT auth)
router.post('/process-mobile', auth, async (req, res) => {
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
    
    // Get bank SMS formats
    const { data: formats, error: formatsError } = await supabase
      .from('bank_sms_formats')
      .select('*')
      .eq('bank_name', account.bank_name);
      
    if (formatsError) throw formatsError;
    
    if (!formats || formats.length === 0) {
      return res.status(404).json({ message: 'No SMS formats found for this bank' });
    }
    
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
    
    // Create transaction
    const transactionData = {
      type: matchedFormat.transaction_type,
      amount,
      description,
      category: matchedFormat.transaction_type === 'income' ? 'bank_deposit' : 'bank_withdrawal',
      date: new Date().toISOString(),
    };
    
    if (matchedFormat.transaction_type === 'income') {
      transactionData.to_account_id = account.id;
    } else if (matchedFormat.transaction_type === 'expense') {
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
    const newBalance = matchedFormat.transaction_type === 'income'
      ? account.balance + amount
      : account.balance - amount;
      
    const { error: updateError } = await supabase
      .from('accounts')
      .update({ balance: newBalance })
      .eq('id', account.id);
      
    if (updateError) throw updateError;
    
    res.status(201).json({
      message: 'Transaction processed successfully',
      transaction,
      new_balance: newBalance,
      transaction_type: matchedFormat.transaction_type,
      amount: amount,
      matched_format: matchedFormat.sms_format,
      extracted_data: extractedData
    });
  } catch (err) {
    console.error('Error processing mobile bank SMS:', err);
    res.status(500).json({ message: 'Failed to process bank SMS', error: err.message });
  }
});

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
    
    // Get bank SMS formats
    const { data: formats, error: formatsError } = await supabase
      .from('bank_sms_formats')
      .select('*')
      .eq('bank_name', account.bank_name);
      
    if (formatsError) throw formatsError;
    
    if (!formats || formats.length === 0) {
      return res.status(404).json({ message: 'No SMS formats found for this bank' });
    }
    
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
    
    // Create transaction
    const transactionData = {
      type: matchedFormat.transaction_type,
      amount,
      description,
      category: matchedFormat.transaction_type === 'income' ? 'bank_deposit' : 'bank_withdrawal',
      date: new Date().toISOString(),
    };
    
    if (matchedFormat.transaction_type === 'income') {
      transactionData.to_account_id = account.id;
    } else if (matchedFormat.transaction_type === 'expense') {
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
    const newBalance = matchedFormat.transaction_type === 'income'
      ? account.balance + amount
      : account.balance - amount;
      
    const { error: updateError } = await supabase
      .from('accounts')
      .update({ balance: newBalance })
      .eq('id', account.id);
      
    if (updateError) throw updateError;
    
    res.status(201).json({
      message: 'Transaction processed successfully',
      transaction,
      new_balance: newBalance,
      matched_format: matchedFormat.sms_format,
      extracted_data: extractedData
    });
  } catch (err) {
    console.error('Error processing bank SMS:', err);
    res.status(500).json({ message: 'Failed to process bank SMS', error: err.message });
  }
});

module.exports = router; 