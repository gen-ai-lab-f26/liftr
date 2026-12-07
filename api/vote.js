// Vercel serverless function: counts the LIFTR Care interest vote (Yes / No).
// Storage: connect a free Upstash Redis database in Vercel (Storage tab). Its env vars are picked up below.
// See the totals: open /api/vote?key=YOUR_VOTES_KEY (set VOTES_KEY in Vercel > Settings > Environment Variables).

const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 10;
}

function store() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return async (...command) => {
    const r = await fetch(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(command),
    });
    const data = await r.json();
    if (!r.ok || data.error) throw new Error(data.error || `Storage error ${r.status}`);
    return data.result;
  };
}

module.exports = async (req, res) => {
  const redis = store();

  // Totals for the founder
  if (req.method === 'GET') {
    const key = process.env.VOTES_KEY;
    const given = (req.query && req.query.key) || '';
    if (!key || given !== key) { res.status(401).json({ error: 'Add ?key= with your VOTES_KEY to see the results.' }); return; }
    if (!redis) { res.status(501).json({ error: 'No storage connected yet. See the README.' }); return; }
    try {
      const all = (await redis('HGETALL', 'care:votes')) || [];
      let yes = 0; let no = 0;
      for (let i = 1; i < all.length; i += 2) {
        if (all[i] === 'yes') yes += 1;
        else if (all[i] === 'no') no += 1;
      }
      const total = yes + no;
      res.status(200).json({ question: 'Interested in LIFTR Care?', yes, no, total, yesShare: total ? `${Math.round((yes / total) * 100)}%` : '0%' });
    } catch (e) {
      res.status(502).json({ error: 'Could not read the votes.' });
    }
    return;
  }

  if (req.method !== 'POST') { res.status(405).json({ error: 'Use POST' }); return; }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
  if (tooMany(ip)) { res.status(429).json({ error: 'Too many votes. Try again in a minute.' }); return; }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const vote = body && (body.vote === 'yes' || body.vote === 'no') ? body.vote : '';
  const id = body && typeof body.id === 'string' && /^[a-z0-9]{6,40}$/i.test(body.id) ? body.id : '';
  if (!vote || !id) { res.status(400).json({ error: 'Send { vote: "yes" | "no", id }' }); return; }

  // Shows in Vercel > Logs even before storage is connected
  console.log(JSON.stringify({ event: 'care_vote', vote }));
  if (!redis) { res.status(202).json({ saved: false, reason: 'no storage connected' }); return; }
  try {
    // One answer per phone. Changing your answer replaces it.
    await redis('HSET', 'care:votes', id, vote);
    res.status(200).json({ saved: true });
  } catch (e) {
    res.status(502).json({ saved: false });
  }
};
