#!/usr/bin/env python3
"""Build the interactive 'Read Chinchilla With Me' annotated paper companion.

Generates:
  guides/read-chinchilla/index.html

Uses build-time KaTeX via scripts/render_katex.cjs (zero runtime CDN dependencies)
and reads primary paper metadata from papers.json.
"""

from html import escape as e
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUT_PATH = ROOT / "guides" / "read-chinchilla" / "index.html"
PAPERS_LIST = json.loads((ROOT / "papers.json").read_text(encoding="utf-8"))
PAPERS = {row["arxiv_id"]: row for row in PAPERS_LIST}

_KATEX_CACHE = {}


def render_katex_batch(pairs):
    """Render a list of (tex, display_bool) via vendored KaTeX + Node."""
    missing = [p for p in pairs if p not in _KATEX_CACHE]
    if missing:
        payload = [{"tex": t, "display": d} for t, d in missing]
        proc = subprocess.run(
            ["node", str(ROOT / "scripts" / "render_katex.cjs")],
            input=json.dumps(payload),
            text=True,
            capture_output=True,
            check=True,
        )
        rendered = json.loads(proc.stdout)
        for key, html in zip(missing, rendered):
            _KATEX_CACHE[key] = html
    return [_KATEX_CACHE[p] for p in pairs]


def k_display(tex):
    return f'<div class="rc-eq">{render_katex_batch([(tex, True)])[0]}</div>'


def render_inline_tex(html_text):
    """Replace \\(...\\) inline LaTeX markers with build-time KaTeX HTML."""
    if not html_text or "\\(" not in html_text:
        return html_text
    matches = list(re.finditer(r"\\\((.+?)\\\)", html_text, flags=re.DOTALL))
    if not matches:
        return html_text
    rendered = render_katex_batch([(m.group(1).strip(), False) for m in matches])
    out = []
    pos = 0
    for m, khtml in zip(matches, rendered):
        out.append(html_text[pos : m.start()])
        out.append(f'<span class="m-inline">{khtml}</span>')
        pos = m.end()
    out.append(html_text[pos:])
    return "".join(out)


def fmt_byline(authors):
    if len(authors) <= 3:
        return ", ".join(authors)
    return f"{authors[0]} et al."


def render_ref_from_catalog(aid, note=""):
    p = PAPERS[aid]
    year = p["published"].split("-")[0]
    authors = p["authors"]
    by = fmt_byline(authors)
    if len(authors) > 40:
        shown = ", ".join(authors[:24]) + f", … ({len(authors)} authors total)"
    else:
        shown = ", ".join(authors)
    note_html = f'<p class="rc-ref-note">{note}</p>' if note else ""
    return (
        f'<li id="ref-{e(aid)}">'
        f"<b>{e(by)}</b> &middot; {e(year)}<br>"
        f'<a href="https://arxiv.org/abs/{e(aid)}" target="_blank" rel="noopener">{e(p["title"])} ↗</a> '
        f'<small>arXiv:{e(aid)}</small>'
        f"{note_html}"
        f'<details><summary>Authors ({len(authors)})</summary><p>{e(shown)}</p></details>'
        f"</li>"
    )


def render_external_ref(aid, authors, year, title, note=""):
    by = fmt_byline(authors)
    note_html = f'<p class="rc-ref-note">{note}</p>' if note else ""
    return (
        f'<li id="ref-{e(aid)}">'
        f"<b>{e(by)}</b> &middot; {e(year)}<br>"
        f'<a href="https://arxiv.org/abs/{e(aid)}" target="_blank" rel="noopener">{e(title)} ↗</a> '
        f'<small>arXiv:{e(aid)}</small>'
        f"{note_html}"
        f'<details><summary>Authors ({len(authors)})</summary><p>{e(", ".join(authors))}</p></details>'
        f"</li>"
    )


