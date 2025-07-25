-- Create the balance_adjustments table
CREATE TABLE public.balance_adjustments (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  house_id uuid NOT NULL,
  user_id uuid NOT NULL,
  amount numeric NOT NULL,
  adjustment_type text NOT NULL CHECK (adjustment_type = ANY (ARRAY['add'::text, 'reduce'::text, 'transfer_in'::text, 'transfer_out'::text])),
  description text,
  created_by uuid NOT NULL, -- Admin who made the adjustment
  reference_adjustment_id uuid, -- For linking transfer pairs
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT balance_adjustments_pkey PRIMARY KEY (id),
  CONSTRAINT balance_adjustments_house_id_fkey FOREIGN KEY (house_id) REFERENCES public.houses(id),
  CONSTRAINT balance_adjustments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT balance_adjustments_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id)
);

-- Create an index for faster queries
CREATE INDEX idx_balance_adjustments_house_id ON public.balance_adjustments(house_id);
CREATE INDEX idx_balance_adjustments_user_id ON public.balance_adjustments(user_id);

-- Create a function to get balance adjustments for a house
CREATE OR REPLACE FUNCTION get_balance_adjustments(house_id_param uuid)
RETURNS TABLE (
  user_id uuid,
  adjusted_balance numeric
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ba.user_id,
    COALESCE(SUM(ba.amount), 0) as adjusted_balance
  FROM 
    balance_adjustments ba
  WHERE 
    ba.house_id = house_id_param
  GROUP BY 
    ba.user_id;
END;
$$ LANGUAGE plpgsql;

-- Create a function to get combined balances (original + adjustments)
CREATE OR REPLACE FUNCTION get_combined_balances(house_id_param uuid)
RETURNS TABLE (
  user_id uuid,
  original_balance numeric,
  adjusted_balance numeric,
  final_balance numeric
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    hm.user_id,
    COALESCE(hm.balance, 0) as original_balance,
    COALESCE(ba.adjusted_balance, 0) as adjusted_balance,
    COALESCE(hm.balance, 0) + COALESCE(ba.adjusted_balance, 0) as final_balance
  FROM 
    house_members hm
  LEFT JOIN 
    (SELECT 
      user_id, 
      SUM(amount) as adjusted_balance 
     FROM 
      balance_adjustments 
     WHERE 
      house_id = house_id_param 
     GROUP BY 
      user_id
    ) ba ON hm.user_id = ba.user_id
  WHERE 
    hm.house_id = house_id_param;
END;
$$ LANGUAGE plpgsql; 