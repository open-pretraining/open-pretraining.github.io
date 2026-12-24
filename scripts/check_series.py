"""Exercise the published HTML across all 6 Elevator Guides + Dragon 8 GB Capstone."""

from math import isclose, log
import json
import re
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000/"


def _dragon_vocab_emb_share(V, d, tied=True):
    backbone = 122 * d * d + 25 * d
    emb = (1 if tied else 2) * V * d
    return (100 * emb) / (backbone + emb)


def _dragon_vram_peak(B, S, vK, muon=True, ckpt=True, chunk_ce=True):
    # Exact BF16 estimator matching open-pretrain/scripts/dragon_train.py (dragon-8gb)
    V, L, d, d_ff = vK * 1024, 12, 640, 2752
    muonN, normsN, embN = 75202560, 17536, V * d
    adamN = embN + normsN
    static_gb = (muonN * 12 + adamN * 16) / 1e9 if muon else ((muonN + adamN) * 16) / 1e9
    layer_act = (B * S * (10 * d + 3 * d_ff) * 2) / 1e9
    act_gb = (L * B * S * d * 2) / 1e9 + layer_act if ckpt else L * layer_act
    logit_rows = min(B * S, 256) if chunk_ce else B * S
    logits_gb = (2 * logit_rows * V * 4) / 1e9
    return static_gb + act_gb + logits_gb + 0.80


expected_dragon_labs = {
    "dragon_corpus": ((20 * 85.0) / (5.73 + 1500.0), (20 * 45.0) / 0.09),
    "dragon_vocab": (_dragon_vocab_emb_share(16384, 768), _dragon_vocab_emb_share(128000, 768)),
    "dragon_vram": (_dragon_vram_peak(4, 1024, 16), _dragon_vram_peak(16, 2048, 56)),
    "dragon_loop": (float(4 * 16 * 1024), float(2 * 64 * 1024)),
    "dragon_eval": ((2.4 / log(2)) / 3.6, (2.3 / log(2)) / 3.25),
}

expected_elevator_toys = {
    "pretrain_next",
    "pretrain_seesaw",
    "tok_sandbox",
    "tok_odometer",
    "attn_arcs",
    "attn_sticky",
    "opt_valley",
    "opt_ns5",
    "post_stages",
    "post_grpo",
    "pers_taste",
    "pers_coin",
}

