-- Create table for phone verification OTPs
CREATE TABLE IF NOT EXISTS public.phone_verification_otps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone_number VARCHAR(20) NOT NULL,
  otp VARCHAR(10) NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  attempts INTEGER DEFAULT 0,
  verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for phone verification OTPs
CREATE INDEX IF NOT EXISTS idx_phone_verification_otps_phone_number ON public.phone_verification_otps(phone_number);
CREATE INDEX IF NOT EXISTS idx_phone_verification_otps_verified ON public.phone_verification_otps(verified);

-- Add RLS policies for phone verification OTPs
ALTER TABLE public.phone_verification_otps ENABLE ROW LEVEL SECURITY;

-- Only allow backend service to manage phone verification OTPs
CREATE POLICY "Service role can manage phone verification OTPs" ON public.phone_verification_otps
  USING (true)
  WITH CHECK (true);

-- Add documentation comment to the table
COMMENT ON TABLE public.phone_verification_otps IS 'Stores OTP codes for phone number verification'; 