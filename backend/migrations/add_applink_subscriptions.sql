-- Applink Daily Subscription Schema for Fin-Mate
-- Run this SQL in your Supabase SQL Editor

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Local subscription mirror (single source of truth for entitlement checks; zero Applink calls on page loads)
CREATE TABLE IF NOT EXISTS user_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    subscriber_id TEXT UNIQUE, -- Opaque tel:-prefixed MSISDN or masked ID returned by Applink
    status TEXT NOT NULL DEFAULT 'UNREGISTERED'
        CHECK (status IN ('UNREGISTERED', 'INITIAL', 'REG_PENDING', 'REGISTERED', 'TRIAL', 'TEMPORARY_BLOCKED')),
    frequency TEXT NOT NULL DEFAULT 'daily',
    display_price_bdt DECIMAL(10, 2) NOT NULL DEFAULT 1.39,
    last_charged_at TIMESTAMP WITH TIME ZONE,
    last_charged_amount TEXT,
    last_confirmed_at TIMESTAMP WITH TIME ZONE,
    last_confirmed_source TEXT
        CHECK (last_confirmed_source IS NULL OR last_confirmed_source IN ('otp_verify', 'notification', 'reconcile', 'unregister')),
    consent_given_at TIMESTAMP WITH TIME ZONE,
    consent_channel TEXT,
    consent_disclosure_text TEXT,
    unsubscribed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 2. Server-side OTP sessions (reference_no NEVER leaves the backend)
CREATE TABLE IF NOT EXISTS applink_otp_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subscriber_msisdn TEXT NOT NULL,
    reference_no TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 5,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    request_ip TEXT,
    consent_channel TEXT,
    consent_disclosure_text TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 3. Inbound callback deduplication & audit log (password is ALWAYS stripped before insert)
CREATE TABLE IF NOT EXISTS applink_callback_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dedupe_key TEXT NOT NULL UNIQUE,
    event_type TEXT NOT NULL DEFAULT 'subscription_notification',
    subscriber_id TEXT,
    status TEXT,
    frequency TEXT,
    platform_timestamp TEXT,
    payload_sanitized JSONB NOT NULL DEFAULT '{}'::jsonb,
    received_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for fast entitlement lookup, rate-limiting, and reconciliation sweeps
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_subscriber_id ON user_subscriptions(subscriber_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_status_confirmed ON user_subscriptions(status, last_confirmed_at);

CREATE INDEX IF NOT EXISTS idx_applink_otp_sessions_user_created ON applink_otp_sessions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applink_otp_sessions_msisdn_created ON applink_otp_sessions(subscriber_msisdn, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applink_otp_sessions_ip_created ON applink_otp_sessions(request_ip, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_applink_callback_events_received ON applink_callback_events(received_at DESC);

-- Auto-update updated_at on user_subscriptions
CREATE OR REPLACE FUNCTION update_user_subscriptions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_user_subscriptions_updated_at ON user_subscriptions;
CREATE TRIGGER trg_user_subscriptions_updated_at
    BEFORE UPDATE ON user_subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_user_subscriptions_updated_at();

-- Enable RLS (backend uses service_role key; policies keep direct client access restricted)
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE applink_otp_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE applink_callback_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own subscription" ON user_subscriptions;
CREATE POLICY "Users can view their own subscription" ON user_subscriptions
    FOR SELECT USING (user_id = auth.uid());
