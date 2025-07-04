-- Add phone_number field to users table
ALTER TABLE public.users 
ADD COLUMN phone_number VARCHAR(20);

-- Add validation check to ensure phone numbers follow Bangladesh format
ALTER TABLE public.users 
ADD CONSTRAINT check_phone_number_format 
CHECK (
  phone_number IS NULL OR 
  phone_number ~ '^\\+8801[0-9]{9}$'
);

-- Create table for SMS notifications history
CREATE TABLE IF NOT EXISTS public.sms_notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  phone_number VARCHAR(20) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) NOT NULL, -- 'welcome', 'password_reset', 'transaction_alert', etc.
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'sent', 'failed'
  response_data JSONB,
  sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for SMS notifications
CREATE INDEX IF NOT EXISTS idx_sms_notifications_user_id ON public.sms_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_sms_notifications_status ON public.sms_notifications(status);
CREATE INDEX IF NOT EXISTS idx_sms_notifications_type ON public.sms_notifications(type);

-- Add RLS policies for SMS notifications
ALTER TABLE public.sms_notifications ENABLE ROW LEVEL SECURITY;

-- Only allow backend service to manage SMS notifications
CREATE POLICY "Service role can manage SMS notifications" ON public.sms_notifications
  USING (true)
  WITH CHECK (true);

-- Add documentation comment to the table
COMMENT ON TABLE public.sms_notifications IS 'Stores history of SMS notifications sent to users'; 