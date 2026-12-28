import { chartPage, landingPage, docsPage, adminPage, errorPage } from "./pages.js";
import { verifyAccessJwt, accessEnabled } from "./access.js";

const FIELDS = ["d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8"];
const MAX_BULK_ROWS = 100;
const MAX_READ_ROWS = 3000;

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, authorization, x-admin-key",
};

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });

const apiError = (status, message) => json({ error: message }, status);

const html = (body, status = 200) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });

function randomHex(bytes) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

function isAdmin(request, env) {
  const auth = request.headers.get("authorization") || "";
  const key = auth.startsWith("Bearer ")
    ? auth.slice(7)
    : request.headers.get("x-admin-key");
  return Boolean(env.ADMIN_KEY) && timingSafeEqual(key ?? "", env.ADMIN_KEY);
}

// 管理API用。未設定とキー不一致を区別する
async function requireAccess(request, env, { asHtml = false } = {}) {
  if (!accessEnabled(env)) return null;
  const token = request.headers.get("cf-access-jwt-assertion");
  const result = await verifyAccessJwt(token, env);
  if (result.ok) return null;
  if (asHtml) {
    return html(
      errorPage("Cloudflare Access による認証が必要です。ログイン後に再度アクセスしてください。"),
      403
    );
  }
  return apiError(403, "cloudflare access required");
}

async function requireAdmin(request, env) {
  const denied = await requireAccess(request, env);
  if (denied) return denied;
  if (!env.ADMIN_KEY) {
    return apiError(503, "ADMIN_KEY is not configured on the server (wrangler secret put ADMIN_KEY)");
  }
  if (!isAdmin(request, env)) {
    return apiError(401, "invalid admin key");
  }
  return null;
}

// created は epoch秒 / epochミリ秒 / ISO 8601 / "YYYY-MM-DD HH:mm:ss" を受け付ける
function parseTime(value) {
  if (value == null || value === "") return null;
  if (typeof value === "number" || /^\d+$/.test(String(value))) {
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    return n < 1e12 ? n * 1000 : n;
  }
  let t = Date.parse(String(value));
  if (Number.isNaN(t)) t = Date.parse(String(value).replace(" ", "T"));
  return Number.isNaN(t) ? null : t;
}

function parseLabels(raw) {
  const labels = {};
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const f of FIELDS) {
      if (typeof raw[f] === "string" && raw[f].trim() !== "") {
        labels[f] = raw[f].trim().slice(0, 64);
      }
    }
  }
  return labels;
}

function parsePublic(value) {
  return value === true || value === 1 || value === "1" || value === "true" ? 1 : 0;
}

function toChannelJson(c, origin, { includeKeys = true } = {}) {
  const isPublic = Boolean(c.is_public);
  const out = {
    id: c.id,
    name: c.name,
    labels: JSON.parse(c.labels || "{}"),
    public: isPublic,
    createdAt: new Date(c.created_at).toISOString(),
    chartUrl: isPublic
      ? `${origin}/ch/${c.id}`
      : `${origin}/ch/${c.id}?readKey=${c.read_key}`,
  };
  if (includeKeys) {
    out.writeKey = c.write_key;
    out.readKey = c.read_key;
  }
  return out;
}

async function getChannel(env, id) {
  return env.DB.prepare("SELECT * FROM channels WHERE id = ?").bind(id).first();
}

const DEFAULT_SITE_TITLE = "OpenAmbi";
const DEFAULT_SITE_DESCRIPTION =
  "Ambient ライクなシンプルなデータ収集・グラフ化サービスです。公開チャネルのグラフは誰でも閲覧できます。書き込みには writeKey が必要です。";

async function getSiteSettings(env) {
  const { results } = await env.DB.prepare(
    "SELECT key, value FROM settings WHERE key IN ('site_title', 'site_description')"
  ).all();
  const map = Object.fromEntries((results || []).map((r) => [r.key, r.value]));
  return {
    title: (map.site_title && String(map.site_title).trim()) || DEFAULT_SITE_TITLE,
    description:
      (map.site_description && String(map.site_description).trim()) || DEFAULT_SITE_DESCRIPTION,
  };
}

async function updateSiteSettings(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid JSON body");
  }

  const current = await getSiteSettings(env);
  let title = current.title;
  let description = current.description;

  if (typeof body.title === "string") {
    title = body.title.trim().slice(0, 100) || DEFAULT_SITE_TITLE;
  }
  if (typeof body.description === "string") {
    description = body.description.trim().slice(0, 500) || DEFAULT_SITE_DESCRIPTION;
  }

  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    ).bind("site_title", title),
    env.DB.prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    ).bind("site_description", description),
  ]);

  return json({ title, description });
}

