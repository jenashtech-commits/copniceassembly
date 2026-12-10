export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ message: 'Assistant not configured' });

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const authorization = req.headers.authorization || '';
  const accessToken = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(503).json({ message: 'Authentication service not configured' });
  }
  if (!accessToken) return res.status(401).json({ message: 'Sign-in required' });

  try {
    const userResponse = await fetch(supabaseUrl.replace(/\/$/, '') + '/auth/v1/user', {
      headers: { apikey: supabaseAnonKey, Authorization: 'Bearer ' + accessToken }
    });
    if (!userResponse.ok) return res.status(401).json({ message: 'A valid signed-in session is required' });

    const incoming = Array.isArray(req.body && req.body.messages) ? req.body.messages.slice(-12) : [];
    const messages = incoming
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content.slice(0, 8000) }] }))
      .filter(m => m.parts[0].text.trim());

    if (!messages.length || messages[messages.length - 1].role !== 'user') {
      return res.status(400).json({ message: 'A user message is required.' });
    }

    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
      {
        method: 'POST',
        headers: {
          'x-goog-api-key': apiKey,
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: 'You are the NIC Assembly Faith Assistant. Answer Bible and Christian faith questions with care, clarity, and humility. Distinguish biblical text from interpretation, cite Scripture references where useful, and do not claim to replace pastoral care or professional advice. Do not invent Bible quotations or claim certainty where Christians hold differing interpretations.'
            }]
          },
          contents: messages,
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 900
          }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      console.error('Gemini API error:', response.status, JSON.stringify(data).slice(0, 500));
      return res.status(response.status === 429 || response.status === 503 ? 503 : 502)
        .json({ message: 'The assistant is temporarily unavailable. Please try again later.' });
    }

    const reply = Array.isArray(data.candidates)
      ? data.candidates
          .flatMap(candidate => candidate.content && Array.isArray(candidate.content.parts) ? candidate.content.parts : [])
          .filter(part => typeof part.text === 'string')
          .map(part => part.text)
          .join('\n')
          .trim()
      : '';

    if (!reply) {
      return res.status(503).json({ message: 'The assistant could not prepare a response. Please try again.' });
    }
    return res.status(200).json({ reply });
  } catch (error) {
    console.error('Gemini assistant error:', error);
    return res.status(500).json({ message: 'The assistant is temporarily unavailable.' });
  }
}
