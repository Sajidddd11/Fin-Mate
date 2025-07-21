package com.finmate.smsreceiver;

import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.provider.Telephony;
import android.telephony.SmsMessage;
import android.util.Log;

public class SmsBroadcastReceiver extends BroadcastReceiver {
    private static final String TAG = "SmsBroadcastReceiver";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction())) {
            Log.d(TAG, "SMS received broadcast detected");
            
            // Extract SMS messages from the intent
            SmsMessage[] messages = Telephony.Sms.Intents.getMessagesFromIntent(intent);
            if (messages != null && messages.length > 0) {
                StringBuilder body = new StringBuilder();
                String sender = null;
                
                for (SmsMessage msg : messages) {
                    sender = msg.getOriginatingAddress();
                    body.append(msg.getMessageBody());
                }
                
                String text = body.toString();
                Log.d(TAG, "SMS from: " + sender + ", content: " + text);
                
                // Try to forward to the Capacitor plugin if it's available
                try {
                    SmsReceiverPlugin.processSmsMessage(sender, text);
                } catch (Exception e) {
                    Log.e(TAG, "Error forwarding to plugin, will process in background", e);
                }
                
                // Always process in background service to handle case when app is closed
                try {
                    // Create explicit intent with component name for the service
                    Intent serviceIntent = new Intent();
                    serviceIntent.setComponent(new ComponentName(context, SmsProcessingService.class));
                    serviceIntent.putExtra("sender", sender);
                    serviceIntent.putExtra("message", text);
                    
                    Log.d(TAG, "Starting SmsProcessingService for background processing");
                    SmsProcessingService.enqueueWork(context, serviceIntent);
                    Log.d(TAG, "SmsProcessingService enqueued successfully");
                } catch (Exception e) {
                    Log.e(TAG, "Failed to start background service", e);
                    e.printStackTrace();
                }
            }
        }
    }
} 