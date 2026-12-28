// HTMLページ生成(グラフ / ランディング / エラー)。外部CDNには依存しない。

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

// script タグ内に安全に埋め込むための JSON
const jsonForScript = (obj) => JSON.stringify(obj).replace(/</g, "\\u003c");

const FAVICON = `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M1 13 L5 8 L8 10 L14 3' fill='none' stroke='%232a78d6' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">`;

const BASE_CSS = `
:root {
  color-scheme: light;
  --page: #f9f9f7;
  --surface: #fcfcfb;
  --text: #0b0b0b;
  --text-2: #52514e;
  --muted: #898781;
  --grid: #e1e0d9;
  --axis: #c3c2b7;
  --border: rgba(11,11,11,0.10);
  --accent: #2a78d6;
  --s1: #2a78d6; --s2: #eb6834; --s3: #1baf7a; --s4: #eda100;
  --s5: #e87ba4; --s6: #008300; --s7: #4a3aa7; --s8: #e34948;
}
@media (prefers-color-scheme: dark) {
  :root:where(:not([data-theme="light"])) {
    color-scheme: dark;
    --page: #0d0d0d;
    --surface: #1a1a19;
    --text: #ffffff;
    --text-2: #c3c2b7;
    --muted: #898781;
    --grid: #2c2c2a;
    --axis: #383835;
    --border: rgba(255,255,255,0.10);
    --accent: #3987e5;
    --s1: #3987e5; --s2: #d95926; --s3: #199e70; --s4: #c98500;
    --s5: #d55181; --s6: #008300; --s7: #9085e9; --s8: #e66767;
  }
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --page: #0d0d0d;
  --surface: #1a1a19;
  --text: #ffffff;
  --text-2: #c3c2b7;
  --muted: #898781;
  --grid: #2c2c2a;
  --axis: #383835;
  --border: rgba(255,255,255,0.10);
  --accent: #3987e5;
  --s1: #3987e5; --s2: #d95926; --s3: #199e70; --s4: #c98500;
  --s5: #d55181; --s6: #008300; --s7: #9085e9; --s8: #e66767;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--page);
  color: var(--text);
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 14px;
  line-height: 1.6;
}
a { color: var(--accent); }
code, pre {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
}
pre {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 12px 14px;
  overflow-x: auto;
}
.wrap { max-width: 1080px; margin: 0 auto; padding: 20px 16px 48px; }
footer.site-footer {
  margin-top: 40px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px;
  font-size: 12px; color: var(--muted);
}
footer.site-footer a { color: var(--muted); text-decoration: none; }
footer.site-footer a:hover { color: var(--accent); }
`;

const SITE_FOOTER = `<footer class="site-footer">
  <span>&copy; 2026 OpenAmbi</span>
  <a href="https://github.com/bellx2/openambi" rel="noopener noreferrer">github.com/bellx2/openambi</a>
</footer>`;

export function chartPage(channel) {
  const name = esc(channel.name);
  const config = jsonForScript({
    id: channel.id,
    name: channel.name,
    labels: channel.labels || {},
    readKey: channel.isPublic ? null : channel.readKey,
  });

  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${name} - OpenAmbi</title>
${FAVICON}
<style>
${BASE_CSS}
header {
  display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 14px;
  margin-bottom: 14px;
}
header h1 { font-size: 19px; font-weight: 650; margin: 0; }
header .sub { color: var(--muted); font-size: 12px; }
.toolbar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px;
  margin-bottom: 16px;
}
.ranges { display: flex; gap: 4px; }
.ranges button {
  font: inherit; font-size: 12.5px; color: var(--text-2);
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 6px; padding: 4px 10px; cursor: pointer;
}
.ranges button:hover { color: var(--text); }
.ranges button[aria-pressed="true"] {
  color: var(--text); font-weight: 650; border-color: var(--axis);
}
.charttypes { display: flex; gap: 4px; }
.charttypes button {
  font: inherit; font-size: 12.5px; color: var(--text-2);
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 6px; padding: 4px 10px; cursor: pointer;
}
.charttypes button:hover { color: var(--text); }
.charttypes button[aria-pressed="true"] {
  color: var(--text); font-weight: 650; border-color: var(--axis);
}
.fields { display: flex; flex-wrap: wrap; gap: 4px; }
.fields button {
  display: inline-flex; align-items: center; gap: 6px;
  font: inherit; font-size: 12.5px; color: var(--text);
  background: var(--surface); border: 1px solid var(--axis);
  border-radius: 6px; padding: 4px 10px; cursor: pointer;
}
.fields button .dot { width: 8px; height: 8px; border-radius: 50%; }
.fields button[aria-pressed="false"] {
  color: var(--muted); border-color: var(--border);
}
.fields button[aria-pressed="false"] .dot { background: var(--axis) !important; }
.toolbar label {
  display: inline-flex; align-items: center; gap: 6px;
  color: var(--text-2); font-size: 12.5px; cursor: pointer;
}
.toolbar .updated { color: var(--muted); font-size: 12px; margin-left: auto; }
.grid {
  display: grid; gap: 14px;
  grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr));
}
.card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 10px; padding: 14px 16px 8px;
}
.card .head { display: flex; align-items: baseline; gap: 10px; }
.card .title { font-size: 13px; font-weight: 650; color: var(--text-2); }
.card .latest { font-size: 22px; font-weight: 650; margin-left: auto; }
.card .latest .when { font-size: 11px; font-weight: 400; color: var(--muted); margin-left: 6px; }
.card svg { display: block; width: 100%; }
.card svg text { font-family: inherit; font-size: 11px; fill: var(--muted); }
.empty {
  background: var(--surface); border: 1px solid var(--border); border-radius: 10px;
  padding: 32px 20px; text-align: center; color: var(--text-2);
}
#tooltip {
  position: fixed; z-index: 10; pointer-events: none; display: none;
  background: var(--surface); border: 1px solid var(--axis); border-radius: 8px;
  padding: 6px 10px; font-size: 12px; color: var(--text);
  box-shadow: 0 2px 10px rgba(0,0,0,0.15); white-space: nowrap;
}
#tooltip .t { color: var(--muted); }
#tableview { margin-top: 18px; }
#tableview table {
  width: 100%; border-collapse: collapse;
  background: var(--surface); border: 1px solid var(--border); border-radius: 10px;
  font-variant-numeric: tabular-nums;
}
#tableview th, #tableview td {
  text-align: right; padding: 6px 12px; border-bottom: 1px solid var(--grid);
  font-size: 12.5px;
}
#tableview th { color: var(--text-2); font-weight: 650; }
#tableview th:first-child, #tableview td:first-child { text-align: left; color: var(--text-2); }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>${name}</h1>
    <span class="sub">ch ${channel.id} · <a href="/">OpenAmbi</a></span>
  </header>
  <div class="toolbar">
    <div class="ranges" id="ranges" role="group" aria-label="表示期間"></div>
    <div class="charttypes" id="charttypes" role="group" aria-label="グラフ種類"></div>
    <div class="fields" id="fields" role="group" aria-label="表示するグラフ"></div>
    <label><input type="checkbox" id="autorefresh" checked> 自動更新 (1分)</label>
    <label><input type="checkbox" id="showtable"> テーブル表示</label>
    <span class="updated" id="updated"></span>
  </div>
  <div class="grid" id="charts"></div>
  <div id="tableview" hidden></div>
  ${SITE_FOOTER}
