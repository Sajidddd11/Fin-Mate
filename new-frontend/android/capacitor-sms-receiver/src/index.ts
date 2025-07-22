import { registerPlugin } from '@capacitor/core';

export interface SmsReceiverPlugin {
  checkPermissions(): Promise<PermissionStatus>;
  requestPermissions(): Promise<PermissionStatus>;
  addListener(eventName: 'smsReceived', listenerFunc: (data: SmsData) => void): Promise<any>;
  setApiConfig(options: {
    apiBaseUrl: string;
    token: string;
    bankSenders: string;
  }): Promise<void>;
  processPendingSms(): Promise<void>;
  removeAllListeners(): Promise<void>;
}

export interface PermissionStatus {
  sms: PermissionState;
}

export type PermissionState = 'prompt' | 'prompt-with-rationale' | 'granted' | 'denied';

export interface SmsData {
  address: string;
  body: string;
  date: number;
}

const SmsReceiver = registerPlugin<SmsReceiverPlugin>('SmsReceiver');

export { SmsReceiver }; 