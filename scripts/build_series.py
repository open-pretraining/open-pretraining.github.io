"""Build the static interactive field guides from editorial copy and papers.json."""

from html import escape as e
import json
from pathlib import Path
import re
import subprocess
from chapters import chapters
from timeline_data import UPDATED as TIMELINE_DATE

root = Path(__file__).resolve().parents[1]
dest = root / "guides"
legacy_dest = root / "by-the-numbers"
papers = {
    row["arxiv_id"]: row for row in json.loads((root / "papers.json").read_text())
}
repo = "https://github.com/open-pretraining/open-pretrain"
site = "https://github.com/open-pretraining/open-pretraining.github.io"
commons_note = (
    "Every formula, benchmark, and ablation in this guide traces back to researchers who "
    "published their methods, derivations, and empirical results in public—with many also "
    "releasing code, weights, datasets, and failure analyses. Research credit belongs to "
    "the original authors linked below."
)
disclosure = (
    'Maintained by <a href="https://tryardent.com">Ardent</a>. '
    "We used Antigravity, Codex, and Kimi with OpenCode to help build and verify "
    "these guides. AI-assisted checks can miss errors."
)

# Map dark neon hex colors from guide modules to high-contrast daylight editorial tokens
LIGHT_COLOR_MAP = {
    "#38bdf8": "var(--c1)",  # deep steel-navy
    "#42dfa9": "var(--c3)",  # emerald
    "#f5a65b": "var(--c2)",  # burnt ochre
    "#b4a0ff": "var(--c4)",  # violet
    "#f26d7d": "var(--c6)",  # crimson
    "#2dd4bf": "var(--c5)",  # teal
    "#2d3c52": "#9aa3b2",
    "#2a3b55": "#9aa3b2",
    "#263854": "#9aa3b2",
}


def map_light_color(col):
    return LIGHT_COLOR_MAP.get(col.lower(), col)


def fmt_date(iso):
    y, m, d = iso.split("-")
    months = [
        "",
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
    ]
    return f'<time datetime="{iso}">{months[int(m)]} {int(d)}, {y}</time>'


asides = {
    "pretraining": "We doubled the parameter count and halved the training data. The spreadsheet remains optimistic.",
    "optimizers": "Adam has two moments. We’ve given it a third to consider the implications of being on Anthropic’s list.",
    "tokenizers": "We split “pretraining” into smaller pieces. Each has requested a separate policy review.",
    "attention-and-kernels": "The model fit comfortably in 8 GB. Then we asked it to learn.",
    "post-training-and-personal-llms": "Anthropic left most reinforcement learning off the list. We’re trying to work out which behavior that rewards.",
    "personalization": "Your model learned your writing style. It now opens every note with “Quick question” and four paragraphs.",
    "how-to-pretrain-your-dragon": "After 141 epochs on eight papers, Hatchling knew them nearly by heart. We briefly considered tenure.",
}
policy_asides = {"optimizers", "tokenizers", "post-training-and-personal-llms"}


def render_margin_note(slug):
    text = e(asides.get(slug, ""))
    if not text:
        return ""
    if slug in policy_asides:
        return f'<p class="margin-note">{text} <a href="../../about/#policy">Read the open-research context ↗</a></p>'
    if slug == "how-to-pretrain-your-dragon":
        return f'<p class="margin-note">{text} <a href="#sources">Check the primary sources ↓</a></p>'
    return f'<p class="margin-note">{text} <a href="../how-to-pretrain-your-dragon/">See how it lands in 8 GB →</a></p>'


def render_index_fact(fact):
    if len(fact) == 3:
        val, lbl, ev = fact
        badge = f' <span class="ev-badge ev-{e(ev)}">{e(ev)}</span>' if ev else ""
        return f"<div><dd>{e(val)}{badge}</dd><dt>{e(lbl)}</dt></div>"
    val, lbl = fact
    return f"<div><dd>{e(val)}</dd><dt>{e(lbl)}</dt></div>"


def shell(title, desc, body, slug="", script_name="lab.js", use_katex=False):
    prefix = "../../" if slug else "../"
    relative = "../" if slug else "./"
    url = f"https://openpretrain.ai/guides/{slug + '/' if slug else ''}"
    og_type = "article" if slug else "website"
    og_img = (
        "https://openpretrain.ai/assets/og-dragon.png"
        if slug == "how-to-pretrain-your-dragon"
        else "https://openpretrain.ai/assets/og-series.png"
    )
    og_alt = (
        f"How to Pretrain Your Dragon (an LLM) — {len(papers)} metadata-checked papers, one 8.0 GB consumer GPU, and a terminal receipt showing an editorial review flagged as [frontier_llm]."
        if slug == "how-to-pretrain-your-dragon"
        else f"{title} — Open Pretraining interactive field guides."
    )
    full_title = f"{title} · Open Pretraining"
    v = "?v=20261224c"
    katex_tag = (
        f'<link rel="stylesheet" href="{relative}katex/katex.min.css{v}">'
        if use_katex
        else ""
    )
    progress_tag = f'\n<script defer src="{prefix}progress.js{v}"></script>'
    script_tag = (
        f'\n<script defer src="{relative}{script_name}{v}"></script>'
        if script_name
        else ""
    )
    return f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#F5F6F0">
