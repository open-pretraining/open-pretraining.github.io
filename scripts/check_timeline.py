"""Check the timeline's data, its cited quotes, and the rendered page.

python3 scripts/check_timeline.py                         # data only, no network
python3 scripts/check_timeline.py --sources               # finds every quote on its live page; needs pdftotext
python3 scripts/check_timeline.py http://localhost:8000/  # drives the page in Chrome; needs Playwright
"""

import html
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock

from timeline_data import ARXIV, AR5IV, CHAPTERS, MODELS, PARTS, WAYBACK

ARCHIVE_TURN = Lock()  # the Web Archive refuses connections when asked for several pages at once
EVENTS = [event for chapter in CHAPTERS for event in chapter["events"]]


def squash(text):
    """Reduce text to comparable characters: no tags, no spaces, plain quotes and hyphens."""
    text = re.sub(r"(?is)<(script|style|svg)\b.*?</\1>", "", text)
    text = html.unescape(re.sub(r"</?[a-zA-Z!][^>]*>", "", text))
    text = text.translate(str.maketrans("’‘“”‑–\u00a0", "''\"\"-- "))
    return re.sub(r"[\s\u200b\u2060]+", "", text)


def fetch(url):
    """Return the page as text. Raises if it cannot be fetched."""
    with tempfile.TemporaryDirectory() as folder:
        body = Path(folder) / "body"
        subprocess.run(
            ["curl", "-sSfL", "--compressed", "--retry", "4", "--retry-delay", "4", "-m", "50", "-A", "Mozilla/5.0 (compatible; fact-check)", "-o", body, url],
            check=True, capture_output=True, text=True,
        )
        if body.read_bytes()[:5] == b"%PDF-":
            return subprocess.run(["pdftotext", body, "-"], check=True, capture_output=True, text=True).stdout
        return body.read_text(encoding="utf-8", errors="replace")


def check_structure():
    seen = set()
    context, price = 0, float("inf")
    for previous, event in zip([None, *EVENTS], EVENTS):
        name = event["id"]
        assert name not in seen, f"duplicate id {name}"
        assert previous is None or previous["date"] <= event["date"], f"{name} is out of order"
        assert event["access"] in {"paper", "weights", "closed", "event"}, name
        assert set(event["built_on"]) <= seen, f"{name} builds on something later or missing"
        assert event["sources"] and all(quotes for _, _, quotes in event["sources"]), f"{name} has an unquoted source"
        assert event.get("context", context + 1) > context, f"{name} is not a context record"
        assert event.get("price", 0) < price, f"{name} is not a price record"
        context, price = event.get("context", context), event.get("price", price)
        seen.add(name)
    assert all(len(part["cells"]) == len(MODELS) for part in PARTS)


def wanted_quotes():
    """Map each cited URL to the (where, quote) pairs it must contain."""
    wanted = {}
    for event in EVENTS:
        for label, url, quotes in event["sources"]:
            wanted.setdefault(url, []).extend((event["id"], quote) for quote in quotes)
            # An arXiv event dated by its paper must carry the v1 submission date.
            if url.startswith(ARXIV) and label == event["sources"][0][0]:
                year, month, day = event["date"].split("-")
                names = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
                wanted[url].append((event["id"], f"{int(day)} {names[int(month) - 1]} {year}"))
    for part in PARTS:
        wanted.setdefault(AR5IV + part["aid"], []).append((part["name"], part["by_quote"]))
        for model, quote in zip(MODELS, part["cells"]):
            if quote:
                wanted.setdefault(model["url"], []).append((f'{part["name"]} in {model["name"]}', quote))
    return wanted


def check_url(item):
    url, claims = item
    try:
        if url.startswith(WAYBACK):
            with ARCHIVE_TURN:
                page = squash(fetch(url))
        else:
            page = squash(fetch(url))
    except subprocess.CalledProcessError as error:
        return [f"UNREACHABLE {url}: {error.stderr.strip() or error}"]
    return [f"{where}: {quote!r} is not in {url}" for where, quote in claims if squash(quote).lower() not in page.lower()]


