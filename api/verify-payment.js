export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const configured = Boolean(paystackSecret && supabaseUrl && serviceKey);
  if (req.method === "GET") return res.status(200).json({ ready: configured });
  if (req.method !== "POST") return res.status(405).json({ status: "error", message: "Method not allowed" });
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host || new URL(origin).host !== host) return res.status(403).json({ status: "error", message: "Request origin rejected." });
  if (!configured) return res.status(503).json({ status: "error", message: "Payment verification is not configured yet." });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const reference = String(body.reference || "").trim();
    if (!reference || reference.length > 120) return res.status(400).json({ status: "error", message: "Invalid payment reference." });
    const verify = await fetch("https://api.paystack.co/transaction/verify/" + encodeURIComponent(reference), {
      headers: { Authorization: "Bearer " + paystackSecret }
    });
    const result = await verify.json();
    const tx = result.data;
    if (!verify.ok || !result.status || !tx || tx.status !== "success" || tx.currency !== "GHS") {
      return res.status(400).json({ status: "error", message: "Payment could not be verified." });
    }
    const amount = Number(tx.amount) / 100;
    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ status: "error", message: "Invalid verified amount." });
    const fields = Array.isArray(tx.metadata?.custom_fields) ? tx.metadata.custom_fields : [];
    const meta = Object.fromEntries(fields.filter(x => x && x.variable_name).map(x => [x.variable_name, x.value]));
    const donorName = String(meta.donor || body.donor_name || "Anonymous").trim().slice(0, 120) || "Anonymous";
    const donorContact = String(meta.contact || body.donor_contact || tx.customer?.email || "").trim().slice(0, 160);
    const fund = String(meta.fund || body.fund || "General Offering").trim().slice(0, 100) || "General Offering";
    const write = await fetch(supabaseUrl.replace(/\/$/, "") + "/rest/v1/public_donations?on_conflict=reference", {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: "Bearer " + serviceKey,
        "Content-Type": "application/json",
        Prefer: "resolution=ignore-duplicates,return=representation"
      },
      body: JSON.stringify({
        donor_name: donorName,
        donor_contact: donorContact || null,
        fund,
        amount,
        currency: "GHS",
        reference,
        payment_status: "successful"
      })
    });
    const saved = await write.json();
    if (!write.ok) return res.status(502).json({ status: "error", message: "Payment verified, but recording the receipt failed. Please contact the assembly office with reference " + reference + "." });
    return res.status(200).json({ status: "success", amount, currency: "GHS", reference, saved: Array.isArray(saved) && saved.length > 0 });
  } catch (e) {
    return res.status(500).json({ status: "error", message: "Payment verification is temporarily unavailable." });
  }
}
