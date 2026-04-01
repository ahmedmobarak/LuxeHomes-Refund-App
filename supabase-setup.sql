-- Create refund_requests table
CREATE TABLE IF NOT EXISTS public.refund_requests (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name text NOT NULL,
  email text NOT NULL,
  booking_reference text NOT NULL,
  booking_date date NOT NULL,
  refund_reason text NOT NULL,
  additional_details text,
  file_url text,
  created_at timestamp with time zone DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_refund_requests_created_at ON public.refund_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_refund_requests_email ON public.refund_requests(email);

-- Enable Row Level Security (optional, but recommended)
ALTER TABLE public.refund_requests ENABLE ROW LEVEL SECURITY;

-- Create policy to allow inserts (adjust as needed for your security requirements)
CREATE POLICY "Allow anonymous inserts" ON public.refund_requests
  FOR INSERT
  WITH CHECK (true);

-- Create policy to allow reads (adjust as needed)
CREATE POLICY "Allow public reads" ON public.refund_requests
  FOR SELECT
  USING (true);
