import type { NextApiRequest, NextApiResponse } from 'next'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials')
}

const supabase = createClient(supabaseUrl, supabaseKey)

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const { fullName, email, bookingReference, bookingDate, refundReason, additionalDetails, fileUrl } = req.body

    // Validate required fields
    if (!fullName || !email || !bookingReference || !bookingDate || !refundReason) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    // Insert into Supabase
    const { data, error } = await supabase
      .from('refund_requests')
      .insert([
        {
          full_name: fullName,
          email,
          booking_reference: bookingReference,
          booking_date: bookingDate,
          refund_reason: refundReason,
          additional_details: additionalDetails,
          file_url: fileUrl,
          created_at: new Date().toISOString(),
        },
      ])
      .select()

    if (error) {
      console.error('Supabase error:', error)
      return res.status(500).json({ error: 'Failed to submit refund request' })
    }

    return res.status(200).json({ success: true, data })
  } catch (error) {
    console.error('API error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
