export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(503).json({ message: 'Assistant not configured' });

  const incoming = Array.isArray(req.body && req.body.messages) ? req.body.messages.slice(-12) : [];
  const messages = incoming
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 8000) }))
    .filter(m => m.content.trim());

  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({ message: 'A user message is required.' });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'claude-haiku-4-5-20251001',
        max_tokens: 1000,
        system: 'You are the NIC Assembly Faith Assistant. Answer Bible and Christian faith questions with care, clarity, and humility. Distinguish biblical text from interpretation, cite Scripture references where useful, and do not claim to replace pastoral care or professional advice.',
        messages
      })
    });
    const data = await response.json();
    if (!response.ok) {
      console.error('Anthropic API error:', response.status, JSON.stringify(data).slice(0, 500));
      return res.status(response.status === 429 ? 503 : 502).json({ message: 'The assistant is temporarily unavailable.' });
    }
    const reply = Array.isArray(data.content) ? data.content.filter(x => x.type === 'text').map(x => x.text).join('\n').trim() : '';
    return res.status(200).json({ reply });
  } catch (error) {
    console.error('AI assistant error:', error);
    return res.status(500).json({ message: 'The assistant is temporarily unavailable.' });
  }
}
