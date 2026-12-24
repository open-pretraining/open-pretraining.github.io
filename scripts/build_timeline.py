"""Render /timeline/ from scripts/timeline_data.py. Run after editing that file."""

import json
import re
from datetime import date
from html import escape
from pathlib import Path

from timeline_art import POSTER
from timeline_data import ARXIV, CHAPTERS, MODELS, PARTS, UPDATED
from timeline_poster import OPEN, ROAD_Y, render

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "timeline" / "index.html"
VERSION = "?v=20261224c"  # keep in step with the other pages' asset version
TL_VERSION = "?v=20261224d"  # cache-bust timeline.css and timeline.js
ISSUES = "https://github.com/open-pretraining/open-pretraining.github.io/issues/new"
EVENTS = {event["id"]: event for chapter in CHAPTERS for event in chapter["events"]}
ACCESS = {"paper": "Open research", "weights": "Open model", "closed": "Closed model", "event": "News"}
DESCRIPTION = (
    "An illustrated history of language models, 1951 to today. Press play and watch how much they can read, "
    "what that costs, and which open research each one was built on."
)


def date_text(event):
    when = date.fromisoformat(event["date"])
    return str(when.year) if event.get("year_only") else f"{when:%B} {when.day}, {when.year}"


def ancestors(name):
    """Every earlier event this one rests on, directly or not, oldest first."""
    found, queue = set(), list(EVENTS[name]["built_on"])
    while queue:
        parent = queue.pop()
        if parent not in found:
            found.add(parent)
            queue += EVENTS[parent]["built_on"]
    return [event for event in EVENTS if event in found]


SHORT = {
    "attention": "attention", "adam": "Adam", "bpe": "word pieces", "transformer": "the Transformer", "ppo": "PPO",
    "gpt1": "GPT", "bert": "BERT", "gpt2": "GPT-2", "kaplan": "scaling curves", "gpt3": "GPT-3", "pile": "The Pile", "rope": "RoPE",
    "instructgpt": "InstructGPT", "chinchilla": "Chinchilla", "flash": "FlashAttention", "chatgpt": "ChatGPT", "llama": "LLaMA",
    "llama2": "Llama 2", "grpo": "GRPO", "dsv2": "DeepSeek-V2", "muon": "Muon", "dsv3": "DeepSeek-V3",
}

GUIDES = {
    "kaplan": ("How Pretraining Actually Works", "../guides/pretraining/"),
    "chinchilla": ("How Pretraining Actually Works", "../guides/pretraining/"),
    "adam": ("How Optimizers Actually Work", "../guides/optimizers/"),
    "muon": ("How Optimizers Actually Work", "../guides/optimizers/"),
    "bpe": ("How Tokenizers Actually Work", "../guides/tokenizers/"),
    "attention": ("How Attention Actually Works", "../guides/attention-and-kernels/"),
    "transformer": ("How Attention Actually Works", "../guides/attention-and-kernels/"),
    "rope": ("How Attention Actually Works", "../guides/attention-and-kernels/"),
    "flash": ("How Attention Actually Works", "../guides/attention-and-kernels/"),
    "dsv2": ("How Attention Actually Works", "../guides/attention-and-kernels/"),
    "ppo": ("How Post-Training & Reasoning Work", "../guides/post-training-and-personal-llms/"),
    "lora": ("How Post-Training & Reasoning Work", "../guides/post-training-and-personal-llms/"),
    "instructgpt": ("How Post-Training & Reasoning Work", "../guides/post-training-and-personal-llms/"),
    "grpo": ("How Post-Training & Reasoning Work", "../guides/post-training-and-personal-llms/"),
    "o1": ("How Post-Training & Reasoning Work", "../guides/post-training-and-personal-llms/"),
    "r1": ("How Post-Training & Reasoning Work", "../guides/post-training-and-personal-llms/"),
    "dsv3": ("How to Pretrain Your Dragon", "../guides/how-to-pretrain-your-dragon/"),
    "olmo3": ("How to Pretrain Your Dragon", "../guides/how-to-pretrain-your-dragon/"),
    "dsv4": ("How to Pretrain Your Dragon", "../guides/how-to-pretrain-your-dragon/"),
    "k3": ("How to Pretrain Your Dragon", "../guides/how-to-pretrain-your-dragon/"),
}


