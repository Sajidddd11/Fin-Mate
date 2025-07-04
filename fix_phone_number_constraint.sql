-- Drop the existing constraint
ALTER TABLE public.users 
DROP CONSTRAINT IF EXISTS check_phone_number_format;

-- Add the updated constraint that allows for 9 digits after +8801
ALTER TABLE public.users 
ADD CONSTRAINT check_phone_number_format 
CHECK (
  phone_number IS NULL OR 
  phone_number ~ '^\\+8801[0-9]{9}$'
);

-- Note: This expects phone numbers in the format +8801XXXXXXXXX
-- Where the total length is 13 characters ("+88" + 11 digits)
-- The 11 digits consist of "01" followed by 9 more digits

-- Alternatively, make the constraint more flexible to accept 9-10 digits after +8801
-- Uncomment the line below if you want this more flexible option instead
-- ALTER TABLE public.users ADD CONSTRAINT check_phone_number_format CHECK (phone_number IS NULL OR phone_number ~ '^\\+8801[0-9]{9,10}$'); 