PAGE_CSS = """
/* Read Chinchilla With Me — 2-column Paper Walkthrough styles */
.rc-wrap {
  width: 100%;
  max-width: 960px;
  min-width: 0;
  margin: 0 auto;
}

.rc-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0 0 22px;
}

.rc-actions .btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 10px 16px;
  font-size: 14px;
  font-weight: 650;
  border-radius: 9px;
}

.rc-toc {
  position: sticky;
  top: 0;
  z-index: 4;
  background: rgba(245, 246, 240, 0.94);
  backdrop-filter: blur(8px);
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  padding-left: max(5vw, 16px, env(safe-area-inset-left, 0px));
  padding-right: max(5vw, 16px, env(safe-area-inset-right, 0px));
}

.rc-toc-inner {
  display: flex;
  align-items: center;
  gap: 4px 14px;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 8px 0;
}

.rc-toc-inner::-webkit-scrollbar {
  display: none;
}

.rc-toc-inner a {
  flex: none;
  font: 600 12.5px/1.3 var(--font-mono);
  color: var(--muted);
  padding: 5px 8px;
  border-radius: 6px;
  white-space: nowrap;
  text-decoration: none;
  transition: background 0.14s, color 0.14s;
}

.rc-toc-inner a:hover,
.rc-toc-inner a:focus-visible {
  background: var(--soft);
  color: var(--navy-t);
}

.rc-col-legend {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 12px 32px;
  margin: 0 0 18px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--line);
}

.rc-col-lbl {
  font: 600 11px/1.3 var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.rc-col-lbl.margin {
  color: var(--amber-t);
}

.rc-pair {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 24px 32px;
  align-items: start;
}

.rc-paper,
.rc-margin {
  min-width: 0;
  overflow-wrap: break-word;
}

.rc-sec-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: 600 11.5px/1.3 var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(44, 74, 110, 0.3);
  background: var(--soft);
  color: var(--navy-t);
  margin: 0 0 10px;
  max-width: 100%;
  white-space: normal;
}

.rc-sec-tag.t-emerald {
  background: var(--soft-mint);
  border-color: rgba(27, 122, 84, 0.34);
  color: var(--emerald-t);
}

.rc-sec-tag.t-amber {
  background: var(--sand);
  border-color: rgba(200, 90, 23, 0.34);
  color: var(--amber-t);
}

.rc-sec-tag.t-violet {
  background: var(--soft-violet);
  border-color: rgba(112, 59, 158, 0.34);
  color: var(--violet-t);
}

.rc-sec-tag.t-teal {
  background: #E4F4F7;
  border-color: rgba(14, 116, 136, 0.34);
  color: var(--teal-t);
}

.rc-paper h2 {
  font-size: clamp(20px, 2.8vw, 25px);
  line-height: 1.24;
  margin: 2px 0 12px;
}

.rc-paper p {
  font-size: 16px;
  line-height: 1.68;
  color: var(--prose);
  margin: 0 0 1em;
}

.rc-paper p:last-child {
  margin-bottom: 0;
}

.rc-paper ul,
.rc-paper ol {
  margin: 0 0 1em;
  padding-left: 1.25em;
  color: var(--prose);
  font-size: 15.6px;
  line-height: 1.64;
}

.rc-paper li {
  margin-bottom: 0.45em;
}

.rc-eq {
  margin: 14px 0 16px;
  padding: 13px 16px;
  background: var(--card);
  border: 1px solid var(--line);
  border-left: 3px solid var(--c1);
  border-radius: 10px;
  overflow-x: auto;
  overflow-y: hidden;
  max-width: 100%;
}

.alt .rc-eq {
  background: var(--paper);
}

.rc-eq .katex-display {
  margin: 0;
}

.rc-eq .katex {
  font-size: 1.02em;
}

.rc-quote {
  margin: 14px 0 16px;
  padding: 12px 15px;
  background: var(--card);
  border: 1px solid var(--line);
  border-left: 3px solid var(--c5);
  border-radius: 9px;
  font-size: 14.8px;
  line-height: 1.6;
  color: var(--prose);
}

.alt .rc-quote {
  background: var(--paper);
}

.rc-quote b {
  color: var(--ink);
}

/* Right column: Plain-English Margin Notes */
.rc-margin {
  display: grid;
  gap: 12px;
  align-content: start;
}

.rc-note {
  background: #FFFDF8;
  border: 1px solid rgba(200, 90, 23, 0.24);
  border-left: 4px solid var(--c2);
  border-radius: 11px;
  padding: 14px 16px;
  box-shadow: 0 1px 2px rgba(17, 22, 34, 0.04);
}

.rc-note.caveat {
  background: #FAF8FD;
  border-color: rgba(112, 59, 158, 0.24);
  border-left-color: var(--c4);
}

.rc-note.bridge {
  background: #F4FAF7;
  border-color: rgba(27, 122, 84, 0.24);
  border-left-color: var(--c3);
}

.rc-note-k {
  display: block;
  font: 700 11px/1.3 var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--amber-t);
  margin: 0 0 6px;
}

.rc-note.caveat .rc-note-k {
  color: var(--violet-t);
}

.rc-note.bridge .rc-note-k {
  color: var(--emerald-t);
}

.rc-note p {
  font-size: 14.6px;
  line-height: 1.58;
  color: var(--prose);
  margin: 0 0 0.7em;
}

.rc-note p:last-child {
  margin-bottom: 0;
}

.rc-note strong,
.rc-note b {
  color: var(--ink);
}

.rc-links-inline {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.rc-chip-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: 7px;
  background: var(--card);
  border: 1px solid var(--line-strong);
  font: 600 12px/1.25 var(--font-mono);
  color: var(--navy-t);
  text-decoration: none;
  transition: background 0.14s, border-color 0.14s;
}

.rc-chip-link:hover {
  background: var(--soft);
  border-color: var(--accent);
  color: var(--navy-t);
}

/* Comparison table */
.rc-table-wrap {
  margin: 14px 0 16px;
  overflow-x: auto;
  max-width: 100%;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--card);
}

.rc-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.8px;
  line-height: 1.4;
}

.rc-table th,
.rc-table td {
  padding: 9px 11px;
  text-align: left;
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
}

.rc-table thead th {
  font: 600 11.5px/1.3 var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted);
  background: var(--paper);
}

.rc-table tbody tr:last-child td {
  border-bottom: 0;
}

.rc-table tr.hi td {
  background: var(--soft-mint);
  font-weight: 600;
  color: var(--ink);
}

.rc-table td.num,
.rc-table th.num {
  text-align: right;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

/* Roadmap split boxes */
.rc-roadmap {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 14px 0 4px;
}

.rc-road-card {
  background: var(--card);
  border: 1px solid var(--line);
  border-top: 3px solid var(--c3);
  border-radius: 10px;
  padding: 13px 14px;
}

.alt .rc-road-card {
  background: var(--paper);
}

.rc-road-card.skip {
  border-top-color: var(--c2);
}

.rc-road-card h3 {
  font-size: 14.5px;
  margin: 0 0 8px;
}

.rc-road-card ul {
  margin: 0;
  padding-left: 1.15em;
  font-size: 14px;
  line-height: 1.52;
}

.rc-road-card li {
  margin-bottom: 5px;
}

/* Interactive IsoFLOP toy adjustments inside §3.2 */
.rc-toy-wrap {
  margin-top: 26px;
}

.rc-toy-eq {
  margin: 0 0 14px;
  padding: 10px 13px;
  border-radius: 9px;
  background: #080E1A;
  border: 1px solid #22344E;
  overflow-x: auto;
  overflow-y: hidden;
  max-width: 100%;
  color: #E8EEF7;
}

.rc-toy-eq .katex-display {
  margin: 0;
  text-align: left;
}

.rc-toy-eq .katex {
  font-size: 0.94em;
  color: #E8EEF7;
}

.rc-svg-interactive {
  cursor: crosshair;
  touch-action: pan-y;
}

.rc-toy-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  font: 500 12px/1.3 var(--font-mono);
  color: #A9B9D1;
  margin-top: 8px;
}

.rc-leg-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.rc-dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  display: inline-block;
  flex: none;
}

.rc-ref-note {
  margin: 4px 0 0;
  font-size: 13.8px;
  color: var(--muted);
}

/* Responsive stacking at <= 780px (guaranteed zero overflow down to 320px) */
@media (max-width: 780px) {
  .rc-col-legend {
    display: none;
  }
  .rc-pair {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }
  .rc-roadmap {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 480px) {
  .rc-actions .btn {
    width: 100%;
    justify-content: center;
  }
  .rc-eq {
    padding: 10px 11px;
  }
  .rc-note {
    padding: 12px 13px;
  }
}
"""


