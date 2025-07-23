import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Verify user is authenticated
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser()

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        },
      )
    }

    // Get user profile to check role
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('role, email, id')
      .eq('user_id', user.id)
      .single()

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: 'Profile not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        },
      )
    }

    // Only vendors can create bills
    if (profile.role !== 'vendor') {
      return new Response(
        JSON.stringify({ error: 'Only vendors can create bills' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        },
      )
    }

    const { s3Key, filename, fileSize, contentType, customerEmail, amount, purchaseDate, metadata = {} } = await req.json()

    if (!s3Key || !filename || !customerEmail) {
      return new Response(
        JSON.stringify({ error: 'S3 key, filename, and customer email are required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        },
      )
    }

    // Get or create customer profile
    let customerProfile = null
    const { data: existingCustomer } = await supabaseClient
      .from('profiles')
      .select('id')
      .eq('email', customerEmail)
      .eq('role', 'customer')
      .single()

    if (existingCustomer) {
      customerProfile = existingCustomer
    }

    // Save bill metadata to Supabase
    const { data, error } = await supabaseClient
      .from('bills')
      .insert({
        user_id: user.id,
        vendor_id: profile.id,
        s3_key: s3Key,
        filename,
        file_size: fileSize,
        content_type: contentType,
        vendor_email: profile.email,
        customer_email: customerEmail,
        amount: amount ? parseFloat(amount) : null,
        purchase_date: purchaseDate ? new Date(purchaseDate).toISOString() : new Date().toISOString(),
        status: 'uploaded',
        metadata
      })
      .select()
      .single()

    if (error) {
      console.error('Error saving bill metadata:', error)
      return new Response(
        JSON.stringify({ error: 'Failed to save bill metadata', details: error.message }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        },
      )
    }

    // Update customer relationship if customer exists
    if (customerProfile) {
      const { error: customerError } = await supabaseClient
        .from('customers')
        .upsert({
          vendor_id: profile.id,
          customer_id: customerProfile.id,
          visit_count: 1,
          last_visit: new Date().toISOString()
        }, {
          onConflict: 'vendor_id,customer_id'
        })

      if (customerError) {
        console.error('Error updating customer relationship:', customerError)
      }
    }

    return new Response(
      JSON.stringify({ bill: data }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      },
    )

  } catch (error) {
    console.error('Error in save-bill-metadata:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      },
    )
  }
})