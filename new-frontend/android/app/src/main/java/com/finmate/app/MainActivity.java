package com.finmate.app;

import android.os.Bundle;
import com.finmate.smsreceiver.SmsReceiverPlugin;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Register our plugins
        registerPlugin(SmsReceiverPlugin.class);
    }
}
