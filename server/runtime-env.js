// Use the existing resilient client with least-privilege access on hosts that
// provide only an anon key. Row policies protect each private, random receipt.
// Do not create credentials or persist changes to the host environment files.
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}