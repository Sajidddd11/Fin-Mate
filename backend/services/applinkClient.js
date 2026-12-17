const axios = require('axios');
const {
  getApplinkConfig,
  requireCredentials,
  requireEndpoint,
} = require('../config/applink');

// Published Applink status-code classes (from catalog/applink-api.json)
const TRANSIENT_CODES = new Set(['E1318', 'E1319', 'E1341', 'E1601', 'E1602', 'E1603']);
const CONFIGURATION_CODES = new Set(['E1301', 'E1303', 'E1309', 'E1311', 'E1313', 'E1315', 'E1328', 'E1331']);
const USER_STATE_CODES = new Set(['E1317', 'E1326', 'E1342', 'E1343']);
const CLIENT_CODES = new Set(['E1308', 'E1312', 'E1325', 'E1334', 'E1335', 'E1337', 'E1850', 'E1851', 'E1855', 'E1856']);
const PENDING_CODES = new Set(['P1003']);

function classifyStatusCode(code) {
  if (code === 'S1000') return 'success';
  if (PENDING_CODES.has(code)) return 'pending';
  if (TRANSIENT_CODES.has(code)) return 'transient';
  if (CONFIGURATION_CODES.has(code)) return 'configuration';
  if (USER_STATE_CODES.has(code)) return 'user-state';
  if (CLIENT_CODES.has(code)) return 'client';
  return 'unknown';
}

class ApplinkError extends Error {
  constructor(statusCode, statusDetail, service, rawData = null) {
    super(statusDetail || `Applink ${service} failed with ${statusCode || 'UNKNOWN'}`);
    this.name = 'ApplinkError';
    this.statusCode = statusCode || 'UNKNOWN';
    this.statusDetail = statusDetail || 'Unknown Applink error';
    this.service = service;
    this.classification = classifyStatusCode(this.statusCode);
    this.retryable = this.classification === 'transient';
    this.isConfiguration = this.classification === 'configuration';
    this.isUserState = this.classification === 'user-state';
    this.isClient = this.classification === 'client';
    this.isPending = this.classification === 'pending';
    this.rawData = rawData;
  }
}

/**
 * Single boundary helper for Applink tel:-prefixed subscriber addresses.
 * Preserves masked/opaque tel: values verbatim; normalizes plain Bangladesh MSISDNs to tel:880XXXXXXXXXX.
 */
function normalizeTelAddress(input) {
  if (typeof input !== 'string') {
    throw new Error('Phone number / subscriberId must be a string');
  }
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('Phone number / subscriberId is required');
  }

  // Already tel:-prefixed
  if (/^tel:/i.test(trimmed)) {
    const rest = trimmed.slice(4).trim();
    if (!rest) {
      throw new Error('Invalid empty tel: address');
    }
    // If masked / opaque (contains letters or non-phone characters other than +/spaces/dashes)
    if (!/^[+\d\s\-()]+$/.test(rest)) {
      return `tel:${rest}`;
    }
    return normalizePlainMsisdn(rest);
  }

  // Bare opaque/masked subscriberId (no tel: prefix, e.g. Applink base64 token)
  if (!/^[+\d\s\-()]+$/.test(trimmed) && /^[A-Za-z0-9+/=_-]{16,}$/.test(trimmed)) {
    return `tel:${trimmed}`;
  }

  return normalizePlainMsisdn(trimmed);
}

function normalizePlainMsisdn(raw) {
  const digits = raw.replace(/[\s\-()+]/g, '');
  if (!/^\d+$/.test(digits)) {
    throw new Error('Invalid phone number format');
  }

  let normalized = digits;
  if (normalized.startsWith('00880')) {
    normalized = normalized.slice(2);
  } else if (normalized.startsWith('01') && normalized.length === 11) {
    normalized = `88${normalized}`;
  }

  if (!/^8801[3-9]\d{8}$/.test(normalized)) {
    throw new Error('Please enter a valid Bangladesh mobile number (e.g., 019XXXXXXXX or 88019XXXXXXXX)');
  }

  return `tel:${normalized}`;
}

/**
 * Compact masked subscriberId for logs — caps mask length so opaque tokens don't flood logs.
 */
function maskAddress(address) {
  if (!address || typeof address !== 'string') return '***';
  const clean = address.replace(/^tel:/i, '').trim();
  if (clean.length <= 6) return 'tel:***';
  const prefix = clean.slice(0, 3);
  const suffix = clean.slice(-3);
  const starCount = Math.min(7, Math.max(3, clean.length - 6));
  return `tel:${prefix}${'*'.repeat(starCount)}${suffix}`;
}

