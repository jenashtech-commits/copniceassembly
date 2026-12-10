export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ enabled: false, message: 'Method not allowed' });
  }

  const publicKey = process.env.PAYSTACK_PUBLIC_KEY;
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const enabled = Boolean(publicKey && secretKey && supabaseUrl && serviceRoleKey);
  return res.status(200).json(enabled ? { enabled: true, publicKey } : { enabled: false });
}
