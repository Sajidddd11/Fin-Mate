-- Fix for the process_house_expense function to correctly calculate member balances
-- This matches the approach in the recalculate endpoint

-- Drop existing triggers first
DROP TRIGGER IF EXISTS house_expense_after_update ON house_expenses;
DROP TRIGGER IF EXISTS house_expense_after_insert ON house_expenses;

-- Replace the function with the corrected version
CREATE OR REPLACE FUNCTION process_house_expense()
RETURNS TRIGGER AS $$
DECLARE
  member_record RECORD;
  member_count INTEGER;
  share_per_member NUMERIC;
  creator_net_amount NUMERIC;
BEGIN
  -- If expense is approved, create balance transaction for the person who paid
  IF NEW.is_approved = TRUE AND (OLD IS NULL OR OLD.is_approved = FALSE) THEN
    -- Calculate the share per member
    SELECT COUNT(*) INTO member_count FROM house_members WHERE house_id = NEW.house_id;
    share_per_member := NEW.amount / member_count;
    
    -- Calculate net amount for the creator (total - their share)
    creator_net_amount := NEW.amount - share_per_member;
    
    -- Create balance transaction record
    INSERT INTO balance_transactions (
      house_id, 
      user_id, 
      amount, 
      description, 
      created_by, 
      transaction_type, 
      reference_id
    ) VALUES (
      NEW.house_id,
      NEW.created_by,
      NEW.amount,
      'Expense payment: ' || COALESCE(NEW.description, ''),
      NEW.approved_by,
      'expense',
      NEW.id
    );
    
    -- Update the balance of the person who paid (add only their net amount, not full amount)
    UPDATE house_members
    SET balance = balance + creator_net_amount
    WHERE house_id = NEW.house_id AND user_id = NEW.created_by;
    
    -- Distribute the expense to all other members
    FOR member_record IN 
      SELECT * FROM house_members WHERE house_id = NEW.house_id AND user_id != NEW.created_by
    LOOP
      -- Subtract from each member's balance (they owe money)
      UPDATE house_members
      SET balance = balance - share_per_member
      WHERE id = member_record.id;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate the triggers
CREATE TRIGGER house_expense_after_update
  AFTER UPDATE ON house_expenses
  FOR EACH ROW
  WHEN (NEW.is_approved = TRUE AND (OLD IS NULL OR OLD.is_approved = FALSE))
  EXECUTE FUNCTION process_house_expense();

CREATE TRIGGER house_expense_after_insert
  AFTER INSERT ON house_expenses
  FOR EACH ROW
  WHEN (NEW.is_approved = TRUE)
  EXECUTE FUNCTION process_house_expense();

-- Show a success message
DO $$
BEGIN
  RAISE NOTICE 'Successfully updated process_house_expense function and triggers';
END $$; 