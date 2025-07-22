package com.finmate.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.graphics.Color;
import android.content.res.Configuration;
import android.os.Build;
import android.util.Log;
import com.finmate.smsreceiver.SmsReceiverPlugin;
import com.getcapacitor.BridgeActivity;
import com.gustavosanjose.sendintentplugin.SendIntent;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.finmate.smsreceiver.SmsProcessingService;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "MainActivity";
    private static final String PREFS_NAME = "FinmateSmsPrefs";
    
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Register plugins
        registerPlugin(SmsReceiverPlugin.class);
        registerPlugin(SendIntent.class);
        registerPlugin(StatusBarPlugin.class);
        
        // Apply navigation bar settings only (let StatusBar plugin handle status bar)
        applyNavigationBarSettings();
        
        // Log that the app is starting
        Log.d(TAG, "MainActivity onCreate - App is starting");
        
        // Check if we have stored API config
        checkStoredApiConfig();
        
        // Process any pending SMS messages
        processPendingSmsMessages();
    }
    
    @Override
    public void onResume() {
        super.onResume();
        
        // Re-apply navigation bar settings when the app resumes
        applyNavigationBarSettings();
    }
    
    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        
        // Re-apply navigation bar settings when configuration changes (e.g., rotation)
        applyNavigationBarSettings();
    }
    
    /**
     * Apply transparent navigation bar settings only
     * Let the Capacitor StatusBar plugin handle the status bar
     */
    private void applyNavigationBarSettings() {
        // Only hide navigation bar, not status bar
        int flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
                View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION |
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
                
        getWindow().getDecorView().setSystemUiVisibility(flags);
        
        // Set navigation bar to semi-transparent
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            // For Android 8.0+, set more transparent navigation bar
            // Check if we're in night mode
            int nightModeFlags = getResources().getConfiguration().uiMode & 
                    Configuration.UI_MODE_NIGHT_MASK;
            if (nightModeFlags == Configuration.UI_MODE_NIGHT_YES) {
                // Dark theme - use very transparent black (10% opacity)
                getWindow().setNavigationBarColor(Color.argb(25, 0, 0, 0));
            } else {
                // Light theme - use very transparent white (10% opacity)
                getWindow().setNavigationBarColor(Color.argb(25, 255, 255, 255));
            }
        }
        
        // Add FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS flag
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        
        // For Android 10+, disable navigation bar contrast enforcement
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            getWindow().setNavigationBarContrastEnforced(false);
        }
    }
    
    /**
     * Set status bar style based on theme
     * This method can be called from JavaScript
     */
    public void setStatusBarStyle(boolean isDarkTheme) {
        runOnUiThread(() -> {
            try {
                if (isDarkTheme) {
                    // Dark theme - light status bar icons
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        getWindow().getDecorView().setSystemUiVisibility(
                            getWindow().getDecorView().getSystemUiVisibility() & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                        );
                    }
                    getWindow().setStatusBarColor(Color.parseColor("#1f2937"));
                } else {
                    // Light theme - dark status bar icons
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        getWindow().getDecorView().setSystemUiVisibility(
                            getWindow().getDecorView().getSystemUiVisibility() | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                        );
                    }
                    getWindow().setStatusBarColor(Color.parseColor("#ffffff"));
                }
                System.out.println("MainActivity: Status bar style set to " + (isDarkTheme ? "dark" : "light"));
            } catch (Exception e) {
                System.err.println("MainActivity: Error setting status bar style: " + e.getMessage());
            }
        });
    }
    
    private void checkStoredApiConfig() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String apiBaseUrl = prefs.getString("api_base_url", null);
        String token = prefs.getString("auth_token", null);
        String bankSenders = prefs.getString("bank_senders", null);
        
        if (apiBaseUrl != null && token != null && bankSenders != null) {
            Log.d(TAG, "Found stored API config - API URL: " + apiBaseUrl);
            Log.d(TAG, "Token exists: " + (token.length() > 0));
            Log.d(TAG, "Bank senders exist: " + (bankSenders.length() > 0));
        } else {
            Log.d(TAG, "No stored API config found");
        }
    }
    
    private void processPendingSmsMessages() {
        Log.d(TAG, "Checking for pending SMS messages to process");
        
        // Process any pending SMS messages
        try {
            SmsProcessingService.processPendingSmsMessages(this);
            Log.d(TAG, "Started processing pending SMS messages");
        } catch (Exception e) {
            Log.e(TAG, "Error processing pending SMS messages", e);
        }
    }
}