</div>
<div id="tooltip"></div>
<script>
"use strict";
const CH = ${config};
const FIELDS = ["d1","d2","d3","d4","d5","d6","d7","d8"];
const RANGES = [
  ["1h", 3600e3], ["6h", 6 * 3600e3], ["24h", 24 * 3600e3],
  ["7d", 7 * 86400e3], ["30d", 30 * 86400e3],
];
const CHART_TYPES = [["line", "線"], ["bar", "棒"]];
const PAD = { top: 10, right: 12, bottom: 24, left: 48 };
const H = 190;

const params = new URLSearchParams(location.search);
let state = {
  range: params.get("range") || "24h",
  chart: params.get("chart") || "line",
  fields: null, // null = 全フィールド表示。選択時は ["d1","d2",...]
  rows: [],
  rangeStart: 0,
  rangeEnd: 0,
  shown: [],
};
if (!RANGES.some(([k]) => k === state.range)) state.range = "24h";
if (!CHART_TYPES.some(([k]) => k === state.chart)) state.chart = "line";
if (params.get("fields")) {
  state.fields = params.get("fields").split(",").filter((f) => FIELDS.includes(f));
}

const $ = (id) => document.getElementById(id);
const tooltip = $("tooltip");

// ---- 期間切り替えボタン ----
function renderRangeButtons() {
  $("ranges").innerHTML = RANGES.map(([k]) =>
    '<button aria-pressed="' + (k === state.range) + '" data-range="' + k + '">' + k + "</button>"
  ).join("");
}
$("ranges").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-range]");
  if (!btn) return;
  state.range = btn.dataset.range;
  const u = new URL(location.href);
  u.searchParams.set("range", state.range);
  history.replaceState(null, "", u);
  renderRangeButtons();
  refresh();
});

// ---- グラフ種類 ----
function renderChartTypeButtons() {
  $("charttypes").innerHTML = CHART_TYPES.map(([k, label]) =>
    '<button aria-pressed="' + (k === state.chart) + '" data-chart="' + k + '">' + label + "</button>"
  ).join("");
}
$("charttypes").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-chart]");
  if (!btn) return;
  state.chart = btn.dataset.chart;
  const u = new URL(location.href);
  if (state.chart === "line") u.searchParams.delete("chart");
  else u.searchParams.set("chart", state.chart);
  history.replaceState(null, "", u);
  renderChartTypeButtons();
  renderAll();
});

// ---- データ取得 ----
async function fetchRows() {
  const dur = RANGES.find(([k]) => k === state.range)[1];
  const end = Date.now();
  const start = end - dur;
  const qs = new URLSearchParams({
    start: String(start), end: String(end), n: "2000",
  });
  if (CH.readKey) qs.set("readKey", CH.readKey);
  const res = await fetch("/api/v2/channels/" + CH.id + "/data?" + qs);
  if (!res.ok) throw new Error("HTTP " + res.status);
  const rows = await res.json();
  for (const r of rows) r.t = Date.parse(r.created);
  state.rows = rows;
  state.rangeStart = start;
  state.rangeEnd = end;
}

// ---- 描画ユーティリティ ----
const fmtVal = (v) => {
  if (v == null) return "—";
  const a = Math.abs(v);
  return v.toLocaleString(undefined, {
    maximumFractionDigits: a >= 100 ? 1 : a >= 1 ? 2 : 4,
  });
};
const pad2 = (n) => String(n).padStart(2, "0");
const fmtTick = (t, dur) => {
  const d = new Date(t);
  return dur > 48 * 3600e3
    ? (d.getMonth() + 1) + "/" + d.getDate() + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes())
    : pad2(d.getHours()) + ":" + pad2(d.getMinutes());
};
const fmtFull = (t) => {
  const d = new Date(t);
  return (d.getMonth() + 1) + "/" + d.getDate() + " " +
    pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
};
const timeAgo = (t) => {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return Math.floor(s) + "秒前";
  if (s < 3600) return Math.floor(s / 60) + "分前";
  if (s < 86400) return Math.floor(s / 3600) + "時間前";
  return Math.floor(s / 86400) + "日前";
};

