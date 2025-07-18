package com.finmate.smsreceiver;

import android.content.BroadcastReceiver;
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
                
                // Forward to the Capacitor plugin
                SmsReceiverPlugin.processSmsMessage(sender, text);
            }
        }
    }
} 