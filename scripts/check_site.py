"""Smoke-test a preview or deployment with Playwright and local Chrome."""

import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000/"
root = Path(__file__).resolve().parents[1]
records = json.loads((root / "papers.json").read_text())
corpus = [
    json.loads(line) for line in (root / "abstracts.jsonl").read_text().splitlines()
]
assert len(records) == len(corpus) > 0
ids = {row["arxiv_id"] for row in records}
assert len(ids) == len(records)
text = (root / "abstracts.txt").read_text()
for record, item in zip(records, corpus):
    assert record["arxiv_id"] == item["arxiv_id"]
    assert record["abstract"] == item["abstract"] and item["abstract"] in text
    assert record.get("tldr", "").strip(), record["arxiv_id"]
    assert record.get("why_it_matters", "").strip(), record["arxiv_id"]
    assert item["abs_url"] == "https://arxiv.org/abs/" + item["arxiv_id"]
    assert item["abs_url"] in text
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page(permissions=["clipboard-read", "clipboard-write"])
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on(
        "response",
        lambda response: (
            errors.append(response.url) if response.status >= 400 else None
        ),
    )
    page.goto(url, wait_until="networkidle")
    page.wait_for_selector(".paper-row")
    assert int(page.inner_text("#count")) == len(records)

    # Homepage primary journey: 3 hero actions, dragon artwork, concrete subtitle, no competing strips
    assert page.locator("#dragon-stage .dragon-hero-img").count() == 1
    hero_copy = page.inner_text("#hero p")
    assert "Learn how language models are trained" in hero_copy
    assert "contraband" not in hero_copy.lower()
    assert page.locator("#start-strip").count() == 0
    assert page.locator("#new-strip").count() == 0
    hero_hrefs = page.locator("#hero .actions a").evaluate_all(
        "els => els.map(a => a.getAttribute('href'))"
    )
    assert hero_hrefs == [
        "guides/pretraining/",
        "guides/how-to-pretrain-your-dragon/",
        "#papers",
    ], hero_hrefs

    # Persistent underlines on inline links (Lighthouse link-in-text-block)
    underline = page.evaluate(
        """() => {
            const links = [...document.querySelectorAll('main p a:not(.btn)')];
            return links.length > 0 && links.every(a => getComputedStyle(a).textDecorationLine.includes('underline'));
        }"""
    )
    assert underline, "Inline prose links must have persistent underlines"

    # Mobile first interaction at 390px: hero fits cleanly within the first screen
    page.set_viewport_size({"width": 390, "height": 844})
    hero_bottom = page.locator("#hero").evaluate("el => el.getBoundingClientRect().bottom")
    assert hero_bottom < 640, f"Mobile hero too tall at 390px: {hero_bottom}px"
    page.set_viewport_size({"width": 1280, "height": 850})

    # Bookmarking & local reading list persistence across reload
    page.locator(".save-btn").first.click()
    assert page.inner_text("#saved-pl-btn") == "Saved (1)"
    assert not page.locator("#resume-bar").is_hidden()
    page.reload(wait_until="networkidle")
    page.wait_for_selector(".paper-row")
    assert page.inner_text("#saved-pl-btn") == "Saved (1)"
    page.click("#saved-pl-btn")
    assert page.inner_text("#count") == "1"
    page.click('[data-playlist="all"]')
    page.locator(".save-btn.saved").first.click()
    assert page.inner_text("#saved-pl-btn") == "Saved (0)"

    page.keyboard.press("/")
    assert page.evaluate("document.activeElement.id") == "query"
    page.fill("#query", "2203.15556")
    assert page.inner_text("#count") == "1"
    row_text = page.locator(".paper-row").first.inner_text()
    assert "TL;DR:" in row_text and "Why it matters:" in row_text
    page.click(".paper-row")
    assert "tl;dr" in page.inner_text("#paper .brief-tldr").lower()
    assert "why it matters" in page.inner_text("#paper .brief-why").lower()
    assert page.inner_text("#paper .abs-text").strip()
    assert page.get_attribute("#paper a", "href") == "https://arxiv.org/abs/2203.15556"
    page.click("#cite")
    page.wait_for_function("document.querySelector('#cite').textContent==='Copied'")
    page.keyboard.press("Escape")

    # Plain-English family tree interactive explainer
    page.click("#lineage-box summary")
    page.locator('#lineage-box [data-paper-id="2205.14135"]').focus()
    assert "SRAM" in page.inner_text("#lineage-explain")
    page.click("#lineage-box summary")
    page.fill("#query", "no_such_article_12345")
    page.click("#reset")
    page.select_option("#sort", "new")
    for i in range(9):
        page.select_option("#topic", str(i))
        assert int(page.inner_text("#count")) == sum(p["topic"] == i for p in records)
    page.select_option("#topic", "")
    page.click('[data-step="1"]')
    assert "11–20" in page.inner_text("#pages")
    for ext in ("txt", "jsonl"):
        with page.expect_download() as result:
            page.click(f'a[download][href="abstracts.{ext}"]')
        assert (
            result.value.path().read_bytes()
            == (root / ("abstracts." + ext)).read_bytes()
        )
    routes = [
        "compute",
        "optimizer",
        "tokenizer",
        "attention",
        "rollouts",
        "personal",
        "dragon",
    ]
    for width in (1440, 1280, 1120, 820, 390, 320):
        page.set_viewport_size({"width": width, "height": 850})
        for route in [
            "",
            "about",
            "contribute",
            *["calculators/" + slug for slug in routes],
        ]:
            page.goto(url + "#" + route)
            page.wait_for_timeout(110)
            assert page.evaluate(
                "document.documentElement.scrollWidth <= innerWidth"
            ), (width, route)
            if width >= 1120 and route == "":
                tops = page.locator("nav a").evaluate_all(
                    "els => els.map(a => Math.round(a.getBoundingClientRect().top))"
                )
                assert len(tops) == 5 and len(set(tops)) == 1, (width, tops)
            if route.startswith("calculators/"):
                assert page.locator('#page a[href$=".md"]').count() == 0
                links = page.locator(
                    '#page a[href^="https://arxiv.org/abs/"]'
                ).evaluate_all("els=>els.map(a=>a.href)")
                assert links and all(link.rsplit("/", 1)[1] in ids for link in links)
                before = page.inner_text(".stats")
                assert "NaN" not in before and "Infinity" not in before
                page.locator(".inputs input").first.fill("0")
                assert "allowed range" in page.inner_text(".stats")
                page.click("#defaults")
                assert before == page.inner_text(".stats")
        print("Layout and calculator checks passed", width)
    page.goto(url + "#calculators/tokenizer")
    page.locator(".inputs input").first.fill("65536")
    assert "uint16" in page.inner_text(".stats")
    page.locator(".inputs input").first.fill("65537")
    assert "uint32" in page.inner_text(".stats")
    page.click(".hamburger")
    page.click('nav a[href="#contribute"]')
    page.wait_for_selector("#page h1:text('Contribute')")
    assert not errors, errors

    # Blocked localStorage / sessionStorage resilience on homepage
    blocked_ctx = browser.new_context()
    blocked_ctx.add_init_script(
        """
        const deny = () => { throw new DOMException('Blocked', 'SecurityError'); };
        Object.defineProperty(window, 'localStorage', { get: deny, configurable: true });
        Object.defineProperty(window, 'sessionStorage', { get: deny, configurable: true });
        """
    )
    bpage = blocked_ctx.new_page()
    berrors = []
    bpage.on("pageerror", lambda err: berrors.append(str(err)))
    bpage.goto(url, wait_until="networkidle")
    bpage.wait_for_selector(".paper-row")
    bpage.locator(".save-btn").first.click()
    assert bpage.inner_text("#saved-pl-btn") == "Saved (1)"
    assert not berrors, berrors
    blocked_ctx.close()

    browser.close()
print("Catalog, sources, downloads, dialogs and navigation passed")
