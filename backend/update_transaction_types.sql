-- Update the transaction_type enum in balance_transactions table
ALTER TABLE balance_transactions
DROP CONSTRAINT IF EXISTS balance_transactions_transaction_type_check;

-- Add the new transaction types
ALTER TABLE balance_transactions
ADD CONSTRAINT balance_transactions_transaction_type_check
CHECK (transaction_type IN ('income', 'expense', 'transfer', 'adjustment'));

-- Add new columns for transfer transactions (using text type instead of UUID)
ALTER TABLE balance_transactions
ADD COLUMN IF NOT EXISTS from_user_id text,
ADD COLUMN IF NOT EXISTS to_user_id text;

-- Remove existing constraints if they exist
ALTER TABLE balance_transactions
DROP CONSTRAINT IF EXISTS fk_from_user;

ALTER TABLE balance_transactions
DROP CONSTRAINT IF EXISTS fk_to_user;

-- For Supabase, we don't need to add foreign key constraints
-- The auth.users table is managed by Supabase and may not be directly accessible
-- Just add the columns without constraints

-- Create a function to handle transfer transactions
CREATE OR REPLACE FUNCTION handle_transfer_transaction()
RETURNS TRIGGER AS $$
BEGIN
    -- For transfer transactions, update both users' balances
    IF NEW.transaction_type = 'transfer' THEN
        -- Deduct from the source user (negative amount)
        UPDATE house_members
        SET balance = balance - ABS(NEW.amount)
        WHERE house_id = NEW.house_id AND user_id = NEW.from_user_id;
        
        -- Add to the destination user (positive amount)
        UPDATE house_members
        SET balance = balance + ABS(NEW.amount)
        WHERE house_id = NEW.house_id AND user_id = NEW.to_user_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a trigger for transfer transactions
DROP TRIGGER IF EXISTS transfer_transaction_trigger ON balance_transactions;

CREATE TRIGGER transfer_transaction_trigger
AFTER INSERT ON balance_transactions
FOR EACH ROW
WHEN (NEW.transaction_type = 'transfer')
EXECUTE FUNCTION handle_transfer_transaction(); 