# Cross-check canonical Dragon VRAM formula directly against synced dragon_specs.json
_repo_root = Path(__file__).resolve().parents[1]
_specs_path = _repo_root / "data" / "dragon" / "dragon_specs.json"
if _specs_path.exists():
    _specs = json.loads(_specs_path.read_text(encoding="utf-8"))
    _canon_bf16 = _specs["vram_scenarios"]["dragon_8gb_canonical_muon"]["bf16"]["total_est_gb"]
    assert isclose(_dragon_vram_peak(4, 1024, 16), _canon_bf16, rel_tol=1e-3), (
        _dragon_vram_peak(4, 1024, 16),
        _canon_bf16,
    )

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)

    page.goto(base)
    page.click('nav a[href="guides/"]')
    urls = page.locator("a.chapter").evaluate_all("links=>links.map(a=>a.href)")
    assert len(urls) == 7, urls
    assert page.locator(".starter-row").count() == 0, "Jump-link wall should be removed"
    assert page.locator("#guide-start-bar a[href='pretraining/']").count() >= 1
    assert page.locator("#guides-resume-btn").count() == 1

    # Verify legacy /by-the-numbers/ and /manifesto/ redirect cleanly
    page.goto(base + "by-the-numbers/optimizers/")
    page.wait_for_url("**/guides/optimizers/**")
    page.goto(base + "manifesto/")
    page.wait_for_url("**/about/**")

    # Verify XML sitemap and robots.txt
    sm_root = ET.fromstring((_repo_root / "sitemap.xml").read_text(encoding="utf-8"))
    sm_locs = [el.text for el in sm_root.iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
    assert len(sm_locs) == 14, sm_locs
    assert "https://openpretrain.ai/timeline/" in sm_locs
    assert "https://openpretrain.ai/guides/" in sm_locs
    assert "https://openpretrain.ai/guides/read-chinchilla/" in sm_locs
    assert "https://openpretrain.ai/playground/" in sm_locs
    assert "https://openpretrain.ai/guides/personalization/" in sm_locs
    assert "https://openpretrain.ai/sitemap/" in sm_locs
    assert "Sitemap: https://openpretrain.ai/sitemap.xml" in (_repo_root / "robots.txt").read_text(encoding="utf-8")

    for width in (1280, 820, 390, 320):
        seen_labs = set()
        seen_toys = set()
        page.set_viewport_size({"width": width, "height": 850})
        for url in [base + "about/", base + "guides/", base + "guides/read-chinchilla/", base + "playground/", base + "sitemap/", *urls]:
            page.goto(url)
            page.evaluate("document.fonts.ready")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (
                width,
                url,
                page.evaluate("document.documentElement.scrollWidth"),
                page.evaluate("innerWidth"),
            )
            assert page.evaluate(
                """[...document.links].every(a=>a.pathname!==location.pathname||!a.hash||document.getElementById(a.hash.slice(1)))"""
            ), url
            if url not in urls:
                continue

            assert "build and verify" in page.inner_text("#verified")
            assert page.locator("#sources li").count() >= 10, url
            assert page.locator("#guide-refs").count() == 1, url
            assert page.locator(".question").count() >= 3, url

            if url.endswith("/how-to-pretrain-your-dragon/"):
                # === DRAGON 8 GB CAPSTONE CHECKS ===
                assert page.locator(".debate-box").count() >= 3, url
                assert page.locator(".tl li").count() >= 5, url
                assert page.locator(".open-card").count() >= 4, url

                open_btns = page.locator("[data-opening] [data-open-idx]")
                assert open_btns.count() == 3
                for i in range(3):
                    open_btns.nth(i).click()
                    assert page.locator("[data-opening] .op-v1").inner_text().strip()

                hero_svg = page.locator(".hero-svg")
                assert hero_svg.evaluate("el => el.children.length > 0"), url
                hero_cap = page.locator("[data-hero] .hero-lab-caption").inner_text()
                assert "16.3h projected" in hero_cap, hero_cap
                for btn in page.locator("[data-hero] [data-hg]").all():
                    btn.click()
                    assert "NaN" not in page.locator("[data-hero]").inner_text()
                    assert "Infinity" not in page.locator("[data-hero]").inner_text()

                hr = page.locator("[data-hatchling-runs]")
                assert hr.count() == 1
                assert hr.locator(".run-svg").evaluate("el => el.children.length > 0")
                for rid in ("timemachine", "lr_explosion", "memorization", "baseline"):
                    hr.locator(f'[data-run-id="{rid}"]').click()
                    assert hr.locator("[data-run-sample]").inner_text().strip()
                    assert "NaN" not in hr.inner_text()

                # Short-attention-span controls on Dragon
                lab_count = page.locator(".tool.lab").count()
                assert page.locator(".part-tldr").count() == lab_count, url
                if width <= 820:
                    first_two = page.locator(".two").first
                    lab_top = first_two.locator(".tool.lab").evaluate("el => el.getBoundingClientRect().top")
                    prose_top = first_two.locator(".prose-col").evaluate("el => el.getBoundingClientRect().top")
                    assert lab_top < prose_top, (width, url, lab_top, prose_top)
                skim_btn = page.locator("nav.toc [data-skim-toggle]")
                skim_btn.click()
                assert page.evaluate("document.body.classList.contains('skim-mode')"), url
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (width, url, "skim")
                skim_btn.click()

                for pred in page.locator("[data-predict]").all():
                    p_btns = pred.locator("[data-p-idx]")
                    p_ans = int(pred.get_attribute("data-answer"))
                    p_btns.nth((p_ans + 1) % p_btns.count()).click()
                    assert pred.locator(".predict-reveal.shown").count() == 1
                    p_btns.nth(p_ans).click()
                    assert pred.locator(".predict-reveal").inner_text().startswith("Spot on.")

                for lab in page.locator(".tool.lab").all():
                    key = lab.get_attribute("id")
                    seen_labs.add(key)
                    start, trial = expected_dragon_labs[key]
                    value = lab.locator(".readout")
                    assert lab.locator(".lab-svg").evaluate("el => el.children.length > 0"), key
                    v0 = float(value.get_attribute("data-value"))
                    assert isclose(v0, start, rel_tol=1e-4), (key, v0, start)
                    lab.locator(".try").click()
                    v1 = float(value.get_attribute("data-value"))
                    assert isclose(v1, trial, rel_tol=1e-4), (key, v1, trial)
                    for toggle in lab.locator("[data-toggle]").all():
                        toggle.click()
                        txt = lab.inner_text()
                        assert "NaN" not in txt and "Infinity" not in txt, (key, "toggle")
                    for field in lab.locator('input[type="range"]').all():
                        for bound in ("min", "max"):
                            field.fill(field.get_attribute(bound))
                            txt = lab.inner_text()
                            assert "NaN" not in txt and "Infinity" not in txt, (key, bound)
                    lab.locator(".reset").click()
                    assert isclose(float(value.get_attribute("data-value")), v0, rel_tol=1e-4)
            else:
                # === ELEVATOR GUIDE CHECKS ===
                assert page.locator(".el-stop").count() == 5, url
                assert page.locator(".el-anchors div").count() == 3, url
                assert page.locator(".el-floor").count() >= 5, url
                assert page.locator(".eq-decoder .katex").count() >= 1, url
                assert page.locator(".eq-worked .katex").count() >= 1, url
                assert page.locator(".pb-card").count() >= 3, url
                assert page.locator(".jg").count() >= 4, url
                assert page.locator("[data-ewb]").count() == 1, url

                for toy in page.locator("[data-etoy]").all():
                    tid = toy.get_attribute("data-etoy")
                    seen_toys.add(tid)
                    assert toy.locator(".toy-body").inner_text().strip() or toy.locator("svg").count() > 0, tid
                    for b in toy.locator("button").all():
                        # Skip play animations that loop; still test all state switches
                        if "Animate" in b.inner_text():
                            continue
                        b.click()
                        txt = toy.inner_text()
                        assert "NaN" not in txt and "Infinity" not in txt, (tid, b.inner_text())
                    for field in toy.locator('input[type="range"]').all():
                        for bound in ("min", "max"):
                            field.fill(field.get_attribute(bound))
                            txt = toy.inner_text()
                            assert "NaN" not in txt and "Infinity" not in txt, (tid, bound)
                            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (width, tid, bound)

                # Exercise the open Floor 3 By-the-Numbers Workbench card
                wb = page.locator("[data-ewb]").first
                for b in wb.locator("button").all():
                    b.click()
                    txt = wb.inner_text()
                    assert "NaN" not in txt and "Infinity" not in txt, ("wb", url, b.inner_text())
                for field in wb.locator('input[type="range"]').all():
                    for bound in ("min", "max"):
                        field.fill(field.get_attribute(bound))
                        txt = wb.inner_text()
                        assert "NaN" not in txt and "Infinity" not in txt, ("wb", url, bound)
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (width, url, "wb")

                # Skim mode extended to every Elevator guide: one idea, one interaction, one check, then optional depth
                full_h = page.evaluate("document.documentElement.scrollHeight")
                skim_btn = page.locator("nav.toc [data-skim-toggle]")
                assert skim_btn.count() == 1, url
                skim_btn.click()
                assert page.evaluate("document.body.classList.contains('skim-mode')"), url
                skim_h = page.evaluate("document.documentElement.scrollHeight")
                assert skim_h < full_h * 0.55, (width, url, skim_h, full_h)
                assert page.locator("#f0 [data-etoy]").is_visible(), (width, url)
                assert page.locator("#f1 .el-floor-depth").is_hidden(), (width, url)
                assert page.locator("#estimates .question").nth(0).is_visible(), (width, url)
                assert page.locator("#estimates .question").nth(1).is_hidden(), (width, url)
                page.locator("#f1 [data-skim-expand]").click()
                assert page.locator("#f1 .el-floor-depth").is_visible(), (width, url)
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (width, url, "skim")
                skim_btn.click()

            for q in page.locator(".question").all():
                choices = q.locator("button")
                answer = int(q.get_attribute("data-answer"))
                for i in ((answer + 1) % choices.count(), answer):
                    choices.nth(i).click()
                    assert (
                        q.locator(".answer")
                        .inner_text()
                        .startswith("Correct." if i == answer else "The answer is ")
                    )
                    assert q.locator(".correct").count() == 1

        assert seen_labs == set(expected_dragon_labs), (seen_labs, set(expected_dragon_labs))
        assert seen_toys == expected_elevator_toys, (seen_toys, expected_elevator_toys)
        assert not errors, errors
        print(
            f"All 6 Elevator Guides ({len(seen_toys)} interactive toys) + Dragon Capstone ({len(seen_labs)} labs + scrubber), quizzes, layout & anchors passed at",
            width,
            flush=True,
        )

    # Numbers the guides quote in prose must match what the demos compute
    np = browser.new_page(viewport={"width": 1280, "height": 850})
    np.goto(base + "guides/optimizers/", wait_until="networkidle")
    canyon = np.locator("#toy-opt_valley")
    for angle, steps in (("45", ("14", "13", "10")), ("0", ("14", "7", "10"))):
        canyon.locator(f'[data-rot="{angle}"]').click()
        got = tuple(re.findall(r"(\d+) steps", canyon.locator("[data-ov-stats]").inner_text()))
        assert got == steps, ("SGD, AdamW, Muon steps", angle, got)
    np.evaluate("document.querySelectorAll('details').forEach((d) => (d.open = true))")
    memory = np.locator("[data-ewb='wb_optimizers']")
    for name, saved in (("Llama 3", "21.7%"), ("70B", "24.3%")):
        memory.locator("button", has_text=name).click()
        assert saved in memory.inner_text(), (name, saved)

    # Under a causal mask "it" sees the same words in both sentences, so the arcs must match
    np.goto(base + "guides/attention-and-kernels/", wait_until="networkidle")
    arcs = np.locator("#toy-attn_arcs")
    arcs.locator('[data-causal="1"]').click()
    masked = []
    for i in (0, 1):
        arcs.locator(f'[data-aa="{i}"]').click()
        masked.append(re.findall(r"\d+%", arcs.locator("[data-aa-svg]").inner_html()))
    assert masked[0] and masked[0] == masked[1], masked
    np.close()

    # Verify local progress persistence across reloads (labs, quizzes, last-read guide, Resume learning)
    persist_ctx = browser.new_context(viewport={"width": 1280, "height": 850})
    pp = persist_ctx.new_page()
    perrors = []
    pp.on("pageerror", lambda exc: perrors.append(str(exc)))
    pp.goto(base + "guides/how-to-pretrain-your-dragon/", wait_until="networkidle")
    pp.locator("#dragon_corpus .try").click()
    assert pp.inner_text("[data-lab-progress]") == "1 / 5 labs"
    pp.locator(".question").first.locator("button").first.click()
    first_ans = pp.locator(".question").first.locator(".answer").inner_text()
    pp.reload(wait_until="networkidle")
    assert pp.inner_text("[data-lab-progress]") == "1 / 5 labs"
    assert pp.locator("#dragon_corpus.explored").count() == 1
    assert pp.locator(".question").first.locator(".answer").inner_text() == first_ans

    pp.goto(base + "guides/pretraining/", wait_until="networkidle")
    pp.locator("[data-etoy='pretrain_next'] button").first.click()
    assert pp.inner_text("[data-lab-progress]") == "1 / 3 labs"
    pp.locator(".question").first.locator("button").nth(1).click()
    pp.reload(wait_until="networkidle")
    assert pp.inner_text("[data-lab-progress]") == "1 / 3 labs"
    assert pp.locator(".question").first.locator(".answer").inner_text().startswith("Correct.")

    pp.goto(base + "guides/", wait_until="networkidle")
    assert "How Pretraining Actually Works" in pp.inner_text("#guides-resume-btn")
    assert "pretraining/" in (pp.get_attribute("#guides-resume-btn", "href") or "")
    pp.goto(base, wait_until="networkidle")
    assert not pp.locator("#resume-bar").is_hidden()
    assert "How Pretraining Actually Works" in pp.inner_text("#resume-bar")
    assert not perrors, perrors
    persist_ctx.close()

    # Verify blocked localStorage / sessionStorage resilience across guides
    blocked_ctx = browser.new_context(viewport={"width": 390, "height": 844})
    blocked_ctx.add_init_script(
        """
        const deny = () => { throw new DOMException('Blocked', 'SecurityError'); };
        Object.defineProperty(window, 'localStorage', { get: deny, configurable: true });
        Object.defineProperty(window, 'sessionStorage', { get: deny, configurable: true });
        """
    )
    bp = blocked_ctx.new_page()
    berrors = []
    bp.on("pageerror", lambda exc: berrors.append(str(exc)))
    for b_url in (
        base + "guides/",
        base + "guides/pretraining/",
        base + "guides/how-to-pretrain-your-dragon/",
    ):
        bp.goto(b_url, wait_until="networkidle")
        if bp.locator("nav.toc [data-skim-toggle]").count():
            bp.locator("nav.toc [data-skim-toggle]").click()
            assert bp.evaluate("document.body.classList.contains('skim-mode')")
            bp.locator("nav.toc [data-skim-toggle]").click()
    assert not berrors, berrors
    blocked_ctx.close()
    print("Local progress persistence, Resume learning, skim mode & blocked-storage checks passed", flush=True)

    browser.close()
