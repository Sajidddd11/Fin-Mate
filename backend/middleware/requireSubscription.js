const subscriptionService = require('../services/subscriptionService');

/**
 * Entitlement middleware — reads local user_subscriptions mirror (zero Applink calls).
 * Must run after auth middleware.
 */
const requireSubscription = async (req, res, next) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: 'Authorization token required' });
    }

    const subscription = await subscriptionService.getUserSubscription(req.user.id);
    if (!subscription.isSubscribed) {
      return res.status(403).json({
        message: 'An active Fin-Mate Pro subscription (BDT 1.39/day) is required to use this feature.',
        code: 'SUBSCRIPTION_REQUIRED',
        subscriptionStatus: subscription.status,
      });
    }

    req.subscription = subscription;
    return next();
  } catch (error) {
    console.error('Subscription entitlement check failed:', error.message);
    return res.status(503).json({
      message: 'Unable to verify subscription status right now. Please try again shortly.',
      code: 'SUBSCRIPTION_CHECK_FAILED',
    });
  }
};

module.exports = requireSubscription;