ISOFLOP_SCRIPT = r"""
(function () {
  "use strict";
  var root = document.getElementById("isoflop-toy");
  if (!root) return;

  // Exact Hoffmann et al. (2022) Approach 3 reported constants
  var E = 1.69;
  var A = 406.4;
  var B = 410.7;
  var ALPHA = 0.34;
  var BETA = 0.28;

  var cSlider = document.getElementById("iso-c-slider");
  var nSlider = document.getElementById("iso-n-slider");
  var cOut = document.getElementById("iso-c-out");
  var nOut = document.getElementById("iso-n-out");
  var svg = document.getElementById("iso-svg");
  var statND = document.getElementById("iso-stat-nd");
  var statRatio = document.getElementById("iso-stat-ratio");
  var statRatioCard = document.getElementById("iso-stat-ratio-card");
  var statLoss = document.getElementById("iso-stat-loss");
  var statOpt = document.getElementById("iso-stat-opt");
  var readoutNote = document.getElementById("iso-note");
  var presetBtns = Array.prototype.slice.call(root.querySelectorAll("[data-iso-preset]"));
  var snapOptBtn = document.getElementById("iso-snap-opt");
  var snap20Btn = document.getElementById("iso-snap-20");

  var PRESETS = {
    dragon: { logC: Math.log10(8.8e17), targetN: 85.7e6, label: "Dragon (8.8e17)" },
    e20: { logC: 20.0, targetN: 1.5e9, label: "1e20" },
    e21: { logC: 21.0, targetN: 4.5e9, label: "1e21" },
    chinchilla: { logC: Math.log10(5.8e23), targetN: 70e9, label: "Chinchilla (5.8e23)" }
  };

  function optN(C) {
    // Analytical minimum of E + A*N^-alpha + B*(C/(6N))^-beta
    return Math.pow(((ALPHA * A) / (BETA * B)) * Math.pow(C / 6.0, BETA), 1.0 / (ALPHA + BETA));
  }

  function lossAt(N, C) {
    var D = C / (6.0 * N);
    return E + A * Math.pow(N, -ALPHA) + B * Math.pow(D, -BETA);
  }

  function fmtCount(x) {
    if (x >= 1e12) return (x / 1e12).toFixed(x >= 1e13 ? 1 : 2) + "T";
    if (x >= 1e9) return (x / 1e9).toFixed(x >= 1e10 ? 1 : 2) + "B";
    if (x >= 1e6) return (x / 1e6).toFixed(x >= 1e7 ? 1 : 2) + "M";
    if (x >= 1e3) return (x / 1e3).toFixed(1) + "k";
    return x.toFixed(0);
  }

  function fmtSci(x) {
    var exp = Math.floor(Math.log10(x));
    var mant = x / Math.pow(10, exp);
    var supMap = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
    var sup = String(exp).split("").map(function (ch) { return supMap[ch] || ch; }).join("");
    return mant.toFixed(2) + "×10" + sup;
  }

  function fmtRatio(r) {
    if (r >= 100) return Math.round(r) + " tok/param";
    if (r >= 10) return r.toFixed(1) + " tok/param";
    return r.toFixed(2) + " tok/param";
  }

  // SVG coordinate box
  var W = 640, H = 275;
  var PAD_L = 56, PAD_R = 22, PAD_T = 26, PAD_B = 44;
  var PLOT_W = W - PAD_L - PAD_R;
  var PLOT_H = H - PAD_T - PAD_B;
  var SPAN_DEC = 1.25; // +/- 1.25 decades around N_opt

  function render() {
    var logC = parseFloat(cSlider.value);
    var u = parseFloat(nSlider.value); // log10(N / N_opt)
    var C = Math.pow(10, logC);
    var nStar = optN(C);
    var dStar = C / (6.0 * nStar);
    var lStar = lossAt(nStar, C);

    var nUser = nStar * Math.pow(10, u);
    var dUser = C / (6.0 * nUser);
    var lUser = lossAt(nUser, C);
    var dL = lUser - lStar;
    var ratioUser = dUser / nUser;
    var ratioOpt = dStar / nStar;

    // Update slider readouts
    cOut.textContent = fmtSci(C) + " FLOPs";
    nOut.textContent = fmtCount(nUser) + " params";

    // Sample curve across [nStar * 10^-SPAN_DEC, nStar * 10^+SPAN_DEC]
    var STEPS = 96;
    var pts = [];
    var lMax = lStar;
    var minLogN = Math.log10(nStar) - SPAN_DEC;
    var maxLogN = Math.log10(nStar) + SPAN_DEC;

    for (var i = 0; i <= STEPS; i++) {
      var frac = i / STEPS;
      var ln = minLogN + frac * (maxLogN - minLogN);
      var nVal = Math.pow(10, ln);
      var lVal = lossAt(nVal, C);
      if (lVal > lMax) lMax = lVal;
      pts.push({ logN: ln, N: nVal, L: lVal });
    }

    var ySpan = Math.max(lMax - lStar, 0.05);
    var yMin = Math.max(E, lStar - ySpan * 0.14);
    var yMax = lMax + ySpan * 0.10;

    function xOf(logN) {
      return PAD_L + ((logN - minLogN) / (maxLogN - minLogN)) * PLOT_W;
    }
    function yOf(L) {
      var clamped = Math.min(Math.max(L, yMin), yMax);
      return PAD_T + (1 - (clamped - yMin) / (yMax - yMin)) * PLOT_H;
    }

    // Build gridlines & ticks
    var parts = [];
    parts.push('<rect x="' + PAD_L + '" y="' + PAD_T + '" width="' + PLOT_W + '" height="' + PLOT_H + '" fill="#0A1220" stroke="#22344E" stroke-width="1" rx="4" />');

    // Horizontal Y grid & labels (4 ticks)
    for (var yi = 0; yi <= 4; yi++) {
      var yv = yMin + (yi / 4) * (yMax - yMin);
      var yp = yOf(yv);
      parts.push('<line x1="' + PAD_L + '" y1="' + yp.toFixed(1) + '" x2="' + (PAD_L + PLOT_W) + '" y2="' + yp.toFixed(1) + '" stroke="#1B2C44" stroke-width="1" />');
      parts.push('<text x="' + (PAD_L - 8) + '" y="' + (yp + 4).toFixed(1) + '" text-anchor="end" fill="#8FA4C2" font-family="JetBrains Mono, monospace" font-size="11">' + yv.toFixed(2) + '</text>');
    }

    // Vertical X grid at integer-like offsets around N_opt (-1.0, -0.5, 0, +0.5, +1.0 dec)
    var xOffsets = [-1.0, -0.5, 0, 0.5, 1.0];
    for (var xi = 0; xi < xOffsets.length; xi++) {
      var lnx = Math.log10(nStar) + xOffsets[xi];
      var xp = xOf(lnx);
      var isCenter = xOffsets[xi] === 0;
      parts.push('<line x1="' + xp.toFixed(1) + '" y1="' + PAD_T + '" x2="' + xp.toFixed(1) + '" y2="' + (PAD_T + PLOT_H) + '" stroke="' + (isCenter ? "rgba(83,201,155,0.22)" : "#1B2C44") + '" stroke-width="1" ' + (isCenter ? 'stroke-dasharray="4 4"' : '') + ' />');
      parts.push('<text x="' + xp.toFixed(1) + '" y="' + (PAD_T + PLOT_H + 17) + '" text-anchor="middle" fill="' + (isCenter ? "#53C99B" : "#8FA4C2") + '" font-family="JetBrains Mono, monospace" font-size="11">' + fmtCount(Math.pow(10, lnx)) + '</text>');
    }

    // Flat bowl shading where dL <= 0.015 (shows forgiving valley floor)
    var bowlPts = pts.filter(function (p) { return (p.L - lStar) <= 0.015; });
    if (bowlPts.length >= 2) {
      var bx0 = xOf(bowlPts[0].logN);
      var bx1 = xOf(bowlPts[bowlPts.length - 1].logN);
      parts.push('<rect x="' + bx0.toFixed(1) + '" y="' + PAD_T + '" width="' + Math.max(2, bx1 - bx0).toFixed(1) + '" height="' + PLOT_H + '" fill="rgba(83, 201, 155, 0.08)" />');
    }

    // Optional reference landmarks when near Chinchilla compute (5.8e23)
    if (Math.abs(logC - Math.log10(5.8e23)) < 0.25) {
      var landmarks = [
        { name: "Chinchilla 70B", N: 70e9, color: "#7BAAF0" },
        { name: "Gopher 280B", N: 280e9, color: "#F07184" }
      ];
      for (var li = 0; li < landmarks.length; li++) {
        var lm = landmarks[li];
        var lmlog = Math.log10(lm.N);
        if (lmlog >= minLogN && lmlog <= maxLogN) {
          var lmx = xOf(lmlog);
          var lmy = yOf(lossAt(lm.N, C));
          parts.push('<line x1="' + lmx.toFixed(1) + '" y1="' + lmy.toFixed(1) + '" x2="' + lmx.toFixed(1) + '" y2="' + (PAD_T + PLOT_H) + '" stroke="' + lm.color + '" stroke-width="1" stroke-dasharray="2 3" opacity="0.65" />');
          parts.push('<circle cx="' + lmx.toFixed(1) + '" cy="' + lmy.toFixed(1) + '" r="3.5" fill="' + lm.color + '" opacity="0.85" />');
          parts.push('<text x="' + (lmx + (li === 1 ? -6 : 6)).toFixed(1) + '" y="' + (PAD_T + 14 + li * 13) + '" text-anchor="' + (li === 1 ? "end" : "start") + '" fill="' + lm.color + '" font-family="JetBrains Mono, monospace" font-size="10.5">' + lm.name + '</text>');
        }
      }
    }

    // Main IsoFLOP parabola curve
    var dPath = pts.map(function (p, idx) {
      return (idx === 0 ? "M" : "L") + xOf(p.logN).toFixed(1) + "," + yOf(p.L).toFixed(1);
    }).join(" ");
    parts.push('<path d="' + dPath + '" fill="none" stroke="rgba(123, 170, 240, 0.28)" stroke-width="6" stroke-linecap="round" />');
    parts.push('<path d="' + dPath + '" fill="none" stroke="#7BAAF0" stroke-width="2.5" stroke-linecap="round" />');

    // Valley minimum marker (emerald)
    var xOpt = xOf(Math.log10(nStar));
    var yOpt = yOf(lStar);
    parts.push('<circle cx="' + xOpt.toFixed(1) + '" cy="' + yOpt.toFixed(1) + '" r="6" fill="#080E1A" stroke="#53C99B" stroke-width="2.5" />');
    parts.push('<circle cx="' + xOpt.toFixed(1) + '" cy="' + yOpt.toFixed(1) + '" r="2.5" fill="#53C99B" />');
    var optLblY = Math.min(PAD_T + PLOT_H - 8, yOpt + 20);
    parts.push('<text x="' + xOpt.toFixed(1) + '" y="' + optLblY.toFixed(1) + '" text-anchor="middle" fill="#53C99B" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">Min ' + fmtCount(nStar) + '</text>');

    // User's chosen (N, D) dot (amber)
    var xUsr = xOf(Math.log10(nUser));
    var yUsr = yOf(lUser);
    parts.push('<line x1="' + xUsr.toFixed(1) + '" y1="' + yUsr.toFixed(1) + '" x2="' + xUsr.toFixed(1) + '" y2="' + (PAD_T + PLOT_H) + '" stroke="#F39C4B" stroke-width="1.5" stroke-dasharray="3 3" />');
    parts.push('<circle cx="' + xUsr.toFixed(1) + '" cy="' + yUsr.toFixed(1) + '" r="7.5" fill="rgba(243, 156, 75, 0.22)" />');
    parts.push('<circle cx="' + xUsr.toFixed(1) + '" cy="' + yUsr.toFixed(1) + '" r="4.8" fill="#F39C4B" stroke="#080E1A" stroke-width="1.8" />');

    // Avoid label collision with edges
    var usrAnchor = xUsr > W - 125 ? "end" : (xUsr < PAD_L + 95 ? "start" : "middle");
    var usrDx = usrAnchor === "end" ? -10 : (usrAnchor === "start" ? 10 : 0);
    var usrLblY = Math.max(PAD_T + 14, yUsr - 12);
    parts.push('<text x="' + (xUsr + usrDx).toFixed(1) + '" y="' + usrLblY.toFixed(1) + '" text-anchor="' + usrAnchor + '" fill="#F39C4B" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">You: ' + fmtCount(nUser) + ' (L=' + lUser.toFixed(3) + ')</text>');

    // Axis titles
    parts.push('<text x="' + (PAD_L + PLOT_W / 2) + '" y="' + (H - 7) + '" text-anchor="middle" fill="#A9B9D1" font-family="Inter, system-ui, sans-serif" font-size="11.5">Model parameters N (log scale · click or drag curve)</text>');
    parts.push('<text x="15" y="' + (PAD_T + PLOT_H / 2) + '" text-anchor="middle" fill="#A9B9D1" font-family="Inter, system-ui, sans-serif" font-size="11.5" transform="rotate(-90 15 ' + (PAD_T + PLOT_H / 2) + ')">Loss L(N, D) nats</text>');

    // Side hints inside plot
    parts.push('<text x="' + (PAD_L + 8) + '" y="' + (PAD_T + PLOT_H - 8) + '" text-anchor="start" fill="#6F86A8" font-family="JetBrains Mono, monospace" font-size="10">← Smaller N, more tokens</text>');
    parts.push('<text x="' + (PAD_L + PLOT_W - 8) + '" y="' + (PAD_T + PLOT_H - 8) + '" text-anchor="end" fill="#6F86A8" font-family="JetBrains Mono, monospace" font-size="10">Bigger N, fewer tokens →</text>');

    svg.innerHTML = parts.join("");

    // Update stat tiles
    statND.textContent = fmtCount(nUser) + " · " + fmtCount(dUser) + " tok";
    statRatio.textContent = fmtRatio(ratioUser);
    statLoss.textContent = lUser.toFixed(3) + " (+" + dL.toFixed(3) + ")";
    statOpt.textContent = fmtCount(nStar) + " · " + fmtCount(dStar) + " tok";

    statRatioCard.className = "el-stat " + (dL <= 0.015 ? "ok" : (u > 0 ? "bad" : "warn"));

    // Plain-English live diagnosis
    var msg;
    if (dL <= 0.008) {
      msg = "<strong>Right in the flat bottom of the bowl.</strong> Your model (" + fmtCount(nUser) + " params on " + fmtCount(dUser) + " tokens, " + fmtRatio(ratioUser) + ") is within 0.008 nats of the Approach 3 minimum (" + fmtCount(nStar) + " params, " + fmtRatio(ratioOpt) + ").";
    } else if (u > 0) {
      msg = "<strong>Climbing the undertrained right wall (Gopher territory).</strong> Your model is " + (nUser / nStar).toFixed(1) + "× larger than the curve minimum, leaving only " + fmtRatio(ratioUser) + " and costing +" + dL.toFixed(3) + " nats — plus higher serving cost.";
    } else {
      msg = "<strong>Overtraining on the compact left wall (Llama 3 territory).</strong> Your model is " + (nStar / nUser).toFixed(1) + "× smaller than the training-loss minimum, feeding " + fmtRatio(ratioUser) + ". You pay +" + dL.toFixed(3) + " nats during pretraining to buy a much cheaper model at inference.";
    }
    if (Math.abs(logC - Math.log10(5.8e23)) < 0.25) {
      msg += " Notice: with Approach 3's rounded constants (α=0.34, β=0.28), the minimum sits at ~32.3B rather than Chinchilla's 70B — yet 70B is only +0.007 nats away in the flat bowl, while 280B Gopher sits +0.053 nats up the right wall.";
    } else if (Math.abs(logC - Math.log10(8.8e17)) < 0.2) {
      msg += " At Dragon's 8.8×10¹⁷ FLOP budget, an 85.7M model trained on 1.71B tokens (20 tok/param) sits right next to the 76M valley floor.";
    }
    readoutNote.innerHTML = msg;
  }

  function setPreset(key) {
    var p = PRESETS[key];
    if (!p) return;
    cSlider.value = String(p.logC);
    var nStar = optN(Math.pow(10, p.logC));
    var u = Math.log10(p.targetN / nStar);
    u = Math.max(-1.2, Math.min(1.2, u));
    nSlider.value = u.toFixed(3);
    presetBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-iso-preset") === key ? "true" : "false");
    });
    render();
  }

  presetBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setPreset(btn.getAttribute("data-iso-preset"));
    });
  });

  if (snapOptBtn) {
    snapOptBtn.addEventListener("click", function () {
      nSlider.value = "0";
      render();
    });
  }

  if (snap20Btn) {
    snap20Btn.addEventListener("click", function () {
      var C = Math.pow(10, parseFloat(cSlider.value));
      var n20 = Math.sqrt(C / 120.0); // D = 20*N => 6*N*(20*N) = 120*N^2 = C
      var nStar = optN(C);
      var u = Math.max(-1.2, Math.min(1.2, Math.log10(n20 / nStar)));
      nSlider.value = u.toFixed(3);
      render();
    });
  }

  function clearActivePreset() {
    presetBtns.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
  }

  cSlider.addEventListener("input", function () {
    clearActivePreset();
    render();
  });
  nSlider.addEventListener("input", render);

  // Direct click/drag on the SVG plot to pick N along the curve
  var dragging = false;
  function updateFromPointer(ev) {
    var rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    var svgX = ((ev.clientX - rect.left) / rect.width) * W;
    var frac = (svgX - PAD_L) / PLOT_W;
    frac = Math.max(0.02, Math.min(0.98, frac));
    var u = -SPAN_DEC + frac * (2 * SPAN_DEC);
    u = Math.max(-1.2, Math.min(1.2, u));
    nSlider.value = u.toFixed(3);
    render();
  }

  svg.addEventListener("pointerdown", function (ev) {
    dragging = true;
    if (svg.setPointerCapture) {
      try { svg.setPointerCapture(ev.pointerId); } catch (_) {}
    }
    updateFromPointer(ev);
  });
  svg.addEventListener("pointermove", function (ev) {
    if (dragging) updateFromPointer(ev);
  });
  svg.addEventListener("pointerup", function () { dragging = false; });
  svg.addEventListener("pointercancel", function () { dragging = false; });

  // Initial state: 10^21 FLOPs preset (clearly shows both valley min and user dot)
  setPreset("e21");

  // Record last-read guide in local-only OPProgress once deferred progress.js loads
  var recordGuide = function () {
    if (window.OPProgress) {
      window.OPProgress.setLastGuide({
        slug: "read-chinchilla",
        title: "Read Chinchilla With Me",
        section: location.hash || "",
      });
    }
  };
  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", recordGuide);
  } else {
    recordGuide();
  }
})();
"""


