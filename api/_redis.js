// Shared Upstash Redis helper for the API functions. Files starting with "_" are not deployed as routes.
// Connect Upstash Redis in Vercel (Storage tab); its env vars are picked up below.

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

module.exports = { store };
