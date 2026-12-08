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

let cachedVoice = '';

function tts(key, voice, model, text) {
  return fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: model, voice_settings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true } }),
  });
}

// First voice the account itself can use (premade or its own), skipping one that just failed.
async function accountVoice(key, skip) {
  try {
    const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': key } });
    if (!r.ok) { console.error('elevenlabs voices error', r.status); return ''; }
    const list = ((await r.json()).voices || []).filter((v) => v.voice_id && v.voice_id !== skip);
    const rank = (v) => (v.category === 'premade' ? 0 : v.category === 'cloned' || v.category === 'generated' ? 1 : 2);
    list.sort((a, b) => rank(a) - rank(b));
    return list.length ? list[0].voice_id : '';
  } catch (e) { return ''; }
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

  const model = process.env.ELEVENLABS_MODEL || 'eleven_flash_v2_5';
  const preferred = /^[A-Za-z0-9]{10,40}$/.test(process.env.ELEVENLABS_VOICE_ID || '') ? process.env.ELEVENLABS_VOICE_ID : '';
  try {
    let voice = preferred || cachedVoice || (await accountVoice(key)) || '21m00Tcm4TlvDq8ikWAM';
    let r = await tts(key, voice, model, text);
    if (r.status === 402 || r.status === 404) {
      // Free plans can't use library voices over the API: switch to a voice that's in the account.
      const own = await accountVoice(key, voice);
      if (own && own !== voice) { voice = own; r = await tts(key, voice, model, text); }
    }
    if (!r.ok) {
      console.error('elevenlabs error', r.status, (await r.text()).slice(0, 300));
      res.status(502).json({ error: 'Voice is unavailable right now.' });
      return;
    }
    cachedVoice = voice;
    const audio = Buffer.from(await r.arrayBuffer());
    res.setHeader('content-type', 'audio/mpeg');
    res.setHeader('cache-control', 'no-store');
    res.status(200).send(audio);
  } catch (e) {
    console.error('elevenlabs fetch failed', e && e.message);
    res.status(502).json({ error: 'Voice is unavailable right now.' });
  }
};
