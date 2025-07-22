package com.finmate.smsreceiver;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "SmsReceiver",
    permissions = {
        @Permission(
            alias = "sms",
            strings = {
                Manifest.permission.RECEIVE_SMS,
                Manifest.permission.READ_SMS
            }
        )
    }
)
public class SmsReceiverPlugin extends Plugin {
    private static final String TAG = "SmsReceiverPlugin";
    private static SmsReceiverPlugin instance;
    private static final String PREFS_NAME = "FinmateSmsPrefs";
    private static final String API_BASE_URL_KEY = "api_base_url";
    private static final String TOKEN_KEY = "auth_token";
    private static final String BANK_SENDERS_KEY = "bank_senders";

    @Override
    public void load() {
        super.load();
        instance = this;
        Log.d(TAG, "SmsReceiverPlugin loaded and instance set");
        
        // Process any pending SMS messages
        processPendingSmsMessages();
    }
    
    private void processPendingSmsMessages() {
        try {
            Log.d(TAG, "Processing pending SMS messages from plugin");
            SmsProcessingService.processPendingSmsMessages(getContext());
        } catch (Exception e) {
            Log.e(TAG, "Error processing pending SMS messages from plugin", e);
        }
    }

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        super.checkPermissions(call);
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        // Save the call to be used in the callback
        bridge.saveCall(call);
        
        // Request permissions
        requestPermissionForAlias("sms", call, "permissionsCallback");
    }

    @PermissionCallback
    private void permissionsCallback(PluginCall call) {
        // Check if permissions were granted
        if ("granted".equals(getPermissionState("sms"))) {
            JSObject result = new JSObject();
            result.put("granted", true);
            call.resolve(result);
        } else {
            JSObject result = new JSObject();
            result.put("granted", false);
            call.resolve(result);
        }
    }
    
    @PluginMethod
    public void setApiConfig(PluginCall call) {
        String apiBaseUrl = call.getString("apiBaseUrl");
        String token = call.getString("token");
        String bankSenders = call.getString("bankSenders");
        
        if (apiBaseUrl == null || token == null || bankSenders == null) {
            call.reject("Missing required parameters");
            return;
        }
        
        try {
            SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            SharedPreferences.Editor editor = prefs.edit();
            
            editor.putString(API_BASE_URL_KEY, apiBaseUrl);
            editor.putString(TOKEN_KEY, token);
            editor.putString(BANK_SENDERS_KEY, bankSenders);
            
            boolean success = editor.commit();
            
            if (success) {
                Log.d(TAG, "API config saved successfully");
                
                // Process any pending SMS messages now that we have the config
                processPendingSmsMessages();
                
                call.resolve();
            } else {
                call.reject("Failed to save API config");
            }
        } catch (Exception e) {
            Log.e(TAG, "Error saving API config", e);
            call.reject("Error saving API config: " + e.getMessage());
        }
    }
    
    @PluginMethod
    public void processPendingSms(PluginCall call) {
        try {
            Log.d(TAG, "Manual request to process pending SMS messages");
            processPendingSmsMessages();
            call.resolve();
        } catch (Exception e) {
            Log.e(TAG, "Error processing pending SMS", e);
            call.reject("Error processing pending SMS: " + e.getMessage());
        }
    }

    /**
     * Process an incoming SMS message from the BroadcastReceiver
     * @param sender The sender's phone number
     * @param message The SMS message content
     */
    public static void processSmsMessage(String sender, String message) {
        if (instance == null) {
            Log.e(TAG, "SmsReceiverPlugin instance is null, cannot process SMS");
            return;
        }

        Log.d(TAG, "Processing SMS in plugin: " + message);
        
        JSObject data = new JSObject();
        data.put("address", sender);
        data.put("body", message);
        data.put("date", System.currentTimeMillis());
        
        // Notify JavaScript listeners
        instance.notifyListeners("smsReceived", data);
    }
    
    /**
     * Get the instance of the plugin
     * @return The plugin instance or null if not loaded
     */
    public static SmsReceiverPlugin getInstance() {
        return instance;
    }
} 