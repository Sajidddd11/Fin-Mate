-- Add INSERT policy for users table
CREATE POLICY users_insert_policy ON users
  FOR INSERT WITH CHECK (true);

-- Alternative approach if you want to temporarily disable RLS for the users table
-- ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- If you want to bypass RLS for the service role
ALTER TABLE users FORCE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY; 