/**
 * Clean, short display label for UI (handles both plain BD MSISDNs and opaque Applink masked IDs).
 */
function formatSubscriberDisplay(address) {
  if (!address || typeof address !== 'string') return null;
  const clean = address.replace(/^tel:/i, '').trim();
  if (!clean) return null;

  // Plain Bangladesh MSISDN: 8801XXXXXXXXX -> +880 19****530
  if (/^8801[3-9]\d{8}$/.test(clean)) {
    return `+880 ${clean.slice(3, 5)}****${clean.slice(-3)}`;
  }

  // Opaque/encrypted Applink subscriber token -> compact readable ID
  if (clean.length > 14 || !/^\d+$/.test(clean)) {
    return `Masked (${clean.slice(0, 4)}…${clean.slice(-4)})`;
  }

  if (clean.length <= 6) return '***';
  return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
}

/**
 * Normalize Applink subscriptionStatus strings (e.g. "UNREGISTERED." -> "UNREGISTERED").
 */
function normalizeSubscriptionStatus(rawStatus) {
  if (!rawStatus || typeof rawStatus !== 'string') return 'UNREGISTERED';
  const cleaned = rawStatus.trim().replace(/\.+$/, '').toUpperCase();
  const known = ['REGISTERED', 'TRIAL', 'REG_PENDING', 'INITIAL', 'TEMPORARY_BLOCKED', 'UNREGISTERED'];
  for (const status of known) {
    if (cleaned === status || cleaned.startsWith(status)) {
      return status;
    }
  }
  return cleaned || 'UNREGISTERED';
}

function stripEmptyOptionalFields(obj) {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined || value === null) continue;
    if (typeof value === 'string' && value === '') continue;
    if (Array.isArray(value)) {
      if (value.length > 0) result[key] = value.map((item) => String(item));
      continue;
    }
    if (typeof value === 'object') {
      const nested = stripEmptyOptionalFields(value);
      if (Object.keys(nested).length > 0) result[key] = nested;
      continue;
    }
    result[key] = String(value);
  }
  return result;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Universal Applink JSON-over-HTTPS POST transport.
 * Injects credentials once, enforces timeout, never decides on HTTP status alone.
 */
async function post(service, url, body = {}, options = {}) {
  const { acceptedCodes = [], maxRetries = 0 } = options;
  const { appId, password } = requireCredentials();
  const { timeoutMs } = getApplinkConfig();

  const payload = {
    applicationId: appId,
    password,
    ...stripEmptyOptionalFields(body),
  };

  let attempt = 0;
  while (true) {
    try {
      const response = await axios.post(url, payload, {
        headers: {
          'Content-Type': 'application/json;charset=utf-8',
        },
        timeout: timeoutMs,
        validateStatus: () => true,
      });

      const data = response.data;
      if (!data || typeof data !== 'object') {
        const transportErr = new Error(
          `Applink ${service} returned non-JSON response (HTTP ${response.status})`
        );
        transportErr.isTransport = true;
        throw transportErr;
      }

      const statusCode = typeof data.statusCode === 'string' ? data.statusCode.trim() : '';
      const statusDetail = typeof data.statusDetail === 'string' ? data.statusDetail : '';

      // Log trace fields only — never password, otp, referenceNo, or unmasked subscriberId
      console.log('[Applink]', {
        service,
        httpStatus: response.status,
        statusCode: statusCode || 'MISSING',
        requestId: data.requestId || undefined,
      });

      if (statusCode === 'S1000' || acceptedCodes.includes(statusCode)) {
        return data;
      }

      const applinkError = new ApplinkError(statusCode, statusDetail, service, data);
      if (applinkError.isConfiguration) {
        console.error('[Applink][CONFIG_ERROR]', {
          service,
          statusCode: applinkError.statusCode,
          statusDetail: applinkError.statusDetail,
        });
      }

      if (applinkError.retryable && attempt < maxRetries) {
        attempt += 1;
        const backoff = Math.min(4000, 400 * Math.pow(2, attempt) + Math.floor(Math.random() * 200));
        await delay(backoff);
        continue;
      }

      throw applinkError;
    } catch (error) {
      if (error instanceof ApplinkError) {
        throw error;
      }

      const isTransientTransport =
        error.isTransport ||
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT' ||
        error.code === 'ECONNRESET' ||
        error.code === 'ENOTFOUND';

      if (isTransientTransport && attempt < maxRetries) {
        attempt += 1;
        const backoff = Math.min(4000, 400 * Math.pow(2, attempt) + Math.floor(Math.random() * 200));
        await delay(backoff);
        continue;
      }

      const wrapped = new Error(`Applink ${service} transport error: ${error.message}`);
      wrapped.isTransport = true;
      wrapped.cause = error;
      throw wrapped;
    }
  }
}

