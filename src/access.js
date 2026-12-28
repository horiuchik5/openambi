// Cloudflare Access JWT (Cf-Access-Jwt-Assertion) の検証。
// ACCESS_AUD / ACCESS_TEAM_DOMAIN が両方あるときだけ有効。未設定ならスキップ(ローカル開発向け)。

let jwksCache = { expiresAt: 0, keys: null, teamDomain: "" };

function b64urlToBytes(s) {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const b64 = (s + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function fetchJwks(teamDomain) {
  const now = Date.now();
  if (jwksCache.keys && jwksCache.teamDomain === teamDomain && jwksCache.expiresAt > now) {
    return jwksCache.keys;
  }
  const res = await fetch(`${teamDomain}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error(`Access JWKS fetch failed (${res.status})`);
  const data = await res.json();
  jwksCache = {
    keys: data.keys || [],
    teamDomain,
    expiresAt: now + 60 * 60 * 1000,
  };
  return jwksCache.keys;
}

function audienceMatches(audClaim, expected) {
  if (Array.isArray(audClaim)) return audClaim.includes(expected);
  return audClaim === expected;
}

/**
 * @returns {{ ok: true, skipped?: boolean, payload?: object } | { ok: false, error: string }}
 */
export async function verifyAccessJwt(token, env) {
  const teamDomain = String(env.ACCESS_TEAM_DOMAIN || "").replace(/\/$/, "");
  const aud = String(env.ACCESS_AUD || "").trim();
  if (!teamDomain || !aud) return { ok: true, skipped: true };

  if (!token) return { ok: false, error: "missing Access JWT" };

  const parts = String(token).split(".");
  if (parts.length !== 3) return { ok: false, error: "invalid JWT format" };

  let header;
  let payload;
  try {
    header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
  } catch {
    return { ok: false, error: "invalid JWT encoding" };
  }

  if (header.alg !== "RS256") return { ok: false, error: "unsupported alg" };
  if (payload.iss !== teamDomain) return { ok: false, error: "invalid issuer" };
  if (!audienceMatches(payload.aud, aud)) return { ok: false, error: "invalid audience" };

  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === "number" && payload.exp < now - 60) {
    return { ok: false, error: "token expired" };
  }
  if (typeof payload.nbf === "number" && payload.nbf > now + 60) {
    return { ok: false, error: "token not yet valid" };
  }

  const keys = await fetchJwks(teamDomain);
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) return { ok: false, error: "unknown signing key" };

  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = b64urlToBytes(parts[2]);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, signature, data);
  if (!valid) return { ok: false, error: "invalid signature" };

  return { ok: true, payload };
}

export function accessEnabled(env) {
  return Boolean(String(env.ACCESS_AUD || "").trim() && String(env.ACCESS_TEAM_DOMAIN || "").trim());
}
