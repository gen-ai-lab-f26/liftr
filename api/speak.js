// Turns a coach reply into natural speech with ElevenLabs. Returns audio/mpeg.
// Needs ELEVENLABS_API_KEY. Optional: ELEVENLABS_VOICE_ID, ELEVENLABS_MODEL.
const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 20;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Use POST' }); return; }
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) { res.status(501).json({ error: 'Voice is not set up yet.' }); return; }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
  if (tooMany(ip)) { res.status(429).json({ error: 'Too many requests. Try again in a minute.' }); return; }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const text = String((body && body.text) || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  if (!text) { res.status(400).json({ error: 'No text' }); return; }

  const voice = /^[A-Za-z0-9]{10,40}$/.test(process.env.ELEVENLABS_VOICE_ID || '')
    ? process.env.ELEVENLABS_VOICE_ID
    : '21m00Tcm4TlvDq8ikWAM';
  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({
        text,
        model_id: process.env.ELEVENLABS_MODEL || 'eleven_flash_v2_5',
        voice_settings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
      }),
    });
    if (!r.ok) {
      console.error('elevenlabs error', r.status, (await r.text()).slice(0, 300));
      res.status(502).json({ error: 'Voice is unavailable right now.' });
      return;
    }
    const audio = Buffer.from(await r.arrayBuffer());
    res.setHeader('content-type', 'audio/mpeg');
    res.setHeader('cache-control', 'no-store');
    res.status(200).send(audio);
  } catch (e) {
    console.error('elevenlabs fetch failed', e && e.message);
    res.status(502).json({ error: 'Voice is unavailable right now.' });
  }
};
