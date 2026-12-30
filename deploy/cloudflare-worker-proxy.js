/**
 * APEX GYM Edge Proxy (Cloudflare Worker)
 * Proxies AI requests (Gemini) & optional Spotify refresh without exposing secret keys to browsers.
 *
 * Deploy in 60 seconds:
 *   1. npm i -g wrangler && wrangler login
 *   2. wrangler secret put GEMINI_API_KEY
 *   3. wrangler deploy
 *   4. Paste the resulting *.workers.dev URL into APEX GYM -> Settings -> Cloud & AI -> Edge Proxy URL
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400'
};

function jsonRes(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    if (url.pathname === '/health') {
      return jsonRes({ ok: true, service: 'apex-gym-edge-proxy', hasGeminiKey: Boolean(env.GEMINI_API_KEY) });
    }

    if (url.pathname === '/ai' && request.method === 'POST') {
      if (!env.GEMINI_API_KEY) {
        return jsonRes({ error: 'GEMINI_API_KEY secret missing on worker' }, 500);
      }
      try {
        const payload = await request.json();
        const ALLOWED_MODELS = new Set(['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash-lite']);
        const reqModel = String(payload?.model || 'gemini-2.5-flash').replace(/[^a-zA-Z0-9._-]/g, '');
        const model = ALLOWED_MODELS.has(reqModel) ? reqModel : 'gemini-2.5-flash';
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
        const upstream = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload.body || payload)
        });
        const text = await upstream.text();
        return new Response(text, {
          status: upstream.status,
          headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
        });
      } catch (err) {
        return jsonRes({ error: err?.message || 'Proxy AI error' }, 502);
      }
    }

    if (url.pathname === '/spotify/refresh' && request.method === 'POST') {
      if (!env.SPOTIFY_CLIENT_ID || !env.SPOTIFY_CLIENT_SECRET) {
        return jsonRes({ error: 'Spotify worker secrets not configured' }, 500);
      }
      try {
        const { refresh_token } = await request.json();
        const basic = btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`);
        const res = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${basic}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: new URLSearchParams({
            grant_type: 'refresh_token',
            refresh_token: String(refresh_token || '')
          }).toString()
        });
        const text = await res.text();
        return new Response(text, {
          status: res.status,
          headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
        });
      } catch (err) {
        return jsonRes({ error: err?.message || 'Proxy Spotify error' }, 502);
      }
    }

    return jsonRes({ error: 'Not found' }, 404);
  }
};