function niceTicks(min, max, count) {
  const span = max - min;
  const step0 = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) || mag * 10;
  const ticks = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step / 1e6; v += step) {
    ticks.push(Math.round(v / step) * step);
  }
  return ticks;
}

// ---- 1フィールド分のチャート ----
// カード生成と描画を分離: 全カード配置後に幅を測って描画する(グリッド列数確定のため)
function buildCard(container, field) {
  const pts = state.rows
    .filter((r) => r[field] != null)
    .map((r) => ({ t: r.t, v: r[field] }));

  const label = CH.labels[field] || field;
  const latest = pts.length ? pts[pts.length - 1] : null;

  const card = document.createElement("div");
  card.className = "card";
  const head = document.createElement("div");
  head.className = "head";
  head.innerHTML =
    '<span class="title"></span><span class="latest"><span class="v"></span><span class="when"></span></span>';
  head.querySelector(".title").textContent = label;
  head.querySelector(".v").textContent = fmtVal(latest && latest.v);
  head.querySelector(".when").textContent = latest ? timeAgo(latest.t) : "";
  card.appendChild(head);
  container.appendChild(card);
  return { card, pts, label };
}

function drawChart({ card, pts, label }, slot) {
  const W = Math.max(280, card.clientWidth - 32);
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.setAttribute("height", H);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label + " の" + (state.chart === "bar" ? "棒" : "線") + "グラフ");
  card.appendChild(svg);

  const x0 = PAD.left, x1 = W - PAD.right, y0 = H - PAD.bottom, y1 = PAD.top;
  const t0 = state.rangeStart, t1 = state.rangeEnd;
  const X = (t) => x0 + ((t - t0) / (t1 - t0)) * (x1 - x0);

  let vmin = Infinity, vmax = -Infinity;
  for (const p of pts) { if (p.v < vmin) vmin = p.v; if (p.v > vmax) vmax = p.v; }
  if (!pts.length) { vmin = 0; vmax = 1; }
  // 棒グラフは 0 を基準に見えるようスケールに含める
  if (state.chart === "bar") {
    if (vmin > 0) vmin = 0;
    if (vmax < 0) vmax = 0;
  }
  if (vmin === vmax) { vmin -= Math.abs(vmin) * 0.05 || 1; vmax += Math.abs(vmax) * 0.05 || 1; }
  const vpad = (vmax - vmin) * 0.08;
  vmin -= vpad; vmax += vpad;
  const Y = (v) => y0 - ((v - vmin) / (vmax - vmin)) * (y0 - y1);

  const el = (tag, attrs) => {
    const e = document.createElementNS(svgNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };

  // 横グリッドとY軸ラベル
  for (const v of niceTicks(vmin, vmax, 4)) {
    const y = Y(v);
    svg.appendChild(el("line", { x1: x0, x2: x1, y1: y, y2: y, stroke: "var(--grid)", "stroke-width": 1 }));
    const t = el("text", { x: x0 - 6, y: y + 4, "text-anchor": "end" });
    t.textContent = fmtVal(v);
    svg.appendChild(t);
  }
  // X軸(ベースライン)と時刻ラベル
  svg.appendChild(el("line", { x1: x0, x2: x1, y1: y0, y2: y0, stroke: "var(--axis)", "stroke-width": 1 }));
  const nx = W > 560 ? 5 : 3;
  for (let i = 0; i <= nx; i++) {
    const t = t0 + ((t1 - t0) * i) / nx;
    const anchor = i === 0 ? "start" : i === nx ? "end" : "middle";
    const txt = el("text", { x: X(t), y: y0 + 16, "text-anchor": anchor });
    txt.textContent = fmtTick(t, t1 - t0);
    svg.appendChild(txt);
  }

  if (!pts.length) {
    const t = el("text", { x: (x0 + x1) / 2, y: (y0 + y1) / 2, "text-anchor": "middle" });
    t.textContent = "この期間のデータはありません";
    svg.appendChild(t);
    return;
  }

  const color = "var(--s" + slot + ")";

  if (state.chart === "bar") {
    let barW = Math.min(20, (x1 - x0) * 0.05);
    if (pts.length > 1) {
      const diffs = [];
      for (let i = 1; i < pts.length; i++) diffs.push(X(pts[i].t) - X(pts[i - 1].t));
      diffs.sort((a, b) => a - b);
      const med = diffs[Math.floor(diffs.length / 2)];
      barW = Math.max(2, Math.min(med * 0.7, 28));
    }
    const yBase = (vmin <= 0 && vmax >= 0) ? Y(0) : y0;
    for (let i = 0; i < pts.length; i++) {
      const px = X(pts[i].t);
      const py = Y(pts[i].v);
      const top = Math.min(py, yBase);
      const h = Math.max(1, Math.abs(py - yBase));
      let bx = px - barW / 2;
      if (bx < x0) bx = x0;
      if (bx + barW > x1) bx = x1 - barW;
      svg.appendChild(el("rect", {
        x: bx.toFixed(1), y: top.toFixed(1),
        width: barW.toFixed(1), height: h.toFixed(1),
        fill: color, opacity: "0.85",
      }));
    }
  } else {
    // 折れ線(欠測ギャップは線を切る)
    const gaps = [];
    for (let i = 1; i < pts.length; i++) gaps.push(pts[i].t - pts[i - 1].t);
    gaps.sort((a, b) => a - b);
    const median = gaps.length ? gaps[Math.floor(gaps.length / 2)] : Infinity;
    const gapLimit = Math.max(median * 3, 90e3);

    let d = "";
    for (let i = 0; i < pts.length; i++) {
      const cmd = i === 0 || pts[i].t - pts[i - 1].t > gapLimit ? "M" : "L";
      d += cmd + X(pts[i].t).toFixed(1) + " " + Y(pts[i].v).toFixed(1);
    }
    svg.appendChild(el("path", {
      d, fill: "none", stroke: color, "stroke-width": 2,
      "stroke-linejoin": "round", "stroke-linecap": "round",
    }));
    // 点が孤立している場合はドットで示す
    for (let i = 0; i < pts.length; i++) {
      const alone =
        (i === 0 || pts[i].t - pts[i - 1].t > gapLimit) &&
        (i === pts.length - 1 || pts[i + 1].t - pts[i].t > gapLimit);
      if (alone) svg.appendChild(el("circle", { cx: X(pts[i].t), cy: Y(pts[i].v), r: 2.5, fill: color }));
    }
  }

  // ホバー: クロスヘア + マーカー + ツールチップ
  const cross = el("line", { y1: y1, y2: y0, stroke: "var(--axis)", "stroke-width": 1, visibility: "hidden" });
  const marker = el("circle", { r: 4.5, fill: color, stroke: "var(--surface)", "stroke-width": 2, visibility: "hidden" });
  svg.appendChild(cross);
  svg.appendChild(marker);

  svg.addEventListener("pointermove", (ev) => {
    const rect = svg.getBoundingClientRect();
    const mx = ((ev.clientX - rect.left) / rect.width) * W;
    if (mx < x0 || mx > x1) return hideHover();
    const targetT = t0 + ((mx - x0) / (x1 - x0)) * (t1 - t0);
    let lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (pts[mid].t < targetT) lo = mid; else hi = mid;
    }
    const p = Math.abs(pts[lo].t - targetT) <= Math.abs(pts[hi].t - targetT) ? pts[lo] : pts[hi];
    const px = X(p.t), py = Y(p.v);
    cross.setAttribute("x1", px); cross.setAttribute("x2", px);
    cross.setAttribute("visibility", "visible");
    marker.setAttribute("cx", px); marker.setAttribute("cy", py);
    marker.setAttribute("visibility", "visible");
    tooltip.innerHTML = '<span class="t"></span><br><strong></strong>';
    tooltip.querySelector(".t").textContent = fmtFull(p.t);
    tooltip.querySelector("strong").textContent = label + ": " + fmtVal(p.v);
    tooltip.style.display = "block";
    const tw = tooltip.offsetWidth;
    const left = ev.clientX + 14 + tw > window.innerWidth ? ev.clientX - tw - 12 : ev.clientX + 14;
    tooltip.style.left = left + "px";
    tooltip.style.top = ev.clientY - 12 + "px";
  });
  const hideHover = () => {
    cross.setAttribute("visibility", "hidden");
    marker.setAttribute("visibility", "hidden");
    tooltip.style.display = "none";
  };
  svg.addEventListener("pointerleave", hideHover);
}