def build_body():
    eq_6nd = k_display(r"C \approx 6 N D \implies D = \frac{C}{6N}")
    eq_app1 = k_display(r"N_{\mathrm{opt}} \propto C^{0.50}, \qquad D_{\mathrm{opt}} \propto C^{0.50}")
    eq_app2 = k_display(r"N_{\mathrm{opt}} \propto C^{0.49}, \qquad D_{\mathrm{opt}} \propto C^{0.51}")
    eq_toy = render_katex_batch([(
        r"L\!\left(N,\;\frac{C}{6N}\right) = 1.69 + \frac{406.4}{N^{0.34}} + \frac{410.7}{\left(C / (6N)\right)^{0.28}}",
        True,
    )])[0]
    eq_app3 = k_display(
        r"L(N, D) = E + \frac{A}{N^{\alpha}} + \frac{B}{D^{\beta}}"
    )
    eq_app3_params = k_display(
        r"E = 1.69,\quad A = 406.4,\quad B = 410.7,\quad \alpha = 0.34,\quad \beta = 0.28"
    )
    eq_app3_exp = k_display(
        r"a = \frac{\beta}{\alpha + \beta} \approx 0.46, \qquad b = \frac{\alpha}{\alpha + \beta} \approx 0.54"
    )

    refs_html = "\n".join([
        render_ref_from_catalog(
            "2203.15556",
            "The primary paper walked through on this page — DeepMind’s 400+ run scaling study and 70B Chinchilla model.",
        ),
        render_ref_from_catalog(
            "2001.08361",
            "The 2020 OpenAI scaling laws paper whose N^0.73 / D^0.27 rule Chinchilla revised.",
        ),
        render_external_ref(
            "2404.10102",
            ["Tamay Besiroglu", "Ege Erdil", "Matthew Barnett", "Jade You"],
            "2024",
            "Chinchilla Scaling: A Replication Attempt",
            "Epoch AI’s replication audit of Approach 3’s parametric confidence intervals and rounded constants.",
        ),
        render_ref_from_catalog(
            "2401.00448",
            "Extends Chinchilla to account for downstream inference demand across millions or billions of queries.",
        ),
        render_ref_from_catalog(
            "2305.16264",
            "Maps data-constrained scaling and the ~4-epoch knee for repeating clean deduplicated tokens.",
        ),
        render_ref_from_catalog(
            "2407.21783",
            "Real-world overtraining flagship: Llama 3 8B trained on 15T tokens (~1,875 tokens/parameter).",
        ),
    ])

    raw_html = rf'''<article class="el-article">
<section class="band lead-band el-lead-band" id="top"><div class="rc-wrap">
  <p class="series-kicker"><a href="../../">← Home</a> &middot; <a href="../">Guides</a> &middot; Read Your First Real Paper With Me &middot; ~12 min companion &middot; arXiv:2203.15556</p>
  <h1>Read <span>Chinchilla</span> With Me</h1>
  <p class="el-lead">
    An annotated, section-by-section companion to <b>Hoffmann et al. (2022)</b>,
    <i>Training Compute-Optimal Large Language Models</i> — the DeepMind paper that showed the field
    was training giant models 4&times; too big on 4&times; too little text. Keep the PDF open beside
    this page: the left column tracks what the paper actually reports; the right column translates
    the math and flags the quiet caveats.
  </p>
  <div class="rc-actions">
    <a class="btn primary" href="https://arxiv.org/pdf/2203.15556" target="_blank" rel="noopener">Open Paper PDF (arXiv) ↗</a>
    <a class="btn" href="https://arxiv.org/abs/2203.15556" target="_blank" rel="noopener">arXiv Abstract Page ↗</a>
    <a class="btn" href="#isoflop-toy">Jump to Live IsoFLOP Toy ↓</a>
  </div>
  <dl class="el-anchors">
    <div>
      <dd>70B &times; 1.4T</dd>
      <dt>Chinchilla’s 20 tok/param recipe at the same ~5.76&times;10&sup2;&sup3; FLOPs as 280B Gopher</dt>
    </div>
    <div>
      <dd>&gt;400 runs</dd>
      <dt>Models from 70M to &gt;16B params fit with 3 independent scaling methods</dt>
    </div>
    <div>
      <dd>67.5% MMLU</dd>
      <dt>+7.5 pts over 4&times;-larger Gopher (60.0%), with ~4&times; lower inference cost</dt>
    </div>
  </dl>
</div></section>

<nav class="rc-toc" aria-label="Paper walkthrough sections">
  <div class="rc-wrap rc-toc-inner">
    <a href="#abstract">Abstract &amp; Fig. 1</a>
    <a href="#approach-1">&sect;3.1 Approach 1</a>
    <a href="#approach-2">&sect;3.2 Approach 2 + Toy</a>
    <a href="#approach-3">&sect;3.3 Approach 3</a>
    <a href="#gopher-vs-chinchilla">&sect;4 Chinchilla vs. Gopher</a>
    <a href="#reading-roadmap">Skip on First Pass</a>
    <a href="#since-2022">Since 2022</a>
    <a href="#sources">Sources</a>
  </div>
</nav>

<section class="el-floor alt" id="abstract"><div class="rc-wrap">
  <div class="rc-col-legend" aria-hidden="true">
    <span class="rc-col-lbl">What the paper says</span>
    <span class="rc-col-lbl margin">Plain-English margin note</span>
  </div>
  <div class="rc-pair">
    <div class="rc-paper">
      <span class="rc-sec-tag">Abstract &amp; Fig. 1</span>
      <h2>Giant models were starving for tokens</h2>
      <p>
        Hoffmann et al. ask one clean question: given a fixed training compute budget \(C\), how should
        you split it between model size \(N\) (number of parameters) and training tokens \(D\)?
      </p>
      {eq_6nd}
      <p>
        Before March 2022, frontier labs kept datasets stuck near ~300B tokens while pushing parameter
        counts skyward — Gopher at <b>280B</b> params on <b>300B</b> tokens (~1.07 tok/param), GPT-3
        at <b>175B</b> on <b>300B</b>, Jurassic-1 at <b>178B</b> on <b>300B</b>, and Megatron-Turing
        NLG at <b>530B</b> on <b>270B</b>. By training over <b>400 language models</b> from <b>70M</b>
        to <b>&gt;16B</b> parameters on <b>5B to 500B</b> tokens, the authors conclude that model size
        and training tokens should scale <b>equally</b>: double the parameters, double the tokens.
      </p>
      <p>
        Figure 1 previews the payoff: spending Gopher’s same compute budget (~5.76&times;10&sup2;&sup3;
        FLOPs, often rounded to ~5.8&times;10&sup2;&sup3;) on a <b>70B</b> model trained on <b>1.4T</b>
        tokens (<b>20 tok/param</b>) yields <b>Chinchilla</b> — <b>4&times; smaller</b>, fed
        <b>4.7&times; more data</b>, and beating Gopher on MMLU by <b>67.5% vs. 60.0%</b>.
      </p>
    </div>
    <aside class="rc-margin">
      <div class="rc-note">
        <span class="rc-note-k">What this really means</span>
        <p>
          Hold compute fixed in \(C \approx 6ND\) and you are standing on a seesaw. Doubling parameter
          count \(N\) halves the tokens \(D\) you can afford — which slashes practice per weight
          (\(D/N\)) to <b>one quarter</b>. Gopher gave each parameter barely one token of reading;
          Chinchilla gave each parameter twenty.
        </p>
        <div class="rc-links-inline">
          <a class="rc-chip-link" href="../pretraining/#f1">Pretraining Part 2: 6ND seesaw →</a>
          <a class="rc-chip-link" href="../../playground/">Compute Playground →</a>
        </div>
      </div>
      <div class="rc-note caveat">
        <span class="rc-note-k">What the authors didn’t shout from the rooftops</span>
        <p>
          Why had the whole field parked at ~300B tokens? Because
          <a href="#ref-2001.08361">Kaplan et al. (2020)</a> had published
          \(N_{{\mathrm{{opt}}}} \propto C^{{0.73}},\; D_{{\mathrm{{opt}}}} \propto C^{{0.27}}\),
          telling labs to spend almost every new FLOP on parameters. Hoffmann et al. gently diagnose
          why: Kaplan kept one fixed cosine decay schedule across run lengths and excluded embedding
          parameters from \(N\), tilting the early scaling curves strongly toward bigger models.
        </p>
      </div>
    </aside>
  </div>
</div></section>

<section class="el-floor" id="approach-1"><div class="rc-wrap">
  <div class="rc-pair">
    <div class="rc-paper">
      <span class="rc-sec-tag t-emerald">&sect;3.1 Approach 1</span>
      <h2>Fixed model sizes, varying training lengths</h2>
      <p>
        In their first estimation method, the authors pick a grid of fixed model sizes ranging from
        <b>70M to &gt;16B</b> parameters and train each size across <b>four different token horizons</b>
        (over <b>400 runs</b> total across <b>5B to 500B</b> tokens). Crucially, every single run uses
        a cosine learning-rate schedule whose decay length matches that specific run’s token count,
        annealing down by 10&times; right as training finishes.
      </p>
      <p>
        Plotting smoothed validation loss against FLOPs for all runs produces a dense bundle of curves.
        Taking the lower envelope — the minimum achievable loss at 1,500 logarithmically spaced FLOP
        budgets — maps each compute level \(C\) to the winning \((N, D)\) pair, fitting:
      </p>
      {eq_app1}
      <p>
        The exponents land dead-even at <b>0.50 and 0.50</b>: every 10&times; jump in compute buys
        \(\sqrt{{10}} \approx 3.16\times\) more parameters and \(3.16\times\) more tokens.
      </p>
    </div>
    <aside class="rc-margin">
      <div class="rc-note">
        <span class="rc-note-k">What this really means</span>
        <p>
          Picture laying 400 transparent training-loss curves on top of one another and tracing the
          bottom edge with a highlighter. Wherever a bigger model’s curve finally crosses below a
          smaller model’s curve, that crossing point tells you the compute budget where scaling up
          starts paying off.
        </p>
      </div>
      <div class="rc-note caveat">
        <span class="rc-note-k">The secret hero: matched cosine cooldowns</span>
        <p>
          Matching the cosine decay length to each run’s horizon is the real methodological unlock of
          &sect;3.1. If you inspect a single long run halfway through, its learning rate is still too
          high, making smaller or shorter runs look artificially worse than they actually are. (Today,
          WSD — warmup-stable-decay — lets labs branch cheap cooldowns off one trunk instead of
          restarting from scratch.)
        </p>
      </div>
    </aside>
  </div>
</div></section>

<section class="el-floor alt" id="approach-2"><div class="rc-wrap">
  <div class="rc-pair">
    <div class="rc-paper">
      <span class="rc-sec-tag t-amber">&sect;3.2 Approach 2</span>
      <h2>IsoFLOP profiles: finding the bottom of each valley</h2>
      <p>
        Rather than interpolating an envelope across uneven runs, Approach 2 holds training compute
        strictly constant across <b>9 fixed compute budgets</b> spanning <b>\(6 \times 10^{{18}}\)</b>
        to <b>\(3 \times 10^{{21}}\) FLOPs</b>. At each fixed budget \(C\), the team trains a sweep of
        model sizes \(N\) — giving smaller models proportionally more tokens \(D \approx C/(6N)\) so
        every point on the slice burns the same FLOPs.
      </p>
      <p>
        Plotting final validation loss versus \(\log N\) at each fixed \(C\) traces out a clean
        <b>parabolic valley</b> (Figure 3 in the paper). Fitting a parabola to each of the 9 valleys
        extracts its minimum \(N_{{\mathrm{{opt}}}}(C)\), and fitting a power law through those 9
        minima gives:
      </p>
      {eq_app2}
      <p>
        Virtually the exact same 50/50 split as Approach 1 — confirming equal scaling without relying
        on envelope smoothing.
      </p>
    </div>
    <aside class="rc-margin">
      <div class="rc-note">
        <span class="rc-note-k">What this really means</span>
        <p>
          This is the most intuitive plot in the entire paper. Fix your GPU bill, run a dozen model
          sizes that all cost the exact same dollars, and look for the bottom of the U-shaped bowl.
          Left wall = brain too small to absorb the library. Right wall = brain too big to finish
          reading.
        </p>
      </div>
      <div class="rc-note caveat">
        <span class="rc-note-k">What the authors didn’t shout from the rooftops</span>
        <p>
          Look at how <b>flat</b> the bottom of each IsoFLOP valley is in the interactive toy below.
          Being off by 1.5&times;–2&times; near the trough barely costs 0.005–0.01 nats — which is why
          modern labs can slide left (smaller model, extra tokens) almost for free. Climbing 4&times;
          up the right wall like Gopher, however, pays a steep penalty in both loss and serving cost.
        </p>
      </div>
    </aside>
  </div>

  <div class="rc-toy-wrap">
    <div class="toy-card" id="isoflop-toy">
      <span class="toy-k">Interactive &sect;3.2 Lab &middot; Live IsoFLOP Parabola</span>
      <p class="toy-sub">
        Slide compute budget \(C\) from \(8.8\times 10^{{17}}\) to \(5.8\times 10^{{23}}\) FLOPs (or click a preset, from our
        8 GB Dragon run up to Chinchilla’s \(5.8\times 10^{{23}}\) FLOPs) and drag your test model size
        \(N\) along the exact parametric valley.
      </p>
      <div class="rc-toy-eq">{eq_toy}</div>
      <div class="toy-body">
        <div class="tbtn-row" role="group" aria-label="Compute budget presets">
          <button type="button" class="tbtn" data-iso-preset="dragon" aria-pressed="false">Dragon 8.8&times;10<sup>17</sup></button>
          <button type="button" class="tbtn" data-iso-preset="e20" aria-pressed="false">10<sup>20</sup> FLOPs</button>
          <button type="button" class="tbtn" data-iso-preset="e21" aria-pressed="true">10<sup>21</sup> FLOPs</button>
          <button type="button" class="tbtn" data-iso-preset="chinchilla" aria-pressed="false">Chinchilla 5.8&times;10<sup>23</sup></button>
          <button type="button" class="tbtn tbtn-play" id="iso-snap-opt">Snap to Min</button>
          <button type="button" class="tbtn" id="iso-snap-20">Snap to 20:1</button>
        </div>

        <div class="slider-grid">
          <div class="sl-box">
            <div class="sl-head">
              <label for="iso-c-slider">Compute budget \(C\) (log scale)</label>
              <output id="iso-c-out" for="iso-c-slider">1.00&times;10&sup2;&sup1; FLOPs</output>
            </div>
            <input id="iso-c-slider" type="range" min="17.9444" max="23.7635" step="0.0001" value="21.0" />
          </div>
          <div class="sl-box">
            <div class="sl-head">
              <label for="iso-n-slider">Test model size \(N\) along valley</label>
              <output id="iso-n-out" for="iso-n-slider">4.50B params</output>
            </div>
            <input id="iso-n-slider" type="range" min="-1.2" max="1.2" step="0.005" value="0.39" />
          </div>
        </div>

        <div class="el-svg-box">
          <svg id="iso-svg" class="rc-svg-interactive" viewBox="0 0 640 275" width="640" height="275" role="img" aria-label="Interactive IsoFLOP parabola plotting predicted validation loss versus model size N at fixed compute C"></svg>
          <div class="rc-toy-legend">
            <span class="rc-leg-item"><i class="rc-dot" style="background:#7BAAF0"></i>IsoFLOP curve L(N, C/6N)</span>
            <span class="rc-leg-item"><i class="rc-dot" style="background:#53C99B"></i>Valley minimum (N_opt, D_opt)</span>
            <span class="rc-leg-item"><i class="rc-dot" style="background:#F39C4B"></i>Your test model (N, D)</span>
          </div>
        </div>

        <div class="el-stats">
          <div class="el-stat sky">
            <span>Your (<var>N</var>, <var>D</var>)</span>
            <b id="iso-stat-nd">—</b>
          </div>
          <div class="el-stat" id="iso-stat-ratio-card">
            <span>Tokens / param (<var>D/N</var>)</span>
            <b id="iso-stat-ratio">—</b>
          </div>
          <div class="el-stat">
            <span>Your loss &amp; &Delta;<var>L</var></span>
            <b id="iso-stat-loss">—</b>
          </div>
          <div class="el-stat ok">
            <span>Valley min (<var>N</var><sub>opt</sub>, <var>D</var><sub>opt</sub>)</span>
            <b id="iso-stat-opt">—</b>
          </div>
        </div>

        <p class="el-note-dark" id="iso-note" aria-live="polite"></p>
      </div>
    </div>
  </div>
</div></section>

<section class="el-floor" id="approach-3"><div class="rc-wrap">
  <div class="rc-pair">
    <div class="rc-paper">
      <span class="rc-sec-tag t-violet">&sect;3.3 Approach 3</span>
      <h2>Fitting one parametric surface to every run</h2>
      <p>
        Finally, Hoffmann et al. fit a single smooth parametric loss function directly to the final
        losses of all 400+ runs from Approaches 1 and 2:
      </p>
      {eq_app3}
      <p>
        To fit the five constants reliably across orders of magnitude, they optimize in log-space using
        <b>L-BFGS</b> minimizing the <b>Huber loss</b> (\(\delta = 10^{{-3}}\)) over a grid of starting
        initializations, reporting:
      </p>
      {eq_app3_params}
      <p>
        Minimizing \(L(N, D)\) subject to \(C \approx 6ND\) yields closed-form scaling exponents:
      </p>
      {eq_app3_exp}
      <p>
        Notice that Approach 3 leans slightly more data-hungry than Approaches 1 &amp; 2 (0.46/0.54
        instead of 0.50/0.50), predicting a slightly smaller model and even more tokens at Gopher’s
        compute budget.
      </p>
    </div>
    <aside class="rc-margin">
      <div class="rc-note">
        <span class="rc-note-k">What this really means</span>
        <p>
          The equation decomposes surprise into three additive pieces: \(E\) is the irreducible entropy
          of human language, \(A/N^\alpha\) is the penalty for a finite brain, and \(B/D^\beta\) is the
          penalty for a finite reading list. Shrink only one term and the other term dominates.
        </p>
        <div class="rc-links-inline">
          <a class="rc-chip-link" href="../pretraining/#f2">Decode L(N, D) piece by piece →</a>
        </div>
      </div>
      <div class="rc-note caveat">
        <span class="rc-note-k">Epoch AI’s 2024 replication check</span>
        <p>
          In 2024, <a href="#ref-2404.10102">Besiroglu et al. (Epoch AI)</a> reconstructed the data
          from Chinchilla’s plots and re-ran Approach 3. Their honest finding: the exact Approach 3
          constants carry much wider confidence intervals than the paper’s crisp decimals suggest, and
          plugging the <i>rounded</i> published constants into the formula shifts the Chinchilla-scale
          minimum down to ~32B (you can verify that in the IsoFLOP toy above!). Still, Epoch AI
          <b>confirmed the core ~20:1 headline</b> from Approaches 1 &amp; 2 — treat ~20 tok/param as a
          sturdy engineering rule of thumb, not five-decimal physics.
        </p>
      </div>
    </aside>
  </div>
</div></section>

<section class="el-floor alt" id="gopher-vs-chinchilla"><div class="rc-wrap">
  <div class="rc-pair">
    <div class="rc-paper">
      <span class="rc-sec-tag t-teal">&sect;4 Chinchilla vs. Gopher</span>
      <h2>The 70B showdown at ~5.76&times;10&sup2;&sup3; FLOPs</h2>
      <p>
        Extrapolating two orders of magnitude past their 16B sweep, DeepMind trained <b>Chinchilla</b>
        (<b>70B</b> parameters on <b>1.4T</b> tokens of MassiveText) at the same compute budget as
        <b>Gopher</b> (<b>280B</b> parameters on <b>300B</b> tokens) — roughly
        <b>5.76&times;10&sup2;&sup3; FLOPs</b> (Table 1 &amp; &sect;4).
      </p>
      <div class="rc-table-wrap">
        <table class="rc-table">
          <thead>
            <tr>
              <th>Model</th>
              <th class="num">Params N</th>
              <th class="num">Tokens D</th>
              <th class="num">D / N</th>
              <th class="num">MMLU (5-shot)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>GPT-3</td>
              <td class="num">175B</td>
              <td class="num">300B</td>
              <td class="num">1.71</td>
              <td class="num">43.9%</td>
            </tr>
            <tr>
              <td>MT-NLG</td>
              <td class="num">530B</td>
              <td class="num">270B</td>
              <td class="num">0.51</td>
              <td class="num">&mdash;</td>
            </tr>
            <tr>
              <td>Gopher</td>
              <td class="num">280B</td>
              <td class="num">300B</td>
              <td class="num">1.07</td>
              <td class="num">60.0%</td>
            </tr>
            <tr class="hi">
              <td>Chinchilla</td>
              <td class="num">70B</td>
              <td class="num">1,400B</td>
              <td class="num">20.0</td>
              <td class="num">67.5%</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Chinchilla beats Gopher uniformly across benchmarks — reaching <b>67.5% average accuracy on
        MMLU</b> (+7.5 percentage points over Gopher’s <b>60.0%</b>), winning on reading comprehension,
        BIG-bench, and closed-book QA — while using <b>~4&times; less memory and compute</b> for
        fine-tuning and inference.
      </p>
    </div>
    <aside class="rc-margin">
      <div class="rc-note">
        <span class="rc-note-k">What this really means</span>
        <p>
          Chinchilla wasn’t a trade-off — it was a free lunch. For the same upfront compute bill,
          DeepMind got a strictly smarter model that fit in a quarter as many GPUs at serving time.
        </p>
      </div>
      <div class="rc-note caveat">
        <span class="rc-note-k">What the authors didn’t shout from the rooftops</span>
        <p>
          Two subtle details tucked into &sect;4 and Appendix F: first, Gopher trained with
          <b>Adam</b>, whereas Chinchilla switched to <b>AdamW</b> (plus minor MassiveText mix and
          tokenizer updates) — small-scale ablations confirmed AdamW helped modestly, though the
          4&times;-smaller / 4.7&times;-more-data rebalance drove the bulk of the gain. Second, if you
          multiply \(6 \times 280\text{{B}} \times 300\text{{B}} = 5.04\times 10^{{23}}\) vs.
          \(6 \times 70\text{{B}} \times 1.4\text{{T}} = 5.88\times 10^{{23}}\), they differ slightly
          from Table 3’s matched \(5.76\times 10^{{23}}\) because \(6ND\) is a clean shortcut that
          drops attention \(O(L^2)\) and embedding FLOPs!
        </p>
      </div>
    </aside>
  </div>
</div></section>

<section class="el-floor" id="reading-roadmap"><div class="rc-wrap">
  <div class="rc-pair">
    <div class="rc-paper">
      <span class="rc-sec-tag">Skip on First Pass</span>
      <h2>Your 20-minute reading roadmap</h2>
      <p>
        The PDF is 36 pages long, and more than half of it is benchmark grids and appendices. Read it
        like a practitioner: grab the core scaling argument first and save the appendices as a
        reference shelf.
      </p>
      <div class="rc-roadmap">
        <div class="rc-road-card">
          <h3>Read closely (~15 min)</h3>
          <ul>
            <li><b>Abstract, Fig. 1 &amp; Table 1:</b> The whole thesis in two pages.</li>
            <li><b>&sect;3.1–&sect;3.3 &amp; Figs. 2–4:</b> All three fitting approaches side by side.</li>
            <li><b>Tables 2 &amp; 3:</b> Compare the exponents across Approaches 1, 2, and 3.</li>
            <li><b>&sect;4.1 &amp; MMLU summary:</b> How the 70B test actually landed.</li>
          </ul>
        </div>
        <div class="rc-road-card skip">
          <h3>Skip on pass one</h3>
          <ul>
            <li><b>&sect;4.2 per-task grids:</b> Dozens of BIG-bench, RACE, and ethics sub-tables.</li>
            <li><b>Appendix B–C:</b> Extra contour and curve-fit sensitivity plots.</li>
            <li><b>Appendix D:</b> Optimizer &amp; cosine-schedule ablations (read later when tuning).</li>
            <li><b>Appendix F:</b> Exact Transformer FLOP formulas (goldmine when writing a profiler).</li>
          </ul>
        </div>
      </div>
    </div>
    <aside class="rc-margin">
      <div class="rc-note bridge">
        <span class="rc-note-k">Try Chinchilla at 8 GB scale</span>
        <p>
          You don’t need \(5.8\times 10^{{23}}\) FLOPs to feel the 20:1 rule in your hands. Our
          single-file PyTorch capstone trains an <b>85.7M</b> parameter Dragon model on <b>1.71B</b>
          tokens (<b>20 tok/param</b>, \(8.8\times 10^{{17}}\) FLOPs) inside one 8 GB consumer GPU.
        </p>
        <div class="rc-links-inline">
          <a class="rc-chip-link" href="../how-to-pretrain-your-dragon/">How to Pretrain Your Dragon →</a>
          <a class="rc-chip-link" href="../../playground/">Open Playground →</a>
        </div>
      </div>
    </aside>
  </div>
</div></section>

<section class="el-floor alt" id="since-2022"><div class="rc-wrap">
  <div class="rc-pair">
    <div class="rc-paper">
      <span class="rc-sec-tag t-emerald">What Changed Since 2022</span>
      <h2>Why Llama 3 8B trained to ~1,875 tokens per parameter</h2>
      <p>
        Chinchilla solved <b>training-compute optimality</b> — the cheapest way to reach a target loss
        if you only pay for pretraining once. Since 2022, three shifts have reshaped how labs actually
        use the law:
      </p>
      <ul>
        <li>
          <b>Inference-aware overtraining (<a href="#ref-2401.00448">Sardana et al., 2023</a>):</b>
          When a model serves millions or billions of queries, lifetime inference FLOPs dwarf
          pretraining FLOPs. Training a smaller model far past 20:1 pays back fast — for example,
          <b><a href="#ref-2407.21783">Llama 3 8B</a></b> trained on <b>15T tokens</b> (~1,875
          tokens/parameter, nearly <b>100&times;</b> Chinchilla’s ratio) and kept improving all the way
          to the end.
        </li>
        <li>
          <b>Data-constrained scaling (<a href="#ref-2305.16264">Muennighoff et al., 2023</a>):</b>
          Chinchilla assumed every token was unique. When fresh high-quality web text runs thin,
          repeating clean deduplicated data works almost like fresh tokens up to a <b>~4-epoch knee</b>
          — after ~4 passes, extra epochs deliver rapidly decaying gains.
        </li>
        <li>
          <b>Data curation &amp; sparse MoE:</b> Aggressive filtering shifts \(A, B, E\) downward at
          zero extra FLOPs, while Mixture-of-Experts architectures decouple total stored parameters from
          active FLOPs per token.
        </li>
      </ul>
    </div>
    <aside class="rc-margin">
      <div class="rc-note">
        <span class="rc-note-k">What this really means</span>
        <p>
          None of these papers “broke” Chinchilla — they built directly on top of its \(L(N, D)\)
          scaffolding. If you’re running a one-off research ablation or an 8 GB weekend build, <b>~20
          tokens/parameter</b> is still your cleanest starting point. If thousands of users will run
          your weights every second, slide left down the IsoFLOP bowl and overtrain a compact model.
        </p>
      </div>
      <div class="rc-note bridge">
        <span class="rc-note-k">Keep exploring</span>
        <p>
          Want the full step-by-step story from zero-math intuition up to modern MoE and FP8 papers,
          or ready to experiment with your own compute budgets?
        </p>
        <div class="rc-links-inline">
          <a class="rc-chip-link" href="../pretraining/#f1">Pretraining Part 2 →</a>
          <a class="rc-chip-link" href="../pretraining/#f2">Pretraining Part 3 →</a>
          <a class="rc-chip-link" href="../how-to-pretrain-your-dragon/">8 GB Dragon Guide →</a>
          <a class="rc-chip-link" href="../../playground/">Playground →</a>
        </div>
      </div>
    </aside>
  </div>
</div></section>

<section class="band el-band" id="sources"><div class="rc-wrap">
  <div class="sec-head">
    <span class="kicker">Primary literature</span>
    <h2>Original papers &amp; citations</h2>
    <p>
      Every number, exponent, and caveat on this page traces back to public papers. Open the
      primary PDFs directly:
      <a href="https://arxiv.org/abs/2203.15556" target="_blank" rel="noopener">arXiv:2203.15556 (abstract) ↗</a>
      &middot;
      <a href="https://arxiv.org/pdf/2203.15556" target="_blank" rel="noopener">PDF ↗</a>.
    </p>
  </div>
  <ol class="references el-refs">
    {refs_html}
  </ol>
</div></section>
</article>'''

    return render_inline_tex(raw_html)


