export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host || new URL(origin).host !== host) return res.status(403).json({ error: "origin_rejected" });
  const key = process.env.OPENAI_API_KEY;
  if (!key) return res.status(503).json({ error: "not_configured" });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const messages = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
    const safe = messages
      .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .map(m => ({ role: m.role, content: m.content.slice(0, 1800) }));
    if (!safe.length || safe[safe.length - 1].role !== "user") return res.status(400).json({ error: "invalid_messages" });
    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are the NIC Assembly information assistant for The Church of Pentecost. Be warm, concise, biblically grounded, and honest. Do not invent service schedules, event details, church policies, or contact information. If information is not provided, direct the visitor to the assembly office." },
          ...safe
        ],
        temperature: 0.5,
        max_tokens: 700
      })
    });
    const data = await upstream.json();
    if (!upstream.ok) return res.status(502).json({ error: "assistant_unavailable" });
    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) return res.status(502).json({ error: "empty_response" });
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(500).json({ error: "server_error" });
  }
}
