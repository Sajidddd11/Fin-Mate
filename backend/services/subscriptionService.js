const crypto = require('crypto');
const supabase = require('../config/supabase');
const {
  SUBSCRIPTION_PLAN,
  getApplinkConfig,
  isApplinkConfigured,
} = require('../config/applink');
const applinkClient = require('./applinkClient');

const ACTIVE_STATUSES = new Set(['REGISTERED', 'TRIAL']);
const PENDING_STATUSES = new Set(['INITIAL', 'REG_PENDING']);

// In-memory sync cooldown per user so client polling cannot hammer Applink
const lastSyncByUser = new Map();
const SYNC_COOLDOWN_PENDING_MS = 3000;
const SYNC_COOLDOWN_MS = 5000;

// OTP request rate limits (per 15 minutes)
const OTP_RATE_WINDOW_MINUTES = 15;
const OTP_MAX_PER_USER = 5;
const OTP_MAX_PER_NUMBER = 3;
const OTP_MAX_PER_IP = 10;

function isStatusActive(status) {
  return ACTIVE_STATUSES.has(applinkClient.normalizeSubscriptionStatus(status));
}

function parseApplinkDate(rawDate) {
  if (!rawDate || typeof rawDate !== 'string') return null;
  const trimmed = rawDate.trim();
  if (!trimmed) return null;

  // Format: "YYYY-MM-DD hh:mm:ss" (observed on getSubscriberChargingInfo)
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    const iso = `${trimmed.replace(' ', 'T')}+06:00`;
    const parsed = new Date(iso);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }

  // Format: 14 digits "YYYYMMDDHHmmss" (observed on notifications)
  if (/^\d{14}$/.test(trimmed)) {
    const iso = `${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)}T${trimmed.slice(8, 10)}:${trimmed.slice(10, 12)}:${trimmed.slice(12, 14)}+06:00`;
    const parsed = new Date(iso);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }

  // Format: 10 digits "yyMMddHHmm"
  if (/^\d{10}$/.test(trimmed)) {
    const iso = `20${trimmed.slice(0, 2)}-${trimmed.slice(2, 4)}-${trimmed.slice(4, 6)}T${trimmed.slice(6, 8)}:${trimmed.slice(8, 10)}:00+06:00`;
    const parsed = new Date(iso);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }

  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback.toISOString();
}

function formatSubscriptionResponse(row) {
  const status = row ? applinkClient.normalizeSubscriptionStatus(row.status) : 'UNREGISTERED';
  const isSubscribed = isStatusActive(status);

  return {
    isSubscribed,
    status,
    isPending: PENDING_STATUSES.has(status),
    subscriberIdMasked: row?.subscriber_id ? applinkClient.formatSubscriberDisplay(row.subscriber_id) : null,
    frequency: row?.frequency || SUBSCRIPTION_PLAN.frequency,
    lastChargedAt: row?.last_charged_at || null,
    lastChargedAmount: row?.last_charged_amount || null,
    lastConfirmedAt: row?.last_confirmed_at || null,
    lastConfirmedSource: row?.last_confirmed_source || null,
    consentGivenAt: row?.consent_given_at || null,
    unsubscribedAt: row?.unsubscribed_at || null,
    plan: SUBSCRIPTION_PLAN,
  };
}

/**
 * Read local mirrored entitlement. Makes ZERO Applink network calls.
 */
async function getUserSubscription(userId) {
  const { data, error } = await supabase
    .from('user_subscriptions')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return formatSubscriptionResponse(data);
}

/**
 * Step 1: Validate consent + rate limits, request OTP from Applink, store referenceNo server-side.
 */