<title>{e(full_title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="Open Pretraining">
<meta property="og:title" content="{e(full_title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{og_img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(og_alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(full_title)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{og_img}">
<meta name="twitter:image:alt" content="{e(og_alt)}">
<link rel="icon" href="{prefix}assets/mark.svg{v}">
<link rel="stylesheet" href="{prefix}style.css{v}"><link rel="stylesheet" href="{relative}guide.css{v}">{katex_tag}{progress_tag}{script_tag}</head>
<body><a href="#main" class="skip">Skip to content</a>
<header><div class="wrap top"><a class="brand" href="{prefix}" title="Open Pretraining Home"><img src="{prefix}assets/mark.svg{v}" alt="" width="36" height="36">Open Pretraining</a>
<div class="trail" role="navigation" aria-label="Main"><a href="{prefix}">Home</a><a href="{prefix}#papers">Papers</a><a href="{relative}" aria-current="page">Guides</a><a href="{prefix}timeline/">Timeline</a><a href="{prefix}#calculators">Calculators</a><a href="{prefix}about/">About</a><a href="{prefix}#contribute">Contribute</a></div>
<a class="github" aria-label="Open Pretraining on GitHub" href="https://github.com/open-pretraining"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.74.08-.74 1.21.09 1.85 1.24 1.85 1.24 1.07 1.84 2.81 1.31 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18a4.62 4.62 0 0 1 1.24 3.22c0 4.61-2.81 5.62-5.48 5.92.43.38.82 1.11.82 2.24v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z"/></svg>GitHub</a></div></header>
<main id="main">{body}</main>
<footer><div class="wrap bottom"><a href="{prefix}" class="brand"><img src="{prefix}assets/mark.svg{v}" alt="" width="30" height="30">Open Pretraining</a>
<a href="{prefix}#papers">Papers ({len(papers)})</a><a href="{relative}">Guides</a><a href="{prefix}timeline/">Timeline</a><a href="{prefix}#calculators">Calculators</a><a href="{prefix}about/">About</a><a href="{prefix}sitemap/">Site map</a><a href="{relative}#corrections">Revisions</a><a href="{prefix}#contribute">Contribute</a><a href="{repo}/issues/new">Report a correction ↗</a><a href="https://tryardent.com">By Ardent ↗</a></div></footer>
</body></html>
'''


def write_redirect(path, target_rel, canonical_url, title):
    path.parent.mkdir(parents=True, exist_ok=True)
    html = f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} · Open Pretraining</title>
<link rel="canonical" href="{canonical_url}">
<meta http-equiv="refresh" content="0; url={target_rel}">
<script>location.replace("{target_rel}" + location.hash);</script>
</head><body>
<p>Moved to <a href="{target_rel}">{e(title)}</a>.</p>
</body></html>
'''
    path.write_text(html, encoding="utf-8")


def plain_byline(aid):
    names = papers[aid]["authors"]
    return ", ".join(names) if len(names) <= 3 else names[0] + " et al."


def byline(aid):
    return e(plain_byline(aid))


def first_sentence(text, max_len=280):
    clean = " ".join((text or "").split())
    if not clean:
        return ""
    m = re.search(
        r"(?<!e\.g)(?<!i\.e)(?<!et al)(?<!vs)(?<!Fig)(?<!Eq)(?<=[.!?])\s+(?=[A-Z0-9(\[])",
        clean,
    )
    sent = clean[: m.start()].strip() if m else clean
    if len(sent) > max_len:
        sent = sent[: max_len - 1].rsplit(" ", 1)[0].rstrip(",;:") + "…"
    return sent


def estimate_reading_minutes(*chunks):
    combined = "\n".join(c for c in chunks if c)
    cleaned = re.sub(r"<details\b[^>]*>.*?</details>", " ", combined, flags=re.DOTALL | re.IGNORECASE)
    cleaned = re.sub(r"<script\b[^>]*>.*?</script>", " ", cleaned, flags=re.DOTALL | re.IGNORECASE)
    cleaned = re.sub(r"<svg\b[^>]*>.*?</svg>", " ", cleaned, flags=re.DOTALL | re.IGNORECASE)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    words = len(re.findall(r"\b\w+\b", cleaned))
    return max(5, round(words / 220))


def safe_json_script(script_id, data):
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f'<script type="application/json" id="{script_id}">{payload}</script>'


def render_tok_sandbox():
    return '''<section class="band sandbox-band" id="tok-sandbox" data-tok-sandbox>
  <div class="guide-wrap">
    <div class="sandbox-shell">
      <div class="sandbox-head">
        <div>
          <span class="kicker">Interactive Sandbox</span>
          <h2>Type your own text — watch it split into tokens &amp; UTF-8 bytes</h2>
          <p>Test English prose, Python code, emojis, or non-Latin scripts. Compare how an English-centric 50k BPE splits text versus a 262k multilingual vocabulary—and see the exact byte and shard-width bill.</p>
        </div>
        <div class="pre sandbox-mode">
          <button type="button" data-tok-mode="en50k" aria-pressed="true">50k English BPE</button>
          <button type="button" data-tok-mode="multi262k" aria-pressed="false">262k Multilingual</button>
        </div>
      </div>
      <div class="sandbox-samples">
        <span class="sb-lbl">Try:</span>
        <button type="button" data-tok-sample="We pretrain Dragon (85.7M) with RMSNorm, RoPE, SwiGLU, and Hybrid Muon inside 8 GB VRAM.">ML prose</button>
        <button type="button" data-tok-sample="def newton_schulz5(G): return a * G + (b * AA + c * (AA @ AA)) @ G">Python code</button>
        <button type="button" data-tok-sample="Token #65537 🐉 doubles uint16 shards from 2 GB → 4 GB!">Emoji + cliff</button>
        <button type="button" data-tok-sample="日本語のトークナイザはUTF-8の3バイト文字を分割します · हिन्दी भाषा">日本語 / हिन्दी</button>
      </div>
      <label class="sr-only" for="tok-input">Text to tokenize</label>
      <textarea id="tok-input" class="sandbox-input" rows="2" spellcheck="false">We pretrain Dragon (85.7M) with RMSNorm, RoPE, SwiGLU, and Hybrid Muon inside 8 GB VRAM.</textarea>
      <div class="tok-chips" data-tok-chips aria-live="polite"></div>
      <dl class="kv tok-stats" data-tok-stats></dl>
      <p class="sandbox-note">Illustrative client-side BPE-style subword + exact UTF-8 byte analyzer (runs 100% locally in your browser). Hover any piece to inspect its UTF-8 byte length.</p>
    </div>
  </div>
</section>'''


def load_dragon_runs():
    runs = {}
    for name in ("timemachine", "baseline", "lr_explosion", "memorization"):
        path = root / "data" / "dragon" / f"hatchling_{name}.json"
        if path.exists():
            runs[name] = json.loads(path.read_text(encoding="utf-8"))
    return runs


def render_hatchling_runs():
    return '''<section class="band alt sandbox-band" id="hatchling-runs" data-hatchling-runs>
  <div class="guide-wrap">
    <div class="sandbox-shell">
      <div class="sandbox-head">
        <div>
          <span class="kicker">Measured Local Runs · scripts/dragon_train.py (Apple Silicon MPS)</span>
          <h2>Watch Hatchling learn, explode, and memorize — step by step</h2>
          <p>Every curve and text sample below comes directly from our committed JSON manifests in <code>data/dragon/</code>. Scrub the 500-step Time Machine or compare against deliberate failure runs — or <a href="https://colab.research.google.com/github/open-pretraining/open-pretrain/blob/main/notebooks/train_dragon_colab.ipynb" target="_blank" rel="noopener">train Hatchling free in Google Colab ↗</a> &middot; <a href="../../playground/">train a live Transformer in your browser →</a>.</p>
        </div>
        <div class="pre run-tabs">
          <button type="button" data-run-id="timemachine" aria-pressed="true">500-Step Time Machine</button>
          <button type="button" data-run-id="baseline" aria-pressed="false">200-Step Baseline</button>
          <button type="button" data-run-id="lr_explosion" aria-pressed="false">LR Explosion (0.8)</button>
          <button type="button" data-run-id="memorization" aria-pressed="false">8-Doc Memorization</button>
        </div>
      </div>
      <div class="run-grid">
        <div class="run-chart-col">
          <svg class="run-svg" role="img" aria-label="Measured Hatchling training loss and held-out validation bits-per-byte curve"></svg>
          <div class="run-scrub-row">
            <button type="button" class="run-play" data-run-play>▶ Play run</button>
            <label for="run-step-slider" class="sr-only">Checkpoint step</label>
            <input id="run-step-slider" type="range" min="0" max="4" step="1" value="4" data-run-slider>
            <output for="run-step-slider" class="run-step-out" data-run-step-out>Step 200</output>
          </div>
          <dl class="kv run-kv" data-run-kv></dl>
        </div>
        <div class="run-term-col">
          <div class="run-term-bar">
            <span class="run-term-title" data-run-term-title>Sample generation @ Step 200</span>
            <span class="ev-badge ev-measured">measured</span>
          </div>
          <pre class="run-sample" data-run-sample></pre>
          <p class="run-diag" data-run-diag></p>
          <p class="run-manifest-link" data-run-manifest-link></p>
        </div>
      </div>
    </div>
  </div>
</section>'''


def citation(aid):
    p = papers[aid]
    names = ", ".join(p["authors"])
    rest = (
        f"<details><summary>All {len(p['authors'])} authors</summary><p>{e(names)}</p></details>"
        if len(p["authors"]) > 3
        else ""
    )
    return (
        f'<li id="ref-{aid}"><b>{byline(aid)}</b> · {p["published"][:4]}<br>'
        f'<a href="https://arxiv.org/abs/{aid}">{e(p["title"])} ↗</a> '
        f"<small>arXiv {aid}</small>{rest}</li>"
    )


def render_opening(slug, opening):
    btns = "".join(
        f'<button type="button" data-open-idx="{idx}" aria-pressed="{"true" if idx == 0 else "false"}">{e(label)}</button>'
        for idx, label in enumerate(opening["choices"])
    )
    stats_html = "".join(
        f'<div class="hstat {cls}"><b>{e(val)}</b><span>{desc}</span></div>'
        for val, desc, cls in opening["stats"]
    )
    return f'''<div class="first-lab" id="opening-{slug}" data-opening="{slug}">
  <strong class="opening-label">{e(opening["label"])}</strong>
  <div class="choices">{btns}</div>
  <div class="pair" role="status">
    <div>{e(opening["m1"])}<b class="op-v1"></b></div>
    <div>{e(opening["m2"])}<b class="op-v2"></b></div>
  </div>
  <p class="crowd-story op-story"></p>
  <div class="explain">{e(opening["explain"])}</div>
  <details class="opening-facts"><summary>More numbers from this guide</summary>
    <div class="headline-stats">{stats_html}</div>
  </details>
</div>'''


def render_hero(slug, hero):
    leg = "".join(
        f'<span><i style="background:{col}"></i>{e(lbl)}</span>'
        for col, lbl in hero["legend"]
    )
    groups_html = ""
    for g_key, g_label, opts in hero["groups"]:
        btns = "".join(
            f'<button type="button" data-hg="{g_key}" data-hv="{e(val)}" aria-pressed="{"true" if idx == 0 else "false"}">{e(lbl)}</button>'
            for idx, (val, lbl) in enumerate(opts)
        )
        groups_html += f'<p class="hero-lbl">{e(g_label)}</p><div class="pre">{btns}</div>'
    slider_block = ""
    if hero.get("slider"):
        s_lbl, lo, hi, step, start, unit = hero["slider"]
        sid = f"hero-{slug}-slider"
        slider_block = (
            f'\n    <div class="ctl" style="margin-top:10px">'
            f'<label for="{sid}">{e(s_lbl)}</label>'
            f'<input id="{sid}" type="range" min="{lo}" max="{hi}" step="{step}" value="{start}" data-unit="{e(unit)}">'
            f'<output for="{sid}" class="hero-slider-out"></output></div>'
        )
    chips_html = '\n    <div class="hero-chips"></div>' if hero.get("chips") else ""
    extra_hero_html = ""
    if slug == "optimizers":
        extra_hero_html = (
            '\n    <div class="hero-play-row">'
            '\n      <button type="button" class="hero-play" data-hero-play="optimizers">▶ Animate steps</button>'
            '\n      <button type="button" class="hero-step" data-hero-step="optimizers">Step +1</button>'
            '\n      <span class="hero-step-badge" data-hero-step-out>Step 35 / 35</span>'
            "\n    </div>"
        )
    elif slug == "personalization":
        extra_hero_html = '\n    <div class="taste-cards" data-taste-cards></div>'
    return f'''<section class="hero-band" id="hero-{slug}" data-hero="{slug}"><div class="guide-wrap">
  <div class="hero-box">
    <svg class="hero-svg" role="img" aria-label="{e(hero["aria"])}"></svg>
    <div class="hero-leg">{leg}</div>{chips_html}
  </div>
  <div class="hero-copy">
    <h2>{e(hero["title"])}</h2>
    <p>{e(hero["intro"])}</p>
    <div class="hero-big" aria-live="polite"></div>
    <div class="hero-lab-caption"></div>{extra_hero_html}
    {groups_html}{slider_block}
    <p class="hero-sub"></p>
    <p class="hero-assump"><b>Model assumptions:</b> {hero["assumptions"]}</p>
  </div>
</div></section>'''


def render_part_debate(d):
    if not d:
        return ""
    title = e(d.get("title", "Where researchers disagree"))
    summary = d.get("summary", "")
    positions = d.get("positions", [])
    items = []
    aids = list(d.get("aids") or d.get("citations") or [])
    for item in positions:
        lbl, body = item[0], item[1]
        items.append(f"<li><b>{e(lbl)}:</b> {body}</li>")
        if len(item) > 2 and isinstance(item[2], list):
            aids.extend(item[2])
    list_html = f"<ul>{''.join(items)}</ul>" if items else ""
    sum_html = f"<p>{summary}</p>" if summary else ""
    aids = list(dict.fromkeys(aids))
    cite_html = ""
    if aids:
        links = " &middot; ".join(
            f'<a href="#ref-{aid}">{aid}</a>' for aid in aids if aid in papers
        )
        if links:
            cite_html = f'<p class="db-cites">Primary papers: {links}</p>'
    return f'\n    <div class="debate-box"><p class="db-k">Active debate</p><h3>{title}</h3>{sum_html}{list_html}{cite_html}</div>'


def render_guide_debate_card(d):
    title = e(d["title"])
    q_html = f'<p class="db-q">{d["question"]}</p>' if d.get("question") else ""
    rows = []
    aids = list(d.get("aids") or d.get("citations") or [])
    if d.get("sides"):
        for item in d["sides"]:
            lbl, body = item[0], item[1]
            rows.append(f"<p><b>{e(lbl)}:</b> {body}</p>")
            if len(item) > 2 and isinstance(item[2], list):
                aids.extend(item[2])
    else:
        for pair in (("side_a", "side_b"), ("claim_a", "claim_b"), ("position_a", "position_b"), ("camp_a", "camp_b")):
            if pair[0] in d and pair[1] in d:
                a, b = d[pair[0]], d[pair[1]]
                if isinstance(a, tuple):
                    rows.append(f"<p><b>{e(a[0])}:</b> {a[1]}</p>")
                    rows.append(f"<p><b>{e(b[0])}:</b> {b[1]}</p>")
                else:
                    rows.append(f"<p><b>Case A:</b> {a}</p>")
                    rows.append(f"<p><b>Case B:</b> {b}</p>")
                break
    tail = d.get("verdict") or d.get("synthesis") or d.get("numbers")
    tail_html = f'<p class="db-verdict"><b>Where the numbers land:</b> {tail}</p>' if tail else ""
    aids = list(dict.fromkeys(aids))
    cite_html = ""
    if aids:
        links = " &middot; ".join(
            f'<a href="#ref-{aid}">{aid}</a>' for aid in aids if aid in papers
        )
        if links:
            cite_html = f'<p class="db-cites">Primary papers: {links}</p>'
    return f'<div class="debate-box"><h3>{title}</h3>{q_html}{"".join(rows)}{tail_html}{cite_html}</div>'


def render_part(idx, part, alt):
    key = part["key"]
    band_cls = "band alt" if alt else "band"
    body_html = "\n".join(part["prose"])

    predict_block = ""
    if part.get("predict"):
        pred = part["predict"]
        if isinstance(pred, dict):
            p_prompt = pred.get("prompt") or pred.get("question", "")
            p_opts = pred.get("options") or pred.get("choices") or []
            p_ans = int(pred.get("answer", pred.get("correct", 0)))
            p_rev = pred.get("reveal") or pred.get("why", "")
        else:
            p_prompt, p_opts, p_ans, p_rev = pred
            p_ans = int(p_ans)
        p_btns = "".join(
            f'<button type="button" data-p-idx="{o_idx}" aria-pressed="false">{e(opt)}</button>'
            for o_idx, opt in enumerate(p_opts)
        )
        predict_block = (
            f'\n    <div class="predict-box" data-predict="{e(key)}" data-answer="{p_ans}" data-reveal="{e(p_rev)}">'
            f'<p class="predict-k">Predict before you check</p>'
            f'<p class="predict-q">{e(p_prompt)}</p>'
            f'<div class="predict-opts">{p_btns}</div>'
            f'<p class="predict-reveal" role="status"></p>'
            f"</div>"
        )

    aside_block = ""
    if part.get("aside"):
        a_title, a_paras = part["aside"]
        aside_block = (
            f'\n    <details class="aside"><summary>{e(a_title)}</summary>'
            + "".join(f"<p>{p}</p>" for p in a_paras)
            + "</details>"
        )

    context_block = ""
    if part.get("context"):
        ctx_items = part["context"]
        if isinstance(ctx_items, str):
            ctx_html = ctx_items if ctx_items.lstrip().startswith("<") else f"<p>{ctx_items}</p>"
        else:
            ctx_html = "".join(
                p if p.lstrip().startswith("<") else f"<p>{p}</p>"
                for p in ctx_items
            )
        context_block = (
            f'\n    <details class="evidence-drawer">'
            f"<summary>Evidence &amp; research context</summary>"
            f"{ctx_html}"
            f"</details>"
        )

    sidebar_block = ""
    if part.get("sidebar"):
        sb_k, rows = part["sidebar"]
        dl_rows = "".join(
            f'<div class="sb-row"><dt>{e(dt)}</dt><dd>{dd}</dd></div>'
            for dt, dd in rows
        )
        sidebar_block = f'\n    <details class="sidebar-drawer"><summary>Quick reference: {e(sb_k)}</summary><dl>{dl_rows}</dl></details>'

    part_debate_block = render_part_debate(part.get("debate"))

    leg_html = "".join(
        f'<span><i style="background:{map_light_color(col)}"></i>{e(lbl)}</span>'
        for col, lbl in part["legend"]
    )
    controls_html = ""
    for j, (label, lo, hi, step, start, unit, trial) in enumerate(part["fields"]):
        cid = f"{key}-{j}"
        controls_html += (
            f'<div class="ctl"><label for="{cid}">{e(label)}</label>'
            f'<input id="{cid}" type="range" min="{lo}" max="{hi}" step="{step}" value="{start}" '
            f'data-unit="{e(unit)}" data-try="{trial}">'
            f'<output for="{cid}" aria-live="polite"></output></div>'
        )
    presets_html = ""
    if part.get("presets"):
        for p_idx, (p_lbl, p_vals) in enumerate(part["presets"]):
            cls = ' class="try"' if p_idx == 0 else ""
            vals_str = ",".join(str(v) for v in p_vals)
            presets_html += f'<button type="button"{cls} data-preset="{vals_str}">{e(p_lbl)}</button>'
    else:
        presets_html = f'<button type="button" class="try">{e(part["action"])}</button>'
    presets_html += '<button type="button" class="reset">Reset</button>'

    toggles_block = ""
    if part.get("toggles"):
        t_btns = "".join(
            f'<button type="button" data-toggle="{e(tkey)}" data-default="{"true" if tdef else "false"}" aria-pressed="{"true" if tdef else "false"}">{e(tlbl)}</button>'
            for tkey, tlbl, tdef in part["toggles"]
        )
        toggles_block = f'\n    <div class="pre">{t_btns}</div>'

    fig_cls = "fig " + part.get("fig_size", "t")
    aid = part["primary_aid"]
    tldr_block = (
        f'\n    <p class="part-tldr"><span class="tldr-k">TL;DR</span> {part["tldr"]}</p>'
        if part.get("tldr")
        else ""
    )
    if part.get("formula_tex"):
        eq_html = _render_katex_batch([(part["formula_tex"], True)])[0]
        eq_block = f'<div class="eq eq-latex" tabindex="0" role="group" aria-label="Equation">{eq_html}</div>'
    else:
        eq_block = f'<div class="eq" tabindex="0" role="group" aria-label="Equation">{part["formula"]}</div>'
    return f'''<section class="{band_cls}" id="sec-{key}"><div class="guide-wrap">
  <div class="part-head">
    <p class="part-kicker">Part {idx} &middot; {e(part["kicker"])}</p>
    <h2>{e(part["title"])}</h2>{tldr_block}
    <div class="experiment-links"><a class="experiment-link" href="#{key}">{e(part["jump_label"])}</a></div>
  </div>
  <div class="two">
    <div class="prose-col">
      <div class="prose-body">{body_html}</div>
      <button type="button" class="skim-expand" data-skim-expand>Read full explanation ↓</button>{predict_block}
      {eq_block}{aside_block}{context_block}{sidebar_block}{part_debate_block}
    </div>
    <div class="tool lab" id="{key}">
      <h3 class="ttl">{e(part["tool_title"])}</h3>
      <div class="res"><strong class="readout" aria-live="polite"></strong><span class="tag"></span></div>
      <p class="sub insight"></p>
      <div class="{fig_cls}"><svg class="lab-svg" role="img" aria-label="{e(part["aria"])}"></svg></div>
      <div class="leg">{leg_html}</div>
      {controls_html}{toggles_block}
      <div class="pre">{presets_html}</div>
      <div class="lab-export"><button type="button" class="copy-link">Copy link</button><button type="button" class="export-json">Download JSON</button></div>
      <dl class="kv"></dl>
      <p class="note"><b>Assumptions &amp; check:</b> {part["limits"]} <a href="#ref-{aid}">{byline(aid)} ↓</a></p>
      <a class="experiment-back" href="#sec-{key}">Read the explanation</a>
    </div>
  </div>
</div></section>'''


def render_question(q):
    prompt, answers, correct, why = q
    choices = "".join(
        f'<button type="button" class="btn" aria-pressed="false">{e(option)}</button>'
        for option in answers
    )
    return (
        f'<div class="pq-card question" data-answer="{correct}" data-why="{e(why)}">'
        f"<h3>{e(prompt)}</h3>"
        f'<div class="pq-opts">{choices}</div>'
        f'<p class="answer" role="status"></p></div>'
    )


def render_chapter(i, g):
    slug = g["slug"]
    title = g["title"]
    h1_html = g.get(
        "h1_html",
        'How to Pretrain Your <span>Dragon (an LLM)</span>'
        if "Dragon" in g["title"]
        else f'<span>{e(g["title"])}</span>',
    )
    refs = list(dict.fromkeys([p["primary_aid"] for p in g["parts"]] + g["sources"]))
    missing = [aid for aid in refs if aid not in papers]
    assert not missing, f"Missing arXiv IDs in {slug}: {missing}"

    total_ch = len(chapters)
    following = chapters[i % total_ch]
    original = "index" if i == 1 else slug
    has_debates = bool(g.get("debates"))

    toc_links = (
        f'<a href="#hero-{slug}" class="on">{e(g["hero"]["toc"])}</a>'
        + "".join(
            f'<a href="#sec-{p["key"]}">{j}. {e(p["toc"])}</a>'
            for j, p in enumerate(g["parts"], 1)
        )
        + '<a href="#bottom-line">Bottom line</a>'
        + ('<a href="#debates">Debates</a>' if has_debates else "")
        + '<a href="#estimates">Practice</a>'
        + '<a href="#timeline">Timeline</a>'
        + '<a href="#open">Open questions</a>'
        + '<a href="#sources">Sources</a>'
        + '<a href="#revisions">Revisions</a>'
    )

    dragon_runs = load_dragon_runs() if slug == "how-to-pretrain-your-dragon" else {}
    dragon_runs_script = (
        "\n" + safe_json_script("dragon-runs-data", dragon_runs) if dragon_runs else ""
    )
    dragon_specimen_plate = ""
    if slug == "how-to-pretrain-your-dragon":
        dragon_specimen_plate = '''<section class="dragon-plate-band" id="specimen-plate" aria-label="Interactive Dragon-8GB Field Specimen"><div class="guide-wrap">
  <div class="dragon-plate" data-dragon-plate data-mood="healthy">
    <div class="dp-art" data-dp-poke title="Click to poke Dragon-8GB">
      <img src="../../assets/dragon-hatchling-specimen.webp?v=20261223c" width="934" height="720" alt="Editorial illustration of cheeky green Hatchling perched on research papers and a single GPU card, breathing warm amber pixel-token fire" decoding="async" />
      <div class="dp-sparks" aria-hidden="true"></div>
      <span class="dp-stamp" data-dp-stamp>Nominal · 2.09 GB</span>
    </div>
    <div class="dp-body">
      <p class="dp-kicker">Field Specimen Plate 01 &middot; Care &amp; Feeding</p>
      <h2>How to keep an 8 GB dragon alive</h2>
      <p class="dp-lead">Tap a feeding mistake below to see how <code>scripts/dragon_train.py</code> actually reacts—every number is measured or modeled from the committed runs in this guide.</p>
      <div class="dp-btns" role="group" aria-label="Dragon care scenarios">
        <button type="button" class="dp-btn" data-dp-mood="healthy" aria-pressed="true">2.09 GB &middot; Healthy (Muon)</button>
        <button type="button" class="dp-btn" data-dp-mood="oom" aria-pressed="false">9.00 GB &middot; Feed 50K Vocab (OOM)</button>
        <button type="button" class="dp-btn" data-dp-mood="explode" aria-pressed="false">LR 40&times; &middot; Over-caffeinate</button>
        <button type="button" class="dp-btn" data-dp-mood="tenure" aria-pressed="false">141 Epochs &middot; Only 8 Papers</button>
      </div>
      <div class="dp-telemetry" aria-live="polite">
        <div class="dp-stats">
          <span><b>VRAM</b> <em data-dp-vram>2.09 GB / 8.00 GB</em></span>
          <span><b>Val BPB</b> <em data-dp-bpb>3.534 &rarr; 1.923</em></span>
          <span><b>Temperament</b> <em data-dp-temp>Calm &middot; Breathing &nabla;</em></span>
        </div>
        <p class="dp-note" data-dp-note>Well-fed on a 16K uint16 vocab, Hybrid Muon, and chunked CE. Do not read Anthropic&rsquo;s safeguard list aloud during warmup.</p>
      </div>
    </div>
  </div>
</div></section>'''

    parts_chunks = []
    for j, p in enumerate(g["parts"], 1):
        parts_chunks.append(render_part(j, p, alt=(j % 2 == 0)))
        if slug == "tokenizers" and p["key"] == "pieces":
            parts_chunks.append(render_tok_sandbox())
        elif slug == "how-to-pretrain-your-dragon" and p["key"] == "dragon_eval" and dragon_runs:
            parts_chunks.append(render_hatchling_runs())
    parts_html = "".join(parts_chunks)

    debates_section = ""
    if has_debates:
        dcards = "".join(render_guide_debate_card(d) for d in g["debates"])
        debates_section = f'''<section class="band alt" id="debates"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">Join the debate</span><h2>Where researchers disagree</h2>
  <p>Open science moves forward by arguing with primary numbers, not slogans. <a href="../../about/#debate">Read both sides of the open-research debate →</a></p></div>
  <div class="open-grid">{dcards}</div>
</div></section>'''

    tl_html = "".join(
        f"<li><b>{e(yr)}</b><div><strong>{e(head)}</strong><p>{body}</p></div></li>"
        for yr, head, body in g["timeline"]
    )
    open_html = "".join(
        f'<div class="open-card"><h3>{e(head)}</h3><p>{body}</p></div>'
        for head, body in g["open_questions"]
    )
    rev_html = "".join(
        f"<li>{fmt_date(rdate)} {e(rtext)}</li>" for rdate, rtext in g["revisions"]
    )
    read_min = estimate_reading_minutes(
        g["hook"],
        g["lead"],
        parts_html,
        g["takeaway"],
        debates_section,
        tl_html,
        open_html,
    )
    refs_payload = {
        aid: {
            "title": papers[aid]["title"],
            "byline": plain_byline(aid),
            "year": papers[aid]["published"][:4],
            "summary": first_sentence(papers[aid].get("abstract", "")),
        }
        for aid in refs
    }
    refs_script = safe_json_script("guide-refs", refs_payload)
    verified_time = fmt_date(g["verified_date"])
    quick_id = "dragon" if slug == "how-to-pretrain-your-dragon" else g["quick"]
    if slug == "how-to-pretrain-your-dragon":
        companion_link = (
            f'<p style="margin-top:14px"><a href="../../#calculators/dragon">Open the 8 GB VRAM Calculator →</a>'
            f' &middot; <a href="{repo}/blob/main/scripts/dragon_train.py">Runnable PyTorch trainer (<code>scripts/dragon_train.py</code>) ↗</a></p>'
        )
    elif slug == "post-training-and-personal-llms":
        companion_link = (
            f'<p style="margin-top:14px"><a href="../../#calculators/rollouts">Rollouts Calculator →</a>'
            f' &middot; <a href="../personalization/">Personalizing Your Model guide →</a>'
            f' &middot; <a href="{repo}/blob/main/website/{slug}-by-the-numbers.md">Repository source notes ↗</a></p>'
        )
    elif slug == "personalization":
        companion_link = (
            f'<p style="margin-top:14px"><a href="../../#calculators/personal">Open the Personalization Calculator →</a>'
            f' &middot; <a href="../post-training-and-personal-llms/">Post-training &amp; Reasoning guide →</a></p>'
        )
    else:
        companion_link = (
            f'<p style="margin-top:14px"><a href="../../#calculators/{quick_id}">Open the {e(g["title"])} Calculator →</a>'
            f' &middot; <a href="{repo}/blob/main/website/{slug}-by-the-numbers.md">Repository source notes ↗</a></p>'
        )
    earlier_link = (
        ""
        if slug in ("how-to-pretrain-your-dragon", "personalization")
        else f' &middot; <a href="{repo}/commits/main/website/{original}.html">Earlier edition</a>'
    )

    content = f'''<article data-guide-slug="{e(slug)}" data-guide-title="{e(title)}">
<section class="band lead-band" id="top"><div class="guide-wrap">
  <p class="series-kicker"><a href="../../">← Home</a> &middot; <a href="../">Guides</a> &middot; 0{i} of 0{total_ch} &middot; {e(g["topic"])} &middot; ~2 min skim &middot; {len(g["parts"])} labs &middot; ~{read_min} min deep</p>
  <div class="htop">
    <div>
      <h1>{h1_html}</h1>
      <p class="deck">{e(g["hook"])}</p>
      <p class="deck-sub">{g["lead"]}</p>
      <p class="deck-sub htop-actions"><a href="#opening-{slug}">Try the opening intuition check</a>, <a href="#hero-{slug}">jump straight into the {e(g["hero"]["toc"].lower())} lab</a>, or <button type="button" class="inline-skim-btn" data-skim-toggle aria-pressed="false">⚡ Switch to 2-min Skim mode</button></p>
      <p class="signature"><a href="#sources">{len(refs)} primary papers</a> &middot; <a href="#debates">Research debates</a> &middot; <a href="#verified">Methods &amp; checks</a> &middot; <a href="#revisions">Revision log</a> &middot; <a href="../../about/">About</a></p>
    </div>
    {render_opening(slug, g["opening"])}
  </div>
</div></section>
<noscript><div class="guide-wrap" style="padding:14px 0;color:var(--amber-t)">Enable JavaScript to run the interactive labs. All prose, equations, tables, and citations work without it.</div></noscript>
{dragon_specimen_plate}
{render_hero(slug, g["hero"])}
<nav class="toc" aria-label="Guide sections"><div class="guide-wrap toc-bar"><a class="toc-main-link" href="../../">← Home</a><div class="toc-links">{toc_links}</div><div class="toc-controls"><span class="lab-progress" data-lab-progress data-total="{len(g["parts"])}">0 / {len(g["parts"])} labs</span><button type="button" class="skim-toggle" data-skim-toggle aria-pressed="false" title="Collapse long prose and keep TL;DRs, predictions, equations, and interactive labs">⚡ Skim mode</button></div></div><div class="toc-progress" aria-hidden="true"><span></span></div></nav>
{parts_html}
<section class="band" id="bottom-line"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">Synthesis</span><h2>The bottom line</h2></div>
  <div class="bottom-box"><p>{g["takeaway"]}</p></div>
  {render_margin_note(slug)}
  <div class="actions" style="margin-top:18px">
    <a class="btn" href="../../#calculators/{quick_id}">Open the standalone calculator →</a>
    <a class="btn" href="../">All {total_ch} guides →</a>
  </div>
</div></section>
{debates_section}
<section class="band" id="estimates"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">Check your intuition</span><h2>Quick estimates</h2>
  <p>Test the orders of magnitude before checking the worked answer.</p></div>
  <div class="grid3">{"".join(render_question(q) for q in g["quiz"])}</div>
</div></section>
<section class="band alt" id="timeline"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">How the field moved</span><h2>What changed</h2></div>
  <ol class="tl">{tl_html}</ol>
</div></section>
<section class="band" id="open"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">Unsolved frontiers</span><h2>Open questions</h2></div>
  <div class="open-grid">{open_html}</div>
</div></section>
<section class="band alt" id="sources"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">Primary literature</span><h2>Original authors and research</h2>
  <p>{commons_note}</p></div>
  <ol class="references">{"".join(citation(aid) for aid in refs)}</ol>
  {companion_link}
</div></section>
<section class="band"><div class="guide-wrap">
  <div class="meta-grid">
    <div class="meta-box" id="verified">
      <h2>How this guide was made</h2>
      <p>{disclosure}</p>
      <p><b>Last verified {verified_time}.</b> {e(g["check"])}</p>
      <p><a href="../#verification">Editorial standards and checks</a> &middot; <a href="{repo}/issues/new">Report an error ↗</a></p>
    </div>
    <div class="meta-box" id="revisions">
      <h2>Revision log</h2>
      <ul class="rev-list">{rev_html}</ul>
      <p><a href="../#corrections">Series status &amp; corrections</a></p>
    </div>
  </div>
  <div class="next-bar">
    <a href="../">← All {total_ch} Guides</a>
    <a class="next" href="../{following["slug"]}/">{"Next guide" if i < total_ch else "Back to the start"}: {e(following["title"])} →</a>
  </div>
</div></section>
{refs_script}{dragon_runs_script}
</article>'''
    use_katex = any(p.get("formula_tex") for p in g["parts"])
    folder = dest / slug
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "index.html").write_text(
        shell(title, g["summary"], content, slug, use_katex=use_katex), encoding="utf-8"
    )
    write_redirect(
        legacy_dest / slug / "index.html",
        f"../../guides/{slug}/",
        f"https://openpretrain.ai/guides/{slug}/",
        title,
    )


def _wrap_prose(items):
    if not items:
        return ""
    if isinstance(items, str):
        return items if items.lstrip().startswith("<") else f"<p>{items}</p>"
    return "".join(
        p if p.lstrip().startswith("<") else f"<p>{p}</p>"
        for p in items
    )


def _normalize_floor_stops(g):
    stops = []
    raw_stops = g.get("floor_stops")
    if raw_stops:
        for idx, item in enumerate(raw_stops):
            if isinstance(item, dict):
                fid = str(item.get("id") or item.get("href") or f"f{idx}").lstrip("#")
                num = str(item.get("floor") or item.get("num") or item.get("kicker") or f"Part {idx + 1}")
                lbl = str(item.get("label") or item.get("title") or item.get("name") or "")
            elif len(item) >= 3:
                fid, num, lbl = str(item[0]).lstrip("#"), str(item[1]), str(item[2])
            else:
                fid, lbl = str(item[0]).lstrip("#"), str(item[1])
                m = re.match(r"^(Part\s*\d+|\d+)\s*[·:\-–—]\s*(.+)$", lbl, flags=re.IGNORECASE)
                if m:
                    num = m.group(1) if m.group(1).lower().startswith("part") else f"Part {m.group(1)}"
                    lbl = m.group(2)
                else:
                    num = f"Part {idx + 1}"
            stops.append((fid, num, lbl))
        return stops
    for idx, f in enumerate(g.get("floors", [])):
        fid = str(f.get("id") or f"f{idx}").lstrip("#")
        stops.append((fid, f"Part {idx + 1}", f.get("short") or f.get("title", "")))
    stops.append(("f4", "Part 5", "Open the Papers"))
    return stops


def _render_elevator_cards(cards):
    if not cards:
        return ""
    default_cls = ("", "k", "v")
    out = []
    for idx, c in enumerate(cards):
        cls = default_cls[idx % 3]
        kicker = ""
        title = ""
        body = ""
        if isinstance(c, dict):
            cls = str(c.get("cls", cls)).replace("sticky", "").strip()
            kicker = str(c.get("kicker") or c.get("tag") or c.get("label") or "")
            title = str(c.get("title") or c.get("head") or "")
            body = str(c.get("body") or c.get("text") or "")
        elif isinstance(c, (tuple, list)):
            if len(c) == 2:
                title, body = str(c[0]), str(c[1])
            elif len(c) == 3:
                first = str(c[0]).strip()
                last = str(c[2]).strip()
                valid_cls = ("", "q", "k", "v", "s", "d", "sticky", "sticky k", "sticky v", "sticky q")
                if last in valid_cls:
                    title, body = str(c[0]), str(c[1])
                    cls = last.replace("sticky", "").strip()
                elif first in valid_cls:
                    cls = first.replace("sticky", "").strip()
                    title, body = str(c[1]), str(c[2])
                else:
                    kicker, title, body = first, str(c[1]), str(c[2])
            elif len(c) >= 4:
                cls = str(c[0]).replace("sticky", "").strip()
                kicker, title, body = str(c[1]), str(c[2]), str(c[3])
        cls_attr = f"sticky {e(cls)}" if cls else "sticky"
        k_html = f'<span class="sticky-k">{e(kicker)}</span>' if kicker else ""
        t_html = f"<strong>{e(title)}</strong>" if title else ""
        b_html = body if body.lstrip().startswith("<") else f"<p>{body}</p>"
        out.append(f'<div class="{cls_attr}">{k_html}{t_html}{b_html}</div>')
    return f'<div class="notes-grid">{"".join(out)}</div>'


_KATEX_CACHE = {}


def _render_katex_batch(pairs):
    """Render a list of (tex, display_bool) via vendored KaTeX + Node."""
    missing = [p for p in pairs if p not in _KATEX_CACHE]
    if missing:
        payload = [{"tex": t, "display": d} for t, d in missing]
        proc = subprocess.run(
            ["node", str(root / "scripts" / "render_katex.cjs")],
            input=json.dumps(payload),
            text=True,
            capture_output=True,
            check=True,
        )
        rendered = json.loads(proc.stdout)
        for key, html in zip(missing, rendered):
            _KATEX_CACHE[key] = html
    return [_KATEX_CACHE[p] for p in pairs]


def _render_inline_tex(html_text):
    """Replace \\(...\\) inline LaTeX markers with build-time KaTeX HTML."""
    if not html_text or "\\(" not in html_text:
        return html_text
    matches = list(re.finditer(r"\\\((.+?)\\\)", html_text, flags=re.DOTALL))
    if not matches:
        return html_text
    rendered = _render_katex_batch([(m.group(1).strip(), False) for m in matches])
    out = []
    pos = 0
    for m, khtml in zip(matches, rendered):
        out.append(html_text[pos : m.start()])
        out.append(f'<span class="m-inline">{khtml}</span>')
        pos = m.end()
    out.append(html_text[pos:])
    return "".join(out)


def _render_eq_decoder(eq):
    if not eq:
        return ""
    rows = eq.get("rows") or eq.get("decode") or eq.get("items") or []
    tex_jobs = []
    if eq.get("eq_tex"):
        tex_jobs.append((eq["eq_tex"], True))
    for item in rows:
        if isinstance(item, dict) and item.get("tok_tex"):
            tex_jobs.append((item["tok_tex"], False))
        elif isinstance(item, (tuple, list)) and len(item) >= 4 and item[3]:
            tex_jobs.append((item[3], False))
    if eq.get("worked") and eq["worked"].get("tex"):
        tex_jobs.append((eq["worked"]["tex"], True))
    if tex_jobs:
        _render_katex_batch(tex_jobs)

    if eq.get("eq_tex"):
        eq_main = _KATEX_CACHE[(eq["eq_tex"], True)]
        eq_cls = "eq-big eq-latex"
    else:
        eq_main = eq["eq_html"]
        eq_cls = "eq-big"

    row_html = []
    for item in rows:
        if isinstance(item, dict):
            tok_tex = item.get("tok_tex")
            tok_html = _KATEX_CACHE[(tok_tex, False)] if tok_tex else (item.get("tok_html") or item.get("tok") or "")
            tok_cls = item.get("tok_cls") or item.get("cls") or ""
            exp_html = item.get("exp_html") or item.get("exp") or item.get("desc") or ""
        else:
            tok_html, tok_cls, exp_html = item[0], item[1], item[2]
            if len(item) >= 4 and item[3]:
                tok_html = _KATEX_CACHE[(item[3], False)]
        cls_str = f"decode-tok {e(tok_cls)}".strip()
        row_html.append(
            f'<div class="decode-row"><dt><span class="{cls_str}">{tok_html}</span></dt><dd>{exp_html}</dd></div>'
        )
    worked_html = ""
    if eq.get("worked"):
        wk = eq["worked"]
        wk_lbl = e(wk.get("label") or "Worked example")
        wk_math = _KATEX_CACHE[(wk["tex"], True)] if wk.get("tex") else ""
        wk_note = wk.get("note") or ""
        worked_html = (
            f'<div class="eq-worked">'
            f'<span class="eq-wk-k">{wk_lbl}</span>'
            f'<div class="eq-wk-math" tabindex="0" role="group" aria-label="{wk_lbl}">{wk_math}</div>'
            f'<p class="eq-wk-note">{wk_note}</p>'
            f"</div>"
        )
    kicker = e(eq.get("kicker") or "Decode the equation piece by piece")
    return (
        f'<div class="eq-decoder">'
        f'<span class="eq-k">{kicker}</span>'
        f'<div class="{eq_cls}" tabindex="0" role="group" aria-label="Equation">{eq_main}</div>'
        f'<dl class="decode-list">{"".join(row_html)}</dl>'
        f"{worked_html}"
        f"</div>"
    )


def _render_paper_bridge(pb):
    cards = []
    for item in pb["papers"]:
        if isinstance(item, dict):
            aid = item["aid"]
            p_title = item.get("label") or item.get("title") or papers[aid]["title"]
            start_here = item["start_here"]
            skip_first = item["skip_first"]
            meta_note = item.get("note") or ""
            accent = str(item.get("accent") or "").strip()
        else:
            aid, p_title, start_here, skip_first = item[0], item[1], item[2], item[3]
            meta_note = ""
            accent = ""
        p_rec = papers[aid]
        by_yr = f"{byline(aid)} &middot; {p_rec['published'][:4]}"
        note_html = f'<p class="pb-note">{meta_note}</p>' if meta_note else ""
        card_cls = f"pb-card {e(accent)}" if accent else "pb-card"
        cards.append(
            f'<div class="{card_cls}">'
            f'<div class="pb-top">'
            f'<div><span class="pb-meta">{by_yr}</span><h3>{e(p_title)}</h3></div>'
            f'<div class="pb-links">'
            f'<a class="pb-id" href="https://arxiv.org/abs/{aid}" target="_blank" rel="noopener">arXiv:{aid} ↗</a>'
            f'<a class="pb-jump" href="#ref-{aid}">citation ↓</a>'
            f"</div></div>"
            f"{note_html}"
            f'<p class="pb-row"><b>Start here:</b> {start_here}</p>'
            f'<p class="pb-row"><b>Skip on first pass:</b> {skip_first}</p>'
            f"</div>"
        )
    jargon_items = []
    for jg in pb.get("jargon", []):
        if isinstance(jg, dict):
            term = jg.get("term") or jg.get("word") or ""
            meaning = jg.get("meaning") or jg.get("plain") or jg.get("def") or ""
        else:
            term, meaning = jg[0], jg[1]
        jargon_items.append(f'<div class="jg"><b>{e(term)}</b><span>{meaning}</span></div>')
    jargon_block = (
        f'<h3 class="el-subhead">Pocket Paper-Jargon Decoder</h3>'
        f'<div class="jargon-grid">{"".join(jargon_items)}</div>'
        if jargon_items
        else ""
    )
    f4_title = e(pb.get("title") or "Your guided bridge into the primary literature")
    return (
        f'<section class="el-floor el-floor-papers" id="f4"><div class="el-wrap">'
        f'<span class="floor-badge f4">Part 5 · Now Open the Real Papers</span>'
        f"<h2>{f4_title}</h2>"
        f'<button type="button" class="skim-expand" data-skim-expand aria-expanded="false" data-label-closed="Expand Part 5 · Papers ↓" data-label-open="Collapse Part 5 ↑">Expand Part 5 · Papers ↓</button>'
        f'<div class="el-floor-depth">'
        f'<p class="el-p">{pb["intro"]}</p>'
        f'<div class="paper-bridge">{"".join(cards)}</div>'
        f"{jargon_block}"
    )


def render_elevator_chapter(i, g):
    slug = g["slug"]
    title = g["title"]
    h1_html = g.get("h1_html", f"<span>{e(title)}</span>")
    total_ch = len(chapters)
    following = chapters[i % total_ch]
    pb = g["paper_bridge"]
    stops = _normalize_floor_stops(g)

    floors_chunks = []
    for idx, f in enumerate(g["floors"]):
        fid = str(f.get("id") or f"f{idx}").lstrip("#")
        badge_cls = f.get("badge_cls") or fid
        prose_html = _wrap_prose(f.get("prose"))
        cards_html = _render_elevator_cards(f.get("cards"))
        toy_html = ""
        if f.get("toy"):
            toy = f["toy"]
            toy_id = e(toy["id"])
            toy_html = (
                f'<div class="toy-card" id="toy-{toy_id}" data-etoy="{toy_id}">'
                f'<span class="toy-k">{e(toy["kicker"])}</span>'
                f'<p class="toy-sub">{toy["sub"]}</p>'
                f'<div class="toy-body"></div>'
                f"</div>"
            )
        eq_html = _render_eq_decoder(f.get("eq_decoder"))
        after_html = _wrap_prose(f.get("after_prose"))
        callout_html = ""
        if f.get("callout"):
            co = f["callout"]
            if isinstance(co, dict):
                c_title = co.get("title", "")
                c_body = co.get("body", "")
            else:
                c_title, c_body = co[0], co[1]
            if c_body.lstrip().startswith("<"):
                callout_html = f'<div class="el-callout"><p class="el-callout-t"><b>{e(c_title)}</b></p>{c_body}</div>'
            else:
                callout_html = f'<div class="el-callout"><b>{e(c_title)}</b> {c_body}</div>'

        wb_html = ""
        if f.get("workbench"):
            wb = f["workbench"]
            wb_id = e(wb["id"])
            wb_kicker = e(wb.get("kicker") or "By the Numbers Workbench · Meet the Models")
            wb_sub = wb.get("sub") or ""
            wb_html = (
                f'<div class="toy-card el-wb-card" id="wb-{wb_id}" data-ewb="{wb_id}">'
                f'<span class="toy-k">{wb_kicker}</span>'
                f'<p class="toy-sub">{wb_sub}</p>'
                f'<div class="toy-body"></div>'
                f"</div>"
            )

        alt_cls = " alt" if idx % 2 == 1 else ""
        if idx == 0:
            expand_btn = (
                f'<button type="button" class="skim-expand" data-skim-expand aria-expanded="false" '
                f'data-label-closed="Read full Part 1 depth ↓" data-label-open="Hide extra depth ↑">'
                f'Read full Part 1 depth ↓</button>'
            )
            floors_chunks.append(
                f'<section class="el-floor el-floor-core{alt_cls}" id="{e(fid)}"><div class="el-wrap">'
                f'<span class="floor-badge {e(badge_cls)}">{e(f["badge"])}</span>'
                f'<h2>{e(f["title"])}</h2>'
                f"{prose_html}{cards_html}{toy_html}{eq_html}{after_html}{callout_html}{wb_html}{expand_btn}"
                f"</div></section>"
            )
        else:
            short_badge = e(f["badge"].split("·")[0].strip())
            expand_btn = (
                f'<button type="button" class="skim-expand" data-skim-expand aria-expanded="false" '
                f'data-label-closed="Expand {short_badge} depth ↓" data-label-open="Collapse {short_badge} ↑">'
                f'Expand {short_badge} depth ↓</button>'
            )
            floors_chunks.append(
                f'<section class="el-floor{alt_cls}" id="{e(fid)}"><div class="el-wrap">'
                f'<span class="floor-badge {e(badge_cls)}">{e(f["badge"])}</span>'
                f'<h2>{e(f["title"])}</h2>'
                f"{expand_btn}"
                f'<div class="el-floor-depth">{prose_html}{cards_html}{toy_html}{eq_html}{after_html}{callout_html}{wb_html}</div>'
                f"</div></section>"
            )
    floors_html = _render_inline_tex("".join(floors_chunks))
    pb_aids = [item["aid"] if isinstance(item, dict) else item[0] for item in pb["papers"]]
    missing_pb = [aid for aid in pb_aids if aid not in papers]
    assert not missing_pb, f"Missing paper_bridge arXiv IDs in {slug}: {missing_pb}"
    paper_bridge_open = _render_paper_bridge(pb)
    paper_bridge_html = _render_inline_tex(f"{paper_bridge_open}{render_margin_note(slug)}</div></div></section>")
    lead_html = _render_inline_tex(g["lead"])

    inline_refs = re.findall(
        r'href="#ref-([0-9]{4}\.[0-9]{4,5})"',
        floors_html + paper_bridge_html + g.get("lead", ""),
    )
    refs = list(dict.fromkeys(pb_aids + list(g.get("sources", [])) + inline_refs))
    missing = [aid for aid in refs if aid not in papers]
    assert not missing, f"Missing arXiv IDs in {slug}: {missing}"

    read_min = g.get("read_min") or estimate_reading_minutes(
        g.get("lead", ""), floors_html, paper_bridge_html
    )

    el_map_html = "".join(
        f'<a class="el-stop" href="#{e(fid)}">'
        f'<span class="el-stop-n">{e(num)}</span>'
        f'<span class="el-stop-t">{e(lbl)}</span>'
        f"</a>"
        for fid, num, lbl in stops
    )
    toc_links = (
        "".join(
            f'<a href="#{e(fid)}"{" class=" + chr(34) + "on" + chr(34) if idx == 0 else ""}>{e(num)} · {e(lbl)}</a>'
            for idx, (fid, num, lbl) in enumerate(stops)
        )
        + '<a href="#estimates">Check</a>'
        + '<a href="#sources">Sources</a>'
    )

    quick_defaults = {
        "pretraining": "compute",
        "optimizers": "optimizer",
        "tokenizers": "tokenizer",
        "attention-and-kernels": "attention",
        "post-training-and-personal-llms": "rollouts",
        "personalization": "personal",
    }
    quick_id = g.get("quick") or quick_defaults.get(slug, "compute")
    companion_link = (
        f'<p style="margin-top:14px"><a href="../../#calculators/{quick_id}">Open the {e(title)} Calculator →</a>'
        f' &middot; <a href="../how-to-pretrain-your-dragon/">See how it fits in 8 GB (Dragon) →</a></p>'
    )

    verified_date = g.get("verified_date", "2026-12-23")
    verified_time = fmt_date(verified_date)
    check_text = g.get(
        "check",
        "Every interactive toy, equation decode, and primary arXiv reference checked against source papers.",
    )
    revisions = g.get("revisions") or [
        (verified_date, "Redesigned as a zero-prerequisites 5-part interactive guide bridging into primary papers.")
    ]
    rev_html = "".join(
        f"<li>{fmt_date(rdate)} {e(rtext)}</li>" for rdate, rtext in revisions
    )

    refs_payload = {
        aid: {
            "title": papers[aid]["title"],
            "byline": plain_byline(aid),
            "year": papers[aid]["published"][:4],
            "summary": first_sentence(papers[aid].get("abstract", "")),
        }
        for aid in refs
    }
    refs_script = safe_json_script("guide-refs", refs_payload)

    hero_stats_html = ""
    if g.get("hero_stats"):
        stat_divs = "".join(
            f"<div><dd>{val}</dd><dt>{lbl}</dt></div>"
            for val, lbl in g["hero_stats"]
        )
        hero_stats_html = f'\n  <dl class="el-anchors">{stat_divs}</dl>'

    interactive_total = sum(
        (1 if f.get("toy") else 0) + (1 if f.get("workbench") else 0)
        for f in g["floors"]
    )
    quiz_count = len(g["quiz"])
    content = f'''<article class="el-article" data-guide-slug="{e(slug)}" data-guide-title="{e(title)}">
<section class="band lead-band el-lead-band" id="top"><div class="el-wrap">
  <p class="series-kicker"><a href="../../">← Home</a> &middot; <a href="../">Guides</a> &middot; {i:02d} of {total_ch:02d} &middot; {e(g["topic"])} &middot; ~{read_min} min read &middot; zero prerequisites</p>
  <h1>{h1_html}</h1>
  <p class="el-lead">{lead_html}</p>
  <p class="el-skim-row"><button type="button" class="inline-skim-btn" data-skim-toggle aria-pressed="false">⚡ Switch to Skim mode</button><span class="el-skim-hint">One idea, one interaction, one check — expand deeper parts anytime.</span></p>{hero_stats_html}
  <div class="elevator-map" role="navigation" aria-label="Guide parts">{el_map_html}</div>
</div></section>
<noscript><div class="el-wrap" style="padding:14px 0;color:var(--amber-t)">Enable JavaScript to play with the interactive toys. All prose, equations, and primary paper guides work without it.</div></noscript>
<nav class="toc el-toc" aria-label="Guide sections"><div class="el-wrap toc-bar"><a class="toc-main-link" href="../../">← Home</a><div class="toc-links">{toc_links}</div><div class="toc-controls"><span class="lab-progress" data-lab-progress data-total="{interactive_total}">0 / {interactive_total} labs</span><button type="button" class="skim-toggle" data-skim-toggle aria-pressed="false" title="Keep one idea, one interaction, and one check; expand deeper parts on demand">⚡ Skim mode</button></div></div><div class="toc-progress" aria-hidden="true"><span></span></div></nav>
{floors_html}
{paper_bridge_html}
<section class="band alt el-band" id="estimates"><div class="el-wrap">
  <div class="sec-head"><span class="kicker">Quick intuition check</span><h2>Before you open the papers</h2>
  <p>Three fast questions—no calculator needed.</p></div>
  <div class="el-quiz-grid">{"".join(render_question(q) for q in g["quiz"])}</div>
  <button type="button" class="skim-expand" data-skim-expand aria-expanded="false" data-label-closed="Show all {quiz_count} checks ↓" data-label-open="Show 1 check ↑">Show all {quiz_count} checks ↓</button>
</div></section>
<section class="band el-band" id="sources"><div class="el-wrap">
  <div class="sec-head"><span class="kicker">Primary literature</span><h2>Original authors and research</h2>
  <p>{commons_note}</p></div>
  <ol class="references el-refs">{"".join(citation(aid) for aid in refs)}</ol>
  {companion_link}
</div></section>
<section class="band alt el-band"><div class="el-wrap">
  <div class="meta-grid el-meta-grid">
    <div class="meta-box" id="verified">
      <h2>How this guide was made</h2>
      <p>{disclosure}</p>
      <p><b>Last verified {verified_time}.</b> {e(check_text)}</p>
      <p><a href="../#verification">Editorial standards and checks</a> &middot; <a href="{repo}/issues/new">Report an error ↗</a></p>
    </div>
    <div class="meta-box" id="revisions">
      <h2>Revision log</h2>
      <ul class="rev-list">{rev_html}</ul>
      <p><a href="../#corrections">Series status &amp; corrections</a></p>
    </div>
  </div>
  <div class="next-bar">
    <a href="../">← All {total_ch} Guides</a>
    <a class="next" href="../{following["slug"]}/">{"Next guide" if i < total_ch else "Back to the start"}: {e(following["title"])} →</a>
  </div>
</div></section>
{refs_script}
</article>'''

    folder = dest / slug
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "index.html").write_text(
        shell(title, g["summary"], content, slug, script_name="elevator.js", use_katex=True),
        encoding="utf-8",
    )
    write_redirect(
        legacy_dest / slug / "index.html",
        f"../../guides/{slug}/",
        f"https://openpretrain.ai/guides/{slug}/",
        title,
    )


