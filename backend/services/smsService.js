const supabase = require('../config/supabase');
const axios = require('axios');
const crypto = require('crypto');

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
      // Consider both 'success' and 'QUEUED' status as successful
      const isSuccess = responseData.status === 'success' || 
                        responseData.status === 200 || 
                        responseData.status === 'QUEUED' ||
                        responseData.success === true;
      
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
   * Generate a random OTP code
   * @param {number} length - Length of OTP code (default: 6)
   * @returns {string} - OTP code
   */
  generateOTP(length = 6) {
    // Generate a random number with specified length
    const min = Math.pow(10, length - 1);
    const max = Math.pow(10, length) - 1;
    return Math.floor(min + Math.random() * (max - min + 1)).toString();
  }

  /**
   * Store OTP in database with expiration
   * @param {string} phoneNumber - User's phone number
   * @param {string} otp - Generated OTP
   * @param {number} expiresInMinutes - OTP expiration time in minutes
   * @returns {Promise<Object>} - Created OTP record
   */
  async storeOTP(phoneNumber, otp, expiresInMinutes = 10) {
    try {
      // Calculate expiration time
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + expiresInMinutes);
      
      // Check if there's an existing OTP for this phone number
      const { data: existingOTP } = await supabase
        .from('phone_verification_otps')
        .select('*')
        .eq('phone_number', phoneNumber)
        .single();
      
      if (existingOTP) {
        // Update existing OTP
        const { data, error } = await supabase
          .from('phone_verification_otps')
          .update({
            otp,
            expires_at: expiresAt.toISOString(),
            attempts: 0,
            verified: false
          })
          .eq('id', existingOTP.id)
          .select()
          .single();
          
        if (error) throw error;
        return data;
      } else {
        // Create new OTP record
        const { data, error } = await supabase
          .from('phone_verification_otps')
          .insert({
            phone_number: phoneNumber,
            otp,
            expires_at: expiresAt.toISOString(),
            attempts: 0,
            verified: false
          })
          .select()
          .single();
          
        if (error) throw error;
        return data;
      }
    } catch (error) {
      console.error('Error storing OTP:', error);
      throw error;
    }
  }

  /**
   * Send OTP verification SMS
   * @param {string} phoneNumber - User's phone number
   * @returns {Promise<Object>} - Response with OTP details (success, message)
   */
  async sendOTPSms(phoneNumber) {
    try {
      // Generate OTP
      const otp = this.generateOTP(6);
      
      // Store OTP in database
      await this.storeOTP(phoneNumber, otp);
      
      // Send OTP via SMS
      const message = `Your Fin-Mate verification code is: ${otp}. Valid for 10 minutes. Do not share this code with anyone.`;
      const result = await this.sendSms(phoneNumber, message, 'verification');
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to send OTP');
      }
      
      return {
        success: true,
        message: 'OTP sent successfully',
        phoneNumber
      };
    } catch (error) {
      console.error('Error sending OTP:', error);
      return {
        success: false,
        message: error.message || 'Failed to send OTP',
        error
      };
    }
  }

  /**
   * Verify OTP code
   * @param {string} phoneNumber - User's phone number
   * @param {string} otpCode - OTP code to verify
   * @returns {Promise<Object>} - Verification result
   */
  async verifyOTP(phoneNumber, otpCode) {
    try {
      console.log(`Verifying OTP for ${phoneNumber} with code ${otpCode}`);
      
      // Get the OTP record from the database
      const { data: otpRecords, error } = await supabase
        .from('phone_verification_otps')
        .select('*')
        .eq('phone_number', phoneNumber)
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) {
        console.error('Error fetching OTP record:', error);
        return { success: false, message: 'Error verifying OTP' };
      }

      if (!otpRecords || otpRecords.length === 0) {
        console.log('No OTP record found for phone number:', phoneNumber);
        return { success: false, message: 'No verification code found for this phone number' };
      }

      const otpRecord = otpRecords[0];
      console.log('OTP record found:', {
        id: otpRecord.id,
        otp: otpRecord.otp,
        otpCode: otpCode,
        match: otpRecord.otp === otpCode,
        attempts: otpRecord.attempts,
        verified: otpRecord.verified,
        expires_at: otpRecord.expires_at
      });

      // Check if OTP is already verified
      if (otpRecord.verified) {
        console.log('OTP already verified');
        return { success: false, message: 'This code has already been used' };
      }

      // Check if OTP is expired
      const now = new Date();
      const expiresAt = new Date(otpRecord.expires_at);
      if (now > expiresAt) {
        console.log('OTP expired at:', expiresAt);
        return { success: false, message: 'Verification code has expired' };
      }

      // Check if max attempts reached
      if (otpRecord.attempts >= 3) {
        console.log('Max attempts reached');
        return { success: false, message: 'Too many failed attempts. Request a new code' };
      }

      // Check if OTP matches
      if (otpRecord.otp !== otpCode) {
        console.log('OTP does not match. Incrementing attempts');
        
        // Increment attempts
        const { error: updateError } = await supabase
          .from('phone_verification_otps')
          .update({ attempts: otpRecord.attempts + 1 })
          .eq('id', otpRecord.id);
        
        if (updateError) {
          console.error('Error updating attempts:', updateError);
        }
        
        const remainingAttempts = 3 - (otpRecord.attempts + 1);
        return { 
          success: false, 
          message: `Invalid verification code. ${remainingAttempts} attempts remaining`,
          remainingAttempts
        };
      }

      // Mark OTP as verified
      console.log('OTP matches. Marking as verified');
      const { error: verifyError } = await supabase
        .from('phone_verification_otps')
        .update({ verified: true })
        .eq('id', otpRecord.id);

      if (verifyError) {
        console.error('Error marking OTP as verified:', verifyError);
        return { success: false, message: 'Error verifying OTP' };
      }

      return { success: true, message: 'Phone verified successfully' };
    } catch (error) {
      console.error('Error in verifyOTP:', error);
      return { success: false, message: 'Server error during verification' };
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