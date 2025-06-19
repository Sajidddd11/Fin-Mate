-- Houses table
CREATE TABLE houses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  address TEXT,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- House members table
CREATE TABLE house_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  house_id UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_admin BOOLEAN DEFAULT FALSE,
  balance DECIMAL(15, 2) DEFAULT 0,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(house_id, user_id)
);

-- House settings table
CREATE TABLE house_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  house_id UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  breakfast_factor DECIMAL(3, 2) DEFAULT 1.0 CHECK (breakfast_factor BETWEEN 0.1 AND 1.0),
  lunch_factor DECIMAL(3, 2) DEFAULT 1.0 CHECK (lunch_factor BETWEEN 0.1 AND 1.0),
  dinner_factor DECIMAL(3, 2) DEFAULT 1.0 CHECK (dinner_factor BETWEEN 0.1 AND 1.0),
  breakfast_cutoff_time TIME DEFAULT '09:00:00',
  lunch_cutoff_time TIME DEFAULT '12:00:00',
  dinner_cutoff_time TIME DEFAULT '18:00:00',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(house_id)
);

-- House expenses table
CREATE TABLE house_expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  house_id UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount DECIMAL(15, 2) NOT NULL,
  description TEXT,
  is_meal BOOLEAN DEFAULT FALSE,
  is_approved BOOLEAN DEFAULT FALSE,
  approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  approved_at TIMESTAMP WITH TIME ZONE,
  expense_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Meal attendance table
CREATE TABLE meal_attendance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  house_id UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  meal_date DATE NOT NULL,
  breakfast BOOLEAN DEFAULT FALSE,
  lunch BOOLEAN DEFAULT FALSE,
  dinner BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(house_id, user_id, meal_date)
);

-- Balance transactions table
CREATE TABLE balance_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  house_id UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount DECIMAL(15, 2) NOT NULL,
  description TEXT,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('expense', 'payment', 'adjustment')),
  reference_id UUID, -- Can reference house_expenses.id
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_houses_created_by ON houses(created_by);
CREATE INDEX idx_house_members_house_id ON house_members(house_id);
CREATE INDEX idx_house_members_user_id ON house_members(user_id);
CREATE INDEX idx_house_expenses_house_id ON house_expenses(house_id);
CREATE INDEX idx_house_expenses_created_by ON house_expenses(created_by);
CREATE INDEX idx_meal_attendance_house_id_date ON meal_attendance(house_id, meal_date);
CREATE INDEX idx_meal_attendance_user_id ON meal_attendance(user_id);
CREATE INDEX idx_balance_transactions_house_id ON balance_transactions(house_id);
CREATE INDEX idx_balance_transactions_user_id ON balance_transactions(user_id);

-- Enable Row Level Security (RLS)
ALTER TABLE houses ENABLE ROW LEVEL SECURITY;
ALTER TABLE house_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE house_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE house_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE balance_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for houses
CREATE POLICY houses_select_policy ON houses
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = id
    )
  );

CREATE POLICY houses_insert_policy ON houses
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY houses_update_policy ON houses
  FOR UPDATE USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = id AND is_admin = true
    )
  );

CREATE POLICY houses_delete_policy ON houses
  FOR DELETE USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = id AND is_admin = true
    )
  );

-- RLS Policies for house_members
CREATE POLICY house_members_select_policy ON house_members
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id
    )
  );

CREATE POLICY house_members_insert_policy ON house_members
  FOR INSERT WITH CHECK (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id AND is_admin = true
    ) OR
    auth.uid() = user_id
  );

CREATE POLICY house_members_update_policy ON house_members
  FOR UPDATE USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id AND is_admin = true
    ) OR
    auth.uid() = user_id
  );

CREATE POLICY house_members_delete_policy ON house_members
  FOR DELETE USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id AND is_admin = true
    ) OR
    auth.uid() = user_id
  );

-- RLS Policies for house_settings
CREATE POLICY house_settings_select_policy ON house_settings
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id
    )
  );

CREATE POLICY house_settings_insert_policy ON house_settings
  FOR INSERT WITH CHECK (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id AND is_admin = true
    )
  );

CREATE POLICY house_settings_update_policy ON house_settings
  FOR UPDATE USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id AND is_admin = true
    )
  );

-- RLS Policies for house_expenses
CREATE POLICY house_expenses_select_policy ON house_expenses
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id
    )
  );

CREATE POLICY house_expenses_insert_policy ON house_expenses
  FOR INSERT WITH CHECK (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id
    )
  );

CREATE POLICY house_expenses_update_policy ON house_expenses
  FOR UPDATE USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id AND is_admin = true
    ) OR
    (auth.uid() = created_by AND is_approved = false)
  );

CREATE POLICY house_expenses_delete_policy ON house_expenses
  FOR DELETE USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id AND is_admin = true
    ) OR
    (auth.uid() = created_by AND is_approved = false)
  );

-- RLS Policies for meal_attendance
CREATE POLICY meal_attendance_select_policy ON meal_attendance
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id
    )
  );

CREATE POLICY meal_attendance_insert_policy ON meal_attendance
  FOR INSERT WITH CHECK (
    auth.uid() = user_id OR
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id AND is_admin = true
    )
  );

CREATE POLICY meal_attendance_update_policy ON meal_attendance
  FOR UPDATE USING (
    auth.uid() = user_id OR
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id AND is_admin = true
    )
  );

-- RLS Policies for balance_transactions
CREATE POLICY balance_transactions_select_policy ON balance_transactions
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id
    )
  );

CREATE POLICY balance_transactions_insert_policy ON balance_transactions
  FOR INSERT WITH CHECK (
    auth.uid() IN (
      SELECT user_id FROM house_members WHERE house_id = house_id AND is_admin = true
    )
  );

-- Functions for house expense management
CREATE OR REPLACE FUNCTION process_house_expense()
RETURNS TRIGGER AS $$
DECLARE
  member_record RECORD;
  member_count INTEGER;
  share_per_member NUMERIC;
BEGIN
  -- If expense is approved, create balance transaction for the person who paid
  IF NEW.is_approved = TRUE AND (OLD IS NULL OR OLD.is_approved = FALSE) THEN
    -- Credit the person who paid for the expense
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
    
    -- Update the balance of the person who paid (add to their balance as they are owed money)
    UPDATE house_members
    SET balance = balance + NEW.amount
    WHERE house_id = NEW.house_id AND user_id = NEW.created_by;
    
    -- Calculate the share per member (excluding the person who paid)
    SELECT COUNT(*) INTO member_count FROM house_members WHERE house_id = NEW.house_id;
    share_per_member := NEW.amount / member_count;
    
    -- Distribute the expense to all members (excluding the person who paid)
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

-- Trigger for house expense processing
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