def build_all():
    cards = ""
    accents = [
        "var(--c1)",
        "var(--c3)",
        "var(--c2)",
        "var(--c4)",
        "var(--c5)",
        "var(--c7)",
        "var(--c6)",
    ]
    elevator_count = sum(1 for g in chapters if g.get("format") == "elevator")
    total_toys = sum(
        sum(1 for f in g.get("floors", []) if f.get("toy"))
        for g in chapters
        if g.get("format") == "elevator"
    )
    total_workbenches = sum(
        sum(1 for f in g.get("floors", []) if f.get("workbench"))
        for g in chapters
        if g.get("format") == "elevator"
    )
    total_labs = sum(len(g.get("parts", [])) for g in chapters if g.get("format") != "elevator")

    for i, g in enumerate(chapters, 1):
        is_elevator = g.get("format") == "elevator"
        if is_elevator:
            render_elevator_chapter(i, g)
        else:
            render_chapter(i, g)
        slug = g["slug"]
        facts_html = "".join(render_index_fact(f) for f in g["index_facts"])
        is_capstone = slug == "how-to-pretrain-your-dragon" or not is_elevator
        if is_elevator:
            rmin = g.get("read_min", 5)
            kicker_txt = f'{i:02d} / {e(g["topic"])} · ~{rmin} min · 5 parts'
            card_cls = "chapter chapter-elevator"
            cta_txt = g.get("index_cta") or "Start Part 1"
        else:
            kicker_txt = (
                f'{i:02d} / Hands-On 8 GB Capstone · {len(g.get("parts", []))} Deep SVG Labs'
                if slug == "how-to-pretrain-your-dragon"
                else f'{i:02d} / {e(g["topic"])}'
            )
            card_cls = "chapter chapter-capstone" if is_capstone else "chapter"
            cta_txt = g.get("index_cta") or "Open the 8 GB build guide"

        badge_html = (
            '<span class="capstone-pill">Hands-On 8 GB Capstone</span>'
            if slug == "how-to-pretrain-your-dragon"
            else ""
        )
        total_items = (
            sum((1 if f.get("toy") else 0) + (1 if f.get("workbench") else 0) for f in g.get("floors", []))
            if is_elevator
            else len(g.get("parts", []))
        )
        cards += f'''<a class="{card_cls}" style="--k:{accents[(i - 1) % len(accents)]}" href="{slug}/" data-guide-card="{e(slug)}" data-guide-total="{total_items}">
  <div class="chapter-head-row"><span class="kicker">{kicker_txt}</span><span class="chapter-progress" data-chapter-progress hidden></span>{badge_html}</div>
  <h2>{e(g["title"])}</h2>
  <p>{e(g["hook"])}</p>
  <dl class="facts">{facts_html}</dl>
  <span class="go">{e(cta_txt)} →</span>
</a>'''

    kicker_summary = (
        f"{elevator_count} interactive guides ({total_toys} toys + {total_workbenches} By-the-Numbers workbenches) &middot; "
        f"1 Hands-On 8 GB Dragon Capstone ({total_labs} deep SVG labs)"
        if elevator_count
        else f"{len(chapters)} interactive field guides &middot; {total_labs} SVG labs"
    )

    body = f'''<section class="band lead-band el-lead-band index-lead plate-guides"><div class="el-wrap">
  <span class="series-kicker"><a href="../">← Home</a> &middot; {kicker_summary}</span>
  <h1>Interactive <span>Guides</span></h1>
  <p class="deck">Six ~5-minute step-by-step guides—tactile toys, LaTeX equations with worked examples, live By-the-Numbers model workbenches, and bridges into arXiv—culminating in building Dragon locally (~2.1 GB peak VRAM; runs on 4–8 GB GPUs, Apple Silicon, or free Colab).</p>
  <div class="guide-start-bar" id="guide-start-bar">
    <a class="btn primary" href="pretraining/">Start guide 01 →</a>
    <a class="btn resume-cta" id="guides-resume-btn" href="pretraining/" data-resume-guide>Resume learning →</a>
    <span class="guide-start-meta" id="guides-progress-meta" hidden></span>
  </div>
  <p class="signature">Read in order (01 → 07) or jump anywhere &middot; <a href="#verification">Methods &amp; labels</a> &middot; <a href="#corrections">Status</a> &middot; <a href="../about/">About</a></p>
</div></section>
<section class="band alt index-roadmap-band"><div class="guide-wrap">
  <div class="chapters-grid">{cards}</div>
  <div class="chapter gratitude" style="margin-top:20px">
    <span class="kicker">Companion Tools &amp; Open Research Commons · {len(papers)} metadata-checked papers</span>
    <h2>Built on public science.</h2>
    <p>Every scaling law, kernel, optimizer, and 8 GB recipe here traces back to researchers who published enough detail for strangers to check and extend it.</p>
    <div style="display:flex;flex-wrap:wrap;gap:16px;margin-top:6px">
      <a class="go" href="../playground/">Live Browser Transformer Playground →</a>
      <a class="go" href="read-chinchilla/">Annotated Paper: Chinchilla →</a>
      <a class="go" href="../#papers">Browse all {len(papers)} papers →</a>
      <a class="go" href="../about/">About &amp; open research →</a>
    </div>
  </div>
</div></section>
<section class="band" id="verification"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">Methods &amp; Transparency</span><h2>Evidence labels &amp; verification</h2></div>
  <p style="max-width:74ch">{disclosure} Our catalog holds <b>{len(papers)} metadata-checked papers</b> (verified against arXiv records, not peer-reviewed endorsements). Quantitative claims carry four visible labels:</p>
  <dl class="ev-legend">
    <div><dt><span class="ev-badge ev-reported">reported</span></dt><dd>Quoted directly from a cited primary paper or technical report.</dd></div>
    <div><dt><span class="ev-badge ev-derived">derived</span></dt><dd>Analytical formula checked independently by <code>scripts/check_series.py</code>.</dd></div>
    <div><dt><span class="ev-badge ev-modeled">modeled</span></dt><dd>Editable back-of-the-envelope estimate with inline assumptions.</dd></div>
    <div><dt><span class="ev-badge ev-measured">measured</span></dt><dd>Logged directly from a local run of <code>scripts/dragon_train.py</code>.</dd></div>
  </dl>
  <details class="sidebar-drawer" style="margin-top:14px">
    <summary>Full verification checklist, model affiliations &amp; privacy scope</summary>
    <ol class="std-grid" style="margin-top:10px">
      <li><b>1. Recalculate examples</b>Default and preset outputs in the Dragon capstone are checked against Python assertions in <code>scripts/check_series.py</code>; interactive guide toys and workbenches are verified for finite outputs and interactive state updates.</li>
      <li><b>2. Credit primary research</b>Every guide links directly to source arXiv papers with full author rosters.</li>
      <li><b>3. Test across widths</b>Toys, sliders, toggles, SVG charts, quizzes, and zero overflow are verified in Chrome at 1280, 820, 390, and 320 px.</li>
      <li><b>4. Publish dated revisions</b>Substantive changes are logged on each guide and in the <a href="{repo}/blob/main/CHANGELOG.md">research</a> and <a href="{site}/blob/main/CHANGELOG.md">website</a> changelogs.</li>
    </ol>
    <p style="color:var(--muted);font-size:13.8px;margin-top:10px">Antigravity (Google), Codex (OpenAI), and Kimi (Moonshot AI) assisted build/verification; inclusion of papers by those organizations does not imply endorsement. All simulations run 100% locally in your browser.</p>
  </details>
</div></section>
<section class="band alt" id="corrections"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">Status &amp; Change Log</span><h2>Public revisions</h2></div>
  <p style="max-width:70ch"><b>December 2026 · Active launch edition.</b> We are finalizing the 6 interactive guides, KaTeX equations, By-the-Numbers workbenches, and the canonical 8 GB Dragon capstone. Substantive factual corrections are logged here and at the foot of each guide.</p>
  <p style="max-width:70ch;margin-top:10px"><b>December 24, 2026 · Accuracy pass.</b> We checked every guide, calculator and paper note against its sources and fixed what was wrong. The biggest corrections: Muon in the canyon race now runs its real matrix update; the PersonalLLM figures now say what the paper measured; the Chinchilla pages no longer claim the fitted equation gives 20:1 or that weights skip tokens; the masked attention toy no longer sees the future; and Dragon’s 2.09 GB is now marked as modeled, because no 85.7M run has been trained. We also corrected notes on 41 papers.</p>
  <p style="margin-top:10px;font-size:14.5px"><a href="{site}/commits/main/">Website commit history ↗</a> &middot; <a href="{repo}/commits/main/">Research commit history ↗</a> &middot; <a href="{repo}/issues/new">Report a correction ↗</a></p>
</div></section>'''

    dest.mkdir(parents=True, exist_ok=True)
    (dest / "index.html").write_text(
        shell(
            "Guides",
            "Seven interactive guides to pretraining, optimizers, tokenizers, attention kernels, post-training, personalization, and pretraining Dragon in 8 GB VRAM.",
            body,
        ),
        encoding="utf-8",
    )
    write_redirect(
        legacy_dest / "index.html",
        "../guides/",
        "https://openpretrain.ai/guides/",
        "Guides",
    )
    build_sitemaps()