// ---- テーブルビュー ----
function renderTable(fields) {
  const tv = $("tableview");
  if (!$("showtable").checked) { tv.hidden = true; return; }
  tv.hidden = false;
  const rows = state.rows.slice(-50).reverse();
  let thead = "<tr><th>時刻</th>";
  for (const f of fields) thead += "<th>" + escHtml(CH.labels[f] || f) + "</th>";
  thead += "</tr>";
  let tbody = "";
  for (const r of rows) {
    tbody += "<tr><td>" + fmtFull(r.t) + "</td>";
    for (const f of fields) tbody += "<td>" + fmtVal(r[f]) + "</td>";
    tbody += "</tr>";
  }
  if (!rows.length) tbody = '<tr><td colspan="' + (fields.length + 1) + '">データなし</td></tr>';
  tv.innerHTML = "<table><thead>" + thead + "</thead><tbody>" + tbody + "</tbody></table>";
}
const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---- グラフ選択チップ ----
function renderFieldChips(available) {
  $("fields").innerHTML = available.map((f) => {
    const on = !state.fields || state.fields.includes(f);
    return '<button aria-pressed="' + on + '" data-field="' + f + '">' +
      '<span class="dot" style="background:var(--s' + (FIELDS.indexOf(f) + 1) + ')"></span>' +
      escHtml(CH.labels[f] || f) + "</button>";
  }).join("");
}
$("fields").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-field]");
  if (!btn) return;
  const f = btn.dataset.field;
  const available = activeFields();
  const sel = new Set(state.fields || available);
  if (sel.has(f)) sel.delete(f); else sel.add(f);
  state.fields = available.filter((x) => sel.has(x));
  const u = new URL(location.href);
  if (state.fields.length === available.length) {
    state.fields = null;
    u.searchParams.delete("fields");
  } else {
    u.searchParams.set("fields", state.fields.join(","));
  }
  history.replaceState(null, "", u);
  renderAll();
});

// ---- 全体再描画 ----
function activeFields() {
  const set = new Set(Object.keys(CH.labels));
  for (const r of state.rows) for (const f of FIELDS) if (r[f] != null) set.add(f);
  return FIELDS.filter((f) => set.has(f));
}

function renderAll() {
  const container = $("charts");
  container.innerHTML = "";
  const available = activeFields();
  renderFieldChips(available);
  if (!available.length) {
    container.innerHTML =
      '<div class="empty">まだデータがありません。<br>writeKey を使って ' +
      "<code>POST /api/v2/channels/" + CH.id + "/data</code> に送信してください。</div>";
    $("tableview").hidden = true;
    return;
  }
  const shown = available.filter((f) => !state.fields || state.fields.includes(f));
  state.shown = shown;
  if (!shown.length) {
    container.innerHTML = '<div class="empty">表示するグラフを選択してください。</div>';
    $("tableview").hidden = true;
    return;
  }
  const cards = shown.map((f) => buildCard(container, f));
  cards.forEach((c, i) => drawChart(c, FIELDS.indexOf(shown[i]) + 1));
  renderTable(shown);
  $("updated").textContent = "更新: " + fmtFull(Date.now());
}

