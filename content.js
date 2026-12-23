const repo = "https://github.com/open-pretraining/open-pretrain";
const siteRepo = "https://github.com/open-pretraining/open-pretraining.github.io";
const terms = "https://info.arxiv.org/help/api/tou.html";
const credit =
  '<p class="credit">Maintained by <a href="https://tryardent.com">Ardent</a>. Research credit belongs to the original authors linked above. We used Antigravity, Codex, and Kimi with OpenCode to help build and verify these guides. <a href="guides/#verification">Methods and checks</a> · <a href="guides/#corrections">Public revisions</a> · <a href="#contribute">Suggest a correction →</a></p>';
const guides = [
  {
    id: "compute",
    label: "Training budget",
    topic: 4,
    file: "pretraining",
    title: "How much compute does a training run need?",
    intro:
      "Estimate FLOPs, GPU-hours, and cost across Chinchilla scaling (20 tokens/param), inference-driven overtraining (such as Llama 3 8B at 1,950 tokens per parameter, or 97.5× Chinchilla), and FP8 throughput.",
    refs: [
      ["2001.08361", "Kaplan et al. · Scaling Laws for Neural Language Models, §2.1"],
      ["2203.15556", "Hoffmann et al. · Training Compute-Optimal Large Language Models"],
      ["2403.05812", "Ho et al. (Epoch AI) · Algorithmic progress in language models"],
      ["2407.21783", "Grattafiori et al. · The Llama 3 Herd of Models"],
      ["2412.19437", "DeepSeek-AI · DeepSeek-V3 Technical Report"],
    ],
    fields: [
      ["Parameters (millions)", 124],
      ["Tokens (billions)", 2.5],
      ["Sustained TFLOP/s per GPU", 400],
      ["USD per GPU-hour", 2.5, 0, true],
      ["GPU count", 1, 1],
    ],
    formula: "FLOPs ≈ 6 × parameters × tokens",
    note: "Example rates are editable assumptions. Use active parameters for a rough MoE estimate. Elapsed time assumes even scaling across devices.",
    calculate([n, d, rate, cost, gpus]) {
      const work = 6 * n * d * 1e15,
        hours = work / (rate * 1e12 * 3600);
      return {
        "Training FLOPs": work.toExponential(2),
        "GPU-hours": fmt(hours),
        "Elapsed hours": fmt(hours / gpus),
        "Estimated cost": "$" + fmt(cost * hours),
      };
    },
  },
  {
    id: "optimizer",
    label: "Optimizer memory",
    topic: 3,
    file: "optimizers",
    title: "Where does optimizer memory go?",
    intro:
      "Compare static VRAM across AdamW, Hybrid Muon (5-step BF16 Newton-Schulz orthogonalization on 2D hidden matrices), and SOAP, plus WSD schedules and QK-Clip stability.",
    refs: [
      ["1711.05101", "Loshchilov & Hutter · Decoupled Weight Decay Regularization"],
      ["2404.06395", "Hu et al. · MiniCPM (Warmup-Stable-Decay)"],
      ["2409.11321", "Vyas et al. · SOAP: Improving and Stabilizing Shampoo using Adam"],
      ["2502.16982", "Liu et al. · Muon is Scalable for LLM Training"],
      ["2505.02222", "Essential AI · Practical Efficiency of Muon for Pretraining"],
      ["2507.20534", "Kimi Team · Kimi K2 (MuonClip & QK-Clip)"],
    ],
    fields: [
      ["Parameters (millions)", 1000],
      ["Weights using Muon (%)", 70, 0, true, 100],
    ],
    formula: "Hybrid bytes ≈ 16 × N − 4 × Muon weights",
    note: "Decimal GB. Includes FP32 weights, gradients, and optimizer buffers; 5-step Newton-Schulz runs once per optimizer step on 2D hidden matrices. Excludes activations, workspace, sharding, and allocator overhead.",
    calculate([n, percent]) {
      const adam = n * 0.016,
        saved = (n * 0.004 * percent) / 100;
      return {
        AdamW: fmt(adam) + " GB",
        Hybrid: fmt(adam - saved) + " GB",
        "Memory saved": fmt(saved) + " GB",
        Reduction: fmt(percent / 4) + "%",
      };
    },
  },
  {
    id: "tokenizer",
    label: "Token storage",
    topic: 1,
    file: "tokenizers",
    title: "What does a larger vocabulary cost?",
    intro:
      "Price embedding tables, the exact 65,536 uint16 vs. uint32 shard cliff, multilingual fertility, and byte-patch alternatives.",
    refs: [
      ["1508.07909", "Sennrich et al. · Neural Machine Translation of Rare Words with Subword Units"],
      ["2402.01035", "Dagan et al. · Getting the most out of your tokenizer"],
      ["2407.13623", "Tao et al. · Scaling Laws with Vocabulary"],
      ["2412.09871", "Pagnoni et al. · Byte Latent Transformer (BLT)"],
    ],
    fields: [
      ["Vocabulary entries", 50304, 1, false, 4294967296],
      ["Hidden width", 768, 1],
      ["Tokens (billions)", 2.5],
    ],
    formula: "Embedding parameters = vocabulary × width",
    note: "Assumes consecutive IDs starting at zero and uncompressed shards. Use the highest assigned ID plus one for a sparse vocabulary.",
    calculate([v, d, t]) {
      const bytes = v <= 65536 ? 2 : 4;
      return {
        "Tied weights": fmt((v * d) / 1e6) + " M",
        "Untied weights": fmt((2 * v * d) / 1e6) + " M",
        "Token type": "uint" + bytes * 8,
        "Shard size": fmt(bytes * t) + " GB",
      };
    },
  },
  {
    id: "attention",
    label: "KV cache",
    topic: 5,
    file: "attention-and-kernels",
    title: "How much memory does a context window use?",
    intro:
      "Budget persistent KV caches, compare GQA, MLA, and sliding-window hybrids, and plan around logit and roofline walls.",
    refs: [
      ["1706.03762", "Vaswani et al. · Attention Is All You Need"],
      ["2205.14135", "Dao et al. · FlashAttention"],
      ["2305.13245", "Ainslie et al. · GQA"],
      ["2405.04434", "DeepSeek-AI · DeepSeek-V2 (Multi-Head Latent Attention)"],
      ["2410.10989", "Hsu et al. · Liger Kernel"],
      ["2503.19786", "Gemma Team · Gemma 3 Technical Report"],
    ],
    fields: [
      ["Layers", 32, 1],
      ["KV heads", 8, 1],
      ["Head width", 128, 1],
      ["Cached tokens", 8192, 1],
      ["Live sequences", 1, 1],
      ["Bytes per element", 2, 1],
    ],
    formula: "Bytes = 2 × layers × KV heads × width × tokens × sequences × bytes per element",
    note: "Assumes uniform layers, full context retention, and equal key and value widths. Excludes paging overhead and model weights.",
    calculate([l, h, d, t, b, e]) {
      const unit = 2 * l * h * d * e;
      return {
        "Total cache": fmt((unit * t * b) / 2 ** 30) + " GiB",
        "Per token per sequence": fmt(unit / 1024) + " KiB",
      };
    },
  },
  {
    id: "rollouts",
    label: "Rollouts",
    topic: 6,
    file: "post-training-and-personal-llms",
    title: "How many tokens will a rollout batch generate?",
    intro:
      "Estimate GRPO generation bills, compare PPO memory overhead, inspect the pass@k verifier gap, and price test-time reasoning.",
    refs: [
      ["2305.18290", "Rafailov et al. · Direct Preference Optimization"],
      ["2402.03300", "Shao et al. · DeepSeekMath (GRPO), §4"],
      ["2408.03314", "Snell et al. · Scaling LLM Test-Time Compute Optimally"],
      ["2409.20296", "Zollo et al. · PersonalLLM"],
      ["2501.12948", "DeepSeek-AI · DeepSeek-R1"],
    ],
    fields: [
      ["Prompts per batch", 128, 1],
      ["Completions per prompt", 8, 1],
      ["Mean output tokens", 512],
      ["Batches", 100, 1],
      ["Combined output tokens/s", 4000],
      ["GPU count", 4, 1],
    ],
    formula: "Output tokens = batches × prompts × completions × mean length",
    note: "Use aggregate throughput across all devices. This generation estimate excludes prompt processing, reward scoring, training updates, and idle time.",
    calculate([p, c, l, b, s, g]) {
      const tokens = p * c * l * b,
        hours = tokens / s / 3600;
      return {
        Completions: fmt(p * c * b),
        "Output tokens": fmt(tokens),
        "Elapsed hours": fmt(hours),
        "GPU-hours": fmt(hours * g),
      };
    },
  },
  {
    id: "personal",
    label: "Personalization",
    topic: 8,
    file: "personalization",
    title: "When should you personalize a model?",
    intro:
      "Size rank-r QLoRA adapters for a personal DPO workflow and compare against PersonalLLM's reported Winning-Only ICL baseline (no weight training, though retrieval and extra prompt tokens still carry inference cost).",
    refs: [
      ["2106.09685", "Hu et al. · LoRA: Low-Rank Adaptation of Large Language Models"],
      ["2305.14314", "Dettmers et al. · QLoRA: Efficient Finetuning of Quantized LLMs"],
      ["2404.16019", "Kirk et al. · The PRISM Alignment Dataset"],
      ["2409.20296", "Zollo et al. · PersonalLLM: Tailoring LLMs to Individual Preferences"],
    ],
    fields: [
      ["Base params (B)", 8, 0.1],
      ["LoRA rank (r)", 16, 1],
      ["Hidden width (d)", 4096, 1],
      ["Layers (L)", 32, 1],
      ["Target projections per layer", 7, 1, false, 16],
    ],
    formula: "Trainable ≈ 2 × r × d × L × projections · Static QLoRA ≈ 0.55 × B + 16 × trainable",
    note: "Proposed QLoRA workflow proxy using square d×d projections (wide SwiGLU MLPs add ~30–40% more adapter weights). Static VRAM counts 4-bit NF4 base weights (~0.55 B/param) plus FP32 AdamW adapter states, excluding activations. See the Personalizing Your Model guide for how this contrasts with PersonalLLM's reported benchmark findings.",
    calculate([baseB, r, d, l, proj]) {
      const trainable = 2 * r * d * l * proj,
        pct = (trainable / (baseB * 1e9)) * 100,
        adapterMb = (trainable * 2) / 1e6,
        nf4Gb = baseB * 0.55,
        staticGb = nf4Gb + (trainable * 16) / 1e9;
      return {
        "Trainable weights": fmt(trainable / 1e6) + " M (" + fmt(pct) + "%)",
        "Adapter disk (BF16)": fmt(adapterMb) + " MB",
        "NF4 base weights": fmt(nf4Gb) + " GB",
        "Static QLoRA VRAM": fmt(staticGb) + " GB",
      };
    },
  },
  {
    id: "dragon",
    label: "8 GB Dragon",
    topic: 7,
    file: "how-to-pretrain-your-dragon",
    title: "How do you pretrain Dragon, an LLM, in 8 GB of VRAM?",
    intro:
      "Budget all four live BF16 VRAM slices for canonical dragon-8gb (85.71M) using the exact estimate_vram_gb() model from scripts/dragon_train.py: Hybrid Muon static state, block-checkpointed activations, 256-token chunked cross-entropy logits, and 0.80 GB runtime overhead.",
    refs: [
      ["2305.16264", "Muennighoff et al. · Scaling Data-Constrained Language Models"],
      ["2403.05812", "Ho et al. (Epoch AI) · Algorithmic progress in language models"],
      ["2404.06395", "Hu et al. · MiniCPM (Warmup-Stable-Decay)"],
      ["2406.17557", "Penedo et al. · The FineWeb Datasets"],
      ["2410.10989", "Hsu et al. · Liger Kernel (Chunked Cross-Entropy)"],
      ["2502.16982", "Liu et al. · Muon is Scalable for LLM Training"],
    ],
    fields: [
      ["Micro-batch (B)", 4, 1, false, 64],
      ["Sequence length (S)", 1024, 1, false, 8192],
      ["Vocab (thousands)", 16, 1, false, 256],
    ],
    formula: "Peak GB = Static (Hybrid Muon) + Activations (ckpt) + Logits (256-tok chunk) + 0.80 Runtime",
    note: "Decimal GB (10⁹ B) matching open-pretrain/scripts/dragon_train.py (dragon-8gb: L=12, d=640, d_ff=2752, 75.20M 2D Muon weights + tied V×d embeddings), BF16 mixed precision, block checkpointing, 256-token chunked CE, and 0.80 GB CUDA/MPS runtime overhead.",
    calculate([b, s, vk]) {
      const v = vk * 1024,
        l = 12,
        d = 640,
        dFf = 2752,
        muonN = 75202560,
        adamN = v * d + 17536,
        staticGb = (muonN * 12 + adamN * 16) / 1e9,
        layerAct = (b * s * (10 * d + 3 * dFf) * 2) / 1e9,
        actGb = (l * b * s * d * 2) / 1e9 + layerAct,
        logitsGb = (2 * Math.min(b * s, 256) * v * 4) / 1e9,
        peak = staticGb + actGb + logitsGb + 0.80,
        headroom = 8 - peak;
      return {
        "Static GB": fmt(staticGb) + " GB",
        "Activations GB": fmt(actGb) + " GB",
        "Logits GB": fmt(logitsGb) + " GB",
        "Peak VRAM": fmt(peak) + " GB",
        "8 GB Headroom": (headroom >= 0 ? "+" : "−") + fmt(Math.abs(headroom)) + " GB",
      };
    },
  },
];
function fmt(n) {
  return n > 0 && n < 0.01 ? n.toPrecision(3) : n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
const marginalia = {
  compute: "The GPU bills by the hour, including the hour you spend staring at the bill.",
  optimizer: "Momentum remembers the past. This gets awkward at lab meetings.",
  tokenizer: "One extra entry can double the file size. Pick your last emoji with care.",
  attention: "The cache remembers the conversation. The power bill remembers the cache.",
  rollouts: "Eight tries at the same question is research. At a pub quiz it gets you kicked out.",
  personal: "A 60 MB adapter learns your voice. A persona prompt hands everyone the same reply.",
  dragon: "An 8 GB card fits an 85M Dragon with 6 GB to spare—until someone leaves unchunked logits on.",
};
function sources(g, withSeriesLink) {
  return (
    '<p class="margin-note">' +
    marginalia[g.id] +
    "</p>" +
    (withSeriesLink
      ? '<p><a href="guides/' + g.file + '/">Open the interactive guide →</a></p>'
      : "") +
    "<h2>Sources</h2><ol>" +
    g.refs.map(([id, label]) => '<li><a href="' + arxiv(id) + '">' + label + " ↗</a></li>").join("") +
    "</ol>"
  );
}
function showTool(id) {
  const g = guides.find((x) => x.id === id) || guides[0];
  $("page").innerHTML =
    '<h1>Calculators</h1><p class="intro">Change the assumptions to see how they affect the estimate.</p><div class="tools">' +
    guides
      .map(
        (t) =>
          '<a class="btn" href="#calculators/' +
          t.id +
          '" ' +
          (t === g ? 'aria-current="page"' : "") +
          ">" +
          t.label +
          "</a>",
      )
      .join("") +
    "</div>" +
    '<div class="tool"><div class="panel"><h3>' +
    g.label +
    "</h3>" +
    (g.id === "compute"
      ? '<select class="preset" aria-label="Model preset"><option>Custom model</option><option>Nano · 124M</option><option>Small · 500M</option><option>Medium · 1.1B</option></select>'
      : "") +
    '<form class="inputs">' +
    g.fields
      .map(
        ([name, v, min, zero, max]) =>
          "<label>" +
          name +
          '<input required type="number" min="' +
          (zero ? 0 : min || 1e-9) +
          '" max="' +
          (max || 1e12) +
          '" step="' +
          (min === 1 ? "1" : "any") +
          '" value="' +
          v +
          '"></label>',
      )
      .join("") +
    '</form><button id="defaults" class="textlink">Reset defaults</button></div>' +
    '<div class="panel"><h3>Estimate</h3><div class="stats" aria-live="polite"></div><div class="formula">' +
    g.formula +
    "</div><p>" +
    g.note +
    '</p><a class="textlink" href="guides/' +
    g.file +
    '/">How it works →</a></div></div><div class="copy">' +
    sources(g, true) +
    credit +
    "</div>";
  const form = document.querySelector("form"),
    preset = document.querySelector(".preset");
  function update() {
    const out = document.querySelector(".stats");
    if (!form.checkValidity()) {
      out.textContent = "Enter values within the allowed range.";
      return;
    }
    const values = Array.from(form.elements, (field) => field.valueAsNumber);
    out.innerHTML = Object.entries(g.calculate(values))
      .map(([label, val]) => "<div><span>" + label + "</span><strong>" + val + "</strong></div>")
      .join("");
  }
  form.onsubmit = (e) => e.preventDefault();
  form.oninput = (e) => {
    if (preset && [form.elements[0], form.elements[1]].includes(e.target)) preset.selectedIndex = 0;
    update();
  };
  if (preset)
    preset.onchange = () => {
      const values = [
        [124, 2.5],
        [123.883776, 2.5165824],
        [500.2728, 25.165824],
        [1099.243936, 20.0278016],
      ][preset.selectedIndex];
      values.forEach((n, i) => {
        form.elements[i].value = n;
      });
      update();
    };
  $("defaults").onclick = () => {
    form.reset();
    if (preset) preset.selectedIndex = 0;
    update();
  };
  update();
}
function about() {
  $("page").innerHTML =
    '<article class="copy"><h1>About Open Pretraining</h1><p class="intro">Every frontier model running today grew from public papers, public code, and the grad student who actually put the learning rate in Appendix C. This site is a fast, inspectable reading room for that craft—no login, no trackers, all math runs locally.</p>' +
    '<div class="about-grid">' +
    '<div class="about-stat"><b>214 metadata-checked papers</b><span>Curated across 9 topics with CC0 arXiv abstracts and zero paywalled PDFs.</span></div>' +
    '<div class="about-stat"><b>7 guides · 33 SVG labs</b><span>2-min Skim Mode or deep derivations, inline predictions, and primary citations.</span></div>' +
    '<div class="about-stat"><b>1 canonical 8 GB trainer</b><span><a href="' +
    repo +
    '/blob/main/scripts/dragon_train.py">scripts/dragon_train.py</a> with committed baseline &amp; failure manifests.</span></div>' +
    '<div class="about-stat"><b>NROPL v1.0 &amp; CC0 data</b><span>MIT-style freedom for open research; rights pause only during one-sided gating.</span></div>' +
    "</div>" +
    '<h2>Why this site exists</h2>' +
    '<p>In December 2026, commercial safeguards restricted outside researchers from AI-assisted cryptanalysis and LLM pretraining—even at teaching scale—while keeping internal lab models uncapped. <a href="manifesto/">Read the 2-minute manifesto &amp; field receipt →</a></p>' +
    '<h2>Verify every number</h2><p>Every guide labels claims as <code>reported</code>, <code>derived</code>, <code>modeled</code>, or <code>measured</code>. Test the 8 GB budget in <a href="guides/how-to-pretrain-your-dragon/">How to Pretrain Your Dragon (an LLM)</a> or download the CC0 abstract corpus below.</p>' +
    '<div class="actions"><a class="btn" href="abstracts.txt" download>Abstracts · TXT ↓</a><a class="btn" href="abstracts.jsonl" download>Abstracts · JSONL ↓</a><a class="btn" href="manifesto/">Manifesto →</a></div>' +
    credit +
    '<p>Manrope is distributed under the <a href="assets/manrope-license.txt">SIL Open Font License</a>.</p></article>';
}
function contribute() {
  $("page").innerHTML =
    '<article class="copy"><h1>Contribute</h1><p class="intro">Pull requests are welcome for corrections, papers, corpus fixes, and reproducible experiments.</p>' +
    '<div class="about-grid">' +
    '<div class="about-stat"><b>1. Fix a guide or formula</b><span>Cite the paper section/table, show your math or repro, and report what you checked.</span></div>' +
    '<div class="about-stat"><b>2. Add a paper</b><span>Supply arXiv ID, version, authors, date, topic, and relevance. <a href="' +
    terms +
    '">CC0 abstracts</a> only—no PDFs.</span></div>' +
    "</div>" +
    "<h2>Authorship disclosure (mandatory)</h2><p>Name every human and AI contributor (tools and models used), mark each part human-written, AI-assisted, or agent-generated, and state what a human verified. Small factual fixes can skip the optional PR haiku—we care more about the citations than the canon.</p>" +
    '<p class="margin-note">Unnamed AI pull requests must first crack our fictional 4,096-bit One-Time Plaid (or solve an open <a href="https://www.claymath.org/millennium-problems/">Millennium Prize Problem</a>). <a href="manifesto/#fine-print">The fine print ↗</a></p>' +
    '<div class="actions"><a class="btn primary" href="' +
    repo +
    '/blob/main/CONTRIBUTING.md">Contribute research ↗</a><a class="btn" href="' +
    siteRepo +
    '/blob/main/CONTRIBUTING.md">Improve the site ↗</a></div></article>';
}