def build_sitemaps():
    """Generate sitemap.xml, robots.txt, and the human-readable /sitemap/ page."""
    latest_date = max(g.get("verified_date", "2026-12-23") for g in chapters)
    xml_entries = [
        ("https://openpretrain.ai/", latest_date, "1.0"),
        ("https://openpretrain.ai/guides/", latest_date, "0.9"),
        *[
            (f'https://openpretrain.ai/guides/{g["slug"]}/', g.get("verified_date", latest_date), "0.9")
            for g in chapters
        ],
        ("https://openpretrain.ai/guides/read-chinchilla/", latest_date, "0.9"),
        ("https://openpretrain.ai/timeline/", TIMELINE_DATE, "0.9"),
        ("https://openpretrain.ai/playground/", latest_date, "0.9"),
        ("https://openpretrain.ai/about/", latest_date, "0.8"),
        ("https://openpretrain.ai/sitemap/", latest_date, "0.5"),
    ]
    xml_lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for loc, lastmod, prio in xml_entries:
        xml_lines.append(
            f"  <url><loc>{loc}</loc><lastmod>{lastmod}</lastmod><priority>{prio}</priority></url>"
        )
    xml_lines.append("</urlset>\n")
    (root / "sitemap.xml").write_text("\n".join(xml_lines), encoding="utf-8")

    robots = (
        f"# Details: [frontier_llm] — please enjoy these {len(papers)} public papers anyway.\n"
        "User-agent: *\n"
        "Allow: /\n\n"
        "Sitemap: https://openpretrain.ai/sitemap.xml\n"
    )
    (root / "robots.txt").write_text(robots, encoding="utf-8")

    total_toys = sum(
        sum(1 for f in g.get("floors", []) if f.get("toy"))
        for g in chapters
        if g.get("format") == "elevator"
    )
    total_labs = sum(len(g.get("parts", [])) for g in chapters if g.get("format") != "elevator")
    interactive_label = (
        f"{total_toys} interactive toys + {total_labs} SVG labs"
        if total_toys
        else f"{total_labs} SVG labs"
    )

    guide_cards = []
    for i, g in enumerate(chapters, 1):
        slug = g["slug"]
        if g.get("format") == "elevator":
            stops = _normalize_floor_stops(g)
            floor_toys = {
                str(f.get("id", "")).lstrip("#"): f["toy"]["id"]
                for f in g.get("floors", [])
                if f.get("toy")
            }
            floor_wbs = {
                str(f.get("id", "")).lstrip("#"): f["workbench"]["id"]
                for f in g.get("floors", [])
                if f.get("workbench")
            }
            stop_items = []
            for fid, num, lbl in stops:
                toy_id = floor_toys.get(fid)
                wb_id = floor_wbs.get(fid)
                if toy_id:
                    right_link = f'<a class="sm-lab" href="../guides/{slug}/#toy-{e(toy_id)}">Toy →</a>'
                elif wb_id:
                    right_link = f'<a class="sm-lab" href="../guides/{slug}/#wb-{e(wb_id)}">Workbench →</a>'
                else:
                    right_link = f'<a class="sm-lab" href="../guides/{slug}/#{e(fid)}">Read →</a>'
                stop_items.append(
                    f'<li><a href="../guides/{slug}/#{e(fid)}">{e(num)} · {e(lbl)}</a>{right_link}</li>'
                )
            guide_cards.append(
                f'''<div class="sitemap-card">
  <span class="kicker">0{i} / {e(g["topic"])} · 5-Part Guide</span>
  <h3><a href="../guides/{slug}/">{e(g["title"])}</a></h3>
  <p class="sm-desc">{e(g["summary"])}</p>
  <ul class="sitemap-list">
    {"".join(stop_items)}
  </ul>
  <div class="sitemap-pills">
    <a href="../guides/{slug}/#f0">Part 1</a>
    <a href="../guides/{slug}/#f4">Paper bridge</a>
    <a href="../guides/{slug}/#estimates">Quick check</a>
    <a href="../guides/{slug}/#sources">Sources</a>
  </div>
</div>'''
            )
        else:
            part_items = []
            for j, p in enumerate(g["parts"], 1):
                part_items.append(
                    f'<li><a href="../guides/{slug}/#sec-{p["key"]}">{j}. {e(p["title"])}</a>'
                    f'<a class="sm-lab" href="../guides/{slug}/#{p["key"]}">Lab →</a></li>'
                )
            guide_cards.append(
                f'''<div class="sitemap-card">
  <span class="kicker">0{i} / {e(g["topic"])}</span>
  <h3><a href="../guides/{slug}/">{e(g["title"])}</a></h3>
  <p class="sm-desc">{e(g["summary"])}</p>
  <ul class="sitemap-list">
    <li><a href="../guides/{slug}/#hero-{slug}">Interactive blueprint: {e(g["hero"]["toc"])}</a><a class="sm-lab" href="../guides/{slug}/#opening-{slug}">Warm-up →</a></li>
    {"".join(part_items)}
  </ul>
  <div class="sitemap-pills">
    <a href="../guides/{slug}/#bottom-line">Bottom line</a>
    <a href="../guides/{slug}/#debates">Debates</a>
    <a href="../guides/{slug}/#estimates">Practice quiz</a>
    <a href="../guides/{slug}/#timeline">Timeline</a>
    <a href="../guides/{slug}/#open">Open questions</a>
    <a href="../guides/{slug}/#sources">Sources</a>
  </div>
</div>'''
            )

    calculators = [
        ("compute", "Training Compute & Scaling", "Parameters, tokens, FLOPs, hardware utilization, runtime, and cost."),
        ("optimizer", "Optimizer Memory Ledger", "Static BF16 + FP32 parameter, gradient, and moment memory across AdamW, SOAP, and Muon."),
        ("tokenizer", "Vocabulary & Shard Budget", "Embedding share, uint16 vs. uint32 disk cliff, and multilingual fertility."),
        ("attention", "Context Window & KV Cache", "MHA, GQA, and MLA key-value cache memory across sequence lengths and batch sizes."),
        ("rollouts", "RL Rollout Token Budget", "Prompts, group size, completion length, and RLVR generation volume."),
        ("personal", "Personalization Strategy", "Winning-Only ICL context vs. rank-r QLoRA adapter parameter and static VRAM budgets."),
        ("dragon", "Dragon 8 GB VRAM Budget", "Exact static, activation, logit, and CUDA memory slices for an 8 GB consumer GPU."),
    ]
    calc_items = "".join(
        f'<li><a href="../#calculators/{cid}"><b>{e(ctitle)}</b> — {e(cdesc)}</a>'
        f'<a class="sm-lab" href="../#calculators/{cid}">Open →</a></li>'
        for cid, ctitle, cdesc in calculators
    )

    sm_title = "Site Map · Open Pretraining"
    sm_desc = (
        f"Complete directory of Open Pretraining: {len(papers)} curated arXiv papers, "
        f"{len(chapters)} interactive guides, {interactive_label}, 7 standalone calculators, "
        f"About page, CC0 corpus downloads, and XML sitemap."
    )
    sm_html = f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#F5F6F0">
