"use strict";
const paths = {
  book: "M12 6C9 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 2v14",
  down: "M12 4v16m-7-7 7 7 7-7",
  out: "M5 19 19 5M6 5h13v13",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5",
  sort: "M3 6h12M3 11h9M3 16h6M18 5v15m-4-4 4 4 4-4",
  filter: "M3 7h4m4 0h10M3 17h10m4 0h4M7 4v6h4V4zM13 14v6h4v-6z",
  chevron: "m6 9 6 6 6-6",
  right: "m9 6 6 6-6 6",
  left: "m15 6-6 6 6 6",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M5 5l14 14M5 19 19 5",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  graph: "M3 3v18h18M6 15l5-6 4 3 6-8",
  stack: "m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  data: "M4 6c0-5 16-5 16 0S4 11 4 6v12c0 5 16 5 16 0V6M4 12c0 5 16 5 16 0",
  token: "M9 4H4v16h5M15 4h5v16h-5M8 9h8M12 9v7",
  cpu: "M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3",
  model: "m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10",
  rl: "M18 5a8 8 0 0 0-14 6M2 5l2 6 6-2M6 19a8 8 0 0 0 14-6m2 6-2-6-6 2",
  user: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0",
  bookmark: "M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1z",
};
const topics = [
  "Data",
  "Tokenization",
  "Architecture",
  "Optimizers",
  "Scaling laws",
  "Systems",
  "Post-training",
  "Model reports",
  "Personalization",
];
const symbols = ["data", "token", "stack", "filter", "graph", "cpu", "rl", "model", "user"];
const colors = [
  "#45dfac",
  "#f5c173",
  "#ac99ff",
  "#ff9f83",
  "#52c4ff",
  "#63dcdf",
  "#ef94c7",
  "#82acff",
  "#ce9dea",
];
const starters = [
  "2001.08361",
  "1706.03762",
  "2203.15556",
  "2406.17557",
  "2205.14135",
  "2502.16982",
  "2407.21783",
  "2412.19437",
  "2305.13245",
  "1508.07909",
  "2305.18290",
  "2106.09685",
];
const playlists = {
  canon: [
    { id: "1706.03762", note: "self-attention, Q/K/V projections, and the Transformer block." },
    { id: "1711.05101", note: "why decoupled weight decay beats L2 regularization in adaptive optimizers." },
    { id: "2001.08361", note: "the power-law relationship between loss, parameters, tokens, and FLOPs." },
    { id: "2104.09864", note: "rotary position embeddings encoding relative distance in Q·K dot products." },
    { id: "2106.09685", note: "low-rank weight updates that adapt large models on a single GPU." },
    { id: "2203.15556", note: "the ~20 tokens-per-parameter compute-optimal scaling frontier." },
    { id: "2205.14135", note: "tiled SRAM attention turning O(N²) HBM traffic into exact O(N) memory." },
    { id: "2305.13245", note: "sharing K/V heads across query groups to cut inference KV cache 4–8×." },
    { id: "2305.18290", note: "closed-form preference alignment without a separate reward model." },
    { id: "2501.12948", note: "pure-RL verifiable reasoning emergence via GRPO without SFT warm-start." },
  ],
  dragon: [
    { id: "2406.17557", note: "web filtering and deduplication recipes that outperform raw Common Crawl." },
    { id: "2305.16264", note: "how many epochs you can repeat unique tokens before diminishing returns." },
    { id: "1508.07909", note: "byte-pair merging that turns raw text into a compact subword vocabulary." },
    { id: "2407.13623", note: "sizing vocabulary (~16k–32k for small models) so embeddings don't starve layers." },
    { id: "2205.14135", note: "fitting long context into 8 GB VRAM without materializing attention scores." },
    { id: "2305.13245", note: "cutting KV-cache memory during checkpoint evaluation and local generation." },
    { id: "2410.10989", note: "fused Triton RMSNorm, RoPE, SwiGLU, and chunked loss saving ~60% activation RAM." },
    { id: "2404.06395", note: "Warmup–Stable–Decay schedules so you can branch and anneal any checkpoint." },
    { id: "2502.16982", note: "Newton–Schulz orthogonalized matrix updates converging ~2× faster than AdamW." },
    { id: "2505.02222", note: "practical Muon+AdamW splits, learning-rate ratios, and wall-clock tradeoffs." },
  ],
  frontier: [
    { id: "2609.19969", note: "DeepSeek-V4.1-Flash pushing extreme FP4 KV-cache compression for long-horizon agent workloads." },
    { id: "2607.24653", note: "Moonshot AI's Kimi K3 open-frontier MoE model for deep reasoning and coding." },
    { id: "2607.02770", note: "Google's Gemma 4 open-weight dense & MoE multimodal models built for compute efficiency." },
    { id: "2606.19348", note: "DeepSeek-V4's million-token-context MoE architecture (1.6T/49B Pro & 284B/13B Flash)." },
    { id: "2601.07372", note: "DeepSeek Engram adding O(1) scalable N-gram lookup tables alongside MoE layers." },
    { id: "2603.15031", note: "Kimi Attention Residuals replacing equal-weight layer sums with learned depth attention." },
    { id: "2603.05451", note: "FlashAttention-4 asymmetric hardware pipelining co-designed for Blackwell GPUs." },
    { id: "2608.29188", note: "Diagnoses why RLVR shrinks pass@k diversity at the very first reasoning step." },
    { id: "2611.12832", note: "Shows FP4 pretraining can match BF16 loss curves while slowing acquisition of rare facts." },
    { id: "2612.10927", note: "Fixes stale momentum forgetting in Muon when switching pretraining data phases." },
  ],
};
const lineagePlain = {
  "1706.03762": {
    title: "Attention Is All You Need (2017)",
    plain: "Replaced slow word-by-word recurrence with self-attention so every word can look directly at every other word in parallel. That unlocked GPU scaling—at the cost of quadratic memory in sequence length.",
  },
  "2104.09864": {
    title: "RoPE / RoFormer (2021)",
    plain: "Instead of adding fixed position tags to words, RoPE rotates query and key vectors so their dot product naturally depends on how far apart two words sit—making long contexts generalize much better.",
  },
  "2205.14135": {
    title: "FlashAttention (2022)",
    plain: "Standard attention wrote huge N×N score matrices back and forth to slow GPU memory (HBM). FlashAttention computes exact attention in small tiles inside fast on-chip SRAM, cutting attention memory from O(N²) to O(N).",
  },
  "2305.13245": {
    title: "Grouped-Query Attention (2023)",
    plain: "During text generation, storing a separate Key/Value cache for every attention head fills GPU memory fast. GQA lets groups of query heads share one K/V head, slashing KV cache 4–8× with nearly identical accuracy.",
  },
  "2405.04434": {
    title: "DeepSeek-V2 MLA (2024)",
    plain: "Takes KV-cache compression a step further: compresses keys and values into a single tiny latent vector per token (cutting KV memory by ~93%) and reconstructs them on the fly during attention.",
  },
  "1711.05101": {
    title: "AdamW (2017)",
    plain: "Separates weight decay from adaptive gradient scaling so every parameter gets a stable step size without distorting regularization. Became the default optimizer for nearly a decade of LLM runs.",
  },
  "2404.06395": {
    title: "MiniCPM WSD Schedule (2024)",
    plain: "Cosine schedules force you to guess the final token count before step 1. Warmup-Stable-Decay holds the learning rate flat so you can branch any checkpoint and run a short cooldown on clean data whenever you want.",
  },
  "2502.16982": {
    title: "Muon is Scalable (2025)",
    plain: "Instead of scaling each weight independently like AdamW, Muon orthogonalizes whole 2D weight updates using 5 fast Newton-Schulz steps—reaching the same loss with roughly half the compute and less optimizer memory.",
  },
  "2507.20534": {
    title: "Kimi K2 QK-Clip (2025)",
    plain: "At trillion-parameter scale, Muon's bold updates can make attention scores spike and blow up training. QK-Clip gently rescales query/key weights whenever max attention logits pass a ceiling, eliminating spikes.",
  },
  "2603.15031": {
    title: "Attention Residuals (2026)",
    plain: "In very deep networks, simply adding every layer's output together lets early signals grow huge and drown out newer layers. AttnRes replaces fixed addition with learned softmax attention across prior layers.",
  },
  "2001.08361": {
    title: "Kaplan Scaling Laws (2020)",
    plain: "Showed that language-model loss isn't guesswork—it drops along clean, predictable power laws as you add parameters, tokens, and compute across orders of magnitude.",
  },
  "2203.15556": {
    title: "Chinchilla Scaling Laws (2022)",
    plain: "Proved early giant models were severely undertrained: for a fixed training budget, you get the lowest loss by scaling model size and training tokens together at roughly ~20 tokens per parameter.",
  },
  "2106.09685": {
    title: "LoRA (2021)",
    plain: "Freezes the giant base model and trains tiny low-rank adapter matrices alongside each layer—shrinking a multi-gigabyte fine-tune into a portable ~40–84 MB file that fits on a single consumer GPU.",
  },
  "2305.18290": {
    title: "Direct Preference Optimization (2023)",
    plain: "Classic RLHF required training a separate reward model and running finicky PPO loops. DPO solves preference alignment in closed form directly from chosen-vs-rejected pairs with a simple classification-like loss.",
  },
  "2501.12948": {
    title: "DeepSeek-R1 / GRPO (2025)",
    plain: "Shows that pure reinforcement learning on checkable math and code answers—comparing groups of sampled tries without a critic network—makes models spontaneously learn self-checking, backtracking, and long reasoning chains.",
  },
};
const paperGuides = {
  "2203.15556": [
    { tag: "Annotated Chinchilla", label: "Annotated Chinchilla walkthrough →", href: "guides/read-chinchilla/" },
    { tag: "Compute & Scaling", label: "Open Compute & Scaling guide →", href: "guides/pretraining/#f2" },
  ],
  "2001.08361": [{ tag: "Compute & Scaling", label: "Open Compute & Scaling guide →", href: "guides/pretraining/#f2" }],
  "2401.00448": [{ tag: "Compute & Scaling", label: "Open Compute & Scaling guide →", href: "guides/pretraining/#f3" }],
  "1706.03762": [{ tag: "Attention & Kernels", label: "Open Attention & Kernels guide →", href: "guides/attention-and-kernels/" }],
  "2104.09864": [{ tag: "Attention & Kernels", label: "Open Attention & Kernels guide →", href: "guides/attention-and-kernels/#f2" }],
  "2205.14135": [{ tag: "Attention & Kernels", label: "Open Attention & Kernels guide →", href: "guides/attention-and-kernels/#f2" }],
  "2305.13245": [{ tag: "Attention & Kernels", label: "Open Attention & Kernels guide →", href: "guides/attention-and-kernels/#f3" }],
  "2405.04434": [{ tag: "Attention & Kernels", label: "Open Attention & Kernels guide →", href: "guides/attention-and-kernels/#f3" }],
  "1711.05101": [{ tag: "Optimizers", label: "Open Optimizers guide →", href: "guides/optimizers/" }],
  "2404.06395": [{ tag: "Optimizers", label: "Open Optimizers guide →", href: "guides/optimizers/#f2" }],
  "2502.16982": [{ tag: "Optimizers", label: "Open Optimizers guide →", href: "guides/optimizers/#f1" }],
  "2505.02222": [{ tag: "Optimizers", label: "Open Optimizers guide →", href: "guides/optimizers/#f3" }],
  "2507.20534": [{ tag: "Optimizers", label: "Open Optimizers guide →", href: "guides/optimizers/#f3" }],
  "1508.07909": [{ tag: "Tokenizers", label: "Open Tokenizers guide →", href: "guides/tokenizers/" }],
  "2407.13623": [{ tag: "Tokenizers", label: "Open Tokenizers guide →", href: "guides/tokenizers/#f2" }],
  "2412.09871": [{ tag: "Tokenizers", label: "Open Tokenizers guide →", href: "guides/tokenizers/#f3" }],
  "2503.13423": [{ tag: "Tokenizers", label: "Open Tokenizers guide →", href: "guides/tokenizers/#f3" }],
  "2106.09685": [{ tag: "Post-Training", label: "Open Post-Training guide →", href: "guides/post-training-and-personal-llms/" }],
  "2203.02155": [{ tag: "Post-Training", label: "Open Post-Training guide →", href: "guides/post-training-and-personal-llms/#f0" }],
  "2402.03300": [{ tag: "Post-Training", label: "Open Post-Training guide →", href: "guides/post-training-and-personal-llms/#f1" }],
  "2501.12948": [{ tag: "Post-Training", label: "Open Post-Training guide →", href: "guides/post-training-and-personal-llms/#f2" }],
  "2305.18290": [{ tag: "Personalization", label: "Open Personalization guide →", href: "guides/personalization/" }],
  "2305.14314": [{ tag: "Personalization", label: "Open Personalization guide →", href: "guides/personalization/#f2" }],
  "2404.16019": [{ tag: "Personalization", label: "Open Personalization guide →", href: "guides/personalization/#f2" }],
  "2409.20296": [{ tag: "Personalization", label: "Open Personalization guide →", href: "guides/personalization/#f3" }],
  "2305.16264": [{ tag: "Dragon (8 GB)", label: "Open Dragon (8 GB) guide →", href: "guides/how-to-pretrain-your-dragon/" }],
  "2406.17557": [{ tag: "Dragon (8 GB)", label: "Open Dragon (8 GB) guide →", href: "guides/how-to-pretrain-your-dragon/" }],
  "2410.10989": [{ tag: "Dragon (8 GB)", label: "Open Dragon (8 GB) guide →", href: "guides/how-to-pretrain-your-dragon/" }],
};
const $ = (id) => document.getElementById(id);
const icon = (name, filled = false) =>
  '<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="' +
  (filled ? "currentColor" : "none") +
  '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[name] +
  '"/></svg>';
