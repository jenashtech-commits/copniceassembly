import webpush from 'web-push';

async function getSignedInUser(req, supabaseUrl, anonKey) {
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!token) return null;
  const response = await fetch(supabaseUrl.replace(/\/$/, '') + '/auth/v1/user', {
    headers: { apikey: anonKey, Authorization: 'Bearer ' + token }
  });
  if (!response.ok) return null;
  return response.json();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed' });
  }
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !anonKey || !serviceKey) {
    return res.status(503).json({ message: 'Push notification service is not configured.' });
  }
  try {
    const user = await getSignedInUser(req, supabaseUrl, anonKey);
    if (!user || !user.id) return res.status(401).json({ message: 'Please sign in again.' });

    const profileResponse = await fetch(
      supabaseUrl.replace(/\/$/, '') + '/rest/v1/profiles?id=eq.' + encodeURIComponent(user.id) + '&select=role',
      { headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey } }
    );
    const profiles = profileResponse.ok ? await profileResponse.json() : [];
    if (!profiles.length || String(profiles[0]?.role || '').trim().toLowerCase() !== 'admin') {
      return res.status(403).json({ message: 'Administrator access is required.' });
    }

    const settingsResponse = await fetch(
      supabaseUrl.replace(/\/$/, '') + '/rest/v1/push_settings?id=eq.1&select=public_key,private_key,subject',
      { headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey } }
    );
    if (!settingsResponse.ok) throw new Error('Could not load notification settings.');
    const settingsRows = await settingsResponse.json();
    const settings = settingsRows[0];
    if (!settings?.public_key || !settings?.private_key) {
      return res.status(503).json({ message: 'Push notifications have not been configured by an administrator yet.' });
    }
    const publicKey = settings.public_key;
    const privateKey = settings.private_key;
    const subject = settings.subject || 'mailto:copnicassembly@gmail.com';

    const body = req.body || {};
    const notificationKey = typeof body.notificationKey === 'string' ? body.notificationKey.trim().slice(0, 160) : '';
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 100) : '';
    const message = typeof body.body === 'string' ? body.body.trim().slice(0, 240) : '';
    const url = typeof body.url === 'string' && body.url.startsWith('/') ? body.url.slice(0, 300) : '/';
    if (!title || !message) return res.status(400).json({ message: 'A notification title and message are required.' });

    if (notificationKey) {
      const claimResponse = await fetch(
        supabaseUrl.replace(/\/$/, '') + '/rest/v1/push_notification_logs?on_conflict=notification_key',
        {
          method: 'POST',
          headers: {
            apikey: serviceKey,
            Authorization: 'Bearer ' + serviceKey,
            'Content-Type': 'application/json',
            Prefer: 'resolution=ignore-duplicates,return=representation'
          },
          body: JSON.stringify({ notification_key: notificationKey, title, created_by: user.id })
        }
      );
      if (!claimResponse.ok) throw new Error('Could not verify whether this notification was already sent.');
      const claimed = await claimResponse.json();
      if (!Array.isArray(claimed) || claimed.length === 0) {
        return res.status(200).json({ sent: 0, total: 0, duplicate: true });
      }
    }

    // Persist automatic event/flyer announcements in the public in-app inbox as well as sending push.
    if (notificationKey) {
      const category = url.includes('section=events') ? 'programme'
        : /^new announcement/i.test(title) ? 'announcement' : 'flyer';
      const inboxResponse = await fetch(
        supabaseUrl.replace(/\/$/, '') + '/rest/v1/app_notifications',
        {
          method: 'POST',
          headers: {
            apikey: serviceKey,
            Authorization: 'Bearer ' + serviceKey,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal'
          },
          body: JSON.stringify({
            notification_key: notificationKey,
            title,
            body: message,
            url,
            category,
            created_by: user.id
          })
        }
      );
      if (!inboxResponse.ok) {
        // Release the deduplication claim so a later retry can safely publish the inbox item.
        await fetch(
          supabaseUrl.replace(/\/$/, '') + '/rest/v1/push_notification_logs?notification_key=eq.' + encodeURIComponent(notificationKey),
          { method: 'DELETE', headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey } }
        ).catch(() => {});
        throw new Error('Could not save the in-app notification.');
      }
    }

    const listResponse = await fetch(
      supabaseUrl.replace(/\/$/, '') + '/rest/v1/push_subscriptions?select=id,endpoint,subscription',
      { headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey } }
    );
    if (!listResponse.ok) throw new Error('Could not load notification recipients.');
    const subscriptions = await listResponse.json();
    webpush.setVapidDetails(subject, publicKey, privateKey);
    const payload = JSON.stringify({ title, body: message, url, icon: '/icon-192.png', badge: '/icon-192.png' });
    let sent = 0, expired = [];
    const outcomes = await Promise.all(subscriptions.map(async item => {
      try {
        await webpush.sendNotification(item.subscription, payload, { TTL: 60 * 60 * 24 });
        sent++;
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) expired.push(item.id);
        else console.error('Push delivery failed:', error.statusCode || '', error.message);
      }
    }));
    void outcomes;
    if (expired.length) {
      await fetch(supabaseUrl.replace(/\/$/, '') + '/rest/v1/push_subscriptions?id=in.(' + expired.map(encodeURIComponent).join(',') + ')', {
        method: 'DELETE',
        headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey }
      });
    }
    return res.status(200).json({ sent, total: subscriptions.length });
  } catch (error) {
    console.error('Push send error:', error);
    return res.status(500).json({ message: 'Could not send notifications right now.' });
  }
}