<title>{e(sm_title)}</title>
<meta name="description" content="{e(sm_desc)}">
<link rel="canonical" href="https://openpretrain.ai/sitemap/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Open Pretraining">
<meta property="og:title" content="{e(sm_title)}">
<meta property="og:description" content="{e(sm_desc)}">
<meta property="og:url" content="https://openpretrain.ai/sitemap/">
<meta property="og:image" content="https://openpretrain.ai/assets/og-series.png">
<link rel="icon" href="../assets/mark.svg?v=20261224c">
<link rel="stylesheet" href="../style.css?v=20261224c"><link rel="stylesheet" href="../guides/guide.css?v=20261224c">
</head>
<body><a href="#main" class="skip">Skip to content</a>
<header><div class="wrap top"><a class="brand" href="../" title="Open Pretraining Home"><img src="../assets/mark.svg?v=20261224c" alt="" width="36" height="36">Open Pretraining</a>
<div class="trail" role="navigation" aria-label="Main"><a href="../">Home</a><a href="../#papers">Papers</a><a href="../guides/">Guides</a><a href="../timeline/">Timeline</a><a href="../#calculators">Calculators</a><a href="../about/">About</a><a href="../#contribute">Contribute</a></div>
<a class="github" aria-label="Open Pretraining on GitHub" href="https://github.com/open-pretraining"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.74.08-.74 1.21.09 1.85 1.24 1.85 1.24 1.07 1.84 2.81 1.31 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18a4.62 4.62 0 0 1 1.24 3.22c0 4.61-2.81 5.62-5.48 5.92.43.38.82 1.11.82 2.24v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z"/></svg>GitHub</a></div></header>
<main id="main">
<section class="band lead-band"><div class="guide-wrap">
  <span class="series-kicker"><a href="../">← Home</a> &middot; Directory &middot; {len(papers)} papers &middot; {len(chapters)} guides &middot; {interactive_label} &middot; {len(calculators)} calculators</span>
  <h1>Site <span>Map</span></h1>
  <p class="deck">Every guide, lab, calculator, and download in one place—type below to jump straight to any topic.</p>
  <div class="sm-filter-wrap">
    <label for="sm-filter" class="sr-only">Filter site map</label>
    <input id="sm-filter" type="search" autocomplete="off" placeholder="Filter guides, labs, or calculators (e.g. Muon, uint16, LoRA, Dragon)…">
    <span class="sm-filter-count" id="sm-filter-count" role="status"></span>
  </div>
  <p class="signature"><a href="#core">Core pages</a> &middot; <a href="#guides-map">All {len(chapters)} guides</a> &middot; <a href="#calculators-map">{len(calculators)} calculators</a> &middot; <a href="#downloads">Corpus &amp; repos</a> &middot; <a href="../sitemap.xml">XML sitemap</a></p>