async function initiateOtpSubscription(userId, phoneNumber, options = {}) {
  const {
    consentAccepted = false,
    channel = 'web_otp',
    clientMeta = null,
    requestIp = null,
  } = options;

  if (!consentAccepted) {
    const err = new Error(
      `Explicit consent is required before subscribing (BDT ${SUBSCRIPTION_PLAN.displayPriceBdt}/day, auto-renewing daily).`
    );
    err.status = 400;
    err.code = 'CONSENT_REQUIRED';
    throw err;
  }

  let normalizedMsisdn;
  try {
    normalizedMsisdn = applinkClient.normalizeTelAddress(phoneNumber);
  } catch (validationErr) {
    validationErr.status = 400;
    validationErr.code = 'INVALID_PHONE_NUMBER';
    throw validationErr;
  }

  // Prevent a number already actively bound to another Fin-Mate account from being hijacked
  const { data: existingOwner, error: ownerErr } = await supabase
    .from('user_subscriptions')
    .select('user_id, status')
    .eq('subscriber_id', normalizedMsisdn)
    .maybeSingle();

  if (ownerErr) throw ownerErr;
  if (existingOwner && existingOwner.user_id !== userId && isStatusActive(existingOwner.status)) {
    const err = new Error('This Banglalink number is already actively subscribed on another Fin-Mate account.');
    err.status = 409;
    err.code = 'NUMBER_IN_USE';
    throw err;
  }

  // Enforce per-user, per-number, and per-IP OTP rate limits
  const windowStart = new Date(Date.now() - OTP_RATE_WINDOW_MINUTES * 60 * 1000).toISOString();

  const [userCountRes, numberCountRes, ipCountRes] = await Promise.all([
    supabase
      .from('applink_otp_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', windowStart),
    supabase
      .from('applink_otp_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('subscriber_msisdn', normalizedMsisdn)
      .gte('created_at', windowStart),
    requestIp
      ? supabase
          .from('applink_otp_sessions')
          .select('id', { count: 'exact', head: true })
          .eq('request_ip', requestIp)
          .gte('created_at', windowStart)
      : Promise.resolve({ count: 0, error: null }),
  ]);

  if (userCountRes.error) throw userCountRes.error;
  if (numberCountRes.error) throw numberCountRes.error;
  if (ipCountRes.error) throw ipCountRes.error;

  if (
    (userCountRes.count || 0) >= OTP_MAX_PER_USER ||
    (numberCountRes.count || 0) >= OTP_MAX_PER_NUMBER ||
    (ipCountRes.count || 0) >= OTP_MAX_PER_IP
  ) {
    const err = new Error('Too many OTP requests. Please wait a few minutes before requesting another PIN.');
    err.status = 429;
    err.code = 'OTP_RATE_LIMITED';
    throw err;
  }

  // Call Applink /otp/request
  const otpResult = await applinkClient.requestOtp(normalizedMsisdn, {
    applicationMetaData: clientMeta || undefined,
  });

  if (!otpResult.referenceNo) {
    const err = new Error('Applink did not return a reference number for OTP verification.');
    err.status = 502;
    throw err;
  }

  const { otpTtlSeconds, otpMaxAttempts } = getApplinkConfig();
  const expiresAt = new Date(Date.now() + otpTtlSeconds * 1000).toISOString();

  const { data: sessionRow, error: insertErr } = await supabase
    .from('applink_otp_sessions')
    .insert({
      user_id: userId,
      subscriber_msisdn: normalizedMsisdn,
      reference_no: otpResult.referenceNo,
      attempts: 0,
      max_attempts: otpMaxAttempts,
      expires_at: expiresAt,
      request_ip: requestIp || null,
      consent_channel: channel,
      consent_disclosure_text: SUBSCRIPTION_PLAN.disclosureText,
    })
    .select('id, expires_at')
    .single();

  if (insertErr) throw insertErr;

  return {
    otpSessionId: sessionRow.id,
    expiresAt: sessionRow.expires_at,
    expiresInSeconds: otpTtlSeconds,
    maskedPhone: applinkClient.formatSubscriberDisplay(normalizedMsisdn),
  };
}

/**
 * Step 2: Verify PIN against server-side referenceNo, activate subscription, mirror locally.
 */
async function verifyOtpSubscription(userId, otpSessionId, otp) {
  if (!otpSessionId || !otp || !String(otp).trim()) {
    const err = new Error('OTP session ID and PIN code are required.');
    err.status = 400;
    err.code = 'INVALID_INPUT';
    throw err;
  }

  const { data: session, error: fetchErr } = await supabase
    .from('applink_otp_sessions')
    .select('*')
    .eq('id', otpSessionId)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!session) {
    const err = new Error('OTP session not found. Please request a new PIN.');
    err.status = 404;
    err.code = 'OTP_SESSION_NOT_FOUND';
    throw err;
  }

  if (session.used_at) {
    const err = new Error('This OTP has already been used. Please request a new PIN if needed.');
    err.status = 400;
    err.code = 'OTP_ALREADY_USED';
    throw err;
  }

  if (new Date(session.expires_at).getTime() <= Date.now()) {
    const err = new Error('Your OTP has expired (valid for 5 minutes). Please request a new PIN.');
    err.status = 400;
    err.code = 'OTP_EXPIRED';
    throw err;
  }

  if (session.attempts >= session.max_attempts) {
    const err = new Error('Maximum verification attempts reached. Please request a new PIN.');
    err.status = 429;
    err.code = 'OTP_MAX_ATTEMPTS';
    throw err;
  }

  const nextAttempts = session.attempts + 1;
  await supabase
    .from('applink_otp_sessions')
    .update({ attempts: nextAttempts })
    .eq('id', session.id);

  let verifyResult;
  try {
    verifyResult = await applinkClient.verifyOtp(session.reference_no, String(otp).trim());
  } catch (err) {
    if (err instanceof applinkClient.ApplinkError) {
      if (err.statusCode === 'E1850') {
        const remaining = Math.max(0, session.max_attempts - nextAttempts);
        const invalidErr = new Error(
          remaining > 0
            ? `Invalid PIN. You have ${remaining} attempt(s) remaining.`
            : 'Invalid PIN. Maximum attempts reached — please request a new PIN.'
        );
        invalidErr.status = 400;
        invalidErr.code = 'INVALID_OTP';
        invalidErr.remainingAttempts = remaining;
        throw invalidErr;
      }
      if (err.statusCode === 'E1851') {
        await supabase
          .from('applink_otp_sessions')
          .update({ used_at: new Date().toISOString() })
          .eq('id', session.id);
        const expiredErr = new Error('The OTP has expired. Please request a new PIN.');
        expiredErr.status = 400;
        expiredErr.code = 'OTP_EXPIRED';
        throw expiredErr;
      }
      if (err.statusCode === 'E1855') {
        const refErr = new Error('Invalid OTP session reference. Please request a new PIN.');
        refErr.status = 400;
        refErr.code = 'INVALID_REFERENCE';
        throw refErr;
      }
    }
    throw err;
  }

  const nowIso = new Date().toISOString();
  const subscriberId = verifyResult.subscriberId || session.subscriber_msisdn;
  const status = verifyResult.subscriptionStatus;

  // Mark OTP session used
  await supabase
    .from('applink_otp_sessions')
    .update({ used_at: nowIso })
    .eq('id', session.id);

  // If this subscriber_id was previously attached to an unsubscribed row of another user, detach it cleanly
  await supabase
    .from('user_subscriptions')
    .update({ subscriber_id: null })
    .eq('subscriber_id', subscriberId)
    .neq('user_id', userId)
    .eq('status', 'UNREGISTERED');

  // Upsert local subscription mirror with recorded consent evidence
  const { data: updatedRow, error: upsertErr } = await supabase
    .from('user_subscriptions')
    .upsert(
      {
        user_id: userId,
        subscriber_id: subscriberId,
        status,
        frequency: SUBSCRIPTION_PLAN.frequency,
        display_price_bdt: Number(SUBSCRIPTION_PLAN.displayPriceBdt),
        last_confirmed_at: nowIso,
        last_confirmed_source: 'otp_verify',
        consent_given_at: nowIso,
        consent_channel: session.consent_channel || 'web_otp',
        consent_disclosure_text: session.consent_disclosure_text || SUBSCRIPTION_PLAN.disclosureText,
        unsubscribed_at: null,
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();

  if (upsertErr) throw upsertErr;

  // Live Applink /otp/verify often returns INITIAL while the 1.00 BDT (+ tax) charge completes asynchronously (~15-35s).
  // Schedule lightweight background sync checks so the local mirror flips to REGISTERED even if webhook delivery is delayed/local.
  if (PENDING_STATUSES.has(status)) {
    for (const delayMs of [6000, 18000, 35000]) {
      setTimeout(() => {
        getUserSubscription(userId)
          .then((current) => {
            if (current.isPending) {
              return syncUserSubscription(userId, { bypassCooldown: true });
            }
          })
          .catch((syncErr) => {
            console.warn('[Applink] Post-verify background sync skipped:', syncErr.message);
          });
      }, delayMs);
    }
  }

  return formatSubscriptionResponse(updatedRow);
}

/**
 * Sync one user's subscription state from Applink getSubscriberChargingInfo (rate-limited).
 */
async function syncUserSubscription(userId, { bypassCooldown = false } = {}) {
  const { data: row, error } = await supabase
    .from('user_subscriptions')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!row || !row.subscriber_id) {
    return formatSubscriptionResponse(row);
  }

  const lastSync = lastSyncByUser.get(userId) || 0;
  const cooldownMs = PENDING_STATUSES.has(row.status) ? SYNC_COOLDOWN_PENDING_MS : SYNC_COOLDOWN_MS;
  if (!bypassCooldown && Date.now() - lastSync < cooldownMs) {
    return formatSubscriptionResponse(row);
  }
  lastSyncByUser.set(userId, Date.now());

  let infoList;
  try {
    infoList = await applinkClient.getSubscriberChargingInfo([row.subscriber_id]);
  } catch (err) {
    // Applink returns E1951 ("Format of the address is invalid Or User Already UnRegistered")
    // when checking a subscriber who is already unsubscribed. Treat that as confirmed UNREGISTERED.
    if (err instanceof applinkClient.ApplinkError && err.statusCode === 'E1951') {
      const nowIso = new Date().toISOString();
      const { data: updatedRow, error: updateErr } = await supabase
        .from('user_subscriptions')
        .update({
          status: 'UNREGISTERED',
          last_confirmed_at: nowIso,
          last_confirmed_source: 'reconcile',
          unsubscribed_at: row.unsubscribed_at || nowIso,
        })
        .eq('user_id', userId)
        .select('*')
        .single();

      if (updateErr) throw updateErr;
      return formatSubscriptionResponse(updatedRow);
    }
    throw err;
  }

  const rowBare = row.subscriber_id.replace(/^tel:/i, '');
  const info =
    infoList.find((item) => {
      const itemBare = (item.subscriberId || '').replace(/^tel:/i, '');
      return item.subscriberId === row.subscriber_id || (itemBare && itemBare === rowBare);
    }) || infoList[0];

  if (!info) {
    return formatSubscriptionResponse(row);
  }

  if (info.statusCode === 'E1951') {
    const nowIso = new Date().toISOString();
    const { data: updatedRow, error: updateErr } = await supabase
      .from('user_subscriptions')
      .update({
        status: 'UNREGISTERED',
        last_confirmed_at: nowIso,
        last_confirmed_source: 'reconcile',
        unsubscribed_at: row.unsubscribed_at || nowIso,
      })
      .eq('user_id', userId)
      .select('*')
      .single();

    if (updateErr) throw updateErr;
    return formatSubscriptionResponse(updatedRow);
  }

  if (info.statusCode !== 'S1000') {
    return formatSubscriptionResponse(row);
  }

  const nowIso = new Date().toISOString();
  const updatePayload = {
    status: info.subscriptionStatus,
    last_confirmed_at: nowIso,
    last_confirmed_source: 'reconcile',
  };

  if (info.lastChargedDate) {
    updatePayload.last_charged_at = parseApplinkDate(info.lastChargedDate);
  }
  if (info.lastChargedAmount) {
    updatePayload.last_charged_amount = info.lastChargedAmount;
  }
  if (info.subscriptionStatus === 'UNREGISTERED' && !row.unsubscribed_at) {
    updatePayload.unsubscribed_at = nowIso;
  }

  const { data: updatedRow, error: updateErr } = await supabase
    .from('user_subscriptions')
    .update(updatePayload)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (updateErr) throw updateErr;
  return formatSubscriptionResponse(updatedRow);
}

/**
 * Unsubscribe user via Applink /subscription/send (action: "0") and update local mirror.
 */
async function unsubscribeUser(userId) {
  const { data: row, error } = await supabase
    .from('user_subscriptions')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!row || !row.subscriber_id) {
    return formatSubscriptionResponse(row);
  }

  let nextStatus = 'UNREGISTERED';
  try {
    const result = await applinkClient.unregister(row.subscriber_id);
    nextStatus = result.subscriptionStatus || 'UNREGISTERED';
  } catch (err) {
    // E1951 means user is already unregistered on Applink — mirror UNREGISTERED cleanly
    if (!(err instanceof applinkClient.ApplinkError && err.statusCode === 'E1951')) {
      throw err;
    }
  }

  const nowIso = new Date().toISOString();

  const { data: updatedRow, error: updateErr } = await supabase
    .from('user_subscriptions')
    .update({
      status: nextStatus,
      last_confirmed_at: nowIso,
      last_confirmed_source: 'unregister',
      unsubscribed_at: nextStatus === 'UNREGISTERED' ? nowIso : row.unsubscribed_at,
    })
    .eq('user_id', userId)
    .select('*')
    .single();

  if (updateErr) throw updateErr;
  return formatSubscriptionResponse(updatedRow);
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Strip sensitive password field from Subscriber Notification before ANY logging or storage.
 */
function sanitizeNotificationPayload(rawBody) {
  if (!rawBody || typeof rawBody !== 'object') return {};
  const sanitized = { ...rawBody };
  if ('password' in sanitized) {
    delete sanitized.password;
  }
  return sanitized;
}

/**
 * Process inbound Applink Subscriber Notification asynchronously (called AFTER acknowledging HTTP 200 S1000).
 */
async function processSubscriberNotification(rawBody) {
  const sanitized = sanitizeNotificationPayload(rawBody);
  const { appId, password } = getApplinkConfig();

  const subscriberId = typeof sanitized.subscriberId === 'string' ? sanitized.subscriberId.trim() : '';
  const statusRaw = typeof sanitized.status === 'string' ? sanitized.status.trim() : '';
  const incomingAppId = typeof sanitized.applicationId === 'string' ? sanitized.applicationId.trim() : '';
  const timeStamp = typeof sanitized.timeStamp === 'string' ? sanitized.timeStamp.trim() : '';
  const frequency = typeof sanitized.frequency === 'string' ? sanitized.frequency.trim() : SUBSCRIPTION_PLAN.frequency;

  if (!subscriberId || !statusRaw) {
    console.warn('[Applink][Notify] Ignoring malformed payload (missing subscriberId or status)');
    return { ignored: true, reason: 'malformed' };
  }

  if (appId && incomingAppId && incomingAppId !== appId) {
    console.warn('[Applink][Notify] Ignoring payload for mismatched applicationId:', incomingAppId);
    return { ignored: true, reason: 'wrong_app_id' };
  }

  if (password && typeof rawBody?.password === 'string' && !safeEqual(rawBody.password, password)) {
    console.warn('[Applink][Notify] Ignoring payload with mismatched password');
    return { ignored: true, reason: 'password_mismatch' };
  }

  const normalizedStatus = applinkClient.normalizeSubscriptionStatus(statusRaw);
  const dedupeKey = `${subscriberId}|${normalizedStatus}|${timeStamp}`;

  // Deduplicate on subscriberId + status + timeStamp
  const { error: insertEventErr } = await supabase.from('applink_callback_events').insert({
    dedupe_key: dedupeKey,
    event_type: 'subscription_notification',
    subscriber_id: subscriberId,
    status: normalizedStatus,
    frequency,
    platform_timestamp: timeStamp || null,
    payload_sanitized: sanitized,
  });

  if (insertEventErr) {
    // 23505 = unique_violation -> already processed duplicate delivery
    if (insertEventErr.code === '23505') {
      console.log('[Applink][Notify] Duplicate notification skipped:', {
        subscriber: applinkClient.maskAddress(subscriberId),
        status: normalizedStatus,
      });
      return { duplicate: true };
    }
    throw insertEventErr;
  }

  const nowIso = new Date().toISOString();
  const updatePayload = {
    status: normalizedStatus,
    frequency: frequency || SUBSCRIPTION_PLAN.frequency,
    last_confirmed_at: nowIso,
    last_confirmed_source: 'notification',
  };

  if (normalizedStatus === 'REGISTERED') {
    updatePayload.last_charged_at = parseApplinkDate(timeStamp) || nowIso;
    updatePayload.unsubscribed_at = null;
  } else if (normalizedStatus === 'UNREGISTERED') {
    updatePayload.unsubscribed_at = parseApplinkDate(timeStamp) || nowIso;
  }

  // Update matching subscription row (match raw, bare without tel:, with tel:, and normalized MSISDN)
  const bareId = subscriberId.replace(/^tel:/i, '').trim();
  const withTel = bareId ? `tel:${bareId}` : subscriberId;
  let normalizedCandidate = withTel;
  try {
    normalizedCandidate = applinkClient.normalizeTelAddress(subscriberId);
  } catch {
    // Keep opaque subscriberId as-is
  }

  const candidates = [...new Set([subscriberId, bareId, withTel, normalizedCandidate].filter(Boolean))];
  const { data: matchedRows, error: updateSubErr } = await supabase
    .from('user_subscriptions')
    .update(updatePayload)
    .in('subscriber_id', candidates)
    .select('id, user_id, status');

  if (updateSubErr) throw updateSubErr;

  await supabase
    .from('applink_callback_events')
    .update({ processed_at: new Date().toISOString() })
    .eq('dedupe_key', dedupeKey);

  console.log('[Applink][Notify] Processed:', {
    subscriber: applinkClient.maskAddress(subscriberId),
    status: normalizedStatus,
    matchedUsers: matchedRows?.length || 0,
  });

  return { processed: true, matchedUsers: matchedRows?.length || 0 };
}

/**
 * Periodic background reconciliation sweep (<= 10 MSISDNs per Applink call).
 */
async function reconcileStaleSubscriptions() {
  if (!isApplinkConfigured()) return { skipped: true };

  const staleCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: rows, error } = await supabase
    .from('user_subscriptions')
    .select('id, user_id, subscriber_id, status, last_confirmed_at, unsubscribed_at')
    .not('subscriber_id', 'is', null)
    .or(`status.in.(INITIAL,REG_PENDING),and(status.in.(REGISTERED,TRIAL,TEMPORARY_BLOCKED),last_confirmed_at.lt.${staleCutoff})`)
    .limit(50);

  if (error) {
    console.error('[Applink][Reconcile] Query failed:', error.message);
    return { error: error.message };
  }
  if (!rows || rows.length === 0) return { checked: 0, updated: 0 };

  const byBareId = new Map(
    rows.map((r) => [r.subscriber_id.replace(/^tel:/i, '').trim(), r])
  );
  let infoList = [];
  try {
    infoList = await applinkClient.getSubscriberChargingInfo(rows.map((r) => r.subscriber_id));
  } catch (err) {
    if (err instanceof applinkClient.ApplinkError && err.statusCode === 'E1951') {
      console.warn('[Applink][Reconcile] Batch returned E1951; falling back to per-user sync');
      let updated = 0;
      for (const r of rows) {
        try {
          await syncUserSubscription(r.user_id, { bypassCooldown: true });
          updated += 1;
        } catch (singleErr) {
          console.warn('[Applink][Reconcile] Single sync skipped:', singleErr.message);
        }
      }
      return { checked: rows.length, updated };
    }
    throw err;
  }

  let updated = 0;
  const nowIso = new Date().toISOString();
  for (const info of infoList) {
    const bareInfoId = (info.subscriberId || '').replace(/^tel:/i, '').trim();
    const row = byBareId.get(bareInfoId);
    if (!row) continue;

    if (info.statusCode === 'E1951') {
      const { error: patchErr } = await supabase
        .from('user_subscriptions')
        .update({
          status: 'UNREGISTERED',
          last_confirmed_at: nowIso,
          last_confirmed_source: 'reconcile',
          unsubscribed_at: row.unsubscribed_at || nowIso,
        })
        .eq('id', row.id);
      if (!patchErr) updated += 1;
      continue;
    }

    if (info.statusCode !== 'S1000') continue;

    const patch = {
      status: info.subscriptionStatus,
      last_confirmed_at: nowIso,
      last_confirmed_source: 'reconcile',
    };
    if (info.lastChargedDate) patch.last_charged_at = parseApplinkDate(info.lastChargedDate);
    if (info.lastChargedAmount) patch.last_charged_amount = info.lastChargedAmount;
    if (info.subscriptionStatus === 'UNREGISTERED' && !row.unsubscribed_at) {
      patch.unsubscribed_at = nowIso;
    }

    const { error: patchErr } = await supabase
      .from('user_subscriptions')
      .update(patch)
      .eq('id', row.id);

    if (!patchErr) updated += 1;
  }

  return { checked: rows.length, updated };
}

module.exports = {
  ACTIVE_STATUSES,
  PENDING_STATUSES,
  isStatusActive,
  sanitizeNotificationPayload,
  getUserSubscription,
  initiateOtpSubscription,
  verifyOtpSubscription,
  syncUserSubscription,
  unsubscribeUser,
  processSubscriberNotification,
  reconcileStaleSubscriptions,
};