async function refresh() {
  try {
    await fetchRows();
    renderAll();
  } catch (e) {
    $("updated").textContent = "取得エラー: " + e.message;
  }
}

$("showtable").addEventListener("change", () => renderTable(state.shown));

let timer = null;
function setAutoRefresh() {
  if (timer) clearInterval(timer);
  timer = null;
  if ($("autorefresh").checked) timer = setInterval(refresh, 60e3);
}
$("autorefresh").addEventListener("change", setAutoRefresh);

let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(renderAll, 200);
});

renderRangeButtons();
renderChartTypeButtons();
setAutoRefresh();
refresh();
</script>
</body>
</html>`;
}

export function landingPage(_origin, publicChannels = [], site = {}) {
  const title = esc(site.title || "OpenAmbi");
  const description = esc(
    site.description ||
      "Ambient ライクなシンプルなデータ収集・グラフ化サービスです。公開チャネルのグラフは誰でも閲覧できます。書き込みには writeKey が必要です。"
  );
  const channelsHtml = publicChannels.length
    ? `<ul class="pub-list">${publicChannels
        .map((c) => {
          const labels = c.labels || {};
          const parts = [];
          for (const f of ["d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8"]) {
            if (labels[f]) parts.push(esc(labels[f]));
          }
          return `<li class="pub-item">
  <a class="pub-name" href="${esc(c.chartUrl)}">${esc(c.name)}</a>
  <span class="pub-meta">ch ${c.id}${parts.length ? " · " + parts.join(" / ") : ""}</span>
</li>`;
        })
        .join("")}</ul>`
    : `<p class="pub-empty">公開中のチャネルはありません。</p>`;

  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${FAVICON}
<style>${BASE_CSS}
h1 { font-size: 22px; margin: 0 0 6px; }
h2 { font-size: 15px; margin-top: 28px; }
.wrap { max-width: 760px; }
.nav { display: flex; flex-wrap: wrap; gap: 12px; margin: 0 0 18px; font-size: 13px; }
.lead { color: var(--text-2); margin: 0 0 8px; white-space: pre-wrap; }
.pub-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.pub-item {
  display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 12px;
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 10px; padding: 12px 14px;
}
.pub-name { font-weight: 650; font-size: 14.5px; text-decoration: none; }
.pub-name:hover { text-decoration: underline; }
.pub-meta { color: var(--muted); font-size: 12px; }
.pub-empty { color: var(--muted); font-size: 13px; margin: 0; }
.pub-note { font-size: 12px; color: var(--muted); margin: 8px 0 0; }
</style>
</head>
<body>
<div class="wrap">
  <h1>${title}</h1>
  <nav class="nav">
    <a href="/docs">使い方</a>
  </nav>
  <p class="lead">${description}</p>

  <h2>公開チャネル</h2>
  ${channelsHtml}
  <p class="pub-note">データの保存期間は約30日です。</p>
  ${SITE_FOOTER}
</div>
</body>
</html>`;
}

export function docsPage(origin) {
  const o = esc(origin);
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>使い方 - OpenAmbi</title>
${FAVICON}
<style>${BASE_CSS}
h1 { font-size: 22px; margin: 0 0 6px; }
h2 { font-size: 15px; margin-top: 28px; }
.wrap { max-width: 760px; }
.sub { color: var(--muted); font-size: 12px; margin: 0 0 18px; }
p { color: var(--text-2); }
</style>
</head>
<body>
<div class="wrap">
  <h1>使い方</h1>
  <p class="sub"><a href="/">OpenAmbi</a></p>

  <p>チャネルの作成・編集・削除は管理画面 (<code>/admin</code>) でも行えます。</p>

  <h2>1. チャネル作成(要 ADMIN_KEY)</h2>
  <pre>curl -X POST ${o}/api/channels \\
  -H "Authorization: Bearer &lt;ADMIN_KEY&gt;" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"リビング環境","labels":{"d1":"温度","d2":"湿度"},"public":true}'</pre>

  <h2>2. データ送信(writeKey)</h2>
  <pre>curl -X POST ${o}/api/v2/channels/&lt;チャネルID&gt;/data \\
  -H "Content-Type: application/json" \\
  -d '{"writeKey":"&lt;writeKey&gt;","d1":25.4,"d2":58.2}'</pre>

  <h2>3. グラフ表示</h2>
  <pre>公開: ${o}/ch/&lt;チャネルID&gt;
非公開: ${o}/ch/&lt;チャネルID&gt;?readKey=&lt;readKey&gt;</pre>

  <h2>4. データ取得(readKey)</h2>
  <pre>curl "${o}/api/v2/channels/&lt;チャネルID&gt;/data?readKey=&lt;readKey&gt;&amp;n=100"</pre>

  <h2>5. チャネル更新(要 ADMIN_KEY)</h2>
  <pre>curl -X PATCH ${o}/api/channels/&lt;チャネルID&gt; \\
  -H "Authorization: Bearer &lt;ADMIN_KEY&gt;" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"リビング環境","labels":{"d1":"温度","d2":"湿度","d3":"CO2"},"public":true}'</pre>
  ${SITE_FOOTER}