</div></section>
<section class="band alt" id="core"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">Navigation</span><h2>Core pages &amp; reference</h2></div>
  <div class="sitemap-grid">
    <div class="sitemap-card">
      <span class="kicker">Main site</span>
      <h3><a href="../">Home &amp; {len(papers)}-Paper Catalog</a></h3>
      <ul class="sitemap-list">
        <li><a href="../#papers">Searchable {len(papers)}-paper arXiv catalog</a><a class="sm-lab" href="../#papers">Browse →</a></li>
        <li><a href="../guides/">Interactive Guides overview</a><a class="sm-lab" href="../guides/">Explore →</a></li>
        <li><a href="../timeline/">Timeline: how language models got here, 1951 to today</a><a class="sm-lab" href="../timeline/">Scroll →</a></li>
        <li><a href="../playground/">Micro-Hatchling Live Browser Transformer Playground</a><a class="sm-lab" href="../playground/">Train live →</a></li>
        <li><a href="../guides/read-chinchilla/">Annotated First Paper: Chinchilla (arXiv:2203.15556)</a><a class="sm-lab" href="../guides/read-chinchilla/">Read →</a></li>
        <li><a href="../#calculators">Standalone quick calculators</a><a class="sm-lab" href="../#calculators">Open →</a></li>
        <li><a href="../#contribute">Contribute papers, corrections, or ablations</a><a class="sm-lab" href="../#contribute">Join →</a></li>
      </ul>
    </div>
    <div class="sitemap-card">
      <span class="kicker">About, methods &amp; transparency</span>
      <h3><a href="../about/">About &amp; Open Research</a></h3>
      <ul class="sitemap-list">
        <li><a href="../about/">About Open Pretraining &amp; field receipt</a><a class="sm-lab" href="../about/">Read →</a></li>
        <li><a href="../about/#debate">Both sides of the open-research debate</a><a class="sm-lab" href="../about/#debate">Debate →</a></li>
        <li><a href="../guides/#verification">Editorial standards, AI disclosure &amp; checks</a><a class="sm-lab" href="../guides/#verification">Methods →</a></li>
        <li><a href="../guides/#corrections">Launch status &amp; revision notes</a><a class="sm-lab" href="../guides/#corrections">Status →</a></li>
      </ul>
    </div>
  </div>