async function listPublicChannels(env, origin) {
  const { results } = await env.DB.prepare(
    "SELECT id, name, write_key, read_key, labels, created_at, is_public FROM channels WHERE is_public = 1 ORDER BY id"
  ).all();
  return results.map((c) => toChannelJson(c, origin, { includeKeys: false }));
}

// ---- 管理API(要 ADMIN_KEY) ----

async function createChannel(request, env, origin) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    /* 空ボディも許容 */
  }
  const name = (typeof body.name === "string" && body.name.trim().slice(0, 100)) || "channel";
  const labels = parseLabels(body.labels);
  const isPublic = parsePublic(body.public);
  const writeKey = randomHex(8);
  const readKey = randomHex(8);
  const result = await env.DB.prepare(
    "INSERT INTO channels (name, write_key, read_key, labels, created_at, is_public) VALUES (?, ?, ?, ?, ?, ?) RETURNING id"
  )
    .bind(name, writeKey, readKey, JSON.stringify(labels), Date.now(), isPublic)
    .first();
  return json(
    toChannelJson(
      {
        id: result.id,
        name,
        write_key: writeKey,
        read_key: readKey,
        labels: JSON.stringify(labels),
        created_at: Date.now(),
        is_public: isPublic,
      },
      origin
    ),
    201
  );
}

async function listChannels(env, origin) {
  const { results } = await env.DB.prepare(
    "SELECT id, name, write_key, read_key, labels, created_at, is_public FROM channels ORDER BY id"
  ).all();
  return json(results.map((c) => toChannelJson(c, origin)));
}

async function deleteChannel(env, id) {
  const ch = await getChannel(env, id);
  if (!ch) return apiError(404, "channel not found");
  await env.DB.batch([
    env.DB.prepare("DELETE FROM datapoints WHERE channel_id = ?").bind(id),
    env.DB.prepare("DELETE FROM channels WHERE id = ?").bind(id),
  ]);
  return json({ ok: true, deleted: id });
}

async function updateChannel(request, env, id, origin) {
  const ch = await getChannel(env, id);
  if (!ch) return apiError(404, "channel not found");

  let body;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid JSON body");
  }

  let name = ch.name;
  let labels = JSON.parse(ch.labels || "{}");
  let isPublic = ch.is_public ? 1 : 0;
  if (typeof body.name === "string") {
    name = body.name.trim().slice(0, 100) || "channel";
  }
  if (body.labels !== undefined) {
    labels = parseLabels(body.labels);
  }
  if (body.public !== undefined) {
    isPublic = parsePublic(body.public);
  }

  await env.DB.prepare("UPDATE channels SET name = ?, labels = ?, is_public = ? WHERE id = ?")
    .bind(name, JSON.stringify(labels), isPublic, id)
    .run();

  return json(
    toChannelJson(
      {
        ...ch,
        name,
        labels: JSON.stringify(labels),
        is_public: isPublic,
      },
      origin
    )
  );
}

// ---- データAPI(Ambient互換) ----

async function writeData(request, env, id) {
  const ch = await getChannel(env, id);
  if (!ch) return apiError(404, "channel not found");

  let body;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid JSON body");
  }
  if (!timingSafeEqual(String(body?.writeKey ?? ""), ch.write_key)) {
    return apiError(403, "invalid writeKey");
  }

  const rows = Array.isArray(body.data) ? body.data : [body];
  if (rows.length === 0) return apiError(400, "no data");
  if (rows.length > MAX_BULK_ROWS) {
    return apiError(400, `too many rows (max ${MAX_BULK_ROWS})`);
  }

  const stmt = env.DB.prepare(
    `INSERT INTO datapoints (channel_id, created, ${FIELDS.join(", ")})
     VALUES (?, ?, ${FIELDS.map(() => "?").join(", ")})`
  );
  const inserts = [];
  for (const row of rows) {
    if (row == null || typeof row !== "object") return apiError(400, "invalid data row");
    const created = row.created == null ? Date.now() : parseTime(row.created);
    if (created == null) return apiError(400, `invalid created: ${row.created}`);
    const values = FIELDS.map((f) => {
      if (row[f] == null || row[f] === "") return null;
      const n = Number(row[f]);
      return Number.isFinite(n) ? n : null;
    });
    if (!values.some((v) => v !== null)) {
      return apiError(400, "each row needs at least one numeric field d1-d8");
    }
    inserts.push(stmt.bind(id, created, ...values));
  }
  await env.DB.batch(inserts);
  return json({ ok: true, inserted: inserts.length });
}