</div>
</body>
</html>`;
}

export function adminPage() {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>管理 - OpenAmbi</title>
${FAVICON}
<style>${BASE_CSS}
h1 { font-size: 22px; margin: 0 0 6px; }
h2 { font-size: 15px; margin: 28px 0 10px; font-weight: 650; }
.wrap { max-width: 760px; }
.sub { color: var(--muted); font-size: 12px; margin: 0 0 18px; }
.auth, .panel {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 10px; padding: 14px 16px;
}
.auth { margin-bottom: 18px; }
.auth .row, .form-row {
  display: flex; flex-wrap: wrap; gap: 8px; align-items: center;
}
.auth label, .form-row label {
  display: block; font-size: 12px; color: var(--text-2); margin-bottom: 4px;
}
input[type="text"], input[type="password"], textarea {
  font: inherit; color: var(--text); background: var(--page);
  border: 1px solid var(--border); border-radius: 6px;
  padding: 7px 10px; min-width: 0;
}
textarea { width: 100%; min-height: 72px; resize: vertical; line-height: 1.5; }
input[type="password"] { flex: 1; min-width: 180px; }
.grow { flex: 1; min-width: 160px; }
.auth .hint { font-size: 12px; color: var(--muted); margin: 8px 0 0; }
.auth .status { font-size: 12.5px; margin-top: 8px; }
.auth .status.ok { color: var(--s3); }
.auth .status.err { color: var(--s8); }
button, .btn {
  font: inherit; font-size: 12.5px; color: var(--text);
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 6px; padding: 6px 12px; cursor: pointer;
  text-decoration: none; display: inline-flex; align-items: center;
}
button:hover, .btn:hover { border-color: var(--axis); color: var(--text); }
button.primary {
  background: var(--accent); color: #fff; border-color: transparent; font-weight: 650;
}
button.primary:hover { filter: brightness(1.05); }
button.danger { color: var(--s8); }
button:disabled { opacity: 0.5; cursor: not-allowed; }
.hidden { display: none !important; }
.ch-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.ch-item {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 10px; padding: 12px 14px;
}
.ch-item .top {
  display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 12px;
}
.ch-item .name { font-weight: 650; font-size: 14.5px; }
.ch-item .meta { color: var(--muted); font-size: 12px; }
.ch-item .badge {
  font-size: 11px; font-weight: 650; color: var(--accent);
  border: 1px solid var(--accent); border-radius: 4px; padding: 1px 6px;
}
.ch-item .actions {
  display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px;
}
.ch-item .keys {
  margin-top: 10px; font-size: 12px; color: var(--text-2);
  display: grid; gap: 4px;
}
.ch-item .keys code {
  background: var(--page); border: 1px solid var(--border);
  border-radius: 4px; padding: 2px 6px; word-break: break-all;
}
.ch-item .labels { color: var(--muted); font-size: 12px; margin-top: 6px; }
.ch-item .edit-panel {
  margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border);
  display: grid; gap: 10px;
}
.ch-item .edit-panel .labels-grid {
  display: grid; gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
}
.ch-item .edit-panel .field label { font-size: 11.5px; color: var(--muted); }
.ch-item .edit-panel .field input, .ch-item .edit-panel .name-input { width: 100%; }
.ch-item .edit-msg { font-size: 12.5px; margin: 0; }
.ch-item .edit-msg.ok { color: var(--s3); }
.ch-item .edit-msg.err { color: var(--s8); }
.empty-list {
  color: var(--text-2); font-size: 13px; padding: 8px 0;
}
.create-form { display: grid; gap: 12px; }
.create-form .labels-grid {
  display: grid; gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
}
.create-form .field label { font-size: 11.5px; color: var(--muted); }
.create-form .field input { width: 100%; }
.create-msg { font-size: 12.5px; margin: 0; }
.create-msg.ok { color: var(--s3); }
.create-msg.err { color: var(--s8); }
.site-msg { font-size: 12.5px; margin: 0; }
.site-msg.ok { color: var(--s3); }
.site-msg.err { color: var(--s8); }
</style>
</head>
<body>
<div class="wrap">
  <h1>管理</h1>
  <p class="sub"><a href="/">OpenAmbi</a> · チャネルの一覧・作成・編集・削除</p>

  <div class="auth" id="auth">
    <div class="row">
      <div class="grow">
        <label for="adminKey">ADMIN_KEY</label>
        <div class="row">
          <input type="password" id="adminKey" autocomplete="off" placeholder="管理キーを入力">
          <button type="button" class="primary" id="connectBtn">接続</button>
          <button type="button" id="clearBtn" class="hidden">クリア</button>
        </div>
      </div>
    </div>
    <p class="hint">キーは sessionStorage に保存され、タブを閉じると消えます。サーバーには送信時のみ使います。
  本番では Cloudflare Access でこのページ自体を保護することを推奨します。</p>
    <p class="status" id="authStatus" hidden></p>
  </div>

  <section id="admin" class="hidden">
    <h2>サイト設定</h2>
    <div class="panel">
      <form class="create-form" id="siteForm">
        <div>
          <label for="siteTitle">トップのタイトル</label>
          <input type="text" id="siteTitle" maxlength="100" required style="width:100%">
        </div>
        <div>
          <label for="siteDescription">トップの説明</label>
          <textarea id="siteDescription" maxlength="500" required></textarea>
        </div>
        <div class="row">
          <button type="submit" class="primary" id="siteSaveBtn">保存</button>
          <p class="site-msg" id="siteMsg" hidden></p>
        </div>
      </form>
    </div>

    <h2>チャネル</h2>
    <ul class="ch-list" id="chList"></ul>
    <p class="empty-list hidden" id="chEmpty">チャネルがありません。下のフォームから作成してください。</p>

    <h2>新規作成</h2>
    <div class="panel">
      <form class="create-form" id="createForm">
        <div>
          <label for="chName">名前</label>
          <input type="text" id="chName" class="grow" maxlength="100" placeholder="リビング環境" required style="width:100%">
        </div>
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--text-2);cursor:pointer">
          <input type="checkbox" id="chPublic"> トップページに公開(読み取り専用)
        </label>
        <div>
          <div style="font-size:12px;color:var(--text-2);margin-bottom:6px">ラベル (任意 · d1〜d8)</div>
          <div class="labels-grid" id="labelFields"></div>
        </div>
        <div class="row">
          <button type="submit" class="primary" id="createBtn">作成</button>
          <p class="create-msg" id="createMsg" hidden></p>
        </div>
      </form>
    </div>
  </section>
  ${SITE_FOOTER}
</div>
<script>
"use strict";
var FIELDS = ["d1","d2","d3","d4","d5","d6","d7","d8"];
var KEY_STORAGE = "openambi_admin_key";
var $ = function (id) { return document.getElementById(id); };

function getKey() {
  return ($("adminKey").value || "").trim() || sessionStorage.getItem(KEY_STORAGE) || "";
}

function setStatus(msg, ok) {
  var el = $("authStatus");
  el.hidden = !msg;
  el.textContent = msg || "";
  el.className = "status " + (ok ? "ok" : "err");
}

function setCreateMsg(msg, ok) {
  var el = $("createMsg");
  el.hidden = !msg;
  el.textContent = msg || "";
  el.className = "create-msg " + (ok ? "ok" : "err");
}

async function api(path, opts) {
  opts = opts || {};
  var headers = Object.assign({ "Authorization": "Bearer " + getKey() }, opts.headers || {});
  var res = await fetch(path, Object.assign({}, opts, { headers: headers }));
  var data = null;
  try { data = await res.json(); } catch (e) { /* ignore */ }
  if (!res.ok) throw new Error((data && data.error) || ("HTTP " + res.status));
  return data;
}

function fmtLabels(labels) {
  labels = labels || {};
  var parts = [];
  for (var i = 0; i < FIELDS.length; i++) {
    var f = FIELDS[i];
    if (labels[f]) parts.push(f + ": " + labels[f]);
  }
  return parts.length ? parts.join(" · ") : "";
}

function renderChannels(list) {
  var ul = $("chList");
  var empty = $("chEmpty");
  ul.innerHTML = "";
  if (!list.length) {
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    var li = document.createElement("li");
    li.className = "ch-item";
    var labelText = fmtLabels(c.labels);
    li.innerHTML =
      '<div class="top">' +
        '<span class="name"></span>' +
        '<span class="badge hidden">公開</span>' +
        '<span class="meta"></span>' +
      "</div>" +
      '<div class="labels"></div>' +
      '<div class="keys">' +
        "<div>writeKey <code class=\\"wk\\"></code></div>" +
        "<div>readKey <code class=\\"rk\\"></code></div>" +
      "</div>" +
      '<div class="actions">' +
        '<a class="btn chart" target="_blank" rel="noopener">グラフを開く</a>' +
        '<button type="button" class="copy-w">writeKey コピー</button>' +
        '<button type="button" class="copy-r">readKey コピー</button>' +
        '<button type="button" class="edit-toggle">編集</button>' +
        '<button type="button" class="danger del">削除</button>' +
      "</div>" +
      '<form class="edit-panel hidden">' +
        '<div><label style="font-size:12px;color:var(--text-2)">名前</label>' +
        '<input type="text" class="name-input" maxlength="100" required></div>' +
        '<label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--text-2);cursor:pointer">' +
          '<input type="checkbox" class="public-input"> トップページに公開(読み取り専用)' +
        "</label>" +
        '<div><div style="font-size:12px;color:var(--text-2);margin-bottom:6px">ラベル (d1〜d8)</div>' +
        '<div class="labels-grid"></div></div>' +
        '<div class="row" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
          '<button type="submit" class="primary">保存</button>' +
          '<button type="button" class="edit-cancel">キャンセル</button>' +
          '<p class="edit-msg" hidden></p>' +
        "</div>" +
      "</form>";
    li.querySelector(".name").textContent = c.name;
    if (c.public) li.querySelector(".badge").classList.remove("hidden");
    li.querySelector(".meta").textContent = "id " + c.id +
      (c.createdAt ? " · " + new Date(c.createdAt).toLocaleString() : "");
    var labelsEl = li.querySelector(".labels");
    labelsEl.textContent = labelText || "ラベル未設定";
    li.querySelector(".wk").textContent = c.writeKey;
    li.querySelector(".rk").textContent = c.readKey;
    li.querySelector(".chart").href = c.chartUrl;

    var panel = li.querySelector(".edit-panel");
    var nameInput = panel.querySelector(".name-input");
    var publicInput = panel.querySelector(".public-input");
    var grid = panel.querySelector(".labels-grid");
    nameInput.value = c.name;
    publicInput.checked = !!c.public;
    for (var j = 0; j < FIELDS.length; j++) {
      var f = FIELDS[j];
      var div = document.createElement("div");
      div.className = "field";
      var lab = document.createElement("label");
      lab.textContent = f;
      var inp = document.createElement("input");
      inp.type = "text";
      inp.maxLength = 64;
      inp.dataset.field = f;
      inp.placeholder = f;
      inp.value = (c.labels && c.labels[f]) || "";
      div.appendChild(lab);
      div.appendChild(inp);
      grid.appendChild(div);
    }

    (function (ch, item) {
      item.querySelector(".copy-w").addEventListener("click", function () { copyText(ch.writeKey); });
      item.querySelector(".copy-r").addEventListener("click", function () { copyText(ch.readKey); });
      item.querySelector(".del").addEventListener("click", function () { deleteChannel(ch); });
      item.querySelector(".edit-toggle").addEventListener("click", function () {
        item.querySelector(".edit-panel").classList.toggle("hidden");
      });
      item.querySelector(".edit-cancel").addEventListener("click", function () {
        item.querySelector(".edit-panel").classList.add("hidden");
      });
      item.querySelector(".edit-panel").addEventListener("submit", function (ev) {
        saveChannel(ev, ch, item);
      });
    })(c, li);
    ul.appendChild(li);
  }
}

async function saveChannel(ev, ch, item) {
  ev.preventDefault();
  var panel = item.querySelector(".edit-panel");
  var name = (panel.querySelector(".name-input").value || "").trim() || "channel";
  var isPublic = panel.querySelector(".public-input").checked;
  var labels = {};
  var inputs = panel.querySelectorAll("input[data-field]");
  for (var i = 0; i < inputs.length; i++) {
    var v = (inputs[i].value || "").trim();
    if (v) labels[inputs[i].dataset.field] = v;
  }
  var msg = panel.querySelector(".edit-msg");
  var btn = panel.querySelector("button[type=submit]");
  btn.disabled = true;
  msg.hidden = false;
  msg.className = "edit-msg ok";
  msg.textContent = "保存中…";
  try {
    await api("/api/channels/" + ch.id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name, labels: labels, public: isPublic }),
    });
    await loadChannels();
  } catch (e) {
    msg.className = "edit-msg err";
    msg.textContent = "保存失敗: " + e.message;
    btn.disabled = false;
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

async function loadChannels() {
  var list = await api("/api/channels");
  renderChannels(list);
}

async function loadSiteSettings() {
  var site = await api("/api/settings");
  $("siteTitle").value = site.title || "";
  $("siteDescription").value = site.description || "";
}

function setSiteMsg(msg, ok) {
  var el = $("siteMsg");
  el.hidden = !msg;
  el.textContent = msg || "";
  el.className = "site-msg " + (ok ? "ok" : "err");
}

async function saveSiteSettings(ev) {
  ev.preventDefault();
  var title = ($("siteTitle").value || "").trim();
  var description = ($("siteDescription").value || "").trim();
  $("siteSaveBtn").disabled = true;
  setSiteMsg("保存中…", true);
  try {
    var saved = await api("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title, description: description }),
    });
    $("siteTitle").value = saved.title;
    $("siteDescription").value = saved.description;
    setSiteMsg("保存しました", true);
  } catch (e) {
    setSiteMsg("保存失敗: " + e.message, false);
  } finally {
    $("siteSaveBtn").disabled = false;
  }
}

async function connect() {
  var key = ($("adminKey").value || "").trim();
  if (!key) {
    setStatus("ADMIN_KEY を入力してください", false);
    return;
  }
  $("connectBtn").disabled = true;
  setStatus("接続中…", true);
  try {
    sessionStorage.setItem(KEY_STORAGE, key);
    await Promise.all([loadChannels(), loadSiteSettings()]);
    $("admin").classList.remove("hidden");
    $("clearBtn").classList.remove("hidden");
    setStatus("接続しました", true);
  } catch (e) {
    sessionStorage.removeItem(KEY_STORAGE);
    $("admin").classList.add("hidden");
    $("clearBtn").classList.add("hidden");
    setStatus("接続失敗: " + e.message, false);
  } finally {
    $("connectBtn").disabled = false;
  }
}

function clearKey() {
  sessionStorage.removeItem(KEY_STORAGE);
  $("adminKey").value = "";
  $("admin").classList.add("hidden");
  $("clearBtn").classList.add("hidden");
  $("chList").innerHTML = "";
  setStatus("キーをクリアしました", true);
}

async function deleteChannel(ch) {
  if (!confirm("チャネル \\"" + ch.name + "\\" (id " + ch.id + ") を削除しますか？\\nデータもすべて消えます。")) return;
  try {
    await api("/api/channels/" + ch.id, { method: "DELETE" });
    await loadChannels();
  } catch (e) {
    alert("削除失敗: " + e.message);
  }
}

async function createChannel(ev) {
  ev.preventDefault();
  var name = ($("chName").value || "").trim() || "channel";
  var isPublic = $("chPublic").checked;
  var labels = {};
  for (var i = 0; i < FIELDS.length; i++) {
    var f = FIELDS[i];
    var v = ($("label_" + f).value || "").trim();
    if (v) labels[f] = v;
  }
  $("createBtn").disabled = true;
  setCreateMsg("作成中…", true);
  try {
    var created = await api("/api/channels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name, labels: labels, public: isPublic }),
    });
    $("chName").value = "";
    $("chPublic").checked = false;
    for (var j = 0; j < FIELDS.length; j++) $("label_" + FIELDS[j]).value = "";
    setCreateMsg("作成しました (id " + created.id + ")", true);
    await loadChannels();
  } catch (e) {
    setCreateMsg("作成失敗: " + e.message, false);
  } finally {
    $("createBtn").disabled = false;
  }
}

(function initLabels() {
  var grid = $("labelFields");
  for (var i = 0; i < FIELDS.length; i++) {
    var f = FIELDS[i];
    var div = document.createElement("div");
    div.className = "field";
    div.innerHTML = "<label for=\\"label_" + f + "\\">" + f + "</label>" +
      "<input type=\\"text\\" id=\\"label_" + f + "\\" maxlength=\\"64\\" placeholder=\\"" + f + "\\">";
    grid.appendChild(div);
  }
})();

$("connectBtn").addEventListener("click", connect);
$("adminKey").addEventListener("keydown", function (e) {
  if (e.key === "Enter") connect();
});
$("clearBtn").addEventListener("click", clearKey);
$("createForm").addEventListener("submit", createChannel);
$("siteForm").addEventListener("submit", saveSiteSettings);

var saved = sessionStorage.getItem(KEY_STORAGE);
if (saved) {
  $("adminKey").value = saved;
  connect();
}
</script>
</body>
</html>`;
}

export function errorPage(message) {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OpenAmbi</title>
${FAVICON}
<style>${BASE_CSS}
.wrap { max-width: 560px; text-align: center; padding-top: 80px; }
</style>
</head>
<body>
<div class="wrap">
  <h1>OpenAmbi</h1>
  <p>${esc(message)}</p>
  ${SITE_FOOTER}
</div>
</body>
</html>`;
}