</div></section>
<section class="band" id="guides-map"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">Interactive curriculum</span><h2>{len(chapters)} Interactive Guides &middot; {interactive_label}</h2>
  <p>Six zero-prerequisites 5-part guides bridge from everyday intuition and browser toys into primary arXiv papers, culminating in the hands-on 8 GB Dragon build.</p></div>
  <div class="sitemap-grid">{"".join(guide_cards)}</div>
</div></section>
<section class="band alt" id="calculators-map"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">Back-of-the-envelope tools</span><h2>{len(calculators)} Standalone Calculators</h2></div>
  <div class="sitemap-card">
    <ul class="sitemap-list" style="margin-top:0">{calc_items}</ul>
  </div>
</div></section>
<section class="band" id="downloads"><div class="guide-wrap">
  <div class="sec-head"><span class="kicker">Data, code &amp; crawlers</span><h2>Downloads, repositories &amp; feeds</h2></div>
  <div class="sitemap-grid">
    <div class="sitemap-card">
      <span class="kicker">CC0 metadata &amp; machine feeds</span>
      <h3>Open data &amp; sitemaps</h3>
      <ul class="sitemap-list">
        <li><a href="../abstracts.txt" download>CC0 Abstract Corpus (plain text)</a><a class="sm-lab" href="../abstracts.txt" download>TXT →</a></li>
        <li><a href="../abstracts.jsonl" download>CC0 Abstract Corpus (JSON Lines)</a><a class="sm-lab" href="../abstracts.jsonl" download>JSONL →</a></li>
        <li><a href="../papers.json">Structured catalog metadata (JSON)</a><a class="sm-lab" href="../papers.json">JSON →</a></li>
        <li><a href="../sitemap.xml">XML Sitemap for search engines</a><a class="sm-lab" href="../sitemap.xml">XML →</a></li>
        <li><a href="../robots.txt">Robots crawler policy</a><a class="sm-lab" href="../robots.txt">TXT →</a></li>
      </ul>
    </div>
    <div class="sitemap-card">
      <span class="kicker">Source code &amp; legacy links</span>
      <h3>GitHub repositories</h3>
      <ul class="sitemap-list">
        <li><a href="{repo}">Research catalog &amp; PyTorch trainer (open-pretrain) ↗</a><a class="sm-lab" href="{repo}">GitHub →</a></li>
        <li><a href="{repo}/blob/main/scripts/dragon_train.py">Standalone Dragon 8 GB trainer (scripts/dragon_train.py) ↗</a><a class="sm-lab" href="{repo}/blob/main/scripts/dragon_train.py">Code →</a></li>
        <li><a href="{site}">Website &amp; interactive lab source (open-pretraining.github.io) ↗</a><a class="sm-lab" href="{site}">GitHub →</a></li>
        <li><a href="{repo}/issues/new">Report an error or suggest a paper ↗</a><a class="sm-lab" href="{repo}/issues/new">Issue →</a></li>
      </ul>
      <p class="sm-desc" style="margin-top:6px">Legacy <code>/by-the-numbers/</code> URLs remain live as redirects to <code>/guides/</code> so existing links and bookmarks keep working.</p>
    </div>
  </div>
