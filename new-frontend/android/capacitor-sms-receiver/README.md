# Capacitor SMS Receiver

A Capacitor plugin for Android that receives SMS messages and processes them even when the app is closed.

## Installation

```bash
npm install capacitor-sms-receiver
npx cap sync android
```

## API

<docgen-index>

* [`checkPermissions()`](#checkpermissions)
* [`requestPermissions()`](#requestpermissions)
* [`setApiConfig(...)`](#setapiconfig)
* [`addListener('smsReceived', ...)`](#addlistenersmsreceived)
* [`removeAllListeners()`](#removealllisteners)
* [Interfaces](#interfaces)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### checkPermissions()

```typescript
checkPermissions() => Promise<PermissionStatus>
```

Check if the app has SMS permissions.

**Returns:** <code>Promise&lt;PermissionStatus&gt;</code>

--------------------


### requestPermissions()

```typescript
requestPermissions() => Promise<PermissionStatus>
```

Request SMS permissions.

**Returns:** <code>Promise&lt;PermissionStatus&gt;</code>

--------------------


### setApiConfig(...)

```typescript
setApiConfig(options: { apiBaseUrl: string; token: string; bankSenders: string; }) => Promise<void>
```

Set the API configuration for background SMS processing.

| Param         | Type                                                                    | Description                                                   |
| ------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------- |
| **`options`** | <code>{ apiBaseUrl: string; token: string; bankSenders: string; }</code> | API configuration options for background SMS processing |

--------------------


### addListener('smsReceived', ...)

```typescript
addListener(eventName: 'smsReceived', listenerFunc: (data: SmsData) => void) => Promise<any>
```

Add a listener for SMS events.

| Param              | Type                                                  | Description                                     |
| ------------------ | ----------------------------------------------------- | ----------------------------------------------- |
| **`eventName`**    | <code>'smsReceived'</code>                            | Name of the event to listen for                 |
| **`listenerFunc`** | <code>(data: <a href="#smsdata">SmsData</a>) => void</code> | Callback function to run when event is triggered |

**Returns:** <code>Promise&lt;any&gt;</code>

--------------------


### removeAllListeners()

```typescript
removeAllListeners() => Promise<void>
```

Remove all listeners for this plugin.

**Returns:** <code>Promise&lt;void&gt;</code>

--------------------


### Interfaces


#### PermissionStatus

| Prop      | Type                                                        | Description                                |
| --------- | ----------------------------------------------------------- | ------------------------------------------ |
| **`sms`** | <code><a href="#permissionstate">PermissionState</a></code> | Permission state of receiving SMS messages |


#### SmsData

| Prop          | Type                | Description                                  |
| ------------- | ------------------- | -------------------------------------------- |
| **`address`** | <code>string</code> | The phone number that sent the SMS           |
| **`body`**    | <code>string</code> | The SMS message body                         |
| **`date`**    | <code>number</code> | The timestamp when the SMS was received      |

</docgen-api>

## Background Processing

This plugin includes background SMS processing capability, which means it can receive and process SMS messages even when the app is closed. This is particularly useful for applications that need to automatically process bank transaction SMS messages.

### How it works

1. When an SMS is received, the `SmsBroadcastReceiver` is triggered by the Android system
2. The receiver tries to forward the SMS to the Capacitor plugin if the app is running
3. If the app is closed, it starts a background service (`SmsProcessingService`) to process the SMS
4. The background service uses stored API configuration to send the SMS to your backend API

### Setting up background processing

To enable background processing, you need to:

1. Call `setApiConfig()` with your API URL, authentication token, and bank senders list
2. The plugin will store this configuration in SharedPreferences for use when the app is closed
3. When an SMS is received, it will be processed automatically

```typescript
// Example of setting up background processing
import { SmsReceiver } from 'capacitor-sms-receiver';

// Set API configuration for background processing
await SmsReceiver.setApiConfig({
  apiBaseUrl: 'https://your-api.com/api',
  token: 'your-auth-token',
  bankSenders: JSON.stringify([
    {
      bank_name: 'Example Bank',
      sender_number: 'EXBANK',
      api_key: 'bank-specific-api-key'
    }
  ])
});
```

## Permissions

This plugin requires the following Android permissions:

```xml
<uses-permission android:name="android.permission.RECEIVE_SMS" />
<uses-permission android:name="android.permission.READ_SMS" />
<uses-permission android:name="android.permission.INTERNET" />
```

## Notes

- This plugin only works on Android devices
- The app must be installed and have been run at least once for the background processing to work
- SMS permissions must be granted by the user 