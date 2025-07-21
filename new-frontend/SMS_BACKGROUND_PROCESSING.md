# SMS Background Processing Fix

This document explains the changes made to fix the issue with SMS processing when the app is closed.

## Problem

When the app is closed, the SMS receiver was receiving messages but couldn't process them because the `SmsReceiverPlugin` instance was null. The log showed:

```
SmsBroadcastReceiver: SMS received broadcast detected
SmsBroadcastReceiver: SMS from: bKash, content: You have received Tk 5.90 from 01843574681...
SmsReceiverPlugin: SmsReceiverPlugin instance is null, cannot process SMS
```

## Solution

We've implemented a background processing service that can handle SMS messages even when the app is closed:

1. **Created a Background Service**: Added `SmsProcessingService.java`, a JobIntentService that processes SMS in the background.

2. **Enhanced the BroadcastReceiver**: Updated `SmsBroadcastReceiver.java` to start the background service when an SMS is received.

3. **Added API Configuration Storage**: Added a method to store API URL, token, and bank sender information in SharedPreferences.

4. **Implemented SMS Queuing**: Added functionality to store SMS messages that can't be processed immediately and process them when the app opens.

5. **Improved Error Handling and Logging**: Added comprehensive logging to help diagnose issues.

6. **Added App State Monitoring**: Added listeners to reinitialize the service when the app becomes active.

## Key Components

### SmsProcessingService

This service processes SMS messages in the background using stored API configuration. It:
- Normalizes sender information
- Matches against known bank senders
- Makes API calls to process transactions
- Stores SMS messages in a queue if they can't be processed immediately
- Processes queued messages when the app opens

### SmsBroadcastReceiver

The receiver now:
- Tries to forward SMS to the Capacitor plugin if the app is running
- Always starts the background service as a fallback
- Uses explicit intents with component names for reliability

### SmsReceiverPlugin

The plugin now:
- Stores API configuration in SharedPreferences
- Has better error handling and logging
- Provides a getInstance() method for easier access
- Processes pending SMS messages when loaded
- Exposes a method to manually process pending SMS messages

## How SMS Queuing Works

1. When an SMS is received and can't be processed (e.g., no API config available):
   - It's stored in SharedPreferences as a JSON array
   - Each SMS entry includes sender, message, and timestamp

2. When the app starts:
   - MainActivity checks for pending SMS messages
   - SmsReceiverPlugin also checks when loaded
   - When API config is set, it automatically processes pending messages

3. Processing flow:
   - Attempts to process each queued SMS
   - Successfully processed messages are removed from the queue
   - Failed messages remain in the queue for the next attempt

## How to Test

1. **Build and Install the App**:
   ```
   cd new-frontend
   npm run rebuild:android
   ```

2. **Set Up Bank Senders**:
   - Open the app and log in
   - Go to Settings > Bank SMS Settings
   - Add or verify bank senders

3. **Test with App Open**:
   - Keep the app open
   - Send a test SMS from a bank number
   - Verify it's processed correctly

4. **Test with App Closed**:
   - Force close the app (swipe it away from recent apps)
   - Send a test SMS from a bank number
   - Check the logs using `adb logcat | grep -E "SmsBroadcastReceiver|SmsProcessingService"`
   - Verify the SMS is added to the queue
   - Open the app and verify the queued SMS is processed

5. **Test Queuing**:
   - Force close the app
   - Turn off internet connection
   - Send a test SMS
   - Turn internet back on
   - Open the app
   - Verify the queued SMS is processed

## Debugging

If you encounter issues:

1. **Check Logs**:
   ```
   adb logcat | grep -E "SmsBroadcastReceiver|SmsProcessingService|SmsReceiverPlugin"
   ```

2. **Verify Permissions**:
   - Make sure SMS permissions are granted
   - Check Settings > Apps > Finmate > Permissions

3. **Check API Configuration**:
   - Make sure the app has successfully saved API config
   - Look for "API config saved to native plugin successfully" in logs

4. **Check Pending SMS Queue**:
   - Use the following command to check the SharedPreferences:
   ```
   adb shell "run-as com.finmate.app cat /data/data/com.finmate.app/shared_prefs/FinmateSmsPrefs.xml"
   ```

5. **Test API Manually**:
   - Use Postman to test the API endpoint directly
   - Verify the server is processing SMS correctly

## Implementation Details

### Background Processing Flow

1. SMS is received by `SmsBroadcastReceiver`
2. Receiver tries to forward to plugin and starts background service
3. Service loads config from SharedPreferences
4. Service normalizes sender and finds matching bank
5. Service makes API call to process the SMS
6. If processing fails, SMS is added to the queue
7. When app opens, queued messages are processed

### API Configuration Storage

The API configuration is saved at multiple points:
- When the app initializes
- When bank senders are updated
- When the SMS listener is started
- When the app becomes active after being in the background

This ensures the background service always has the latest configuration.

### SMS Queue Storage

SMS messages are stored in SharedPreferences as a JSON array with the following structure:
```json
[
  {
    "sender": "bKash",
    "message": "You have received Tk 5.90...",
    "timestamp": 1627384982123
  },
  ...
]
``` 