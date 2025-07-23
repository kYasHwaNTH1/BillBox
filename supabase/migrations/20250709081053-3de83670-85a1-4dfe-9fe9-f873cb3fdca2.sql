-- Add new tables for the BillBox dual-mode SaaS platform

-- First, add missing columns to existing profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS company_name TEXT,
ADD COLUMN IF NOT EXISTS first_name TEXT,
ADD COLUMN IF NOT EXISTS last_name TEXT;

-- Create stores table for vendor-owned stores
CREATE TABLE IF NOT EXISTS public.stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  store_name TEXT NOT NULL,
  store_description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create customers table for vendor-customer mapping
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  visit_count INTEGER DEFAULT 1,
  last_visit TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(vendor_id, customer_id)
);

-- Add missing columns to bills table
ALTER TABLE public.bills 
ADD COLUMN IF NOT EXISTS vendor_id UUID REFERENCES public.profiles(id),
ADD COLUMN IF NOT EXISTS amount NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS purchase_date TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Enable RLS on new tables
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Create updated_at trigger for stores
CREATE TRIGGER update_stores_updated_at
  BEFORE UPDATE ON public.stores
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- RLS Policies for stores table
CREATE POLICY "Vendors can view their own stores" 
  ON public.stores 
  FOR SELECT 
  USING (owner_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  ));

CREATE POLICY "Vendors can create their own stores" 
  ON public.stores 
  FOR INSERT 
  WITH CHECK (owner_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  ));

CREATE POLICY "Vendors can update their own stores" 
  ON public.stores 
  FOR UPDATE 
  USING (owner_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  ));

CREATE POLICY "Vendors can delete their own stores" 
  ON public.stores 
  FOR DELETE 
  USING (owner_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  ));

-- RLS Policies for customers table
CREATE POLICY "Vendors can view their customers" 
  ON public.customers 
  FOR SELECT 
  USING (vendor_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  ));

CREATE POLICY "Vendors can add customers" 
  ON public.customers 
  FOR INSERT 
  WITH CHECK (vendor_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  ));

CREATE POLICY "Vendors can update their customer records" 
  ON public.customers 
  FOR UPDATE 
  USING (vendor_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  ));

CREATE POLICY "Customers can view their vendor relationships" 
  ON public.customers 
  FOR SELECT 
  USING (customer_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'customer'
  ));

-- Update bills table RLS policies to include vendor_id
DROP POLICY IF EXISTS "Vendors can view bills they created" ON public.bills;
DROP POLICY IF EXISTS "Vendors can create bills" ON public.bills;
DROP POLICY IF EXISTS "Vendors can update their bills" ON public.bills;
DROP POLICY IF EXISTS "Vendors can delete their bills" ON public.bills;
DROP POLICY IF EXISTS "Customers can view their own bills" ON public.bills;

-- New RLS policies for bills with vendor_id support
CREATE POLICY "Vendors can view bills they created" 
  ON public.bills 
  FOR SELECT 
  USING (vendor_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  ));

CREATE POLICY "Vendors can create bills" 
  ON public.bills 
  FOR INSERT 
  WITH CHECK (vendor_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  ));

CREATE POLICY "Vendors can update their bills" 
  ON public.bills 
  FOR UPDATE 
  USING (vendor_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  ));

CREATE POLICY "Vendors can delete their bills" 
  ON public.bills 
  FOR DELETE 
  USING (vendor_id IN (
    SELECT id FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'vendor'
  ));

CREATE POLICY "Customers can view their own bills" 
  ON public.bills 
  FOR SELECT 
  USING (customer_email IN (
    SELECT email FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'customer'
  ));

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_stores_owner_id ON public.stores(owner_id);
CREATE INDEX IF NOT EXISTS idx_customers_vendor_id ON public.customers(vendor_id);
CREATE INDEX IF NOT EXISTS idx_customers_customer_id ON public.customers(customer_id);
CREATE INDEX IF NOT EXISTS idx_bills_vendor_id ON public.bills(vendor_id);
CREATE INDEX IF NOT EXISTS idx_bills_purchase_date ON public.bills(purchase_date);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);