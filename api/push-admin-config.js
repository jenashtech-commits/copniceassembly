import webpush from 'web-push';

async function getAdmin(req) {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!supabaseUrl || !anonKey || !serviceKey || !token) return null;
  const base = supabaseUrl.replace(/\/$/, '');
  const auth = await fetch(base + '/auth/v1/user', { headers: { apikey: anonKey, Authorization: 'Bearer ' + token } });
  if (!auth.ok) return null;
  const user = await auth.json();
  if (!user?.id) return null;
  const profile = await fetch(base + '/rest/v1/profiles?id=eq.' + encodeURIComponent(user.id) + '&select=role', {
    headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey }
  });
  const rows = profile.ok ? await profile.json() : [];
  if (!rows.length || rows[0].role !== 'admin') return null;
  return { userId: user.id, base, serviceKey };
}

async function readSettings(identity) {
  const response = await fetch(identity.base + '/rest/v1/push_settings?id=eq.1&select=id,public_key,subject,created_at', {
    headers: { apikey: identity.serviceKey, Authorization: 'Bearer ' + identity.serviceKey }
  });
  if (!response.ok) throw new Error('Could not read notification settings.');
  const rows = await response.json();
  return rows[0] || null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ message: 'Method not allowed' });
  }
  try {
    const identity = await getAdmin(req);
    if (!identity) return res.status(403).json({ message: 'Administrator access is required.' });

    if (req.method === 'POST') {
      const existing = await readSettings(identity);
      if (!existing) {
        const keys = webpush.generateVAPIDKeys();
        const subject = 'mailto:copnicassembly@gmail.com';
        const save = await fetch(identity.base + '/rest/v1/push_settings?on_conflict=id', {
          method: 'POST',
          headers: {
            apikey: identity.serviceKey,
            Authorization: 'Bearer ' + identity.serviceKey,
            'Content-Type': 'application/json',
            Prefer: 'resolution=ignore-duplicates,return=minimal'
          },
          body: JSON.stringify({ id: 1, public_key: keys.publicKey, private_key: keys.privateKey, subject, created_by: identity.userId })
        });
        if (!save.ok) {
          const detail = await save.text();
          console.error('Could not save generated VAPID keys:', save.status, detail.slice(0, 300));
          throw new Error('The keys were generated but could not be saved securely.');
        }
      }
    }

    const settings = await readSettings(identity);
    const countResponse = await fetch(identity.base + '/rest/v1/push_subscriptions?select=id', {
      headers: { apikey: identity.serviceKey, Authorization: 'Bearer ' + identity.serviceKey, Prefer: 'count=exact' }
    });
    if (!countResponse.ok) throw new Error('Could not count registered devices.');
    const range = countResponse.headers.get('content-range') || '';
    const count = range.includes('/') ? Number(range.split('/').pop()) || 0 : (await countResponse.json()).length;
    return res.status(200).json({
      configured: !!settings,
      publicKey: settings?.public_key || null,
      subject: settings?.subject || 'mailto:copnicassembly@gmail.com',
      createdAt: settings?.created_at || null,
      registeredDevices: count
    });
  } catch (error) {
    console.error('Push admin configuration error:', error);
    return res.status(500).json({ message: error.message || 'Could not load notification settings.' });
  }
}
