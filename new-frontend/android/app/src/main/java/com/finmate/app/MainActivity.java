package com.finmate.app;

import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.graphics.Color;
import android.content.res.Configuration;
import android.os.Build;
import com.finmate.smsreceiver.SmsReceiverPlugin;
import com.getcapacitor.BridgeActivity;
import com.gustavosanjose.sendintentplugin.SendIntent;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Register our plugins
        registerPlugin(SmsReceiverPlugin.class);
        registerPlugin(SendIntent.class);
        
        // Apply fullscreen settings
        applyFullscreenSettings();
    }
    
    @Override
    public void onResume() {
        super.onResume();
        
        // Re-apply fullscreen settings when the app resumes
        applyFullscreenSettings();
    }
    
    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        
        // Re-apply fullscreen settings when configuration changes (e.g., rotation)
        applyFullscreenSettings();
    }
    
    /**
     * Apply fullscreen and transparent navigation bar settings
     */
    private void applyFullscreenSettings() {
        // Make app fullscreen with transparent navigation bar
        int flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
                View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION |
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                View.SYSTEM_UI_FLAG_FULLSCREEN;
                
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
}
