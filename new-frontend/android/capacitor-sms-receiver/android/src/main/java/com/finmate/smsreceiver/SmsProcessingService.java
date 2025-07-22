package com.finmate.smsreceiver;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.util.Log;
import androidx.annotation.NonNull;
import androidx.core.app.JobIntentService;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.IOException;
import java.util.concurrent.TimeUnit;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

public class SmsProcessingService extends JobIntentService {
    private static final String TAG = "SmsProcessingService";
    private static final int JOB_ID = 1000;
    private static final String PREFS_NAME = "FinmateSmsPrefs";
    private static final String API_BASE_URL_KEY = "api_base_url";
    private static final String TOKEN_KEY = "auth_token";
    private static final String BANK_SENDERS_KEY = "bank_senders";
    private static final String PENDING_SMS_KEY = "pending_sms";
    
    private static final MediaType JSON = MediaType.parse("application/json; charset=utf-8");
    private OkHttpClient client = new OkHttpClient.Builder()
            .connectTimeout(30, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .writeTimeout(30, TimeUnit.SECONDS)
            .build();

    /**
     * Convenience method for enqueuing work in to this service.
     */
    public static void enqueueWork(Context context, Intent work) {
        Log.d(TAG, "Enqueuing work for SmsProcessingService");
        enqueueWork(context, SmsProcessingService.class, JOB_ID, work);
        Log.d(TAG, "Work enqueued successfully");
    }

    @Override
    public void onCreate() {
        super.onCreate();
        Log.d(TAG, "SmsProcessingService created");
    }

    @Override
    protected void onHandleWork(@NonNull Intent intent) {
        Log.d(TAG, "SmsProcessingService onHandleWork started");
        
        // Check if we should process pending SMS
        if (intent.getBooleanExtra("process_pending", false)) {
            processPendingSms();
            return;
        }
        
        String sender = intent.getStringExtra("sender");
        String message = intent.getStringExtra("message");
        
        Log.d(TAG, "Processing SMS in background service from: " + sender);
        
        if (sender != null && message != null) {
            processSms(sender, message);
        } else {
            Log.e(TAG, "Missing sender or message in intent");
        }
        
        Log.d(TAG, "SmsProcessingService onHandleWork completed");
    }

    /**
     * Process any pending SMS messages that were stored when the app was closed
     */
    private void processPendingSms() {
        Log.d(TAG, "Processing pending SMS messages");
        
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String pendingSmsJson = prefs.getString(PENDING_SMS_KEY, null);
        
        if (pendingSmsJson == null || pendingSmsJson.isEmpty()) {
            Log.d(TAG, "No pending SMS messages to process");
            return;
        }
        
        try {
            JSONArray pendingSmsArray = new JSONArray(pendingSmsJson);
            Log.d(TAG, "Found " + pendingSmsArray.length() + " pending SMS messages");
            
            boolean anyProcessed = false;
            JSONArray remainingSms = new JSONArray();
            
            for (int i = 0; i < pendingSmsArray.length(); i++) {
                JSONObject smsObj = pendingSmsArray.getJSONObject(i);
                String sender = smsObj.getString("sender");
                String message = smsObj.getString("message");
                
                Log.d(TAG, "Processing pending SMS from " + sender);
                
                boolean processed = processSmsWithoutQueue(sender, message);
                if (!processed) {
                    // If not processed, keep it in the queue
                    remainingSms.put(smsObj);
                } else {
                    anyProcessed = true;
                }
            }
            
            // Update the pending SMS list
            if (anyProcessed) {
                SharedPreferences.Editor editor = prefs.edit();
                if (remainingSms.length() > 0) {
                    editor.putString(PENDING_SMS_KEY, remainingSms.toString());
                } else {
                    editor.remove(PENDING_SMS_KEY);
                }
                editor.apply();
                Log.d(TAG, "Updated pending SMS queue, remaining: " + remainingSms.length());
            }
            
        } catch (JSONException e) {
            Log.e(TAG, "Error processing pending SMS", e);
            e.printStackTrace();
        }
    }

    private void processSms(String sender, String message) {
        try {
            Log.d(TAG, "Processing SMS from " + sender);
            
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String apiBaseUrl = prefs.getString(API_BASE_URL_KEY, null);
            String token = prefs.getString(TOKEN_KEY, null);
            String bankSendersJson = prefs.getString(BANK_SENDERS_KEY, null);
            
            Log.d(TAG, "API Base URL: " + (apiBaseUrl != null ? apiBaseUrl : "null"));
            Log.d(TAG, "Token: " + (token != null ? "exists" : "null"));
            Log.d(TAG, "Bank Senders: " + (bankSendersJson != null ? "exists" : "null"));
            
            if (apiBaseUrl == null || token == null || bankSendersJson == null) {
                Log.e(TAG, "Missing required preferences for SMS processing, adding to queue");
                addToSmsQueue(sender, message);
                return;
            }
            
            // Normalize sender
            String normalizedSender = normalizeSender(sender);
            Log.d(TAG, "Normalized sender: " + normalizedSender);
            
            // Find matching bank sender
            String apiKey = findMatchingBankSenderApiKey(normalizedSender, bankSendersJson);
            if (apiKey == null) {
                Log.d(TAG, "No matching bank sender found for: " + sender);
                return;
            }
            
            Log.d(TAG, "Found matching bank sender with API key: " + apiKey);
            
            // Process SMS with API
            boolean success = processSmsWithApi(apiBaseUrl, token, apiKey, message);
            
            if (!success) {
                // If processing failed, add to queue
                addToSmsQueue(sender, message);
            }
            
        } catch (Exception e) {
            Log.e(TAG, "Error processing SMS", e);
            e.printStackTrace();
            
            // Add to queue if there's an error
            addToSmsQueue(sender, message);
        }
    }
    
    /**
     * Process SMS without adding to queue if it fails
     */
    private boolean processSmsWithoutQueue(String sender, String message) {
        try {
            Log.d(TAG, "Processing SMS without queue from " + sender);
            
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String apiBaseUrl = prefs.getString(API_BASE_URL_KEY, null);
            String token = prefs.getString(TOKEN_KEY, null);
            String bankSendersJson = prefs.getString(BANK_SENDERS_KEY, null);
            
            if (apiBaseUrl == null || token == null || bankSendersJson == null) {
                Log.e(TAG, "Missing required preferences for SMS processing");
                return false;
            }
            
            // Normalize sender
            String normalizedSender = normalizeSender(sender);
            
            // Find matching bank sender
            String apiKey = findMatchingBankSenderApiKey(normalizedSender, bankSendersJson);
            if (apiKey == null) {
                Log.d(TAG, "No matching bank sender found for: " + sender);
                return false;
            }
            
            // Process SMS with API
            return processSmsWithApi(apiBaseUrl, token, apiKey, message);
            
        } catch (Exception e) {
            Log.e(TAG, "Error processing SMS without queue", e);
            e.printStackTrace();
            return false;
        }
    }
    
    /**
     * Add an SMS to the pending queue
     */
    private void addToSmsQueue(String sender, String message) {
        try {
            Log.d(TAG, "Adding SMS to pending queue: " + sender);
            
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String pendingSmsJson = prefs.getString(PENDING_SMS_KEY, null);
            
            JSONArray pendingSmsArray;
            if (pendingSmsJson == null || pendingSmsJson.isEmpty()) {
                pendingSmsArray = new JSONArray();
            } else {
                pendingSmsArray = new JSONArray(pendingSmsJson);
            }
            
            // Create new SMS object
            JSONObject smsObj = new JSONObject();
            smsObj.put("sender", sender);
            smsObj.put("message", message);
            smsObj.put("timestamp", System.currentTimeMillis());
            
            // Add to array
            pendingSmsArray.put(smsObj);
            
            // Save to preferences
            SharedPreferences.Editor editor = prefs.edit();
            editor.putString(PENDING_SMS_KEY, pendingSmsArray.toString());
            boolean saved = editor.commit();
            
            Log.d(TAG, "SMS added to queue, queue size: " + pendingSmsArray.length() + ", saved: " + saved);
            
        } catch (JSONException e) {
            Log.e(TAG, "Error adding SMS to queue", e);
            e.printStackTrace();
        }
    }
    
    private String normalizeSender(String sender) {
        if (sender == null) return "";
        
        // Convert to lowercase
        String normalized = sender.toLowerCase();
        
        // Remove special characters
        normalized = normalized.replaceAll("[+\\s\\-()]", "");
        
        return normalized;
    }
    
    private String findMatchingBankSenderApiKey(String normalizedSender, String bankSendersJson) {
        try {
            JSONArray senders = new JSONArray(bankSendersJson);
            Log.d(TAG, "Checking " + senders.length() + " bank senders");
            
            for (int i = 0; i < senders.length(); i++) {
                JSONObject sender = senders.getJSONObject(i);
                String senderNumber = sender.optString("sender_number", "");
                String apiKey = sender.optString("api_key", "");
                String bankName = sender.optString("bank_name", "");
                
                String normalizedNumber = normalizeSender(senderNumber);
                
                Log.d(TAG, "Comparing sender '" + normalizedSender + "' with bank '" + bankName + "' (" + normalizedNumber + ")");
                
                if (normalizedSender.contains(normalizedNumber) || normalizedNumber.contains(normalizedSender)) {
                    Log.d(TAG, "Found matching bank sender: " + bankName);
                    return apiKey;
                }
            }
        } catch (JSONException e) {
            Log.e(TAG, "Error parsing bank senders JSON", e);
            e.printStackTrace();
        }
        
        return null;
    }
    
    private boolean processSmsWithApi(String apiBaseUrl, String token, String apiKey, String message) {
        try {
            String url = apiBaseUrl + "/bank-sync/process/" + apiKey;
            Log.d(TAG, "Calling API: " + url);
            
            JSONObject requestBody = new JSONObject();
            requestBody.put("sms", message);
            
            String jsonBody = requestBody.toString();
            Log.d(TAG, "Request body: " + jsonBody);
            
            Request request = new Request.Builder()
                    .url(url)
                    .addHeader("Authorization", "Bearer " + token)
                    .addHeader("Content-Type", "application/json")
                    .post(RequestBody.create(jsonBody, JSON))
                    .build();
            
            Log.d(TAG, "Executing API request");
            Response response = client.newCall(request).execute();
            
            if (response.isSuccessful()) {
                String responseBody = response.body() != null ? response.body().string() : "";
                Log.d(TAG, "SMS processed successfully. Response: " + responseBody);
                return true;
            } else {
                Log.e(TAG, "Error processing SMS: " + response.code() + " " + response.message());
                if (response.body() != null) {
                    Log.e(TAG, "Error body: " + response.body().string());
                }
                return false;
            }
        } catch (IOException | JSONException e) {
            Log.e(TAG, "Error calling API", e);
            e.printStackTrace();
            return false;
        }
    }
    
    /**
     * Static method to process pending SMS messages
     */
    public static void processPendingSmsMessages(Context context) {
        Log.d(TAG, "Starting service to process pending SMS messages");
        Intent intent = new Intent();
        intent.putExtra("process_pending", true);
        enqueueWork(context, intent);
    }
    
    @Override
    public void onDestroy() {
        Log.d(TAG, "SmsProcessingService destroyed");
        super.onDestroy();
    }
} 