package com.finmate.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "StatusBar")
public class StatusBarPlugin extends Plugin {

    @PluginMethod
    public void setStyle(PluginCall call) {
        try {
            Boolean isDark = call.getBoolean("isDark", false);
            
            MainActivity activity = (MainActivity) getActivity();
            if (activity != null) {
                activity.setStatusBarStyle(isDark);
                call.resolve();
            } else {
                call.reject("Activity not found");
            }
        } catch (Exception e) {
            call.reject("Error setting status bar style: " + e.getMessage());
        }
    }
} 