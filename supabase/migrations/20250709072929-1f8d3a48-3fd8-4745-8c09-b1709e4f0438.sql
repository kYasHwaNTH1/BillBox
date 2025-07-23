-- Update profiles table to use phone numbers instead of emails
ALTER TABLE public.profiles DROP COLUMN email;
ALTER TABLE public.profiles ADD COLUMN phone_number TEXT NOT NULL DEFAULT '';

-- Update the unique constraint
ALTER TABLE public.profiles DROP CONSTRAINT profiles_user_id_key;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_phone_number_unique UNIQUE (phone_number);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_id_unique UNIQUE (user_id);

-- Update bills table to include vendor and customer phone numbers
ALTER TABLE public.bills ADD COLUMN vendor_phone TEXT;
ALTER TABLE public.bills ADD COLUMN customer_phone TEXT;

-- Update the handle_new_user function to work with phone authentication
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, phone_number, role, first_name, last_name, company_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.phone, NEW.raw_user_meta_data ->> 'phone_number', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'role', 'customer'),
    NEW.raw_user_meta_data ->> 'first_name',
    NEW.raw_user_meta_data ->> 'last_name',
    NEW.raw_user_meta_data ->> 'company_name'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add indexes for performance
CREATE INDEX idx_profiles_phone_number ON public.profiles(phone_number);
CREATE INDEX idx_bills_vendor_phone ON public.bills(vendor_phone);
CREATE INDEX idx_bills_customer_phone ON public.bills(customer_phone);

-- Update RLS policies to work with phone numbers
DROP POLICY IF EXISTS "Users can view their own bills" ON public.bills;
DROP POLICY IF EXISTS "Users can create their own bills" ON public.bills;
DROP POLICY IF EXISTS "Users can update their own bills" ON public.bills;
DROP POLICY IF EXISTS "Users can delete their own bills" ON public.bills;

-- Create new RLS policies for phone-based access
CREATE POLICY "Vendors can view bills they created" 
ON public.bills 
FOR SELECT 
USING (
  vendor_phone IN (
    SELECT phone_number FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  )
);

CREATE POLICY "Customers can view their own bills" 
ON public.bills 
FOR SELECT 
USING (
  customer_phone IN (
    SELECT phone_number FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'customer'
  )
);

CREATE POLICY "Vendors can create bills" 
ON public.bills 
FOR INSERT 
WITH CHECK (
  vendor_phone IN (
    SELECT phone_number FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  )
);

CREATE POLICY "Vendors can update their bills" 
ON public.bills 
FOR UPDATE 
USING (
  vendor_phone IN (
    SELECT phone_number FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  )
);

CREATE POLICY "Vendors can delete their bills" 
ON public.bills 
FOR DELETE 
USING (
  vendor_phone IN (
    SELECT phone_number FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  )
);