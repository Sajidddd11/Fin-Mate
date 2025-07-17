export interface SmsReceiverPlugin {
  checkPermissions(): Promise<PermissionStatus>;
  requestPermissions(): Promise<PermissionStatus>;
  addListener(eventName: 'smsReceived', listenerFunc: (data: SmsData) => void): Promise<any>;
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