def descendants(name):
    """Every later event that rests on this one, directly or not, in timeline order."""
    children = {eid: [] for eid in EVENTS}
    for eid, event in EVENTS.items():
        for parent in event["built_on"]:
            children[parent].append(eid)
    found, queue = set(), list(children[name])
    while queue:
        child = queue.pop()
        if child not in found:
            found.add(child)
            queue += children[child]
    return [eid for eid in EVENTS if eid in found]


def link(name):
    return f'<a href="#{name}">{SHORT[name]}</a>'


def render_card(event):
    """The full, sourced entry shown under the poster when its picture is current."""
    name = event["id"]
    line = ancestors(name)
    later = descendants(name)
    built = ""
    if line:
        shared = sum(EVENTS[parent]["access"] in OPEN for parent in line)
        built = f'<p class="tl-built">Built on {", ".join(map(link, event["built_on"]))}.'
        if len(line) > len(event["built_on"]):
            built += f' Trace those back and you reach {len(line)} earlier steps, {"all" if shared == len(line) else shared} of them open.'
        if later:
            built += f' <a href="#{name}" data-trace="forward">See the {len(later)} later step{"s" if len(later) != 1 else ""} built on it</a>.'
        built += "</p>"
    elif later:
        built = (
            f'<p class="tl-built">Stands behind {len(later)} later step{"s" if len(later) != 1 else ""} on this page. '
            f'<a href="#{name}" data-trace="forward">Trace what it led to</a>.</p>'
        )
    guide = ""
    if name in GUIDES:
        gtitle, ghref = GUIDES[name]
        guide = f'<p class="tl-guide">Go deeper: <a href="{ghref}">{escape(gtitle)} →</a></p>'
    sources = ", ".join(f'<a href="{escape(url)}">{escape(label)}</a>' for label, url, _ in event["sources"])
    return f'''<li class="tl-card" id="{name}"><article><p class="tl-when"><time datetime="{event["date"][:4] if event.get("year_only") else event["date"]}">{date_text(event)}</time><span class="tl-access {event["access"]}">{ACCESS[event["access"]]}</span></p>
<h3>{event["title"]}</h3><p class="tl-body">{event["body"]}</p>{built}{guide}<p class="tl-sources">Source{"s" if len(event["sources"]) > 1 else ""}: {sources}</p></article></li>'''


def without_open_work():
    """(open works, closed models that rest on them, closed models with no stated source)."""
    shared = [name for name, event in EVENTS.items() if event["access"] in OPEN]
    closed = [name for name, event in EVENTS.items() if event["access"] == "closed"]
    fallen = [name for name in closed if any(EVENTS[parent]["access"] in OPEN for parent in ancestors(name))]
    assert all(EVENTS[name]["built_on"] == [] for name in closed if name not in fallen), "the copy says these state no source"
    return shared, fallen, len(closed) - len(fallen)


def render_scrubber(x_of, total, fallen):
    """A small map of the whole poster that doubles as its slider."""
    dots = ""
    for name, event in EVENTS.items():
        kind = "up" if event["access"] in OPEN else "news" if event["access"] == "event" else "down"
        dots += f'<i class="{kind}{" fallen" if name in fallen else ""}" data-dot="{name}" style="left:{x_of[name] / total * 100:.2f}%"></i>'
    return (
        f'<div class="tl-scrub"><div class="tl-dots" aria-hidden="true">{dots}</div>'
        '<span class="tl-tip" aria-hidden="true" hidden></span>'
        '<input type="range" min="0" max="1000" value="0" aria-label="Move through the timeline"></div>'
    )


def render_eras():
    """Quick-jump chapter pills in the control bar."""
    buttons = "".join(
        f'<button type="button" data-era="{chapter["id"]}"><span>{chapter["years"]}</span></button>'
        for chapter in CHAPTERS
    )
    return f'<div class="tl-eras" role="group" aria-label="Jump to era">{buttons}</div>'


def render_parts():
    head = "".join(f'<th scope="col">{model["name"]}<small>{model["maker"]}</small></th>' for model in MODELS)
    rows = ""
    for part in PARTS:
        cells = "".join(
            '<td><span class="yes" aria-hidden="true"></span><span class="sr-only">Yes</span></td>' if quote
            else '<td><span class="sr-only">Not stated</span></td>'
            for quote in part["cells"]
        )
        rows += (
            f'<tr><th scope="row"><a href="{ARXIV}{part["aid"]}">{part["name"]}</a><small>{part["job"].capitalize()}. '
            f'{part["by"]}, {part["year"]}</small></th>{cells}</tr>'
        )
    return (
        '<div class="tl-table" tabindex="0" role="group" aria-label="Which open papers each model uses"><table>'
        f'<thead><tr><th scope="col">Part, and who published it</th>{head}</tr></thead><tbody>{rows}</tbody></table></div>'
    )


