export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ message: 'Method not allowed' });
  }
  res.setHeader('Cache-Control', 'no-store');
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return res.status(503).json({ enabled: false, message: 'Push notifications are not configured yet.' });
  try {
    const response = await fetch(supabaseUrl.replace(/\/$/, '') + '/rest/v1/push_settings?id=eq.1&select=public_key', {
      headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey }
    });
    if (!response.ok) throw new Error('Could not load notification configuration.');
    const rows = await response.json();
    if (!rows.length || !rows[0].public_key) return res.status(503).json({ enabled: false, message: 'Push notifications are not configured yet.' });
    return res.status(200).json({ enabled: true, publicKey: rows[0].public_key });
  } catch (error) {
    console.error('Push public config error:', error);
    return res.status(500).json({ enabled: false, message: 'Notification configuration is temporarily unavailable.' });
  }
}
