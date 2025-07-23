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

    // Only vendors can upload bills
    if (profile.role !== 'vendor') {
      return new Response(
        JSON.stringify({ error: 'Only vendors can upload bills' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        },
      )
    }

    const { filename, contentType, customerEmail, amount, purchaseDate } = await req.json()

    if (!filename || !customerEmail) {
      return new Response(
        JSON.stringify({ error: 'Filename and customer email are required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        },
      )
    }

    // Create S3 key with email-based path: bills/{customer_email}/{vendor_email}/{filename}
    const timestamp = Date.now()
    const sanitizedCustomerEmail = customerEmail.replace(/[^a-zA-Z0-9@._-]/g, '')
    const sanitizedVendorEmail = profile.email.replace(/[^a-zA-Z0-9@._-]/g, '')
    const s3Key = `bills/${sanitizedCustomerEmail}/${sanitizedVendorEmail}/${timestamp}-${filename}`

    // AWS S3 configuration
    const AWS_ACCESS_KEY_ID = Deno.env.get('AWS_ACCESS_KEY_ID')
    const AWS_SECRET_ACCESS_KEY = Deno.env.get('AWS_SECRET_ACCESS_KEY')
    const AWS_S3_BUCKET = Deno.env.get('AWS_S3_BUCKET')
    const AWS_REGION = Deno.env.get('AWS_REGION')

    if (!AWS_ACCESS_KEY_ID || !AWS_SECRET_ACCESS_KEY || !AWS_S3_BUCKET || !AWS_REGION) {
      return new Response(
        JSON.stringify({ error: 'AWS credentials not configured' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        },
      )
    }

    // Generate presigned URL for S3 upload
    const isoTimestamp = new Date().toISOString().replace(/[:\-]|\.\d{3}/g, '')
    const date = isoTimestamp.substr(0, 8)
    
    // Create signing key
    const getSignatureKey = async (key: string, dateStamp: string, regionName: string, serviceName: string) => {
      const kDate = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode('AWS4' + key),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      )
      const kDateSig = await crypto.subtle.sign('HMAC', kDate, new TextEncoder().encode(dateStamp))
      
      const kRegion = await crypto.subtle.importKey(
        'raw',
        new Uint8Array(kDateSig),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      )
      const kRegionSig = await crypto.subtle.sign('HMAC', kRegion, new TextEncoder().encode(regionName))
      
      const kService = await crypto.subtle.importKey(
        'raw',
        new Uint8Array(kRegionSig),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      )
      const kServiceSig = await crypto.subtle.sign('HMAC', kService, new TextEncoder().encode(serviceName))
      
      const kSigning = await crypto.subtle.importKey(
        'raw',
        new Uint8Array(kServiceSig),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      )
      const kSigningSig = await crypto.subtle.sign('HMAC', kSigning, new TextEncoder().encode('aws4_request'))
      
      return new Uint8Array(kSigningSig)
    }

    const credential = `${AWS_ACCESS_KEY_ID}/${date}/${AWS_REGION}/s3/aws4_request`
    const algorithm = 'AWS4-HMAC-SHA256'
    
    const policy = {
      expiration: new Date(Date.now() + 3600000).toISOString(), // 1 hour
      conditions: [
        { bucket: AWS_S3_BUCKET },
        { key: s3Key },
        { 'Content-Type': contentType || 'application/pdf' },
        ['content-length-range', 0, 10485760], // 10MB max
        { 'x-amz-algorithm': algorithm },
        { 'x-amz-credential': credential },
        { 'x-amz-date': isoTimestamp }
      ]
    }

    const policyBase64 = btoa(JSON.stringify(policy))
    
    const signingKey = await getSignatureKey(AWS_SECRET_ACCESS_KEY, date, AWS_REGION, 's3')
    const signature = await crypto.subtle.sign(
      'HMAC',
      await crypto.subtle.importKey('raw', signingKey, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
      new TextEncoder().encode(policyBase64)
    )
    
    const signatureHex = Array.from(new Uint8Array(signature))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')

    const uploadUrl = `https://${AWS_S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com`
    
    const formData = {
      key: s3Key,
      'Content-Type': contentType || 'application/pdf',
      'x-amz-algorithm': algorithm,
      'x-amz-credential': credential,
      'x-amz-date': isoTimestamp,
      policy: policyBase64,
      'x-amz-signature': signatureHex
    }

    const uploadData = {
      uploadUrl,
      formData,
      s3Key,
      vendorId: profile.id,
      vendorEmail: profile.email,
      customerEmail,
      amount: amount || null,
      purchaseDate: purchaseDate || new Date().toISOString()
    }

    return new Response(
      JSON.stringify({ uploadData }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      },
    )

  } catch (error) {
    console.error('Error generating upload URL:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      },
    )
  }
})