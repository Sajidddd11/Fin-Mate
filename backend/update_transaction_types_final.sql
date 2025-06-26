-- Update the transaction_type enum in balance_transactions table
ALTER TABLE balance_transactions
DROP CONSTRAINT IF EXISTS balance_transactions_transaction_type_check;

-- Add the new transaction types
ALTER TABLE balance_transactions
ADD CONSTRAINT balance_transactions_transaction_type_check
CHECK (transaction_type IN ('income', 'expense', 'transfer', 'adjustment', 'payment'));

-- First check if columns exist and drop them if they do
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'balance_transactions' AND column_name = 'from_user_id') THEN
        ALTER TABLE balance_transactions DROP COLUMN from_user_id;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'balance_transactions' AND column_name = 'to_user_id') THEN
        ALTER TABLE balance_transactions DROP COLUMN to_user_id;
    END IF;
END $$;

-- Add new columns for transfer transactions (using text type)
ALTER TABLE balance_transactions
ADD COLUMN from_user_id text,
ADD COLUMN to_user_id text;

-- Remove existing constraints if they exist
ALTER TABLE balance_transactions
DROP CONSTRAINT IF EXISTS fk_from_user;

ALTER TABLE balance_transactions
DROP CONSTRAINT IF EXISTS fk_to_user;

-- Disable the trigger if it exists (we'll handle balance updates in code)
DROP TRIGGER IF EXISTS transfer_transaction_trigger ON balance_transactions;
DROP FUNCTION IF EXISTS handle_transfer_transaction();

-- Create an index on transaction_type for faster queries
CREATE INDEX IF NOT EXISTS idx_balance_transactions_type 
ON balance_transactions(transaction_type);

-- Create an index on house_id for faster queries
CREATE INDEX IF NOT EXISTS idx_balance_transactions_house_id 
ON balance_transactions(house_id);

-- Add a created_at column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'balance_transactions' AND column_name = 'created_at') THEN
        ALTER TABLE balance_transactions ADD COLUMN created_at TIMESTAMPTZ DEFAULT NOW();
    END IF;
END $$;

-- Add a function to update the created_at timestamp
CREATE OR REPLACE FUNCTION update_balance_transaction_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.created_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add a trigger to update the created_at timestamp
DROP TRIGGER IF EXISTS update_balance_transaction_timestamp ON balance_transactions;
CREATE TRIGGER update_balance_transaction_timestamp
BEFORE INSERT ON balance_transactions
FOR EACH ROW
EXECUTE FUNCTION update_balance_transaction_timestamp(); 