def nav(current=True):
    here = ' aria-current="page"' if current else ""
    return (
        f'<a href="../#papers">Papers</a><a href="../guides/">Guides</a><a href="./"{here}>Timeline</a>'
        '<a href="../#calculators">Calculators</a><a href="../about/">About</a>'
    )


def main():
    github = re.search(r'<svg viewBox="0 0 24 24" width="18".*?</svg>', (ROOT / "scripts/build_series.py").read_text(encoding="utf-8")).group()
    oss = MODELS.index(next(model for model in MODELS if model["name"] == "gpt-oss"))
    assert all(part["cells"][oss] for part in PARTS), "the parts copy says gpt-oss uses every part in the table"
    assert not any("OpenAI" in part["by"] for part in PARTS), "the parts copy says none of them came from OpenAI"
    assert len(PARTS) == 8, "the parts copy says eight"
    shared, fallen, silent = without_open_work()
    opening = '''<h1>How language models got here</h1>
<div class="under"><p>Each colored lane is a lab. Open papers and open models point up. Closed models and news point down. Click any moment to trace what it was built on—or what grew out of it.</p>
<button type="button" class="tl-play" data-play><span aria-hidden="true">▶</span> Play the story</button></div>'''
    ending = f'''<h2>Now take the open work away</h2>
<div class="under"><p>{len(shared)} of these {len(EVENTS)} moments are papers or models that others could build on. {len(fallen)} of the {len(fallen) + silent} closed models rest on them. See what happens without them.</p>
<button type="button" class="tl-play" data-away aria-pressed="false">Take it away</button></div>'''
    poster, x_of, total = render(opening, ending)
    numbers, record = {}, {"tokens": 0, "price": 0}
    chapter_meta = []
    for chapter in CHAPTERS:
        first_id = chapter["events"][0]["id"]
        chapter_meta.append({"id": chapter["id"], "x": round(x_of[first_id]), "first": first_id})
        for event in chapter["events"]:
            name = event["id"]
            record = {"tokens": event.get("context", record["tokens"]), "price": event.get("price", record["price"])}
            numbers[name] = {
                "x": round(x_of[name]), "year": event["date"][:4], "name": POSTER[name][0], **record, "from": event["built_on"],
                "open": event["access"] in OPEN, "falls": name in fallen, "era": chapter["id"],
            }
    away = (
        f"Without the {len(shared)} open works, {len(fallen)} closed models lose something they say they were built on. "
        f"The other {silent} are still here because this page has no stated source for them."
    )
    title = "Timeline: how language models got here · Open Pretraining"
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#F5F6F0">
<title>{title}</title>
<meta name="description" content="{DESCRIPTION}">
<link rel="canonical" href="https://openpretrain.ai/timeline/">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Open Pretraining">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{DESCRIPTION}">
<meta property="og:url" content="https://openpretrain.ai/timeline/">
<meta property="og:image" content="https://openpretrain.ai/assets/og-timeline.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../assets/mark.svg{VERSION}">
<link rel="stylesheet" href="../style.css{VERSION}"><link rel="stylesheet" href="../guides/guide.css{VERSION}"><link rel="stylesheet" href="timeline.css{TL_VERSION}">
<script defer src="timeline.js{TL_VERSION}"></script></head>
<body class="tl-page"><a href="#main" class="skip">Skip to content</a>
<header><div class="wrap top"><a class="brand" href="../" title="Open Pretraining Home"><img src="../assets/mark.svg{VERSION}" alt="" width="36" height="36">Open Pretraining</a>
<div class="trail" role="navigation" aria-label="Main"><a href="../">Home</a>{nav()}<a href="../#contribute">Contribute</a></div>
<a class="github" aria-label="Open Pretraining on GitHub" href="https://github.com/open-pretraining">{github}GitHub</a></div></header>
<main id="main">
<section class="tl-show" aria-label="Illustrated timeline">
<div class="tl-stage" id="tl-stage" tabindex="0" role="region" aria-label="Timeline poster. Scroll sideways, or use the left and right arrow keys.">
{poster}
</div>
<div class="tl-tree" hidden><p></p><div class="tl-tree-actions"><button type="button" data-flip hidden></button><button type="button" data-back>Back to the timeline</button></div></div>
<div class="tl-bar" id="tl-bar" hidden>
<div class="tl-buttons"><button type="button" class="tl-play" data-play><span aria-hidden="true">▶</span> Play</button><button type="button" class="tl-speed" data-speed aria-label="Playback speed" title="Toggle playback speed">1×</button><button type="button" data-step="-1" aria-label="Previous moment">←</button><button type="button" data-step="1" aria-label="Next moment">→</button></div>
<p class="year"><span class="sr-only">Year </span><b data-now="year"></b></p>
<p>Reads at once<b data-now="reading">–</b></p>
<p>One dollar reads<b data-now="dollar">–</b></p>
<button type="button" class="tl-away" data-away aria-pressed="false">Take the open work away</button>
{render_scrubber(x_of, total, fallen)}
{render_eras()}
<p class="tl-status" role="status" data-away-text="{away}"></p>
</div>
<ol class="tl-cards" id="tl-cards">
{"".join(map(render_card, EVENTS.values()))}
</ol>
<script type="application/json" id="tl-data">{json.dumps({"total": total, "road": ROAD_Y, "events": numbers, "chapters": chapter_meta}, separators=(",", ":"))}</script>
</section>
<section class="tl-after" id="parts"><div class="guide-wrap">
<h2>One parts list, four rivals</h2>
<p>When OpenAI opened a model in 2025, its paper listed the parts. It uses all eight below. None of them came from OpenAI. They came from Google, from universities in Edinburgh, Zurich and Geneva, from a company in Shenzhen, and from two small open-research groups.</p>
{render_parts()}
<p class="tl-note">A dot means that model’s own paper says it uses the part. A blank means the paper doesn’t say. GPT-4 has no column because its report gives “no further details.”</p>
<h3>It runs both ways</h3>
<p>OpenAI gave as well as took. Its GPT papers set the recipe, its scaling paper told everyone how big to build, and its PPO became DeepSeek’s GRPO. DeepSeek’s compressed memory is now in Moonshot’s Kimi, and Moonshot’s work on Muon is in DeepSeek’s V4.</p>
<p>Closed products pushed the field too. ChatGPT showed what people wanted, and price competition made it cheap. But a closed model can only be used. A published idea can be checked, fixed and built on by people its authors never met.</p>
<h3>Add to it</h3>
<p><a href="../#papers">Browse the papers</a>, <a href="../guides/">learn how the parts work</a>, or <a href="{ISSUES}">tell us what we missed</a>.</p>
</div></section>
<section class="tl-after tl-method" id="method"><div class="guide-wrap">
<h2>How we measured</h2>
<p><b>The road</b> shows the largest context window among the models on this page. Its width uses a log scale. The pages and novels in it are drawn one for one, at three quarters of a word per token, 384 words a page and 75,000 words a novel.</p>
<p><b>The red bar</b> is the lowest list price to read a million tokens with any model on this page that is at least as capable as GPT-3. It is to scale down to $2. After that the true bar would be thinner than the line we draw.</p>
<p><b>A lane</b> starts at a lab’s first entry on this page. “Everyone else” holds universities, smaller companies and people working on their own.</p>
<p><b>Spacing</b> follows the order of events, not the calendar. The big circle for GPT-3 and the coin for DeepSeek-V3 are to scale with the small dots beside them.</p>
<p>This is a selection. It leaves out many models and papers that mattered. “Built on” lists only links that the later work states itself.</p>
<p>Claude, made by Anthropic, drafted this page, and two entries are about Anthropic. A <a href="https://github.com/open-pretraining/open-pretraining.github.io/blob/main/scripts/check_timeline.py">script</a> checks every quoted source. Updated {date.fromisoformat(UPDATED):%B} {date.fromisoformat(UPDATED).day}, {UPDATED[:4]}.</p>
</div></section>
</main>
<footer><div class="wrap bottom"><a href="../" class="brand"><img src="../assets/mark.svg{VERSION}" alt="" width="30" height="30">Open Pretraining</a>
{nav(False)}<a href="../sitemap/">Site map</a><a href="../#contribute">Contribute</a><a href="{ISSUES}">Report a correction ↗</a><a href="https://tryardent.com">By Ardent ↗</a></div></footer>
</body></html>
''', encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)} ({len(EVENTS)} events)")


if __name__ == "__main__":
    main()
