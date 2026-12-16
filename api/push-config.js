export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ message: 'Method not allowed' });
  }
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  if (!publicKey) return res.status(503).json({ enabled: false, message: 'Push notifications are not configured yet.' });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ enabled: true, publicKey });
}
