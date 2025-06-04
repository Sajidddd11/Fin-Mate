-- Create users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create accounts table
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  balance DECIMAL(15, 2) NOT NULL DEFAULT 0,
  initial_balance DECIMAL(15, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create transactions table
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  amount DECIMAL(15, 2) NOT NULL,
  description TEXT,
  category TEXT,
  date TIMESTAMP WITH TIME ZONE NOT NULL,
  from_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  to_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT check_accounts CHECK (
    (type = 'income' AND from_account_id IS NULL AND to_account_id IS NOT NULL) OR
    (type = 'expense' AND from_account_id IS NOT NULL AND to_account_id IS NULL) OR
    (type = 'transfer' AND from_account_id IS NOT NULL AND to_account_id IS NOT NULL)
  )
);

-- Create indexes for better performance
CREATE INDEX idx_accounts_user_id ON accounts(user_id);
CREATE INDEX idx_transactions_from_account_id ON transactions(from_account_id);
CREATE INDEX idx_transactions_to_account_id ON transactions(to_account_id);
CREATE INDEX idx_transactions_date ON transactions(date);

-- Create functions to update account balances
CREATE OR REPLACE FUNCTION increase_account_balance(p_account_id UUID, p_amount DECIMAL)
RETURNS VOID AS $$
BEGIN
  UPDATE accounts
  SET balance = balance + p_amount, updated_at = NOW()
  WHERE id = p_account_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION decrease_account_balance(p_account_id UUID, p_amount DECIMAL)
RETURNS VOID AS $$
BEGIN
  UPDATE accounts
  SET balance = balance - p_amount, updated_at = NOW()
  WHERE id = p_account_id;
END;
$$ LANGUAGE plpgsql;

-- Add Row Level Security (RLS) policies
-- Enable RLS on tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Create policies for users table
CREATE POLICY users_select_policy ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY users_update_policy ON users
  FOR UPDATE USING (auth.uid() = id);

-- Create policies for accounts table
CREATE POLICY accounts_select_policy ON accounts
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY accounts_insert_policy ON accounts
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY accounts_update_policy ON accounts
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY accounts_delete_policy ON accounts
  FOR DELETE USING (user_id = auth.uid());

-- Create policies for transactions table
CREATE POLICY transactions_select_policy ON transactions
  FOR SELECT USING (
    from_account_id IN (SELECT id FROM accounts WHERE user_id = auth.uid()) OR
    to_account_id IN (SELECT id FROM accounts WHERE user_id = auth.uid())
  );

CREATE POLICY transactions_insert_policy ON transactions
  FOR INSERT WITH CHECK (
    (from_account_id IS NULL OR from_account_id IN (SELECT id FROM accounts WHERE user_id = auth.uid())) AND
    (to_account_id IS NULL OR to_account_id IN (SELECT id FROM accounts WHERE user_id = auth.uid()))
  );

CREATE POLICY transactions_update_policy ON transactions
  FOR UPDATE USING (
    from_account_id IN (SELECT id FROM accounts WHERE user_id = auth.uid()) OR
    to_account_id IN (SELECT id FROM accounts WHERE user_id = auth.uid())
  );

CREATE POLICY transactions_delete_policy ON transactions
  FOR DELETE USING (
    from_account_id IN (SELECT id FROM accounts WHERE user_id = auth.uid()) OR
    to_account_id IN (SELECT id FROM accounts WHERE user_id = auth.uid())
  ); 