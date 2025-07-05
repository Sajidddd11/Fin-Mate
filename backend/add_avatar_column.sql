-- Add avatar_url column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20);

-- Add index for phone_number if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_users_phone_number ON users(phone_number); 