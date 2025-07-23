-- Revert to email-based authentication
-- Update profiles table to use email instead of phone numbers
ALTER TABLE public.profiles DROP COLUMN phone_number;
ALTER TABLE public.profiles ADD COLUMN email TEXT NOT NULL DEFAULT '';

-- Update the unique constraint
ALTER TABLE public.profiles DROP CONSTRAINT profiles_phone_number_unique;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_email_unique UNIQUE (email);

-- Update bills table to use email instead of phone numbers
ALTER TABLE public.bills DROP COLUMN vendor_phone;
ALTER TABLE public.bills DROP COLUMN customer_phone;
ALTER TABLE public.bills ADD COLUMN vendor_email TEXT;
ALTER TABLE public.bills ADD COLUMN customer_email TEXT;

-- Update the handle_new_user function to work with email authentication
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, role, first_name, last_name, company_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'role', 'customer'),
    NEW.raw_user_meta_data ->> 'first_name',
    NEW.raw_user_meta_data ->> 'last_name',
    NEW.raw_user_meta_data ->> 'company_name'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop old indexes
DROP INDEX IF EXISTS idx_profiles_phone_number;
DROP INDEX IF EXISTS idx_bills_vendor_phone;
DROP INDEX IF EXISTS idx_bills_customer_phone;

-- Add new indexes for performance
CREATE INDEX idx_profiles_email ON public.profiles(email);
CREATE INDEX idx_bills_vendor_email ON public.bills(vendor_email);
CREATE INDEX idx_bills_customer_email ON public.bills(customer_email);

-- Update RLS policies to work with email addresses
DROP POLICY IF EXISTS "Vendors can view bills they created" ON public.bills;
DROP POLICY IF EXISTS "Customers can view their own bills" ON public.bills;
DROP POLICY IF EXISTS "Vendors can create bills" ON public.bills;
DROP POLICY IF EXISTS "Vendors can update their bills" ON public.bills;
DROP POLICY IF EXISTS "Vendors can delete their bills" ON public.bills;

-- Create new RLS policies for email-based access
CREATE POLICY "Vendors can view bills they created" 
ON public.bills 
FOR SELECT 
USING (
  vendor_email IN (
    SELECT email FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  )
);

CREATE POLICY "Customers can view their own bills" 
ON public.bills 
FOR SELECT 
USING (
  customer_email IN (
    SELECT email FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'customer'
  )
);

CREATE POLICY "Vendors can create bills" 
ON public.bills 
FOR INSERT 
WITH CHECK (
  vendor_email IN (
    SELECT email FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  )
);

CREATE POLICY "Vendors can update their bills" 
ON public.bills 
FOR UPDATE 
USING (
  vendor_email IN (
    SELECT email FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  )
);

CREATE POLICY "Vendors can delete their bills" 
ON public.bills 
FOR DELETE 
USING (
  vendor_email IN (
    SELECT email FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  )
);