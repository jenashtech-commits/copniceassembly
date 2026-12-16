async function getUser(req) {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!supabaseUrl || !anonKey || !serviceKey || !token) return null;
  const response = await fetch(supabaseUrl.replace(/\/$/, '') + '/auth/v1/user', {
    headers: { apikey: anonKey, Authorization: 'Bearer ' + token }
  });
  if (!response.ok) return null;
  const user = await response.json();
  return user && user.id ? { id: user.id, supabaseUrl, serviceKey } : null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed' });
  }
  const identity = await getUser(req);
  if (!identity) return res.status(401).json({ message: 'Please sign in again.' });
  const body = req.body || {};
  const endpoint = typeof body.endpoint === 'string' ? body.endpoint : '';
  const enabled = body.enabled !== false;
  const base = identity.supabaseUrl.replace(/\/$/, '') + '/rest/v1/push_subscriptions';
  const headers = {
    apikey: identity.serviceKey,
    Authorization: 'Bearer ' + identity.serviceKey,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates,return=minimal'
  };
  try {
    if (!enabled) {
      if (!endpoint || endpoint.length > 3000) return res.status(400).json({ message: 'A valid subscription endpoint is required.' });
      const response = await fetch(base + '?endpoint=eq.' + encodeURIComponent(endpoint), {
        method: 'DELETE', headers
      });
      if (!response.ok) throw new Error('Could not remove notification subscription.');
      return res.status(200).json({ enabled: false });
    }
    const subscription = body.subscription;
    if (!subscription || typeof subscription.endpoint !== 'string' ||
        !subscription.keys || typeof subscription.keys.p256dh !== 'string' ||
        typeof subscription.keys.auth !== 'string' || subscription.endpoint.length > 3000) {
      return res.status(400).json({ message: 'A valid browser notification subscription is required.' });
    }
    const response = await fetch(base + '?on_conflict=endpoint', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        user_id: identity.id,
        endpoint: subscription.endpoint,
        subscription,
        user_agent: String(req.headers['user-agent'] || '').slice(0, 500),
        updated_at: new Date().toISOString()
      })
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error('Push subscription save failed:', response.status, detail.slice(0, 400));
      throw new Error('Could not save notification settings.');
    }
    return res.status(200).json({ enabled: true });
  } catch (error) {
    console.error('Push subscription error:', error);
    return res.status(500).json({ message: error.message || 'Notification setup failed.' });
  }
}