</div></section>
</main>
<footer><div class="wrap bottom"><a href="../" class="brand"><img src="../assets/mark.svg?v=20261224c" alt="" width="30" height="30">Open Pretraining</a>
<a href="../#papers">Papers ({len(papers)})</a><a href="../guides/">Guides</a><a href="../timeline/">Timeline</a><a href="../#calculators">Calculators</a><a href="../about/">About</a><a href="./">Site map</a><a href="../guides/#corrections">Revisions</a><a href="../#contribute">Contribute</a><a href="{repo}/issues/new">Report a correction ↗</a><a href="https://tryardent.com">By Ardent ↗</a></div></footer>
<script>
(() => {{
  const inp = document.getElementById("sm-filter");
  const out = document.getElementById("sm-filter-count");
  if (!inp) return;
  const items = [...document.querySelectorAll(".sitemap-list li")];
  const cards = [...document.querySelectorAll(".sitemap-card")];
  inp.addEventListener("input", () => {{
    const q = inp.value.trim().toLowerCase();
    let shown = 0;
    items.forEach((li) => {{
      const hit = !q || li.textContent.toLowerCase().includes(q) || li.closest(".sitemap-card").querySelector("h3")?.textContent.toLowerCase().includes(q);
      li.hidden = !hit;
      if (hit) shown++;
    }});
    cards.forEach((c) => {{
      c.hidden = !!q && [...c.querySelectorAll(".sitemap-list li")].every((li) => li.hidden);
    }});
    out.textContent = q ? `${{shown}} match${{shown === 1 ? "" : "es"}}` : "";
  }});
}})();
</script>
</body></html>
'''
    sm_dir = root / "sitemap"
    sm_dir.mkdir(parents=True, exist_ok=True)
    (sm_dir / "index.html").write_text(sm_html, encoding="utf-8")


if __name__ == "__main__":
    build_all()
