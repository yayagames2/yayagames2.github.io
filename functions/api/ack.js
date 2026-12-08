// Cloudflare Pages Function: POST /api/ack  {token, sku}
// Verifies a Google Play one-time purchase and acknowledges it (Play refunds purchases that are never acknowledged).
// Secret (Cloudflare → Pages project → Settings → Variables and Secrets): GSA_JSON = the whole service-account JSON file (or GSA_EMAIL + GSA_KEY)
const PKG = 'com.yayagames.offlinearcade', SKUS = ['pro_unlock'];
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = s => b64u(new TextEncoder().encode(s));
function creds(env) { const raw = (env.GSA_JSON || env.GSA_KEY || '').trim(); if (raw.startsWith('{')) { const j = JSON.parse(raw); return { email: j.client_email, key: j.private_key }; } return { email: env.GSA_EMAIL, key: raw }; }
async function accessToken(env) { const C = creds(env);
  const now = Math.floor(Date.now() / 1000);
  const head = enc(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = enc(JSON.stringify({ iss: C.email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const pem = C.key.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + claim));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + head + '.' + claim + '.' + b64u(sig) });
  const j = await r.json(); if (!j.access_token) throw new Error('auth'); return j.access_token;
}
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export async function onRequestPost({ request, env }) {
  try {
    const { token, sku } = await request.json();
    if (!token || !SKUS.includes(sku) || token.length > 600) return json({ ok: false, err: 'bad' }, 400);
    const at = await accessToken(env), base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}/purchases/products/${sku}/tokens/${encodeURIComponent(token)}`;
    const g = await fetch(base, { headers: { authorization: 'Bearer ' + at } });
    if (!g.ok) return json({ ok: false, err: 'notfound' }, 404);
    const p = await g.json();                    // purchaseState: 0 purchased, 1 canceled, 2 pending
    if (p.purchaseState !== 0) return json({ ok: false, state: p.purchaseState });
    if (p.acknowledgementState !== 1) { const a = await fetch(base + ':acknowledge', { method: 'POST', headers: { authorization: 'Bearer ' + at, 'content-type': 'application/json' }, body: '{}' }); if (!a.ok) return json({ ok: false, err: 'ack' }, 502); }
    return json({ ok: true });
  } catch (e) { return json({ ok: false, err: 'server' }, 500); }
}
