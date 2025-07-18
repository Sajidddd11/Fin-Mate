# Capacitor SMS Receiver Plugin

A Capacitor plugin for Android that uses a BroadcastReceiver to listen for incoming SMS messages.

## Installation

```bash
npm install capacitor-sms-receiver
npx cap sync
```

## Usage

```typescript
import { SmsReceiver } from 'capacitor-sms-receiver';

// Request permissions
const requestPermissions = async () => {
  const result = await SmsReceiver.requestPermissions();
  console.log('SMS permissions:', result);
};

// Listen for incoming SMS
SmsReceiver.addListener('smsReceived', (data) => {
  console.log('SMS received:', data);
  // data contains: address (sender), body (message text), date (timestamp)
});

// Clean up listeners when done
const cleanup = () => {
  SmsReceiver.removeAllListeners();
};
```

## API

### Methods

- `checkPermissions()`: Check if the app has SMS permissions
- `requestPermissions()`: Request SMS permissions
- `addListener(eventName: 'smsReceived', callback)`: Add a listener for SMS events
- `removeAllListeners()`: Remove all event listeners

### Events

- `smsReceived`: Triggered when an SMS is received. Returns an object with:
  - `address`: The sender's phone number
  - `body`: The SMS message content
  - `date`: Timestamp when the SMS was received

## Requirements

- Android only (iOS does not support SMS reading)
- Requires READ_SMS and RECEIVE_SMS permissions

## License

MIT 