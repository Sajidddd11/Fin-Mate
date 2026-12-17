const dotenv = require('dotenv');

dotenv.config();

const ENDPOINT_ENV_VARS = {
  otpRequest: 'APPLINK_OTP_REQUEST_URL',
  otpVerify: 'APPLINK_OTP_VERIFY_URL',
  subscriptionSend: 'APPLINK_SUBSCRIPTION_SEND_URL',
  subscriptionQueryBase: 'APPLINK_SUBSCRIPTION_QUERY_BASE_URL',
  subscriptionChargingInfo: 'APPLINK_SUBSCRIPTION_CHARGING_INFO_URL',
};

function readTrimmedEnv(name) {
  const value = process.env[name];
  if (typeof value !== 'string') return '';
  return value.trim();
}

const cancelSmsText = readTrimmedEnv('APPLINK_CANCEL_SMS_TEXT') || null;
const cancelSmsShortcode = readTrimmedEnv('APPLINK_CANCEL_SMS_SHORTCODE') || null;
const cancelSmsClause =
  cancelSmsText && cancelSmsShortcode
    ? `by texting ${cancelSmsText} to ${cancelSmsShortcode}`
    : 'via Banglalink SMS';

const SUBSCRIPTION_PLAN = {
  appName: 'Finmate',
  appDescription: 'Finance management',
  name: 'Fin-Mate Pro',
  frequency: 'daily',
  baseAmountBdt: '1.00',
  displayPriceBdt: '1.39',
  currency: 'BDT',
  taxInclusive: true,
  cancelSmsText,
  cancelSmsShortcode,
  disclosureText: `I agree to subscribe to Fin-Mate Pro via Banglalink at BDT 1.39/day (BDT 1.00 + VAT/Tax, auto-renewing daily). I can cancel anytime from Fin-Mate Settings or ${cancelSmsClause}.`,
  features: [
    {
      id: 'ai_chatbot',
      name: 'FinmateAI Chatbot',
      description: 'Ask AI to track expenses, analyze spending, and manage your finances',
    },
    {
      id: 'bank_sync',
      name: 'Bank Synchronization',
      description: 'Automatic bank SMS parsing and transaction syncing',
    },
    {
      id: 'wallet',
      name: 'Physical Bluetooth Wallet',
      description: 'Connect and auto-sync your ESP32 hardware wallet',
    },
  ],
};

function getApplinkConfig() {
  const appId = readTrimmedEnv('APPLINK_APP_ID');
  const password = readTrimmedEnv('APPLINK_PASSWORD');

  const endpoints = {};
  for (const [key, envName] of Object.entries(ENDPOINT_ENV_VARS)) {
    const url = readTrimmedEnv(envName);
    if (url) {
      endpoints[key] = url;
    }
  }

  const allowedIpsRaw = readTrimmedEnv('APPLINK_CALLBACK_ALLOWED_IPS');
  const callbackAllowedIps = allowedIpsRaw
    ? allowedIpsRaw.split(',').map((ip) => ip.trim()).filter(Boolean)
    : [];

  return {
    appId,
    password,
    endpoints,
    callbackAllowedIps,
    timeoutMs: 15000,
    otpTtlSeconds: 300, // Applink OTP validity is 5 minutes
    otpMaxAttempts: 5,
  };
}

function isApplinkConfigured() {
  const cfg = getApplinkConfig();
  return Boolean(cfg.appId && cfg.password);
}

function requireCredentials() {
  const cfg = getApplinkConfig();
  if (!cfg.appId) {
    throw new Error('Missing required environment variable APPLINK_APP_ID.');
  }
  if (!cfg.password) {
    throw new Error('Missing required environment variable APPLINK_PASSWORD.');
  }
  return { appId: cfg.appId, password: cfg.password };
}

function requireEndpoint(serviceKey) {
  const envName = ENDPOINT_ENV_VARS[serviceKey];
  if (!envName) {
    throw new Error(`Unknown Applink service key: ${serviceKey}`);
  }
  const cfg = getApplinkConfig();
  const url = cfg.endpoints[serviceKey];
  if (!url) {
    throw new Error(
      `Applink service "${serviceKey}" is not enabled. Set ${envName} in backend/.env to enable it.`
    );
  }
  return url;
}

function describeConfig() {
  const cfg = getApplinkConfig();
  return {
    configured: Boolean(cfg.appId && cfg.password),
    appId: cfg.appId || null,
    password: cfg.password ? '***redacted***' : null,
    enabledServices: Object.keys(cfg.endpoints),
    callbackIpRestricted: cfg.callbackAllowedIps.length > 0,
  };
}

module.exports = {
  ENDPOINT_ENV_VARS,
  SUBSCRIPTION_PLAN,
  getApplinkConfig,
  isApplinkConfigured,
  requireCredentials,
  requireEndpoint,
  describeConfig,
};