def check_page(base):
    from playwright.sync_api import sync_playwright

    overlaps = """() => {
      const hits = [];
      for (const side of ['up', 'down']) {
        const boxes = [...document.querySelectorAll(`.mark.${side}`)].map(mark =>
          [mark.dataset.id, ...[...mark.querySelectorAll('.say > *, .art')].map(el => el.getBoundingClientRect())]);
        boxes.forEach(([name, ...parts], i) => boxes.slice(i + 1, i + 3).forEach(([other, ...others]) => {
          if (parts.some(a => others.some(b => a.right > b.left && b.right > a.left && a.bottom > b.top && b.bottom > a.top))) hits.push(`${name} / ${other}`);
        }));
      }
      const shelves = [...document.querySelectorAll('.shelf')].map(el => el.getBoundingClientRect());
      shelves.slice(1).forEach((box, i) => { if (box.left < shelves[i].right) hits.push(`shelf ${i + 1}`); });
      const boxes = query => [...document.querySelectorAll(query)].map(el => [el.textContent, el.getBoundingClientRect()]);
      const meet = (a, b) => a.right > b.left && b.right > a.left && a.bottom > b.top && b.bottom > a.top;
      const poster = document.querySelector('.poster').getBoundingClientRect();
      const words = boxes('.mark .say > *'), pins = boxes('.pin');
      words.forEach(([text, box]) => { if (box.top < poster.top + 4 || box.bottom > poster.bottom) hits.push(`cut off: ${text}`); });
      boxes('.ground .lab, .ground .amount, .shelf .t').forEach(([text, box]) => { if (pins.some(([, pin]) => meet(box, pin))) hits.push(`line through: ${text}`); });
      boxes('.ground .price').forEach(([text, box]) => words.forEach(([word, other]) => { if (meet(box, other)) hits.push(`${text} / ${word}`); }));
      boxes('.era h2, .tale').forEach(([text, box]) => { if (pins.some(([, pin]) => meet(box, pin)) || words.some(([, word]) => meet(box, word))) hits.push(`heading: ${text.slice(0, 30)}`); });
      return hits;
    }"""
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        for width in (1280, 900, 390, 320):
            page = browser.new_page(viewport={"width": width, "height": 850}, reduced_motion="reduce")
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
            page.goto(base + "timeline/", wait_until="networkidle")
            assert page.locator(".mark").count() == page.locator(".tl-card").count() == len(EVENTS)
            assert page.evaluate("document.documentElement.scrollWidth") <= width, f"page overflows at {width}px"
            broken = page.evaluate(
                "[...document.querySelectorAll('main a[href^=\"#\"]')].map(a => a.hash.slice(1)).filter(id => !document.getElementById(id))"
            )
            assert not broken, broken
            assert not page.evaluate(overlaps), page.evaluate(overlaps)

            # The bar must show each moment's own records when the slider reaches it.
            for name, year, reading, dollar in (
                ("adam", "2014", "–", "–"), ("gpt1", "2018", "384 words", "–"), ("chatgpt", "2022", "1,540 words", "37,500 words"),
                ("claude100k", "2023", "75,000 words", "375,000 words"), ("k3", "2026", "7.5 million words", "20 million words"),
            ):
                page.evaluate(
                    """name => {
                      const { total, events } = JSON.parse(document.getElementById('tl-data').textContent);
                      const slider = document.querySelector('.tl-scrub input');
                      slider.value = events[name].x / total * 1000;
                      slider.dispatchEvent(new Event('input'));
                    }""",
                    name,
                )
                page.wait_for_function(
                    "want => ['year', 'reading', 'dollar'].every((key, i) => document.querySelector(`[data-now=${key}]`).textContent === want[i])",
                    arg=[year, reading, dollar], timeout=3000,
                )
                assert page.locator(".tl-card.now").get_attribute("id") == name

            page.locator('.mark[data-id="chatgpt"]').click()
            assert page.inner_text(".tl-tree p") == "ChatGPT stands on 10 earlier steps. 8 of them are open."
            assert page.locator(".mark.lit").count() == 11
            # No lit mark should be placed outside [0, total] even on 320px/390px screens.
            assert page.evaluate("""() => {
              const stage = document.getElementById('tl-stage');
              const poster = stage.querySelector('.poster').getBoundingClientRect();
              return [...stage.querySelectorAll('.mark.lit')].every(el => {
                const r = el.getBoundingClientRect();
                return r.left >= poster.left - 2 && r.right <= poster.right + 2;
              });
            }"""), f"traced mark clipped outside poster at {width}px"
            # Flip to descendants ("What it led to") and also test clicking a root node (Attention).
            page.locator(".tl-tree [data-flip]").click()
            assert page.inner_text(".tl-tree p").startswith("ChatGPT leads to ")
            page.locator("#tl-stage").press("Escape")
            assert page.locator(".tl-tree").is_hidden() and page.locator(".mark.lit").count() == 0
            page.locator('.mark[data-id="attention"]').click()
            assert page.inner_text(".tl-tree p").startswith("Attention leads to ")
            assert page.locator(".mark.lit").count() > 20
            page.locator("#tl-stage").press("Escape")
            assert page.locator(".tl-tree").is_hidden() and page.locator(".mark.lit").count() == 0
            # Era jump pill & speed toggle
            page.locator('.tl-eras button[data-era="catchup"]').click()
            assert page.locator(".tl-card.now").get_attribute("id") == "grpo"
            page.locator("[data-speed]").click()
            assert page.inner_text("[data-speed]") == "2×"
            page.locator("[data-speed]").click()
            assert page.inner_text("[data-speed]") == "1×"
            page.locator(".tl-bar [data-away]").click()
            hidden = page.evaluate("[...document.querySelectorAll('.mark')].filter(m => getComputedStyle(m).opacity === '0').length")
            assert hidden == sum(event["access"] in {"paper", "weights"} for event in EVENTS), hidden
            page.locator(".tl-bar [data-away]").click()
            page.locator("#tl-stage").press("ArrowRight")
            assert not errors, errors
            page.close()
            print("Timeline page passed at", width)

        # Motion: the opening rewind, play and pause.
        page = browser.new_page(viewport={"width": 1280, "height": 850})
        page.goto(base + "timeline/", wait_until="networkidle")
        left = "document.getElementById('tl-stage').scrollLeft"
        page.wait_for_function(f"{left} === 0 && document.querySelector('.tl-stage.moving')", timeout=8000)
        page.click(".tl-bar [data-play]")
        page.wait_for_function(f"{left} > 150", timeout=5000)
        page.click(".tl-bar [data-play]")
        paused = page.evaluate(left)
        page.wait_for_timeout(300)
        assert page.evaluate(left) == paused, "pause did not stop the poster"
        page.goto(base + "timeline/#gpt4", wait_until="networkidle")
        page.reload(wait_until="networkidle")
        assert page.inner_text(".tl-tree p").startswith("GPT-4 stands on") and page.evaluate("scrollY") == 0
        page.close()

        # Without JavaScript every entry is still on the page.
        page = browser.new_context(java_script_enabled=False).new_page()
        page.goto(base + "timeline/")
        assert page.locator(".tl-card:visible").count() == len(EVENTS) and page.locator(".tl-bar").is_hidden()
        browser.close()
        print("Timeline motion, links and no-script view passed")


if __name__ == "__main__":
    check_structure()
    print(f"{len(EVENTS)} events and {len(PARTS)} parts are well formed")
    if "--sources" in sys.argv[1:]:
        wanted = wanted_quotes()
        with ThreadPoolExecutor(8) as pool:
            problems = [line for lines in pool.map(check_url, wanted.items()) for line in lines]
        print("\n".join(problems))
        total = sum(map(len, wanted.values()))
        if problems:
            unreachable = sum(line.startswith("UNREACHABLE") for line in problems)
            sys.exit(f"{len(problems) - unreachable} quotes missing, {unreachable} pages unreachable, of {total} quotes on {len(wanted)} pages")
        print(f"{total} quotes found on {len(wanted)} pages")
    for base in sys.argv[1:]:
        if base.startswith("http"):
            check_page(base)