async function requestOtp(subscriberId, { applicationHash, applicationMetaData } = {}) {
  const url = requireEndpoint('otpRequest');
  const normalized = normalizeTelAddress(subscriberId);
  const body = { subscriberId: normalized };
  if (applicationHash) body.applicationHash = String(applicationHash);
  if (applicationMetaData && typeof applicationMetaData === 'object') {
    body.applicationMetaData = applicationMetaData;
  }

  const data = await post('otp-request', url, body, { maxRetries: 0 });
  return {
    version: data.version || '1.0',
    statusCode: data.statusCode,
    statusDetail: data.statusDetail || '',
    referenceNo: data.referenceNo ? String(data.referenceNo) : '',
    subscriberId: normalized,
  };
}

async function verifyOtp(referenceNo, otp) {
  const url = requireEndpoint('otpVerify');
  const data = await post(
    'otp-verify',
    url,
    {
      referenceNo: String(referenceNo),
      otp: String(otp).trim(),
    },
    { maxRetries: 0 }
  );

  return {
    version: data.version || '1.0',
    statusCode: data.statusCode,
    statusDetail: data.statusDetail || '',
    subscriptionStatus: normalizeSubscriptionStatus(data.subscriptionStatus),
    subscriberId: data.subscriberId ? String(data.subscriberId) : '',
  };
}

async function unregister(subscriberId) {
  const url = requireEndpoint('subscriptionSend');
  const normalized = normalizeTelAddress(subscriberId);
  const data = await post(
    'subscription-unregister',
    url,
    {
      subscriberId: normalized,
      action: '0',
    },
    { maxRetries: 0 }
  );

  return {
    version: data.version || '1.0',
    statusCode: data.statusCode,
    statusDetail: data.statusDetail || '',
    subscriptionStatus: normalizeSubscriptionStatus(data.subscriptionStatus),
  };
}

async function queryBaseSize() {
  const url = requireEndpoint('subscriptionQueryBase');
  const data = await post('subscription-query-base', url, {}, { maxRetries: 2 });
  return {
    version: data.version || '1.0',
    statusCode: data.statusCode,
    statusDetail: data.statusDetail || '',
    baseSize: Number.parseInt(String(data.baseSize ?? '0'), 10) || 0,
  };
}

/**
 * Look up subscription status + last charge details for up to 10 MSISDNs per request.
 * Handles both live key `subscriberInfo` and documented key `destinationResponses`.
 */
async function getSubscriberChargingInfo(subscriberIds) {
  const url = requireEndpoint('subscriptionChargingInfo');
  if (!Array.isArray(subscriberIds) || subscriberIds.length === 0) {
    return [];
  }

  const normalizedIds = subscriberIds.map((id) => normalizeTelAddress(id));
  const results = [];

  for (let i = 0; i < normalizedIds.length; i += 10) {
    const batch = normalizedIds.slice(i, i + 10);
    const data = await post(
      'subscription-charging-info',
      url,
      { subscriberIds: batch },
      { maxRetries: 2 }
    );

    const entries = Array.isArray(data.subscriberInfo)
      ? data.subscriberInfo
      : Array.isArray(data.destinationResponses)
        ? data.destinationResponses
        : [];

    for (const entry of entries) {
      results.push({
        subscriberId: entry.subscriberId ? String(entry.subscriberId) : '',
        subscriptionStatus: normalizeSubscriptionStatus(entry.subscriptionStatus),
        lastChargedDate: entry.lastChargedDate || null,
        lastChargedAmount: entry.lastChargedAmount || null,
        numberType: entry.numberType || null,
        statusCode: entry.statusCode || data.statusCode,
        statusDetail: entry.statusDetail || '',
      });
    }
  }

  return results;
}

module.exports = {
  ApplinkError,
  classifyStatusCode,
  normalizeTelAddress,
  maskAddress,
  formatSubscriberDisplay,
  normalizeSubscriptionStatus,
  requestOtp,
  verifyOtp,
  unregister,
  queryBaseSize,
  getSubscriberChargingInfo,
};
