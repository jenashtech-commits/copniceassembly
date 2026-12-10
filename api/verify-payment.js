export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ status: 'error', message: 'Method not allowed' });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secretKey || !supabaseUrl || !serviceRoleKey) {
    return res.status(503).json({ status: 'error', message: 'Secure payment verification is not configured.' });
  }

  const body = req.body || {};
  const reference = typeof body.reference === 'string' ? body.reference.trim() : '';
  if (!reference || reference.length > 120) {
    return res.status(400).json({ status: 'error', message: 'A valid payment reference is required.' });
  }

  const donorName = typeof body.donor_name === 'string' ? body.donor_name.trim().slice(0, 120) : 'Anonymous';
  const donorContact = typeof body.donor_contact === 'string' ? body.donor_contact.trim().slice(0, 120) : '';
  const requestedFund = typeof body.fund === 'string' ? body.fund.trim().slice(0, 100) : '';

  try {
    const verifyResponse = await fetch('https://api.paystack.co/transaction/verify/' + encodeURIComponent(reference), {
      headers: { Authorization: 'Bearer ' + secretKey, Accept: 'application/json' }
    });
    const verification = await verifyResponse.json();
    if (!verifyResponse.ok || !verification.status || !verification.data) {
      return res.status(502).json({ status: 'error', message: 'Paystack could not verify this transaction.' });
    }

    const tx = verification.data;
    if (tx.status !== 'success' || tx.currency !== 'GHS' || !Number.isFinite(Number(tx.amount)) || Number(tx.amount) <= 0) {
      return res.status(400).json({ status: 'error', message: 'The transaction is not a successful Ghana cedi payment.' });
    }

    const metadataFields = Array.isArray(tx.metadata && tx.metadata.custom_fields) ? tx.metadata.custom_fields : [];
    const fundField = metadataFields.find(x => x && (x.variable_name === 'fund' || x.display_name === 'Fund'));
    const verifiedFund = (fundField && typeof fundField.value === 'string' ? fundField.value : requestedFund).trim().slice(0, 100) || 'General Offering';
    const amount = Number(tx.amount) / 100;

    const insertResponse = await fetch(supabaseUrl.replace(/\/$/, '') + '/rest/v1/donations?on_conflict=reference', {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: 'Bearer ' + serviceRoleKey,
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates,return=minimal'
      },
      body: JSON.stringify({
        donor_name: donorName || 'Anonymous',
        donor_contact: donorContact || null,
        fund: verifiedFund,
        amount,
        reference,
        status: 'success'
      })
    });
    if (!insertResponse.ok) {
      const detail = await insertResponse.text();
      console.error('Donation insert failed:', insertResponse.status, detail.slice(0, 500));
      return res.status(502).json({ status: 'error', message: 'Payment was verified, but recording the receipt failed. Please contact the assembly office with your reference.' });
    }

    return res.status(200).json({ status: 'success', amount, reference });
  } catch (error) {
    console.error('Payment verification error:', error);
    return res.status(500).json({ status: 'error', message: 'Payment verification is temporarily unavailable.' });
  }
}