async function readData(url, env, id) {
  const ch = await getChannel(env, id);
  if (!ch) return apiError(404, "channel not found");
  const readKey = url.searchParams.get("readKey") ?? "";
  const allowed = Boolean(ch.is_public) || timingSafeEqual(readKey, ch.read_key);
  if (!allowed) return apiError(403, "invalid readKey");

  const n = Math.min(
    Math.max(parseInt(url.searchParams.get("n") || "100", 10) || 100, 1),
    MAX_READ_ROWS
  );
  const start = parseTime(url.searchParams.get("start"));
  const end = parseTime(url.searchParams.get("end"));

  let sql = `SELECT created, ${FIELDS.join(", ")} FROM datapoints WHERE channel_id = ?`;
  const binds = [id];
  if (start != null) {
    sql += " AND created >= ?";
    binds.push(start);
  }
  if (end != null) {
    sql += " AND created <= ?";
    binds.push(end);
  }
  sql += " ORDER BY created DESC LIMIT ?";
  binds.push(n);

  const { results } = await env.DB.prepare(sql).bind(...binds).all();
  results.reverse();
  return json(
    results.map((r) => {
      const out = { created: new Date(r.created).toISOString() };
      for (const f of FIELDS) if (r[f] != null) out[f] = r[f];
      return out;
    })
  );
}

// ---- グラフページ ----

async function serveChart(url, env, id) {
  const ch = await getChannel(env, id);
  if (!ch) return html(errorPage("チャネルが見つかりません"), 404);
  const readKey = url.searchParams.get("readKey") ?? "";
  const isPublic = Boolean(ch.is_public);
  if (!isPublic && !timingSafeEqual(readKey, ch.read_key)) {
    return html(errorPage("readKey が正しくありません。URL に ?readKey=... を付けてください。"), 403);
  }
  return html(
    chartPage({
      id: ch.id,
      name: ch.name,
      labels: JSON.parse(ch.labels || "{}"),
      readKey: isPublic ? null : ch.read_key,
      isPublic,
    })
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method;

    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    try {
      if (pathname === "/" && method === "GET") {
        const [publicChannels, site] = await Promise.all([
          listPublicChannels(env, url.origin),
          getSiteSettings(env),
        ]);
        return html(landingPage(url.origin, publicChannels, site));
      }
      if (pathname === "/docs" && method === "GET") {
        return html(docsPage(url.origin));
      }
      if (pathname === "/admin" && method === "GET") {
        const denied = await requireAccess(request, env, { asHtml: true });
        if (denied) return denied;
        return html(adminPage());
      }

      // 管理API
      if (pathname === "/api/settings") {
        const denied = await requireAdmin(request, env);
        if (denied) return denied;
        if (method === "GET") return json(await getSiteSettings(env));
        if (method === "PUT" || method === "PATCH") return updateSiteSettings(request, env);
        return apiError(405, "method not allowed");
      }

      if (pathname === "/api/channels") {
        const denied = await requireAdmin(request, env);
        if (denied) return denied;
        if (method === "POST") return createChannel(request, env, url.origin);
        if (method === "GET") return listChannels(env, url.origin);
        return apiError(405, "method not allowed");
      }

      let m = pathname.match(/^\/api\/channels\/(\d+)$/);
      if (m) {
        const denied = await requireAdmin(request, env);
        if (denied) return denied;
        if (method === "PATCH") return updateChannel(request, env, Number(m[1]), url.origin);
        if (method === "DELETE") return deleteChannel(env, Number(m[1]));
        return apiError(405, "method not allowed");
      }

      // データAPI(Ambient互換: /data と /dataarray の両方を受ける)
      m = pathname.match(/^\/api\/v2\/channels\/(\d+)\/data(array)?$/);
      if (m) {
        const id = Number(m[1]);
        if (method === "POST") return writeData(request, env, id);
        if (method === "GET" && !m[2]) return readData(url, env, id);
        return apiError(405, "method not allowed");
      }

      // グラフページ
      m = pathname.match(/^\/ch\/(\d+)$/);
      if (m && method === "GET") return serveChart(url, env, Number(m[1]));

      return pathname.startsWith("/api/")
        ? apiError(404, "not found")
        : html(errorPage("ページが見つかりません"), 404);
    } catch (e) {
      console.error(e);
      return apiError(500, "internal error");
    }
  },

  // 保存期間を過ぎたデータの削除
  async scheduled(_event, env) {
    const days = Number(env.RETENTION_DAYS) || 30;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const result = await env.DB.prepare("DELETE FROM datapoints WHERE created < ?")
      .bind(cutoff)
      .run();
    console.log(`retention cleanup: deleted rows older than ${days}d`, result.meta);
  },
};
