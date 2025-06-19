-- Fix for the process_house_expense function to correctly handle meal expenses
-- This ensures meal expenses are distributed based on meal attendance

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
  total_meal_units NUMERIC := 0;
  meal_cost_per_unit NUMERIC := 0;
  member_meal_units NUMERIC;
  member_share NUMERIC;
  settings_record RECORD;
  breakfast_factor NUMERIC := 1.0;
  lunch_factor NUMERIC := 1.0;
  dinner_factor NUMERIC := 1.0;
  start_date DATE;
  end_date DATE;
  attendance_record RECORD;
BEGIN
  -- If expense is approved, handle balance distribution
  IF NEW.is_approved = TRUE AND (OLD IS NULL OR OLD.is_approved = FALSE) THEN
    -- Create balance transaction record for the person who paid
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
      CASE 
        WHEN NEW.is_meal THEN 'Meal expense payment: ' || COALESCE(NEW.description, '')
        ELSE 'Expense payment: ' || COALESCE(NEW.description, '')
      END,
      COALESCE(NEW.approved_by, NEW.created_by),
      'expense',
      NEW.id
    );
    
    -- Get total number of members in the house
    SELECT COUNT(*) INTO member_count FROM house_members WHERE house_id = NEW.house_id;
    
    -- Handle differently based on expense type
    IF NEW.is_meal = TRUE THEN
      -- This is a meal expense - distribute based on meal attendance
      
      -- Get meal factors from house settings
      SELECT * INTO settings_record FROM house_settings WHERE house_id = NEW.house_id;
      IF FOUND THEN
        breakfast_factor := settings_record.breakfast_factor;
        lunch_factor := settings_record.lunch_factor;
        dinner_factor := settings_record.dinner_factor;
      END IF;
      
      -- Set date range for meal attendance (use the expense month)
      start_date := date_trunc('month', NEW.expense_date)::date;
      end_date := (date_trunc('month', NEW.expense_date) + interval '1 month' - interval '1 day')::date;
      
      -- Calculate total meal units for the month
      FOR member_record IN 
        SELECT * FROM house_members WHERE house_id = NEW.house_id
      LOOP
        member_meal_units := 0;
        
        -- Calculate meal units for this member
        FOR attendance_record IN
          SELECT * FROM meal_attendance 
          WHERE house_id = NEW.house_id 
            AND user_id = member_record.user_id
            AND meal_date BETWEEN start_date AND end_date
        LOOP
          IF attendance_record.breakfast THEN
            member_meal_units := member_meal_units + breakfast_factor;
          END IF;
          IF attendance_record.lunch THEN
            member_meal_units := member_meal_units + lunch_factor;
          END IF;
          IF attendance_record.dinner THEN
            member_meal_units := member_meal_units + dinner_factor;
          END IF;
        END LOOP;
        
        -- Add to total meal units
        total_meal_units := total_meal_units + member_meal_units;
        
        -- Store meal units for this member (using a temporary table)
        IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'temp_meal_units') THEN
          CREATE TEMP TABLE IF NOT EXISTS temp_meal_units (
            user_id UUID,
            meal_units NUMERIC
          );
        END IF;
        
        INSERT INTO temp_meal_units (user_id, meal_units)
        VALUES (member_record.user_id, member_meal_units);
      END LOOP;
      
      -- Calculate meal cost per unit (protect against division by zero)
      IF total_meal_units > 0 THEN
        meal_cost_per_unit := NEW.amount / total_meal_units;
      ELSE
        -- Fallback to equal distribution if no meal units
        meal_cost_per_unit := NEW.amount / member_count;
      END IF;
      
      -- Distribute expense based on meal units
      FOR member_record IN 
        SELECT hm.*, COALESCE(tmu.meal_units, 0) as meal_units 
        FROM house_members hm
        LEFT JOIN temp_meal_units tmu ON hm.user_id = tmu.user_id
        WHERE hm.house_id = NEW.house_id
      LOOP
        -- Calculate this member's share
        member_share := member_record.meal_units * meal_cost_per_unit;
        
        -- If this is the creator, they get credited with (amount - their share)
        IF member_record.user_id = NEW.created_by THEN
          UPDATE house_members
          SET balance = balance + (NEW.amount - member_share)
          WHERE id = member_record.id;
        ELSE
          -- Otherwise, deduct their share
          UPDATE house_members
          SET balance = balance - member_share
          WHERE id = member_record.id;
        END IF;
      END LOOP;
      
      -- Clean up temporary table
      DROP TABLE IF EXISTS temp_meal_units;
      
    ELSE
      -- This is a regular non-meal expense - divide equally
      share_per_member := NEW.amount / member_count;
      creator_net_amount := NEW.amount - share_per_member;
      
      -- Update the balance of the person who paid (add only their net amount)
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
  RAISE NOTICE 'Successfully updated process_house_expense function to handle meal expenses based on attendance';
END $$; 