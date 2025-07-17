package com.finmate.app;

import android.os.Bundle;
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
    }
}