def build_page():
    title = "Read Chinchilla With Me"
    full_title = f"{title} · Open Pretraining"
    desc = (
        "An interactive side-by-side annotated walkthrough of Hoffmann et al. (2022), "
        "Training Compute-Optimal Large Language Models (arXiv:2203.15556), with a live "
        "IsoFLOP parabola explorer and plain-English margin notes."
    )
    url = "https://openpretrain.ai/guides/read-chinchilla/"
    og_img = "https://openpretrain.ai/assets/og-series.png"
    body = build_body()
    n_papers = len(PAPERS_LIST)
    repo = "https://github.com/open-pretraining/open-pretrain"

    html = f'''<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#F5F6F0" />
    <title>{e(full_title)}</title>
    <meta name="description" content="{e(desc)}" />
    <link rel="canonical" href="{url}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Open Pretraining" />
    <meta property="og:title" content="{e(full_title)}" />
    <meta property="og:description" content="{e(desc)}" />
    <meta property="og:url" content="{url}" />
    <meta property="og:image" content="{og_img}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Read Chinchilla With Me — Open Pretraining annotated paper companion." />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{e(full_title)}" />
    <meta name="twitter:description" content="{e(desc)}" />
    <meta name="twitter:image" content="{og_img}" />
    <meta name="twitter:image:alt" content="Read Chinchilla With Me — Open Pretraining annotated paper companion." />
    <link rel="icon" href="../../assets/mark.svg?v=20261223g" />
    <link rel="stylesheet" href="../../style.css?v=20261223g" />
    <link rel="stylesheet" href="../guide.css?v=20261223g" />
    <link rel="stylesheet" href="../katex/katex.min.css?v=20261223g" />
    <script defer src="../../progress.js?v=20261223g"></script>
    <style>{PAGE_CSS}</style>
  </head>
  <body>
    <a href="#main" class="skip">Skip to content</a>
    <header>
      <div class="wrap top">
        <a class="brand" href="../../" title="Open Pretraining Home"
          ><img src="../../assets/mark.svg?v=20261223g" alt="" width="36" height="36" />Open Pretraining</a
        >
        <div class="trail" role="navigation" aria-label="Main">
          <a href="../../">Home</a><a href="../../#papers">Papers</a><a href="../" aria-current="page">Guides</a
          ><a href="../../#calculators">Calculators</a><a href="../../about/">About</a
          ><a href="../../#contribute">Contribute</a>
        </div>
        <a class="github" aria-label="Open Pretraining on GitHub" href="https://github.com/open-pretraining"
          ><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
            <path
              d="M12 .5a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.74.08-.74 1.21.09 1.85 1.24 1.85 1.24 1.07 1.84 2.81 1.31 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18a4.62 4.62 0 0 1 1.24 3.22c0 4.61-2.81 5.62-5.48 5.92.43.38.82 1.11.82 2.24v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z"
            /></svg
          >GitHub</a
        >
      </div>
    </header>
    <main id="main">{body}</main>
    <footer>
      <div class="wrap bottom">
        <a href="../../" class="brand"
          ><img src="../../assets/mark.svg?v=20261223g" alt="" width="30" height="30" />Open Pretraining</a
        >
        <a href="../../#papers">Papers ({n_papers})</a><a href="../">Guides</a
        ><a href="../../#calculators">Calculators</a><a href="../../about/">About</a
        ><a href="../../sitemap/">Site map</a><a href="../#corrections">Revisions</a
        ><a href="../../#contribute">Contribute</a><a href="{repo}/issues/new">Report a correction ↗</a
        ><a href="https://tryardent.com">By Ardent ↗</a>
      </div>
    </footer>
    <script>{ISOFLOP_SCRIPT}</script>
  </body>
</html>
'''

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(html, encoding="utf-8")
    print(f"Wrote {OUT_PATH} ({len(html):,} bytes, {len(_KATEX_CACHE)} KaTeX expressions rendered)")


if __name__ == "__main__":
    build_page()