const progress = window.OPProgress || null;
const badge = (i) => '<span class="icon" style="--c:' + colors[i] + '">' + icon(symbols[i]) + "</span>";
const chip = (i) => '<span class="chip" style="--c:' + colors[i] + '">' + topics[i] + "</span>";
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const arxiv = (id) => "https://arxiv.org/abs/" + encodeURIComponent(id);
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => el.insertAdjacentHTML("beforeend", icon(el.dataset.icon)));
const menu = document.querySelector(".hamburger");
function mobile(open) {
  $("nav").classList.toggle("open", open);
  menu.setAttribute("aria-expanded", open);
}
menu.onclick = () => mobile(!$("nav").classList.contains("open"));
$("nav").onclick = () => mobile(false);
topics.forEach((name, i) => $("topic").add(new Option(name, i)));
let papers = [],
  paperById = new Map(),
  activePlaylist = "all",
  loading = true,
  page = 1;
const perPage = 10;
function authors(p) {
  return p.authors.length > 2 ? p.authors[0] + " et al." : p.authors.join(" & ");
}
function syncSavedCount() {
  const btn = $("saved-pl-btn");
  if (!btn) return;
  const count = progress ? progress.getBookmarks().length : 0;
  btn.textContent = `Saved (${count})`;
}
function renderResumeBar() {
  const bar = $("resume-bar");
  if (!bar) return;
  if ($("hero") && $("hero").hidden) {
    bar.hidden = true;
    return;
  }
  const summary = progress ? progress.getSummary() : null;
  if (!summary || !summary.hasProgress) {
    bar.hidden = true;
    bar.innerHTML = "";
    return;
  }
  const lg = summary.lastGuide;
  const href = lg ? progress.resolveGuideHref("guides/", lg) : "guides/pretraining/";
  const label = lg ? `Resume learning: ${lg.title}` : "Start guide 01: Pretraining";
  const parts = [];
  if (summary.labCount > 0) parts.push(`${summary.labCount} lab${summary.labCount === 1 ? "" : "s"}`);
  if (summary.quizCount > 0) parts.push(`${summary.quizCount} check${summary.quizCount === 1 ? "" : "s"}`);
  if (summary.bookmarkCount > 0) parts.push(`${summary.bookmarkCount} saved`);
  const metaHtml = parts.length ? `<span class="rs-meta">${esc(parts.join(" · "))} · saved locally</span>` : '<span class="rs-meta">Saved locally on this device</span>';
  const savedBtn =
    summary.bookmarkCount > 0
      ? `<button type="button" class="rs-saved" id="resume-saved-btn">Reading list (${summary.bookmarkCount})</button>`
      : "";
  bar.innerHTML =
    `<div class="rs-copy"><span class="rs-k">Resume learning</span><a class="rs-go" href="${esc(href)}">${esc(label)} →</a>${metaHtml}</div>` +
    (savedBtn ? `<div class="rs-actions">${savedBtn}</div>` : "");
  bar.hidden = false;
  const rsb = $("resume-saved-btn");
  if (rsb) {
    rsb.onclick = () => {
      setPlaylist("saved");
      $("papers").scrollIntoView();
    };
  }
}
function setPlaylist(key) {
  activePlaylist = key === "saved" || playlists[key] ? key : "all";
  const bar = $("playlists");
  if (bar) {
    bar.querySelectorAll("[data-playlist]").forEach((btn) => {
      const on = btn.dataset.playlist === activePlaylist;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-pressed", String(on));
    });
  }
  page = 1;
  render();
}
function render() {
  syncSavedCount();
  renderResumeBar();
  if (loading) return;
  const rawQuery = $("query").value.trim().toLowerCase(),
    query = rawQuery ? rawQuery.split(/\s+/) : [],
    topic = $("topic").value;
  $("topic").classList.toggle("wide", topic !== "" && topics[topic].length > 9);
  const plItems = playlists[activePlaylist];
  const plMeta = new Map();
  let source = papers;
  if (activePlaylist === "saved") {
    const savedIds = progress ? progress.getBookmarks() : [];
    source = savedIds.map((id) => paperById.get(id)).filter(Boolean);
  } else if (plItems) {
    source = [];
    plItems.forEach((item, idx) => {
      const p = paperById.get(item.id);
      if (p) {
        source.push(p);
        plMeta.set(item.id, { step: String(idx + 1).padStart(2, "0"), note: item.note });
      }
    });
  }
  const filtered = source.filter(
    (p) => (topic === "" || p.topic === Number(topic)) && query.every((q) => p.index.includes(q)),
  );
  const sort = $("sort").value;
  if (sort === "az") filtered.sort((a, b) => a.title.localeCompare(b.title));
  else if (sort) filtered.sort((a, b) => (sort === "old" ? 1 : -1) * a.published.localeCompare(b.published));
  const n = filtered.length;
  const maxPage = Math.max(1, Math.ceil(n / perPage));
  if (page > maxPage) page = maxPage;
  const start = (page - 1) * perPage,
    end = Math.min(start + perPage, n);
  $("count").textContent = n;
  $("summary").textContent = n + " papers found";
  const emptyHtml =
    activePlaylist === "saved" && (!progress || progress.getBookmarks().length === 0)
      ? '<div class="empty">No saved papers yet. Use the bookmark icon on any paper to build a local reading list. <button type="button" class="textlink" id="reset">Browse all papers</button></div>'
      : '<div class="empty">No papers match these filters. <button type="button" class="textlink" id="reset">Clear filters</button></div>';
  $("results").innerHTML =
    filtered
      .slice(start, end)
      .map((p) => {
        const guides = paperGuides[p.arxiv_id];
        const guideTag = guides
          ? '<span class="guide-tag">Guide: ' + esc(guides[0].tag) + "</span>"
          : "";
        const pm = plMeta.get(p.arxiv_id);
        const tldrLine = p.tldr
          ? '<span class="tldr-line"><b>TL;DR:</b> ' + esc(p.tldr) + "</span>"
          : "";
        const whyLine = p.why_it_matters
          ? '<span class="why-line"><b>Why it matters:</b> ' + esc(p.why_it_matters) + "</span>"
          : "";
        const plNote = pm
          ? '<span class="pl-note"><b>' + pm.step + "</b> · Read this for: " + esc(pm.note) + "</span>" + tldrLine
          : tldrLine + whyLine;
        const saved = progress ? progress.isBookmarked(p.arxiv_id) : false;
        return (
          '<div class="paper-item">' +
          '<button type="button" class="paper-row" data-id="' +
          esc(p.arxiv_id) +
          '">' +
          badge(p.topic) +
          '<span class="info"><strong>' +
          esc(p.title) +
          '</strong><span class="meta">' +
          esc(authors(p)) +
          "<b>·</b>" +
          esc(p.published.slice(0, 4)) +
          "<b>·</b>arXiv " +
          esc(p.arxiv_id) +
          guideTag +
          "</span>" +
          plNote +
          "</span>" +
          chip(p.topic) +
          icon("right") +
          "</button>" +
          '<button type="button" class="save-btn' +
          (saved ? " saved" : "") +
          '" data-save-id="' +
          esc(p.arxiv_id) +
          '" aria-pressed="' +
          saved +
          '" aria-label="' +
          (saved ? "Remove " : "Save ") +
          esc(p.title) +
          (saved ? " from reading list" : " to reading list") +
          '" title="' +
          (saved ? "Saved in reading list" : "Save to reading list") +
          '">' +
          icon("bookmark", saved) +
          "</button>" +
          "</div>"
        );
      })
      .join("") || emptyHtml;
  $("pages").innerHTML = n
    ? "<span>Showing " +
      (start + 1) +
      "–" +
      end +
      " of " +
      n +
      '</span><div class="pager"><button aria-label="Previous page" ' +
      (page === 1 ? "disabled" : "") +
      ' data-step="-1">' +
      icon("left") +
      "</button>" +
      page +
      " / " +
      Math.ceil(n / perPage) +
      '<button aria-label="Next page" ' +
      (end >= n ? "disabled" : "") +
      ' data-step="1">' +
      icon("right") +
      "</button></div>"
    : "";
}
function paperInfo(p) {
  if (!p) return;
  const dialog = $("paper");
  const guides = paperGuides[p.arxiv_id] || [];
  const guideLinks = guides
    .map((g) => '<a class="btn guide-btn" href="' + esc(g.href) + '">' + esc(g.label) + "</a>")
    .join("");
  const saved = progress ? progress.isBookmarked(p.arxiv_id) : false;
  const briefParts = [];
  if (p.tldr) {
    briefParts.push(
      '<div class="brief-row brief-tldr"><span class="brief-k">TL;DR</span><p>' +
        esc(p.tldr) +
        "</p></div>",
    );
  }
  if (p.why_it_matters) {
    briefParts.push(
      '<div class="brief-row brief-why"><span class="brief-k">Why it matters</span><p>' +
        esc(p.why_it_matters) +
        "</p></div>",
    );
  }
  const briefHtml = briefParts.length ? '<div class="paper-brief">' + briefParts.join("") + "</div>" : "";
  dialog.innerHTML =
    '<button type="button" class="close" aria-label="Close">' +
    icon("close") +
    "</button>" +
    chip(p.topic) +
    '<h2 id="paperTitle">' +
    esc(p.title) +
    '</h2><div class="authors">' +
    esc(p.authors.join(", ")) +
    "</div>" +
    "<small>" +
    esc(p.published) +
    " · arXiv " +
    esc(p.arxiv_id) +
    "</small>" +
    briefHtml +
    '<h3 class="abs-heading">Abstract</h3><p class="abs-text">' +
    esc(p.abstract) +
    "</p>" +
    "<small>Abstract from arXiv · CC0. See the original record for the paper license.</small>" +
    '<div class="actions"><a class="btn primary" href="' +
    arxiv(p.arxiv_id) +
    '" target="_blank" rel="noopener">Read on arXiv ' +
    icon("out") +
    "</a>" +
    '<button type="button" class="btn save-dialog-btn' +
    (saved ? " saved" : "") +
    '" id="save-paper" aria-pressed="' +
    saved +
    '">' +
    icon("bookmark", saved) +
    " " +
    (saved ? "Saved" : "Save") +
    "</button>" +
    '<button type="button" class="btn" id="cite">Copy BibTeX</button>' +
    guideLinks +
    "</div>";
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.showModal();
  dialog.scrollTop = 0;
  $("save-paper").onclick = () => {
    if (!progress) return;
    const nowSaved = progress.toggleBookmark(p.arxiv_id);
    const btn = $("save-paper");
    btn.classList.toggle("saved", nowSaved);
    btn.setAttribute("aria-pressed", String(nowSaved));
    btn.innerHTML = icon("bookmark", nowSaved) + " " + (nowSaved ? "Saved" : "Save");
    render();
    $("summary").textContent = (nowSaved ? "Saved " : "Removed ") + p.title + " in local reading list";
  };
  $("cite").onclick = async () => {
    const bib =
      "@misc{arxiv" +
      p.arxiv_id.replace(".", "") +
      ",\n  title = {{" +
      p.title +
      "}},\n  author = {" +
      p.authors.join(" and ") +
      "},\n  year = {" +
      p.published.slice(0, 4) +
      "},\n  archivePrefix = {arXiv},\n  eprint = {" +
      p.arxiv_id +
      "},\n  url = {" +
      arxiv(p.arxiv_id) +
      "}\n}";
    try {
      await navigator.clipboard.writeText(bib);
      $("cite").textContent = "Copied";
    } catch {
      window.prompt("Copy this BibTeX citation", bib);
    }
  };
}
$("paper").onclick = (e) => {
  if (e.target !== $("paper")) return;
  const box = e.target.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    e.target.close();
};
function filter() {
  page = 1;
  render();
}
$("query").oninput = filter;
$("sort").onchange = $("topic").onchange = filter;
if ($("playlists")) {
  $("playlists").onclick = (e) => {
    const btn = e.target.closest("[data-playlist]");
    if (btn) setPlaylist(btn.dataset.playlist);
  };
}
if ($("lineage-box")) {
  const explainEl = $("lineage-explain");
  const showLineageExplain = (el) => {
    const node = el && el.closest && el.closest("[data-paper-id]");
    if (!node || !explainEl) return;
    const id = node.dataset.paperId;
    const story = lineagePlain[id];
    const p = paperById.get(id);
    if (!story && !p) return;
    const title = story ? story.title : p.title;
    const plain = story ? story.plain : p.why_it_matters || "";
    explainEl.innerHTML =
      `<strong>${esc(title)} · arXiv ${esc(id)}:</strong> ${esc(plain)} ` +
      `<button type="button" class="textlink" data-open-lineage="${esc(id)}">Read full summary &amp; abstract →</button>`;
  };
  const openLineage = (el) => {
    const btn = el && el.closest && el.closest("[data-open-lineage]");
    if (btn) {
      paperInfo(paperById.get(btn.dataset.openLineage));
      return;
    }
    const node = el && el.closest && el.closest("[data-paper-id]");
    if (node) {
      showLineageExplain(node);
      paperInfo(paperById.get(node.dataset.paperId));
    }
  };
  $("lineage-box").addEventListener("mouseover", (e) => showLineageExplain(e.target));
  $("lineage-box").addEventListener("focusin", (e) => showLineageExplain(e.target));
  $("lineage-box").onclick = (e) => openLineage(e.target);
  $("lineage-box").onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const node = e.target.closest && e.target.closest("[data-paper-id]");
      if (node) {
        e.preventDefault();
        openLineage(node);
      }
    }
  };
}
$("results").onclick = (e) => {
  const saveBtn = e.target.closest("[data-save-id]");
  if (saveBtn) {
    if (progress) {
      const id = saveBtn.dataset.saveId;
      const nowSaved = progress.toggleBookmark(id);
      const p = paperById.get(id);
      render();
      if (p) {
        $("summary").textContent = (nowSaved ? "Saved " : "Removed ") + p.title + " in local reading list";
      }
    }
    return;
  }
  const row = e.target.closest("[data-id]");
  if (row) paperInfo(paperById.get(row.dataset.id));
  if (e.target.id === "reset") {
    $("query").value = $("topic").value = "";
    setPlaylist("all");
    $("query").focus();
  }
};
$("pages").onclick = (e) => {
  const btn = e.target.closest("[data-step]");
  if (btn && !btn.disabled) {
    page += Number(btn.dataset.step);
    render();
    $("papers").scrollIntoView();
    $("results").querySelector("button").focus({ preventScroll: true });
  }
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") mobile(false);
  if (
    e.key === "/" &&
    !e.metaKey &&
    !e.ctrlKey &&
    !$("paper").open &&
    !$("papers").hidden &&
    !e.target.matches("input,select")
  ) {
    e.preventDefault();
    $("query").focus();
    $("papers").scrollIntoView();
  }
});
const guideSlugs = {
  compute: "pretraining",
  optimizer: "optimizers",
  tokenizer: "tokenizers",
  attention: "attention-and-kernels",
  rollouts: "post-training-and-personal-llms",
  personal: "personalization",
  dragon: "how-to-pretrain-your-dragon",
};
function route() {
  const [view, sub] = location.hash.slice(1).split("/");
  if (view === "main" || view === "top") return;
  if (view === "guides") {
    const slug = sub && guideSlugs[sub] ? guideSlugs[sub] + "/" : "";
    location.replace("guides/" + slug);
    return;
  }
  const library = !["calculators", "about", "contribute"].includes(view);
  $("paper").close();
  $("hero").hidden = $("papers").hidden = !library;
  renderResumeBar();
  $("page").hidden = library;
  document.querySelectorAll("nav a").forEach((link) => {
    if (link.hash === "#" + view) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  document.title =
    "Open Pretraining — " +
    (library ? "Language model research and tools" : view[0].toUpperCase() + view.slice(1));
  if (library) {
    if (view === "papers") $("papers").scrollIntoView();
    else window.scrollTo(0, 0);
    return;
  }
  if (view === "calculators") showTool(sub);
  if (view === "about") about();
  if (view === "contribute") contribute();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
route();
fetch("papers.json?v=20261223f")
  .then((res) => res.json())
  .then((data) => {
    papers = data;
    paperById = new Map();
    for (const p of papers) {
      paperById.set(p.arxiv_id, p);
      p.index = [
        p.title,
        p.short_label,
        p.tldr || "",
        p.why_it_matters || "",
        p.arxiv_id,
        p.authors.join(" "),
        topics[p.topic],
        p.abstract,
        p.published,
      ]
        .join(" ")
        .toLowerCase();
      const rank = starters.indexOf(p.arxiv_id);
      p.rank = rank < 0 ? Infinity : rank;
    }
    papers.sort((a, b) => a.rank - b.rank || b.published.localeCompare(a.published));
    loading = false;
    render();
  })
  .catch(() => {
    $("results").innerHTML =
      '<p class="empty">Could not load the library. <a href="https://github.com/open-pretraining/open-pretrain/blob/main/CATALOG.md">Browse the catalog on GitHub</a>.</p>';
  });

(() => {
  const stage = $("dragon-stage");
  const pokeBtn = $("dragon-poke");
  if (!stage) return;
  const sparks = stage.querySelector(".dragon-sparks");
  const tokens = ["∇", "∑", "Q·Kᵀ", "2.09 GB", "Muon", "val_bpb ↓", "uint16", "NO OOM", "1.88 bpb", "WSD"];
  const quips = [
    "FIG. 01 · DRAGON-8GB · 85.7M PARAMS · 2.09 GB VRAM",
    "FIG. 01 · DO NOT FEED 50K UNCHUNKED VOCAB (OOM!)",
    "FIG. 01 · BREATHING ∇ AT 2,869 TOK/S ON APPLE SILICON",
    "FIG. 01 · STILL FITS ON ONE 8 GB CARD · NO CLUSTER REQUIRED",
    "FIG. 01 · FLAGGED [FRONTIER_LLM] · STILL 85.7M PARAMS",
  ];
  let pokes = 0;
  function puff(e) {
    if (e && e.target && e.target.closest && e.target.closest("a")) return;
    pokes += 1;
    stage.classList.remove("puffing");
    void stage.offsetWidth;
    stage.classList.add("puffing");
    setTimeout(() => stage.classList.remove("puffing"), 320);
    if (pokeBtn) pokeBtn.textContent = quips[pokes % quips.length];
    if (!sparks || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = stage.getBoundingClientRect();
    const ox = rect.width < 820 ? rect.width * 0.44 : Math.max(rect.width - 360, rect.width * 0.68);
    const oy = rect.height * 0.34;
    for (let i = 0; i < 6; i++) {
      const s = document.createElement("span");
      s.className = "dragon-spark";
      s.textContent = tokens[(pokes * 3 + i) % tokens.length];
      s.style.left = `${ox + (Math.random() - 0.5) * 18}px`;
      s.style.top = `${oy + (Math.random() - 0.5) * 20}px`;
      s.style.setProperty("--dx", `${-(75 + Math.random() * 145)}px`);
      s.style.setProperty("--dy", `${(Math.random() - 0.5) * 95}px`);
      sparks.appendChild(s);
      setTimeout(() => s.remove(), 1300);
    }
  }
  stage.addEventListener("click", puff);
})();
