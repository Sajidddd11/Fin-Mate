const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getApplinkConfig } = require('../config/applink');
const { ApplinkError } = require('../services/applinkClient');
const subscriptionService = require('../services/subscriptionService');

const CALLBACK_ACK = { statusCode: 'S1000', statusDetail: 'Success' };

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || '';
}

function mapApplinkRouteError(error) {
  if (error instanceof ApplinkError) {
    if (error.statusCode === 'E1343') {
      return {
        status: 400,
        body: {
          message: 'This number is not currently whitelisted for testing on Applink.',
          code: error.statusCode,
        },
      };
    }
    if (error.statusCode === 'E1317' || error.statusCode === 'E1325') {
      return {
        status: 400,
        body: {
          message: 'Please enter a valid Banglalink mobile number (e.g., 019XXXXXXXX or 014XXXXXXXX).',
          code: error.statusCode,
        },
      };
    }
    if (error.statusCode === 'E1326') {
      return {
        status: 400,
        body: {
          message: 'Insufficient Banglalink mobile balance. Please recharge and try again.',
          code: error.statusCode,
        },
      };
    }
    if (error.isConfiguration) {
      return {
        status: 503,
        body: {
          message: 'Subscription service is temporarily unavailable. Please try again later.',
          code: error.statusCode,
        },
      };
    }
    return {
      status: error.retryable ? 503 : 400,
      body: {
        message: error.statusDetail || 'Applink request failed. Please try again.',
        code: error.statusCode,
      },
    };
  }

  return {
    status: error.status || 500,
    body: {
      message: error.message || 'Internal server error',
      ...(error.code ? { code: error.code } : {}),
      ...(typeof error.remainingAttempts === 'number'
        ? { remainingAttempts: error.remainingAttempts }
        : {}),
    },
  };
}

/**
 * GET /api/subscription/status
 * Reads local mirrored subscription state (zero Applink network calls).
 */
router.get('/status', auth, async (req, res) => {
  try {
    const subscription = await subscriptionService.getUserSubscription(req.user.id);
    return res.json(subscription);
  } catch (error) {
    console.error('Error fetching subscription status:', error.message);
    return res.status(500).json({ message: 'Failed to fetch subscription status' });
  }
});

/**
 * POST /api/subscription/otp/request
 * Step 1: Record consent intent, validate rate limits, and request Banglalink OTP PIN.
 */
router.post('/otp/request', auth, async (req, res) => {
  try {
    const { phoneNumber, consentAccepted, channel, clientMeta } = req.body || {};
    const result = await subscriptionService.initiateOtpSubscription(req.user.id, phoneNumber, {
      consentAccepted: Boolean(consentAccepted),
      channel: channel === 'android_otp' ? 'android_otp' : 'web_otp',
      clientMeta: clientMeta && typeof clientMeta === 'object' ? clientMeta : null,
      requestIp: getClientIp(req),
    });

    return res.json({
      message: 'PIN sent to your Banglalink number. Valid for 5 minutes.',
      ...result,
    });
  } catch (error) {
    const mapped = mapApplinkRouteError(error);
    return res.status(mapped.status).json(mapped.body);
  }
});

/**
 * POST /api/subscription/otp/verify
 * Step 2: Verify PIN against server-side referenceNo and activate subscription.
 */
router.post('/otp/verify', auth, async (req, res) => {
  try {
    const { otpSessionId, otp } = req.body || {};
    const subscription = await subscriptionService.verifyOtpSubscription(
      req.user.id,
      otpSessionId,
      otp
    );

    return res.json({
      message: subscription.isSubscribed
        ? 'Fin-Mate Pro subscription is now active!'
        : 'PIN verified. Completing your Banglalink subscription activation...',
      subscription,
    });
  } catch (error) {
    const mapped = mapApplinkRouteError(error);
    return res.status(mapped.status).json(mapped.body);
  }
});

/**
 * POST /api/subscription/sync
 * Rate-limited status refresh against Applink getSubscriberChargingInfo.
 */
router.post('/sync', auth, async (req, res) => {
  try {
    const subscription = await subscriptionService.syncUserSubscription(req.user.id);
    return res.json({ subscription });
  } catch (error) {
    const mapped = mapApplinkRouteError(error);
    return res.status(mapped.status).json(mapped.body);
  }
});

/**
 * POST /api/subscription/unsubscribe
 * Opt the user out immediately via Applink /subscription/send (action: "0").
 */
router.post('/unsubscribe', auth, async (req, res) => {
  try {
    const subscription = await subscriptionService.unsubscribeUser(req.user.id);
    return res.json({
      message: 'You have been unsubscribed from Fin-Mate Pro.',
      subscription,
    });
  } catch (error) {
    const mapped = mapApplinkRouteError(error);
    return res.status(mapped.status).json(mapped.body);
  }
});

/**
 * POST /api/notify (primary, matches Finmate portal URL https://finmate.mooo.com/api/notify)
 * POST /api/subscription/notify (legacy alias)
 * Inbound Applink Subscriber Notification webhook.
 *
 * Rules enforced:
 * - Always acknowledge HTTP 200 {"statusCode":"S1000","statusDetail":"Success"} immediately.
 * - Process DB update asynchronously via setImmediate.
 * - Strip password field before any log or persistence.
 */
function handleNotifyWebhook(req, res) {
  const { callbackAllowedIps } = getApplinkConfig();
  const clientIp = getClientIp(req);

  if (callbackAllowedIps.length > 0 && !callbackAllowedIps.includes(clientIp)) {
    console.warn('[Applink][Notify] Ignored callback from unlisted IP:', clientIp);
    return res.status(200).json(CALLBACK_ACK);
  }

  const rawBody = req.body && typeof req.body === 'object' ? { ...req.body } : null;

  // Acknowledge first, work second
  res.status(200).json(CALLBACK_ACK);

  if (!rawBody) {
    return;
  }

  setImmediate(() => {
    subscriptionService.processSubscriberNotification(rawBody).catch((err) => {
      console.error('[Applink][Notify] Async processing failed:', err.message);
    });
  });
}

router.post('/notify', handleNotifyWebhook);

router.handleNotifyWebhook = handleNotifyWebhook;

module.exports = router;
