package com.finmate.smsreceiver;

import android.Manifest;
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

    @Override
    public void load() {
        super.load();
        instance = this;
        Log.d(TAG, "SmsReceiverPlugin loaded");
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
} 