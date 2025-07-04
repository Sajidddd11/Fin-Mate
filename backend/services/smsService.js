const supabase = require('../config/supabase');
const axios = require('axios');

/**
 * SMS Service for sending text messages
 */
class SmsService {
  constructor() {
    this.apiKey = process.env.CLOUDSMS_API_KEY;
    this.apiUrl = `https://api.cloudsmsbd.com/sms/?key=${this.apiKey}`;
  }

  /**
   * Send an SMS message
   * @param {string} phoneNumber - Recipient phone number (with +88 prefix)
   * @param {string} message - SMS message content
   * @param {string} type - Type of notification (welcome, password_reset, etc.)
   * @param {string} userId - User ID (optional)
   * @returns {Promise<Object>} - Response data
   */
  async sendSms(phoneNumber, message, type, userId = null) {
    try {
      // Validate phone number format (Bangladesh)
      if (phoneNumber.length !== 14 || !phoneNumber.startsWith('+8801')) {
        throw new Error('Invalid Bangladesh phone number format. Must be +8801XXXXXXXXX (e.g., +8801788040850)');
      }

      // Create notification record in database (pending status)
      const { data: notification, error: dbError } = await supabase
        .from('sms_notifications')
        .insert({
          user_id: userId,
          phone_number: phoneNumber,
          message,
          type,
          status: 'pending'
        })
        .select()
        .single();

      if (dbError) {
        console.error('Error creating SMS notification record:', dbError);
        throw new Error('Failed to create SMS notification record');
      }

      // Prepare request data
      const requestData = {
        message,
        recipient: phoneNumber,
      };

      // Send SMS via API using axios
      const response = await axios.post(this.apiUrl, requestData, {
        headers: {
          'Content-Type': 'application/json',
        }
      });

      const responseData = response.data;
      const isSuccess = responseData.status === 'success' || responseData.status === 200;
      
      // Update notification record with response
      await supabase
        .from('sms_notifications')
        .update({
          status: isSuccess ? 'sent' : 'failed',
          response_data: responseData,
          sent_at: new Date().toISOString()
        })
        .eq('id', notification.id);

      if (!isSuccess) {
        console.error('SMS API error:', responseData);
        throw new Error(`SMS sending failed: ${JSON.stringify(responseData)}`);
      }

      return {
        success: true,
        message: 'SMS sent successfully',
        data: responseData
      };
    } catch (error) {
      console.error('SMS Service error:', error);
      return {
        success: false,
        message: error.message || 'Failed to send SMS',
        error
      };
    }
  }

  /**
   * Send welcome SMS to new user
   * @param {string} phoneNumber - User's phone number
   * @param {string} name - User's name
   * @param {string} userId - User ID
   * @returns {Promise<Object>} - Response data
   */
  async sendWelcomeSms(phoneNumber, name, userId) {
    const message = `Welcome to Fin-Mate, ${name}! Thank you for registering. Manage your finances smarter with our app.`;
    return this.sendSms(phoneNumber, message, 'welcome', userId);
  }

  /**
   * Get SMS notification history for a user
   * @param {string} userId - User ID
   * @param {number} limit - Maximum number of records to return
   * @returns {Promise<Array>} - Notification history
   */
  async getSmsHistory(userId, limit = 50) {
    try {
      const { data, error } = await supabase
        .from('sms_notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Error fetching SMS history:', error);
      throw error;
    }
  }
}

module.exports = new SmsService(); 