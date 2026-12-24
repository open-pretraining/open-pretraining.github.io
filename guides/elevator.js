/* Open Pretraining · Elevator Guides — Tactile Interactive Toy Engine
   Self-contained, zero-dependency engine powering all 12 Floor-0-to-Paper toys,
   intuition check quizzes, sticky floor scroll spy, reading progress bar,
   and inline arXiv hover cards. Zero horizontal overflow down to 320px. */
(() => {
  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fmt = (n, d = 2) =>
    Number(n).toLocaleString("en-US", {
      maximumFractionDigits: d,
      minimumFractionDigits: d === 0 ? 0 : undefined,
    });
  const fmtFix = (n, d = 1) =>
    Number(n).toLocaleString("en-US", {
      maximumFractionDigits: d,
      minimumFractionDigits: d,
    });
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // Five of Muon's quintic Newton-Schulz rounds on a 2 x 2 matrix [a, b, c, d], row by row.
  const newtonSchulz = (M) => {
    const mul = (A, B) => [
      A[0] * B[0] + A[1] * B[2],
      A[0] * B[1] + A[1] * B[3],
      A[2] * B[0] + A[3] * B[2],
      A[2] * B[1] + A[3] * B[3],
    ];
    const norm = Math.hypot(...M);
    let X = M.map((v) => v / norm);
    for (let i = 0; i < 5; i++) {
      const gram = mul(X, [X[0], X[2], X[1], X[3]]);
      const X3 = mul(gram, X);
      const X5 = mul(gram, X3);
      X = X.map((v, j) => 3.4445 * v - 4.775 * X3[j] + 2.0315 * X5[j]);
    }
    return X;
  };

  /* =====================================================================
     1. TWELVE TACTILE ELEVATOR TOYS
     ===================================================================== */
  const TOYS = {
    /* -------------------------------------------------------------------
       1. pretrain_next — Next-token probability bars across 3 prompts
       ------------------------------------------------------------------- */
    pretrain_next(body) {
      const PROMPTS = [
        {
          id: "cat",
          pill: '"The cat sat on the ___"',
          stem: "The cat sat on the ",
          skill: "Grammar & physical intuition",
          why: "To rank <b>mat</b> and <b>floor</b> ahead of random nouns or verbs, the network must internalize English parts of speech and everyday geometry.",
          bars: [
            ["mat", 46, "#53C99B"],
            ["floor", 21, "#7BAAF0"],
            ["couch", 14, "#7BAAF0"],
            ["rug", 11, "#B695F8"],
            ["windowsill", 8, "#F39C4B"],
          ],
        },
        {
          id: "code",
          pill: '"def fib(n): if n <= 1: ___"',
          stem: "def fib(n): if n <= 1: ",
          skill: "Code syntax & algorithms",
          why: "One simple next-token game over code repositories forces Python indentation, return semantics, and the Fibonacci base case directly into the weights.",
          bars: [
            ["return", 68, "#53C99B"],
            ["print", 14, "#7BAAF0"],
            ["raise", 9, "#7BAAF0"],
            ["break", 5, "#B695F8"],
            ["pass", 4, "#F39C4B"],
          ],
        },
        {
          id: "fact",
          pill: '"The capital of Japan is ___"',
          stem: "The capital of Japan is ",
          skill: "Compressed world facts",
          why: "No database lookup happens at runtime—a confident <b>Tokyo</b> means geography was compressed into weight matrices during pretraining.",
          bars: [
            ["Tokyo", 94.0, "#53C99B"],
            ["Kyoto", 2.5, "#7BAAF0"],
            ["Osaka", 1.5, "#7BAAF0"],
            ["located", 1.2, "#B695F8"],
            ["a", 0.8, "#F39C4B"],
          ],
        },
      ];

      let activeIdx = 0;
      let pickedBar = 0;

      body.innerHTML = `
        <div class="tbtn-row" data-np-pills></div>
        <div class="el-prompt-banner" data-np-banner></div>
        <div class="word-bars" data-np-bars></div>
        <p class="el-note-dark" data-np-why></p>
      `;

      const pillsEl = body.querySelector("[data-np-pills]");
      const bannerEl = body.querySelector("[data-np-banner]");
      const barsEl = body.querySelector("[data-np-bars]");
      const whyEl = body.querySelector("[data-np-why]");

      const render = () => {
        const cur = PROMPTS[activeIdx];
        const bar = cur.bars[pickedBar] || cur.bars[0];
        const bits = -Math.log2(Math.max(1e-4, bar[1] / 100));

        pillsEl.innerHTML = PROMPTS.map(
          (p, i) =>
            `<button type="button" class="tbtn" data-p="${i}" aria-pressed="${i === activeIdx ? "true" : "false"}">${esc(p.pill)}</button>`,
        ).join("");
        pillsEl.querySelectorAll("[data-p]").forEach((btn) => {
          btn.onclick = () => {
            activeIdx = Number(btn.dataset.p);
            pickedBar = 0;
            render();
          };
        });

        bannerEl.innerHTML = `${esc(cur.stem)}<span class="el-blank-pill">${esc(bar[0])}</span>`;

        barsEl.innerHTML = cur.bars
          .map(([tok, pct, col], i) => {
            const pStr = pct < 10 ? fmtFix(pct, 1) : fmt(pct, 0);
            return `<div class="wb-row${i === pickedBar ? " active" : ""}" data-b="${i}" role="button" tabindex="0">
              <span class="wb-lbl">${esc(tok)}</span>
              <div class="wb-track"><div class="wb-fill" style="width:${clamp(pct, 2, 100).toFixed(1)}%;background:${col}"></div></div>
              <span class="wb-pct">${pStr}%</span>
            </div>`;
          })
          .join("");

        barsEl.querySelectorAll("[data-b]").forEach((row) => {
          const selectRow = () => {
            pickedBar = Number(row.dataset.b);
            render();
          };
          row.onclick = selectRow;
          row.onkeydown = (ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              selectRow();
            }
          };
        });

        whyEl.innerHTML = `<b>${esc(cur.skill)}:</b> ${cur.why} <span style="color:#8FA4C2">(Selected token surprise: ${fmtFix(bits, 2)} bits)</span>`;
      };

      render();
    },

    /* -------------------------------------------------------------------
       2. pretrain_seesaw — Fixed-compute C = 6ND balance beam
       ------------------------------------------------------------------- */
    pretrain_seesaw(body) {
      let N = 1.0; // billions

      body.innerHTML = `
        <div class="el-pred">
          <p class="el-pred-k">Predict before you slide</p>
          <p class="el-pred-q">Hold compute fixed (<code>C = 6ND</code>) and <b>double</b> model size <code>N</code>. Does tokens-per-parameter (<code>D/N</code>) drop by <b>2×</b> or <b>4×</b>?</p>
          <div class="tbtn-row">
            <button type="button" class="tbtn" data-ssp="0" aria-pressed="false">Drops 2× (halved)</button>
            <button type="button" class="tbtn" data-ssp="1" aria-pressed="false">Drops 4× (quartered!)</button>
          </div>
          <p class="el-pred-fb" data-ss-fb role="status"></p>
        </div>
        <div class="tbtn-row" data-ss-presets>
          <button type="button" class="tbtn" data-n="0.5" aria-pressed="false">0.5B (Overtrained 80:1)</button>
          <button type="button" class="tbtn" data-n="1.0" aria-pressed="true">1.0B (Chinchilla 20:1)</button>
          <button type="button" class="tbtn" data-n="2.0" aria-pressed="false">2.0B (Half tokens)</button>
          <button type="button" class="tbtn" data-n="4.0" aria-pressed="false">4.0B (Undertrained)</button>
        </div>
        <div class="sl-box">
          <div class="sl-head">
            <label for="etoy-seesaw-n">Model Size (N)</label>
            <output for="etoy-seesaw-n" data-ss-out>1.0B params</output>
          </div>
          <input id="etoy-seesaw-n" type="range" min="0.5" max="4.0" step="0.1" value="1.0" data-ss-slider>
        </div>
        <div class="el-svg-box">
          <svg viewBox="0 0 480 188" role="img" aria-label="Fixed-compute seesaw balancing model size N against training tokens D" data-ss-svg></svg>
        </div>
        <div class="el-stats" data-ss-stats></div>
        <p class="el-note-dark" data-ss-note></p>
      `;

      const ssPredBtns = [...body.querySelectorAll("[data-ssp]")];
      const ssFb = body.querySelector("[data-ss-fb]");
      ssPredBtns.forEach((btn) => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.ssp);
          ssPredBtns.forEach((b, k) => b.setAttribute("aria-pressed", k === idx ? "true" : "false"));
          ssFb.innerHTML =
            (idx === 1 ? "Spot on — it drops 4×! " : "Surprise — it actually drops 4×! ") +
            "Doubling <code>N</code> forces <code>D</code> to halve, so <code>D / N</code> shrinks by <code>(1/2) / 2 = 1/4</code>. Slide from 1.0B to 2.0B below and watch 20:1 plunge to 5:1.";
        };
      });

      const slider = body.querySelector("[data-ss-slider]");
      const outEl = body.querySelector("[data-ss-out]");
      const svg = body.querySelector("[data-ss-svg]");
      const statsEl = body.querySelector("[data-ss-stats]");
      const noteEl = body.querySelector("[data-ss-note]");
      const presetBtns = [...body.querySelectorAll("[data-ss-presets] [data-n]")];

      const render = () => {
        const D = 20.0 / N; // fixed N*D = 20 (C = 1.2e20 FLOPs)
        const ratio = D / N;
        const isSweet = Math.abs(N - 1.0) < 0.05;
        const angle = clamp(-Math.log2(N) * 8.2, -16.5, 16.5); // heavy left N tips left (negative angle in SVG? wait: +angle rotates clockwise = right sinks, -angle = left sinks!)

        outEl.textContent = `${fmtFix(N, 1)}B params`;
        presetBtns.forEach((b) =>
          b.setAttribute("aria-pressed", Math.abs(Number(b.dataset.n) - N) < 0.05 ? "true" : "false"),
        );

        const nBoxH = clamp(24 + N * 13, 28, 76);
        const dBoxH = clamp(24 + D * 1.4, 28, 78);
        const beamCol = isSweet ? "#53C99B" : "#7BAAF0";
        const ratioCls = isSweet ? "ok" : ratio < 6 ? "bad" : ratio < 14 ? "warn" : "sky";
        const statusTxt = isSweet
          ? "20:1 SWEET SPOT"
          : N > 1.0
            ? "HEAVY MODEL · DATA STARVED"
            : "COMPACT MODEL · OVERTRAINED";

        svg.innerHTML = `
          <text x="16" y="20" fill="#7BAAF0" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">FIXED COMPUTE<tspan class="wide-only">: C = 6ND = 1.2 × 10²⁰ FLOPs</tspan></text>
          <text x="464" y="20" text-anchor="end" fill="${isSweet ? "#53C99B" : N > 1.8 ? "#F07184" : "#F39C4B"}" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${statusTxt}</text>
          <line x1="40" y1="162" x2="440" y2="162" stroke="#22344E" stroke-width="2"/>
          <polygon points="240,122 214,162 266,162" fill="#172842" stroke="${beamCol}" stroke-width="2"/>
          <text x="240" y="152" text-anchor="middle" fill="#A9B9D1" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">6ND</text>
          <g transform="rotate(${angle.toFixed(2)}, 240, 122)">
            <rect x="64" y="117" width="352" height="10" rx="5" fill="${beamCol}"/>
            <circle cx="240" cy="122" r="7" fill="#080E1A" stroke="${beamCol}" stroke-width="2.5"/>
            <!-- Left crate: Model Size N -->
            <rect x="76" y="${(117 - nBoxH).toFixed(1)}" width="114" height="${nBoxH.toFixed(1)}" rx="8" fill="#192D4A" stroke="#7BAAF0" stroke-width="2"/>
            <text x="133" y="${(117 - nBoxH / 2 - 4).toFixed(1)}" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="14" font-weight="700">${fmtFix(N, 1)}B</text>
            <text x="133" y="${(117 - nBoxH / 2 + 11).toFixed(1)}" text-anchor="middle" fill="#9CC2FF" font-family="Manrope,sans-serif" font-size="10">Model<tspan class="wide-only"> Size</tspan> (N)</text>
            <!-- Right crate: Training Tokens D -->
            <rect x="290" y="${(117 - dBoxH).toFixed(1)}" width="114" height="${dBoxH.toFixed(1)}" rx="8" fill="#13332C" stroke="#53C99B" stroke-width="2"/>
            <text x="347" y="${(117 - dBoxH / 2 - 4).toFixed(1)}" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="14" font-weight="700">${fmtFix(D, 1)}B</text>
            <text x="347" y="${(117 - dBoxH / 2 + 11).toFixed(1)}" text-anchor="middle" fill="#8AF0C4" font-family="Manrope,sans-serif" font-size="10">Tokens<tspan class="wide-only"> Read</tspan> (D)</text>
          </g>
          ${isSweet ? `<g class="wide-only"><rect x="172" y="34" width="136" height="22" rx="11" fill="rgba(83,201,155,0.2)" stroke="#53C99B"/><text x="240" y="49" text-anchor="middle" fill="#79E6B9" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">⚖ 20:1 Sweet Spot</text></g>` : ""}
          <text class="wide-only" x="240" y="180" text-anchor="middle" fill="#8FA4C2" font-family="JetBrains Mono,monospace" font-size="10">Doubling N cuts D in half — and quarters the token-to-weight ratio (D / N)</text>
        `;

        statsEl.innerHTML = `
          <div class="el-stat sky"><span>Model Size (N)</span><b>${fmtFix(N, 1)}B</b></div>
          <div class="el-stat ok"><span>Training Tokens (D)</span><b>${fmtFix(D, 1)}B</b></div>
          <div class="el-stat ${ratioCls}"><span>Tokens / Param</span><b>${fmtFix(ratio, ratio < 10 ? 2 : 1)} : 1</b></div>
        `;

        if (isSweet) {
          noteEl.innerHTML = `<b>Balanced (Chinchilla 20:1):</b> 20 training tokens for every parameter—close to the size Chinchilla’s first method recommends for this budget.`;
        } else if (N > 1.0) {
          noteEl.innerHTML = `<b>Undertrained:</b> Making the model ${fmtFix(N, 1)}× bigger leaves only ${fmtFix(D, 1)}B tokens—just ${fmtFix(ratio, 2)} tokens for every weight (${fmtFix(20 / ratio, 1)}× thinner than Chinchilla).`;
        } else {
          noteEl.innerHTML = `<b>Overtrained for fast serving:</b> A smaller ${fmtFix(N, 1)}B model reads ${fmtFix(D, 1)}B tokens (${fmtFix(ratio, 0)} tok/param)—costing the same to train, yet much cheaper to run at inference!`;
        }
      };

      slider.addEventListener("input", () => {
        N = slider.valueAsNumber;
        render();
      });
      presetBtns.forEach((btn) => {
        btn.onclick = () => {
          N = Number(btn.dataset.n);
          slider.value = String(N);
          render();
        };
      });
      render();
    },

    /* -------------------------------------------------------------------
       3. tok_sandbox — Live "Type Your Own Text" tokenizer sandbox
       ------------------------------------------------------------------- */
    tok_sandbox(body) {
      const encoder = new TextEncoder();
      const SAMPLES = [
        ["ML prose", "We pretrain Dragon (85.7M) with RMSNorm, RoPE, SwiGLU, and Hybrid Muon inside 8 GB VRAM."],
        ["Python code", "def newton_schulz5(G): return a * G + (b * AA + c * (AA @ AA)) @ G"],
        ["Emoji + cliff", "Token #65537 🐉 doubles uint16 shards from 2 GB → 4 GB!"],
        ["日本語 / हिन्दी", "日本語のトークナイザはUTF-8の3バイト文字を分割します · हिन्दी भाषा"],
      ];

      const EN50K_COMMON = new Set([
        "the", "to", "of", "and", "in", "a", "for", "is", "on", "that", "with", "as", "by", "are", "from",
        "this", "we", "you", "your", "be", "at", "or", "an", "not", "it", "one", "all", "can", "will", "into",
        "open", "model", "models", "weights", "weight", "text", "web", "scale", "token", "tokens", "shard",
        "shards", "batch", "loss", "step", "steps", "train", "training", "data", "code", "def", "return",
        "range", "import", "class", "self", "true", "false", "none", "while", "if", "else", "norm", "clip",
        "dragon", "hybrid", "muon", "adam", "adamw", "rope", "vram", "gpu", "gpus", "gb", "mb", "bf", "fp",
        "fits", "fit", "byte", "bytes", "uint", "chunk", "layer", "layers", "head", "heads", "cache", "kv",
        "newton", "cross", "filter", "inside", "doubles", "double", "pre", "ing",
      ]);

      const MULTI262K_MERGES = new Set([
        ...EN50K_COMMON,
        "pretrain", "pretraining", "rmsnorm", "swiglu", "newton_schulz", "newton_schulz5", "cross_entropy",
        "logits", "tokenizer", "tokenizers", "transformer", "checkpoint", "optimizer", "attention",
        "uint16", "uint32", "bf16", "fp32", "fp16", "fp8", "flops", "chinchilla", "deepseek", "llama",
        "gemma", "flashattention", "hatchling", "fertility", "subword", "vocabulary", "embedding",
      ]);

      const splitAsciiWord = (word, mode) => {
        const lower = word.toLowerCase();
        if (mode === "multi262k") {
          if (MULTI262K_MERGES.has(lower) || word.length <= 9) return [word];
          const out = [];
          for (let i = 0; i < word.length; i += 6) out.push(word.slice(i, i + 6));
          return out;
        }
        if (EN50K_COMMON.has(lower)) return [word];
        if (/^pretrain(ing|ed|s)?$/i.test(word)) {
          const out = [word.slice(0, 3), word.slice(3, 8)];
          if (word.length > 8) out.push(word.slice(8));
          return out;
        }
        if (/^(rmsnorm|swiglu|logits?|schulz|entropy)$/i.test(word)) {
          return [word.slice(0, 3), word.slice(3)];
        }
        if (/^uint(16|32)$/i.test(word)) return [word.slice(0, 4), word.slice(4)];
        if (/^(bf|fp)(8|16|32)$/i.test(word)) return [word.slice(0, 2), word.slice(2)];
        if (word.length <= 4) return [word];
        const pieces = [];
        let rem = word;
        const pref = rem.match(/^(pre|post|multi|sub|un|re|over|under|auto)/i);
        if (pref && rem.length - pref[0].length >= 3) {
          pieces.push(pref[0]);
          rem = rem.slice(pref[0].length);
        }
        let suf = "";
        const sm = rem.match(/(ization|ation|tions|tion|ment|ness|able|ing|ity|ed|er|es|ly|s)$/i);
        if (sm && rem.length - sm[0].length >= 3) {
          suf = sm[0];
          rem = rem.slice(0, rem.length - suf.length);
        }
        while (rem.length > 5) {
          pieces.push(rem.slice(0, 4));
          rem = rem.slice(4);
        }
        if (rem) pieces.push(rem);
        if (suf) pieces.push(suf);
        return pieces;
      };

      const isCjkOrKana = (cp) =>
        (cp >= 0x3040 && cp <= 0x30ff) ||
        (cp >= 0x4e00 && cp <= 0x9fff) ||
        (cp >= 0x3400 && cp <= 0x4dbf) ||
        (cp >= 0xac00 && cp <= 0xd7af);
      const isDevanagari = (cp) => cp >= 0x0900 && cp <= 0x097f;
      const isDevanagariMark = (cp) =>
        cp === 0x094d || (cp >= 0x093c && cp <= 0x094f) || (cp >= 0x0901 && cp <= 0x0903);

      const tokenize = (text, mode) => {
        const tokens = [];
        const chars = Array.from(text);
        let i = 0;
        const push = (raw, display, isByte = false, byteArr = null, hint = "") => {
          const bytes = byteArr || Array.from(encoder.encode(raw));
          tokens.push({ raw, display, bytes, isByte, hint });
        };
        while (i < chars.length) {
          const ch = chars[i];
          if (ch === "\r" || ch === "\n") {
            const nl = ch === "\r" && chars[i + 1] === "\n" ? "\r\n" : ch;
            i += nl.length;
            push(nl, "↵");
            continue;
          }
          if (ch === " " && chars[i + 1] === " ") {
            let j = i;
            while (j < chars.length && chars[j] === " " && j - i < 4) j++;
            const sp = chars.slice(i, j).join("");
            i = j;
            push(sp, "·".repeat(sp.length));
            continue;
          }
          const hasSpace = ch === " " && i + 1 < chars.length && chars[i + 1] !== "\n" && chars[i + 1] !== "\r";
          const start = hasSpace ? i + 1 : i;
          const lead = chars[start];
          const cp = lead.codePointAt(0);
          const spMark = mode === "multi262k" ? "▁" : "Ġ";

          if (mode === "multi262k" && /[A-Za-z]/.test(lead)) {
            let j = start;
            while (j < chars.length && /[A-Za-z0-9_]/.test(chars[j])) j++;
            const full = chars.slice(start, j).join("");
            if (full.includes("_") && MULTI262K_MERGES.has(full.toLowerCase())) {
              push((hasSpace ? " " : "") + full, (hasSpace ? spMark : "") + full);
              i = j;
              continue;
            }
          }
          if (/[A-Za-z]/.test(lead)) {
            let j = start;
            while (j < chars.length && /[A-Za-z]/.test(chars[j])) j++;
            if (j < chars.length && /\d/.test(chars[j])) {
              let k = j;
              while (k < chars.length && /\d/.test(chars[k])) k++;
              const cand = chars.slice(start, k).join("");
              if (/^(bf|fp|uint|int|gqa|fa|m|b|k|v|s)\d{1,2}$/i.test(cand) || MULTI262K_MERGES.has(cand.toLowerCase())) {
                j = k;
              }
            }
            const word = chars.slice(start, j).join("");
            splitAsciiWord(word, mode).forEach((p, idx) => {
              push((idx === 0 && hasSpace ? " " : "") + p, (idx === 0 && hasSpace ? spMark : "") + p);
            });
            i = j;
            continue;
          }
          if (/\d/.test(lead)) {
            const maxD = mode === "multi262k" ? 4 : 3;
            let j = start;
            while (j < chars.length && /\d/.test(chars[j]) && j - start < maxD) j++;
            const num = chars.slice(start, j).join("");
            push((hasSpace ? " " : "") + num, (hasSpace ? spMark : "") + num);
            i = j;
            continue;
          }
          if (cp < 128) {
            const two = start + 1 < chars.length ? lead + chars[start + 1] : "";
            const tok = /^(==|!=|<=|>=|\+=|-=|\*=|\/=|->|::|\/\/)$/.test(two) ? two : lead;
            push((hasSpace ? " " : "") + tok, (hasSpace ? spMark : "") + tok);
            i = start + tok.length;
            continue;
          }
          if (hasSpace && mode === "en50k") {
            push(" ", "Ġ");
            i += 1;
            continue;
          }
          if (mode === "en50k") {
            const bytes = Array.from(encoder.encode(lead));
            for (const b of bytes) {
              push(lead, "0x" + b.toString(16).toUpperCase().padStart(2, "0"), true, [b], lead);
            }
            i = start + 1;
          } else {
            const spP = hasSpace ? " " : "";
            const spD = hasSpace ? "▁" : "";
            if (isCjkOrKana(cp)) {
              let j = start + 1;
              if (j < chars.length && isCjkOrKana(chars[j].codePointAt(0))) j += 1;
              const seg = chars.slice(start, j).join("");
              push(spP + seg, spD + seg);
              i = j;
            } else if (isDevanagari(cp)) {
              let j = start + 1;
              while (j < chars.length && isDevanagari(chars[j].codePointAt(0)) && j - start < 4) {
                if (isDevanagariMark(chars[j].codePointAt(0)) || chars[j - 1].codePointAt(0) === 0x094d) j++;
                else break;
              }
              const seg = chars.slice(start, j).join("");
              push(spP + seg, spD + seg);
              i = j;
            } else {
              let j = start + 1;
              while (j < chars.length && (chars[j].codePointAt(0) === 0xfe0f || chars[j].codePointAt(0) === 0x200d)) {
                j++;
                if (chars[j - 1].codePointAt(0) === 0x200d && j < chars.length) j++;
              }
              const seg = chars.slice(start, j).join("");
              push(spP + seg, spD + seg);
              i = j;
            }
          }
        }
        return tokens;
      };

      const fatalDecoder = new TextDecoder("utf-8", { fatal: true });
      const DRAGON_WORD_RE = / ?[A-Za-z]+| ?[0-9]+| ?[^\sA-Za-z0-9]+|\s+/g;
      const dragonState = { status: "idle", model: null, promise: null };

      const buildDragonModel = (data) => {
        const firstMergeId = Number.isFinite(data?.first_merge_id) ? data.first_merge_id : 257;
        const eotId = Number.isFinite(data?.eot_id) ? data.eot_id : 256;
        const merges = Array.isArray(data?.merges) ? data.merges : [];
        const rank = new Map();
        const vocab = new Map();
        for (let b = 0; b < 256; b++) vocab.set(b, [b]);
        vocab.set(eotId, [10, 10]);
        for (let i = 0; i < merges.length; i++) {
          const pair = merges[i];
          if (!Array.isArray(pair) || pair.length !== 2) continue;
          const a = pair[0];
          const b = pair[1];
          const newId = firstMergeId + i;
          rank.set(a * 65536 + b, newId);
          const va = vocab.get(a);
          const vb = vocab.get(b);
          if (va && vb) vocab.set(newId, va.concat(vb));
        }
        return { firstMergeId, eotId, vocabSize: Number(data?.vocab_size) || firstMergeId + merges.length, rank, vocab, cache: new Map() };
      };

      const mergeDragonChunk = (chunk, model) => {
        const cached = model.cache.get(chunk);
        if (cached) return cached;
        let ids = Array.from(encoder.encode(chunk));
        while (ids.length >= 2) {
          let bestRank = 1e9;
          let bestA = -1;
          let bestB = -1;
          for (let i = 0; i < ids.length - 1; i++) {
            const r = model.rank.get(ids[i] * 65536 + ids[i + 1]);
            if (r !== undefined && r < bestRank) {
              bestRank = r;
              bestA = ids[i];
              bestB = ids[i + 1];
            }
          }
          if (bestRank === 1e9) break;
          const next = [];
          for (let i = 0; i < ids.length; ) {
            if (i + 1 < ids.length && ids[i] === bestA && ids[i + 1] === bestB) {
              next.push(bestRank);
              i += 2;
            } else {
              next.push(ids[i]);
              i += 1;
            }
          }
          ids = next;
        }
        if (model.cache.size < 4096) model.cache.set(chunk, ids);
        return ids;
      };

      const formatDragonToken = (id, bytes) => {
        const hex = bytes.map((b) => "0x" + b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
        try {
          const decoded = fatalDecoder.decode(Uint8Array.from(bytes));
          const hasControl = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(decoded);
          if (hasControl) {
            return { raw: decoded, display: hex, bytes, isByte: true, id, hint: "control byte" };
          }
          const display = decoded
            .replace(/\r\n|\n|\r/g, "↵")
            .replace(/\t/g, "⇥")
            .replace(/ /g, "·");
          return { raw: decoded, display: display || hex, bytes, isByte: false, id, hint: "" };
        } catch {
          return { raw: "", display: hex, bytes, isByte: true, id, hint: "partial UTF-8 byte" };
        }
      };

      const tokenizeDragon = (text, model) => {
        const tokens = [];
        if (!model) {
          // Offline fallback: raw UTF-8 bytes 0..255
          const rawBytes = Array.from(encoder.encode(text));
          for (const b of rawBytes) tokens.push(formatDragonToken(b, [b]));
          return tokens;
        }
        for (const m of text.matchAll(DRAGON_WORD_RE)) {
          const ids = mergeDragonChunk(m[0], model);
          for (const id of ids) {
            const bytes = model.vocab.get(id) || [id & 0xff];
            tokens.push(formatDragonToken(id, bytes));
          }
        }
        return tokens;
      };

      const ensureDragonLoaded = (onDone) => {
        if (dragonState.status === "ready" || dragonState.status === "error") return;
        if (!dragonState.promise) {
          dragonState.status = "loading";
          dragonState.promise = fetch("../../data/dragon_bpe.json")
            .then((res) => {
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              return res.json();
            })
            .then((data) => {
              dragonState.model = buildDragonModel(data);
              dragonState.status = "ready";
            })
            .catch(() => {
              dragonState.model = null;
              dragonState.status = "error";
            })
            .finally(() => {
              if (typeof onDone === "function") onDone();
            });
        }
      };

      let mode = "en50k";

      body.innerHTML = `
        <div class="tbtn-row">
          <button type="button" class="tbtn" data-tm="en50k" aria-pressed="true">50k-style (simplified)</button>
          <button type="button" class="tbtn" data-tm="multi262k" aria-pressed="false">262k-style (simplified)</button>
          <button type="button" class="tbtn" data-tm="dragon1k" aria-pressed="false">Dragon BPE (real 1k)</button>
        </div>
        <div class="tbtn-row" data-ts-samples>
          ${SAMPLES.map(([lbl], i) => `<button type="button" class="tbtn" data-ts="${i}" aria-pressed="${i === 0 ? "true" : "false"}">${esc(lbl)}</button>`).join("")}
        </div>
        <label class="sr-only" for="etoy-tok-input">Type text to tokenize</label>
        <textarea id="etoy-tok-input" class="el-tok-input" rows="2" spellcheck="false">${esc(SAMPLES[0][1])}</textarea>
        <div class="el-tok-chips" data-ts-chips aria-live="polite"></div>
        <div class="el-stats" data-ts-stats></div>
      `;

      const modeBtns = [...body.querySelectorAll("[data-tm]")];
      const sampleBtns = [...body.querySelectorAll("[data-ts]")];
      const ta = body.querySelector("#etoy-tok-input");
      const chipsEl = body.querySelector("[data-ts-chips]");
      const statsEl = body.querySelector("[data-ts-stats]");

      const CHIP_PAL = [
        ["rgba(123,170,240,0.22)", "rgba(123,170,240,0.48)"],
        ["rgba(83,201,155,0.20)", "rgba(83,201,155,0.48)"],
        ["rgba(243,156,75,0.20)", "rgba(243,156,75,0.48)"],
        ["rgba(182,149,248,0.22)", "rgba(182,149,248,0.48)"],
      ];

      const render = () => {
        const text = ta.value || "";
        const totalBytes = encoder.encode(text).length;

        if (mode === "dragon1k" && dragonState.status === "loading") {
          chipsEl.innerHTML = `<span style="color:#8FA4C2;font-size:13px">Loading real Dragon BPE merge table (1,024 uint16 tokens)…</span>`;
          statsEl.innerHTML = `
            <div class="el-stat sky"><span>UTF-8 bytes</span><b>${fmt(totalBytes, 0)} B</b></div>
            <div class="el-stat"><span>Tokens</span><b>—</b></div>
            <div class="el-stat ok"><span>Bytes / tok</span><b>—</b></div>
            <div class="el-stat ok"><span>1B-tok shard</span><b>2.0 GB (uint16)</b></div>
          `;
          return;
        }

        const isDragon = mode === "dragon1k";
        const toks = text.length
          ? isDragon
            ? tokenizeDragon(text, dragonState.model)
            : tokenize(text, mode)
          : [];
        const bpt = toks.length ? totalBytes / toks.length : 0;

        if (!toks.length) {
          chipsEl.innerHTML = `<span style="color:#8FA4C2;font-size:13px">Type or pick a sample above to see token boundaries.</span>`;
        } else {
          const offlineBanner =
            isDragon && dragonState.status === "error"
              ? `<div style="width:100%;color:#F39C4B;font-size:11.5px;margin-bottom:4px">Offline fallback: showing raw UTF-8 byte IDs (0–255) because <code>dragon_bpe.json</code> could not be loaded.</div>`
              : "";
          chipsEl.innerHTML =
            offlineBanner +
            toks
              .slice(0, 180)
              .map((t, idx) => {
                const hex = t.bytes.map((b) => "0x" + b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
                const tip = isDragon
                  ? `Token #${t.id} (uint16) · ${t.bytes.length} UTF-8 byte${t.bytes.length === 1 ? "" : "s"}: ${hex}${t.hint ? ` (${t.hint})` : ""}`
                  : `${t.bytes.length} UTF-8 byte${t.bytes.length === 1 ? "" : "s"}: ${hex}${t.hint ? ` (byte of ${t.hint})` : ""}`;
                const [bg, bd] = t.isByte
                  ? ["rgba(240,113,132,0.26)", "rgba(240,113,132,0.62)"]
                  : CHIP_PAL[idx % CHIP_PAL.length];
                const sub = isDragon
                  ? `<small class="tok-b">#${t.id}</small>`
                  : t.isByte
                    ? `<small class="tok-b">1B</small>`
                    : t.bytes.length > 1 && /[^\x00-\x7f]/.test(t.raw)
                      ? `<small class="tok-b">${t.bytes.length}B</small>`
                      : "";
                return `<span class="tok-chip" style="background:${bg};border-color:${bd}" title="${esc(tip)}">${esc(t.display)}${sub}</span>`;
              })
              .join("");
        }

        const shardCls = mode === "multi262k" ? "warn" : "ok";
        const shardTxt = mode === "multi262k" ? "4.0 GB (uint32)" : "2.0 GB (uint16)";
        statsEl.innerHTML = `
          <div class="el-stat sky"><span>UTF-8 bytes</span><b>${fmt(totalBytes, 0)} B</b></div>
          <div class="el-stat"><span>Tokens</span><b>${fmt(toks.length, 0)}</b></div>
          <div class="el-stat ok"><span>Bytes / tok</span><b>${toks.length ? fmtFix(bpt, 2) : "—"}</b></div>
          <div class="el-stat ${shardCls}"><span>1B-tok shard</span><b>${shardTxt}</b></div>
        `;
      };

      modeBtns.forEach((b) => {
        b.onclick = () => {
          mode = b.dataset.tm;
          modeBtns.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
          if (mode === "dragon1k" && dragonState.status === "idle") {
            ensureDragonLoaded(() => render());
          }
          render();
        };
      });
      sampleBtns.forEach((b) => {
        b.onclick = () => {
          ta.value = SAMPLES[Number(b.dataset.ts)][1];
          sampleBtns.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
          render();
        };
      });
      ta.addEventListener("input", () => {
        sampleBtns.forEach((x) => x.setAttribute("aria-pressed", "false"));
        render();
      });
      render();
    },

    /* -------------------------------------------------------------------
       4. tok_odometer — Pre-reveal prediction + 17-bit binary uint16 cliff
       ------------------------------------------------------------------- */
    tok_odometer(body) {
      let vocab = 65536;

      body.innerHTML = `
        <div class="el-pred" data-odo-pred>
          <p class="el-pred-k">Predict before you slide</p>
          <p class="el-pred-q">Your 1-billion-token shard takes <b>2.0 GB</b> with 65,536 vocabulary entries. Add <b>one</b> more token (65,537). How big is the file now?</p>
          <div class="tbtn-row">
            <button type="button" class="tbtn" data-gp="0" aria-pressed="false">Still 2.0 GB</button>
            <button type="button" class="tbtn" data-gp="1" aria-pressed="false">2.0 GB + a few bytes</button>
            <button type="button" class="tbtn" data-gp="2" aria-pressed="false">4.0 GB (doubles!)</button>
          </div>
          <p class="el-pred-fb" data-odo-fb role="status"></p>
        </div>
        <div class="tbtn-row">
          <button type="button" class="tbtn" data-v="65536" aria-pressed="true">65,536 (uint16 ceiling)</button>
          <button type="button" class="tbtn" data-v="65537" aria-pressed="false">65,537 (+1 token cliff!)</button>
        </div>
        <div class="sl-box">
          <div class="sl-head">
            <label for="etoy-odo-v">Vocabulary size (V)</label>
            <output for="etoy-odo-v" data-odo-out>65,536 entries</output>
          </div>
          <input id="etoy-odo-v" type="range" min="65534" max="65540" step="1" value="65536" data-odo-slider>
        </div>
        <div class="el-odo-wrap" data-odo-bits aria-label="17-bit binary odometer"></div>
        <div class="el-disk-bar" data-odo-bar></div>
        <div class="el-stats" data-odo-stats></div>
      `;

      const predBtns = [...body.querySelectorAll("[data-gp]")];
      const fbEl = body.querySelector("[data-odo-fb]");
      const quickBtns = [...body.querySelectorAll("[data-v]")];
      const slider = body.querySelector("[data-odo-slider]");
      const outEl = body.querySelector("[data-odo-out]");
      const bitsEl = body.querySelector("[data-odo-bits]");
      const barEl = body.querySelector("[data-odo-bar]");
      const statsEl = body.querySelector("[data-odo-stats]");

      predBtns.forEach((btn) => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.gp);
          predBtns.forEach((b, k) => b.setAttribute("aria-pressed", k === idx ? "true" : "false"));
          const head = idx === 2 ? "Spot on — it doubles to 4.0 GB! " : "Surprise — it actually doubles to 4.0 GB! ";
          fbEl.innerHTML =
            head +
            "Zero-based IDs 0..65,535 fill all 16 bits. Token #65,537 needs ID 65,536, tripping bit 2¹⁶ and forcing every single token on disk from 2-byte <code>uint16</code> up to 4-byte <code>uint32</code>.";
        };
      });

      const render = () => {
        const maxId = vocab - 1;
        const bin17 = maxId.toString(2).padStart(17, "0");
        const overflow = vocab > 65536;
        const gb = overflow ? 4.0 : 2.0;
        const dtype = overflow ? "uint32 (4 B/tok)" : "uint16 (2 B/tok)";

        outEl.textContent = `${fmt(vocab, 0)} entries (max ID ${fmt(maxId, 0)})`;
        quickBtns.forEach((b) =>
          b.setAttribute("aria-pressed", Number(b.dataset.v) === vocab ? "true" : "false"),
        );

        const bit16 = bin17[0];
        const low16 = bin17.slice(1);
        const nibbles = [low16.slice(0, 4), low16.slice(4, 8), low16.slice(8, 12), low16.slice(12, 16)];

        bitsEl.innerHTML = `
          <div class="el-odo-overflow${overflow ? " tripped" : ""}">
            <span class="el-odo-lbl">2¹⁶ OVERFLOW</span>
            <span class="el-odo-bit${bit16 === "1" ? " on" : ""}">${bit16}</span>
          </div>
          <div class="el-odo-nibbles">
            ${nibbles
              .map(
                (nib) =>
                  `<span class="el-odo-nibble">${nib
                    .split("")
                    .map((b) => `<span class="el-odo-bit${b === "1" ? " on" : ""}">${b}</span>`)
                    .join("")}</span>`,
              )
              .join("")}
          </div>
        `;

        barEl.innerHTML = `
          <div class="sl-head">
            <span style="font:600 12px/1.3 JetBrains Mono,monospace;color:#A9B9D1">1-BILLION-TOKEN DATASET ON DISK</span>
            <span style="font:700 13px/1.2 JetBrains Mono,monospace;color:${overflow ? "#F07184" : "#53C99B"}">${fmtFix(gb, 1)} GB · ${dtype}</span>
          </div>
          <div class="el-disk-track">
            <div class="el-disk-fill" style="width:${overflow ? 100 : 50}%;background:${overflow ? "#F07184" : "#53C99B"}">${fmtFix(gb, 1)} GB (${overflow ? "2× wider!" : "compact"})</div>
          </div>
        `;

        statsEl.innerHTML = `
          <div class="el-stat sky"><span>Highest ID</span><b>${fmt(maxId, 0)}</b></div>
          <div class="el-stat ${overflow ? "bad" : "ok"}"><span>Storage Dtype</span><b>${overflow ? "uint32" : "uint16"}</b></div>
          <div class="el-stat ${overflow ? "bad" : "ok"}"><span>1B-tok Shard</span><b>${fmtFix(gb, 1)} GB</b></div>
        `;
      };

      slider.addEventListener("input", () => {
        vocab = slider.valueAsNumber;
        render();
      });
      quickBtns.forEach((btn) => {
        btn.onclick = () => {
          vocab = Number(btn.dataset.v);
          slider.value = String(vocab);
          render();
        };
      });
      render();
    },

    /* -------------------------------------------------------------------
       5. attn_arcs — Clickable sentence attention arcs
       ------------------------------------------------------------------- */
    attn_arcs(body) {
      const CASES = [
        {
          id: "tired",
          label: '"too tired"',
          words: ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "too", "tired."],
          src: 7,
          arcs: [
            [1, 64, "#53C99B"],
            [10, 22, "#7BAAF0"],
            [5, 6, "#8FA4C2"],
            [3, 5, "#8FA4C2"],
            [2, 3, "#8FA4C2"],
          ],
          causal: [[1, 47, "#53C99B"], [5, 35, "#F39C4B"], [3, 10, "#8FA4C2"], [2, 8, "#8FA4C2"]],
          note: 'Ending with <b>"tired"</b> routes <b>64%</b> of <code>"it"</code>\'s attention straight back to <b>"animal"</b>.',
        },
        {
          id: "wide",
          label: '"too wide"',
          words: ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "too", "wide."],
          src: 7,
          arcs: [
            [5, 68, "#F39C4B"],
            [10, 20, "#7BAAF0"],
            [1, 5, "#8FA4C2"],
            [3, 4, "#8FA4C2"],
            [0, 3, "#8FA4C2"],
          ],
          causal: [[1, 47, "#53C99B"], [5, 35, "#F39C4B"], [3, 10, "#8FA4C2"], [2, 8, "#8FA4C2"]],
          note: 'Change one word (<code>tired</code> → <code>wide</code>) and <code>"it"</code> rewires <b>68%</b> of its weight onto <b>"street"</b>.',
        },
        {
          id: "river",
          label: '"river bank"',
          words: ["She", "sat", "on", "the", "mossy", "river", "bank", "at", "dusk."],
          src: 6,
          arcs: [
            [5, 59, "#53C99B"],
            [4, 24, "#7BAAF0"],
            [1, 11, "#F39C4B"],
            [8, 6, "#8FA4C2"],
          ],
          note: '<b>"bank"</b> pulls <b>83%</b> of its context from <b>"river"</b> + <b>"mossy"</b>, locking in the shoreline meaning.',
        },
        {
          id: "account",
          label: '"bank account"',
          words: ["She", "checked", "her", "savings", "bank", "account", "before", "rent."],
          src: 4,
          arcs: [
            [3, 46, "#F39C4B"],
            [5, 37, "#53C99B"],
            [7, 11, "#B695F8"],
            [1, 6, "#8FA4C2"],
          ],
          note: 'Same token ID <b>"bank"</b>, totally new vector: <b>46%</b> on <b>"savings"</b> and <b>37%</b> on <b>"account"</b>.',
        },
      ];

      const STOP_WORDS = new Set(["the", "a", "an", "on", "at", "her", "was", "too", "because", "before"]);
      const AFFINITY = {
        animal: ["cross", "tired", "it", "didn't", "street"],
        "didn't": ["cross", "animal", "street", "because", "tired", "wide"],
        cross: ["animal", "street", "didn't", "wide", "tired"],
        street: ["cross", "wide", "it", "animal", "the"],
        because: ["didn't", "cross", "tired", "wide", "it"],
        it: ["animal", "street", "tired", "wide", "cross"],
        was: ["it", "tired", "wide", "animal", "street"],
        too: ["tired", "wide", "was", "it"],
        tired: ["animal", "it", "too", "was", "didn't"],
        wide: ["street", "it", "too", "was", "cross"],
        she: ["sat", "checked", "her", "bank", "account"],
        sat: ["she", "bank", "river", "dusk", "mossy"],
        on: ["sat", "bank", "river", "mossy"],
        mossy: ["river", "bank", "sat", "dusk"],
        river: ["bank", "mossy", "sat", "dusk"],
        bank: ["river", "mossy", "savings", "account", "sat", "checked"],
        at: ["dusk", "sat", "bank"],
        dusk: ["sat", "bank", "river", "mossy"],
        checked: ["she", "account", "bank", "savings", "rent"],
        her: ["she", "savings", "account", "checked"],
        savings: ["bank", "account", "checked", "rent"],
        account: ["bank", "savings", "checked", "rent", "her"],
        before: ["rent", "checked", "account"],
        rent: ["account", "savings", "checked", "bank", "before"],
      };
      const ARC_PALETTE = ["#53C99B", "#7BAAF0", "#F39C4B", "#B695F8", "#8FA4C2"];
      const normWord = (w) => w.toLowerCase().replace(/[^a-z']/g, "");

      const normalizeWeights = (rawArcs) => {
        const valid = rawArcs.filter((a) => Number.isFinite(a[1]) && a[1] > 0);
        const total = valid.reduce((acc, a) => acc + a[1], 0);
        if (!valid.length || total <= 0) return [];
        const exact = valid.map(([ti, wt, col]) => ({
          ti,
          col,
          raw: (wt / total) * 100,
          floored: Math.floor((wt / total) * 100),
        }));
        let rem = 100 - exact.reduce((acc, x) => acc + x.floored, 0);
        const order = [...exact].sort((a, b) => (b.raw - b.floored) - (a.raw - a.floored));
        for (let k = 0; k < rem; k++) order[k % order.length].floored += 1;
        return exact
          .filter((x) => x.floored > 0)
          .map((x) => [x.ti, x.floored, x.col]);
      };

      const computeArcsFor = (c, srcIdx, causalOn) => {
        if (causalOn && srcIdx === 0) {
          return [[0, 100, "#7BAAF0"]];
        }
        if (srcIdx === c.src) {
          if (!causalOn) return c.arcs;
          // Both "it" sentences share every word up to "it", so their masked weights must match.
          if (c.causal) return c.causal;
          const back = c.arcs.filter(([ti]) => ti <= srcIdx);
          if (back.length) return normalizeWeights(back);
        }
        const srcNorm = normWord(c.words[srcIdx]);
        const aff = AFFINITY[srcNorm] || [];
        const scored = [];
        for (let i = 0; i < c.words.length; i++) {
          if (i === srcIdx) continue;
          if (causalOn && i > srcIdx) continue;
          const wn = normWord(c.words[i]);
          const dist = Math.abs(i - srcIdx);
          let sc = 0.25 / (1 + 0.35 * dist);
          if (!STOP_WORDS.has(wn)) sc += 0.45 / (1 + 0.18 * dist);
          if (srcNorm === "the" && i === srcIdx + 1) sc += 2.6;
          if (wn === "the" && i === srcIdx - 1) sc += 0.55;
          const affIdx = aff.indexOf(wn);
          if (affIdx !== -1) sc += 2.4 - affIdx * 0.32;
          const revAff = AFFINITY[wn] || [];
          if (revAff.includes(srcNorm)) sc += 0.75;
          scored.push({ ti: i, sc });
        }
        if (!scored.length) return [[srcIdx, 100, "#7BAAF0"]];
        scored.sort((a, b) => b.sc - a.sc || a.ti - b.ti);
        const top = scored.slice(0, Math.min(4, scored.length));
        const maxSc = top[0].sc;
        const withTemp = top.map((item, rank) => {
          const expW = Math.exp((item.sc - maxSc) * 1.15);
          const col = rank < 3 ? ARC_PALETTE[rank] : "#8FA4C2";
          return [item.ti, expW, col];
        });
        return normalizeWeights(withTemp);
      };

      let curIdx = 0;
      let activeSrc = CASES[0].src;
      let causalOn = false;

      body.innerHTML = `
        <div class="tbtn-row" data-aa-btns></div>
        <div class="tbtn-row" data-aa-mask>
          <button type="button" class="tbtn" data-causal="0" aria-pressed="true">Bidirectional (encoder)</button>
          <button type="button" class="tbtn" data-causal="1" aria-pressed="false">Causal mask: ON (decoder)</button>
        </div>
        <div class="el-svg-box">
          <svg viewBox="0 0 560 162" role="group" aria-label="Attention arcs connecting a focus word to context words" data-aa-svg></svg>
        </div>
        <p class="el-note-dark" data-aa-note></p>
      `;

      const btnsEl = body.querySelector("[data-aa-btns]");
      const maskBtns = [...body.querySelectorAll("[data-causal]")];
      const svg = body.querySelector("[data-aa-svg]");
      const noteEl = body.querySelector("[data-aa-note]");

      const render = () => {
        const c = CASES[curIdx];
        activeSrc = clamp(activeSrc, 0, c.words.length - 1);
        btnsEl.innerHTML = CASES.map(
          (item, i) =>
            `<button type="button" class="tbtn" data-aa="${i}" aria-pressed="${i === curIdx ? "true" : "false"}">${esc(item.label)}</button>`,
        ).join("");
        btnsEl.querySelectorAll("[data-aa]").forEach((b) => {
          b.onclick = () => {
            curIdx = Number(b.dataset.aa);
            activeSrc = CASES[curIdx].src;
            render();
          };
        });
        maskBtns.forEach((b) =>
          b.setAttribute("aria-pressed", (b.dataset.causal === "1") === causalOn ? "true" : "false"),
        );

        const arcs = computeArcsFor(c, activeSrc, causalOn);

        // Compute proportional word slot centers inside 12..548
        const weights = c.words.map((w) => Math.max(3.6, w.length + 1.4));
        const totalW = weights.reduce((a, b) => a + b, 0);
        const padX = 12;
        const usable = 560 - padX * 2;
        const centers = [];
        const widths = [];
        let cursor = padX;
        weights.forEach((wt) => {
          const sw = (wt / totalW) * usable;
          centers.push(cursor + sw / 2);
          widths.push(sw);
          cursor += sw;
        });

        const baseY = 122;
        const srcX = centers[activeSrc];
        const targetMap = new Map(arcs.map(([ti, pct, col]) => [ti, { pct, col }]));

        let s = `<text x="14" y="18" fill="#7BAAF0" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">ATTENTION FROM "${esc(c.words[activeSrc].toUpperCase())}"${causalOn ? " · CAUSAL MASK" : ""}</text>`;
        s += `<text class="wide-only" x="546" y="18" text-anchor="end" fill="#8FA4C2" font-family="JetBrains Mono,monospace" font-size="9.5">Click any word to inspect its arcs</text>`;

        // Draw low-weight arcs first, top-weight arcs on top
        const orderedArcs = [...arcs].sort((a, b) => a[1] - b[1]);
        orderedArcs.forEach(([ti, pct, col]) => {
          if (ti === activeSrc) {
            // Self-attention loop (e.g. token 0 under causal mask)
            const loopX = srcX;
            const ctrlY = baseY - 62;
            s += `<path d="M${(loopX - 7).toFixed(1)},${baseY - 2} C${(loopX - 24).toFixed(1)},${ctrlY.toFixed(1)} ${(loopX + 24).toFixed(1)},${ctrlY.toFixed(1)} ${(loopX + 7).toFixed(1)},${baseY - 2}" fill="none" stroke="${col}" stroke-width="3.6" stroke-linecap="round"/>`;
            const badgeX = clamp(loopX, 26, 534);
            const badgeY = baseY - 52;
            s += `<rect x="${(badgeX - 21).toFixed(1)}" y="${(badgeY - 10).toFixed(1)}" width="42" height="18" rx="9" fill="#080E1A" stroke="${col}" stroke-width="1.3"/>`;
            s += `<text x="${badgeX.toFixed(1)}" y="${(badgeY + 2.5).toFixed(1)}" text-anchor="middle" fill="${col}" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">${pct}%</text>`;
            return;
          }
          const tx = centers[ti];
          const midX = (srcX + tx) / 2;
          const dist = Math.abs(srcX - tx);
          const lift = clamp(32 + dist * 0.28 + (pct > 30 ? 18 : 0), 34, 96);
          const ctrlY = baseY - lift;
          const sw = clamp(1.2 + (pct / 100) * 5.2, 1.3, 5.8);
          const op = clamp(0.28 + (pct / 100) * 0.82, 0.3, 1.0);
          s += `<path d="M${srcX.toFixed(1)},${baseY - 4} Q${midX.toFixed(1)},${ctrlY.toFixed(1)} ${tx.toFixed(1)},${baseY - 4}" fill="none" stroke="${col}" stroke-width="${sw.toFixed(1)}" opacity="${op.toFixed(2)}" stroke-linecap="round"/>`;
          if (pct >= 11) {
            const apexY = 0.25 * (baseY - 4) + 0.5 * ctrlY + 0.25 * (baseY - 4);
            s += `<rect x="${(midX - 18).toFixed(1)}" y="${(apexY - 10).toFixed(1)}" width="36" height="18" rx="9" fill="#080E1A" stroke="${col}" stroke-width="1.3"/>`;
            s += `<text x="${midX.toFixed(1)}" y="${(apexY + 2.5).toFixed(1)}" text-anchor="middle" fill="${col}" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">${pct}%</text>`;
          }
        });

        // Draw clickable word pills along bottom row
        c.words.forEach((w, idx) => {
          const cx = centers[idx];
          const pw = Math.max(26, widths[idx] - 4);
          const isSrc = idx === activeSrc;
          const isMasked = causalOn && idx > activeSrc;
          const hit = isMasked ? null : targetMap.get(idx);
          const fill = isSrc ? "#1E3A5F" : isMasked ? "#0B1322" : hit && hit.pct >= 20 ? "#132B28" : "#101B2E";
          const stroke = isSrc ? "#7BAAF0" : isMasked ? "#1F3048" : hit && hit.pct >= 20 ? hit.col : "#243854";
          const txtCol = isSrc ? "#FFFFFF" : isMasked ? "#536782" : hit && hit.pct >= 20 ? "#FFFFFF" : "#A9B9D1";
          s += `<g data-word-idx="${idx}" style="cursor:pointer" role="button" tabindex="0" aria-label="Focus attention on ${esc(w)}">`;
          if (isMasked) {
            s += `<rect x="${(cx - 12).toFixed(1)}" y="${baseY - 17}" width="24" height="14" rx="7" fill="#0D1729" stroke="#2D4261" stroke-width="1"/>`;
            s += `<text x="${cx.toFixed(1)}" y="${baseY - 7}" text-anchor="middle" fill="#7D93B2" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">−∞</text>`;
          }
          s += `<rect x="${(cx - pw / 2).toFixed(1)}" y="${baseY}" width="${pw.toFixed(1)}" height="28" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${isSrc || (hit && hit.pct >= 20) ? 1.8 : 1}"${isMasked ? ' stroke-dasharray="3 2" opacity="0.6"' : ""}/>`;
          s += `<text x="${cx.toFixed(1)}" y="${baseY + 18}" text-anchor="middle" fill="${txtCol}" font-family="Manrope,sans-serif" font-size="${c.words.length > 9 ? 10.8 : 12}" font-weight="${isSrc || (hit && hit.pct >= 20) ? 700 : 500}"${isMasked ? ' opacity="0.65"' : ""}>${esc(w)}</text>`;
          s += `</g>`;
        });

        svg.innerHTML = s;

        const srcWord = c.words[activeSrc];
        if (causalOn && activeSrc === 0) {
          noteEl.innerHTML = `<b>First token under causal mask:</b> <code>"${esc(srcWord)}"</code> has no earlier tokens to read, and every future word is masked to <code>−∞</code> before softmax—so it puts <b>100%</b> self-attention on itself.`;
        } else if (activeSrc === c.src && !causalOn) {
          noteEl.innerHTML = c.note;
        } else if (activeSrc === c.src && c.causal) {
          noteEl.innerHTML = `<b>Causal mask active:</b> <code>"it"</code> can't see the last word, so "tired" and "wide" give the same weights here. A chat model has to settle what "it" means at a later word.`;
        } else {
          const topSorted = [...arcs].sort((a, b) => b[1] - a[1]);
          const top1 = topSorted[0];
          const top2 = topSorted[1];
          const maskedCount = causalOn ? c.words.length - 1 - activeSrc : 0;
          const topSummary = top2
            ? `<b>${top1[1]}%</b> on <b>"${esc(c.words[top1[0]])}"</b> and <b>${top2[1]}%</b> on <b>"${esc(c.words[top2[0]])}"</b>`
            : `<b>${top1[1]}%</b> on <b>"${esc(c.words[top1[0]])}"</b>`;
          if (causalOn) {
            noteEl.innerHTML =
              maskedCount > 0
                ? `<b>Causal mask active:</b> ${maskedCount} future word${maskedCount === 1 ? "" : "s"} to the right ${maskedCount === 1 ? "gets" : "get"} <code>−∞</code> (0% weight), renormalizing <code>"${esc(srcWord)}"</code>'s backward attention to 100% (${topSummary}). Click the last word to see full backward context!`
                : `<b>Final token (causal):</b> <code>"${esc(srcWord)}"</code> sits at the end so nothing is masked—it attends backward with ${topSummary}.`;
          } else {
            noteEl.innerHTML = `<b>Inspecting "${esc(srcWord)}" (bidirectional):</b> routes ${topSummary}. Toggle <b>Causal mask: ON</b> to block future words to the right.`;
          }
        }
      };

      maskBtns.forEach((b) => {
        b.onclick = () => {
          causalOn = b.dataset.causal === "1";
          render();
        };
      });

      const pickWordFromTarget = (target) => {
        const g = target && target.closest ? target.closest("[data-word-idx]") : null;
        if (!g) return;
        const idx = Number(g.dataset.wordIdx);
        if (Number.isInteger(idx) && idx >= 0) {
          activeSrc = idx;
          render();
        }
      };
      svg.addEventListener("click", (ev) => pickWordFromTarget(ev.target));
      svg.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          const g = ev.target && ev.target.closest ? ev.target.closest("[data-word-idx]") : null;
          if (g) {
            ev.preventDefault();
            pickWordFromTarget(g);
          }
        }
      });

      render();
    },

    /* -------------------------------------------------------------------
       6. attn_sticky — 2-slider sticky-note dot product & softmax
       ------------------------------------------------------------------- */
    attn_sticky(body) {
      let q1 = 2.0;
      let q2 = 0.2;
      let scaledOn = true;
      const KEYS = [
        { word: "animal", k: [2, 0], col: "#53C99B", tag: "living thing" },
        { word: "street", k: [0, 2], col: "#F39C4B", tag: "place" },
        { word: "the", k: [0, 0], col: "#7BAAF0", tag: "filler" },
      ];

      body.innerHTML = `
        <div class="tbtn-row" data-as-pre>
          <button type="button" class="tbtn" data-q="2.0,0.2" aria-pressed="true">"too tired" → living thing</button>
          <button type="button" class="tbtn" data-q="0.2,2.0" aria-pressed="false">"too wide" → place</button>
          <button type="button" class="tbtn" data-q="1.0,1.0" aria-pressed="false">Look for both equally</button>
        </div>
        <div class="tbtn-row" data-as-scale>
          <button type="button" class="tbtn" data-sc="1" aria-pressed="true">✓ Divide by √dₖ (calmed)</button>
          <button type="button" class="tbtn" data-sc="0" aria-pressed="false">✕ Drop √dₖ at dₖ = 128 (spiky!)</button>
        </div>
        <div class="slider-grid">
          <div class="sl-box">
            <div class="sl-head">
              <label for="etoy-q1">q₁: Looking for a living thing?</label>
              <output for="etoy-q1" data-q1-out>2.0</output>
            </div>
            <input id="etoy-q1" type="range" min="0" max="2.5" step="0.1" value="2.0" data-q1>
          </div>
          <div class="sl-box">
            <div class="sl-head">
              <label for="etoy-q2">q₂: Looking for a place?</label>
              <output for="etoy-q2" data-q2-out>0.2</output>
            </div>
            <input id="etoy-q2" type="range" min="0" max="2.5" step="0.1" value="0.2" data-q2>
          </div>
        </div>
        <div class="word-bars" data-as-bars></div>
        <p class="el-note-dark" data-as-note></p>
      `;

      const preBtns = [...body.querySelectorAll("[data-as-pre] [data-q]")];
      const scBtns = [...body.querySelectorAll("[data-as-scale] [data-sc]")];
      const s1 = body.querySelector("[data-q1]");
      const s2 = body.querySelector("[data-q2]");
      const o1 = body.querySelector("[data-q1-out]");
      const o2 = body.querySelector("[data-q2-out]");
      const barsEl = body.querySelector("[data-as-bars]");
      const noteEl = body.querySelector("[data-as-note]");

      const render = () => {
        o1.textContent = fmtFix(q1, 1);
        o2.textContent = fmtFix(q2, 1);
        preBtns.forEach((b) => {
          const [a, c] = b.dataset.q.split(",").map(Number);
          b.setAttribute("aria-pressed", Math.abs(a - q1) < 0.05 && Math.abs(c - q2) < 0.05 ? "true" : "false");
        });
        scBtns.forEach((b) =>
          b.setAttribute("aria-pressed", (b.dataset.sc === "1") === scaledOn ? "true" : "false"),
        );

        // Dropping the divisor at d_k = 128 leaves scores sqrt(128) = 11.3x larger than the calmed ones.
        const scaleMult = scaledOn ? 1 / Math.SQRT2 : Math.sqrt(128) / Math.SQRT2;
        const dots = KEYS.map((item) => item.k[0] * q1 + item.k[1] * q2);
        const scaled = dots.map((d) => d * scaleMult);
        const maxS = Math.max(...scaled);
        const exps = scaled.map((x) => Math.exp(x - maxS));
        const sumE = exps.reduce((a, b) => a + b, 0);
        const probs = exps.map((e) => (e / sumE) * 100);

        barsEl.innerHTML = KEYS.map((item, i) => {
          const pct = probs[i];
          return `<div class="sl-box" style="gap:5px;padding:9px 11px">
            <div class="sl-head">
              <span style="font:700 13px/1.2 JetBrains Mono,monospace;color:#FFFFFF">${esc(item.word)} <span style="color:#8FA4C2;font-weight:500">= [${item.k[0]}, ${item.k[1]}]</span></span>
              <span style="font:600 12px/1.2 JetBrains Mono,monospace;color:${item.col}">score = ${fmtFix(scaled[i], 2)} → <b>${fmtFix(pct, 1)}%</b></span>
            </div>
            <div class="wb-track"><div class="wb-fill" style="width:${clamp(pct, 2, 100).toFixed(1)}%;background:${item.col}"></div></div>
          </div>`;
        }).join("");

        noteEl.innerHTML = scaledOn
          ? `Query <code>q = [${fmtFix(q1, 1)}, ${fmtFix(q2, 1)}]</code>. Dividing by <code>√dₖ</code> keeps scores calm so <code>softmax</code> blends context smoothly and gradients stay alive.`
          : `<b>Without <code>÷ √dₖ</code> at <code>dₖ = 128</code>:</b> raw dot products run ~11× larger, ${
              Math.max(...probs) > 90
                ? "slamming <code>softmax</code> into a near-100% winner-take-all spike where gradients vanish!"
                : "so <code>softmax</code> shuts out every word except the tied leaders. Nudge either slider and one takes all."
            }`;
      };

      scBtns.forEach((b) => {
        b.onclick = () => {
          scaledOn = b.dataset.sc === "1";
          render();
        };
      });

      s1.addEventListener("input", () => {
        q1 = s1.valueAsNumber;
        render();
      });
      s2.addEventListener("input", () => {
        q2 = s2.valueAsNumber;
        render();
      });
      preBtns.forEach((btn) => {
        btn.onclick = () => {
          const [a, b] = btn.dataset.q.split(",").map(Number);
          q1 = a;
          q2 = b;
          s1.value = String(q1);
          s2.value = String(q2);
          render();
        };
      });
      render();
    },

    /* -------------------------------------------------------------------
       7. opt_valley — Interactive 2D loss canyon + real-time step animation
       ------------------------------------------------------------------- */
    opt_valley(body) {
      let rot = 45;
      let opt = "all";
      const NSTEPS = 30;
      const KAPPA = 16;
      let stepN = NSTEPS;
      let startWorld = null; // null => canonical toWorld(-1.08, 0.28)
      let timer = null;

      body.innerHTML = `
        <div class="el-pred">
          <p class="el-pred-k">Predict before you test</p>
          <p class="el-pred-q">AdamW cruises straight down the <code>0°</code> canyon. Now rotate the <b>exact same canyon 45°</b> without making it steeper — does AdamW stay straight?</p>
          <div class="tbtn-row">
            <button type="button" class="tbtn" data-ovp="0" aria-pressed="false">Yes — same shape, same path</button>
            <button type="button" class="tbtn" data-ovp="1" aria-pressed="false">No — diagonal coupling trips it up</button>
          </div>
          <p class="el-pred-fb" data-ov-fb role="status"></p>
        </div>
        <div class="tbtn-row">
          <button type="button" class="tbtn" data-rot="0" aria-pressed="false">0° Axis-aligned</button>
          <button type="button" class="tbtn" data-rot="45" aria-pressed="true">45° Rotated canyon</button>
        </div>
        <div class="tbtn-row">
          <button type="button" class="tbtn" data-opt="all" aria-pressed="true">Race all 3</button>
          <button type="button" class="tbtn" data-opt="sgd" aria-pressed="false">SGD</button>
          <button type="button" class="tbtn" data-opt="adamw" aria-pressed="false">AdamW</button>
          <button type="button" class="tbtn" data-opt="muon" aria-pressed="false">Muon</button>
          <button type="button" class="tbtn tbtn-play" data-ov-play aria-pressed="false">▶ Animate steps</button>
        </div>
        <div class="el-svg-box">
          <svg viewBox="0 0 480 222" style="cursor:crosshair" role="img" aria-label="2D loss canyon trajectory comparing SGD, AdamW, and Muon. Click anywhere in the canyon to drop a new start point." data-ov-svg></svg>
        </div>
        <div class="el-stats" data-ov-stats></div>
        <p class="el-note-dark" data-ov-note></p>
      `;

      const ovPredBtns = [...body.querySelectorAll("[data-ovp]")];
      const ovFb = body.querySelector("[data-ov-fb]");
      ovPredBtns.forEach((btn) => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.ovp);
          ovPredBtns.forEach((b, k) => b.setAttribute("aria-pressed", k === idx ? "true" : "false"));
          ovFb.innerHTML =
            (idx === 1 ? "Spot on — rotating breaks AdamW! " : "Surprise — rotating trips AdamW up! ") +
            "Because AdamW scales each coordinate independently, twisting the valley 45° couples <code>x</code> and <code>y</code>. Watch <b>Race all 3</b> (or compare <b>AdamW</b> vs <b>Muon</b>) at 45°.";
        };
      });

      const rotBtns = [...body.querySelectorAll("[data-rot]")];
      const optBtns = [...body.querySelectorAll("[data-opt]")];
      const playBtn = body.querySelector("[data-ov-play]");
      const svg = body.querySelector("[data-ov-svg]");
      const statsEl = body.querySelector("[data-ov-stats]");
      const noteEl = body.querySelector("[data-ov-note]");

      const CX = 240, CY = 122, SC = 78;
      const WX = (x) => CX + x * SC;
      const WY = (y) => CY - y * SC;

      const simulate = (kind, deg, customStart) => {
        const rad = (deg * Math.PI) / 180;
        const cosT = Math.cos(rad);
        const sinT = Math.sin(rad);
        const toWorld = (v, u) => [v * cosT - u * sinT, v * sinT + u * cosT];
        const toEig = (x, y) => [x * cosT + y * sinT, -x * sinT + y * cosT];
        const lossAt = (x, y) => {
          const [v, u] = toEig(x, y);
          return 0.5 * (v * v + KAPPA * u * u);
        };
        const gradAt = (x, y) => {
          const [v, u] = toEig(x, y);
          return toWorld(v, KAPPA * u);
        };
        let [x, y] = customStart ? [customStart[0], customStart[1]] : toWorld(-1.08, 0.28);
        let mx = 0, my = 0, vx = 0, vy = 0;
        // Muon updates a whole matrix, so its weights get a second row that walks the same canyon off screen.
        let row2 = toWorld(0.6, 0.25);
        let momentum = [0, 0, 0, 0];
        const pts = [[x, y]];
        let hit = null;
        for (let t = 1; t <= NSTEPS; t++) {
          const [gx, gy] = gradAt(x, y);
          if (kind === "sgd") {
            const lr = 1.82 / KAPPA;
            x -= lr * gx;
            y -= lr * gy;
          } else if (kind === "adamw") {
            const b1 = 0.65, b2 = 0.85, lr = 0.14, eps = 1e-4;
            mx = b1 * mx + (1 - b1) * gx;
            my = b1 * my + (1 - b1) * gy;
            vx = b2 * vx + (1 - b2) * gx * gx;
            vy = b2 * vy + (1 - b2) * gy * gy;
            const mxh = mx / (1 - b1 ** t), myh = my / (1 - b1 ** t);
            const vxh = vx / (1 - b2 ** t), vyh = vy / (1 - b2 ** t);
            x -= lr * (mxh / (Math.sqrt(vxh) + eps));
            y -= lr * (myh / (Math.sqrt(vyh) + eps));
          } else {
            const b1 = 0.55, lr = 0.14;
            const grad = [gx, gy, ...gradAt(...row2)];
            momentum = momentum.map((m, i) => b1 * m + (1 - b1) * grad[i]);
            const step = newtonSchulz(momentum);
            x -= lr * step[0];
            y -= lr * step[1];
            row2 = [row2[0] - lr * step[2], row2[1] - lr * step[3]];
          }
          x = clamp(x, -2.75, 2.75);
          y = clamp(y, -1.12, 1.18);
          pts.push([x, y]);
          if (hit === null && lossAt(x, y) < 0.025) hit = t;
        }
        return { pts, hit, lossAt, toWorld };
      };

      const META = {
        sgd: {
          nm: "SGD",
          col: "#F39C4B",
          note: () => "<b>SGD bounces wall-to-wall:</b> Because the canyon is 16× steeper across than along, one shared learning rate zig-zags wildly on its way down. <em>Click anywhere in the canyon to drop a new start point.</em>",
        },
        adamw: {
          nm: "AdamW",
          col: "#7BAAF0",
          note: (deg) =>
            (deg === 0
              ? "<b>AdamW at 0°:</b> When the canyon lines up with the x/y axes, per-coordinate scaling handles the steepness cleanly."
              : "<b>AdamW fooled at 45°:</b> Rotating the canyon couples x and y—diagonal scaling can't see the tilt, so it curves and overshoots.") +
            " <em>Click anywhere in the canyon to drop a new start point.</em>",
        },
        muon: {
          nm: "Muon",
          col: "#53C99B",
          note: () => "<b>Muon walks the same path at any angle:</b> it evens out the update matrix as a whole, so turning the canyon just turns its path. The canyon plots one row of a 2 × 2 weight matrix. <em>Click anywhere in the canyon to drop a new start point.</em>",
        },
        all: {
          nm: "Race all 3",
          col: "#53C99B",
          note: (deg) =>
            (deg === 0
              ? "<b>3-way race at 0°:</b> Both AdamW and Muon descend cleanly when the valley aligns with the axes, while SGD bounces wall-to-wall."
              : "<b>3-way race at 45°:</b> Rotating the valley trips up AdamW's axis-aligned scaling while Muon takes the same number of steps as at 0°.") +
            " <em>Click anywhere in the canyon to drop a new start point.</em>",
        },
      };

      const fmtSteps = (hit) => (hit ? `${hit} ${hit === 1 ? "step" : "steps"}` : `>${NSTEPS} steps`);

      // From a start point the reader picked, any of the three can win. Report what happened.
      const raceFrom = (sims) => {
        const done = Object.keys(sims).filter((k) => sims[k].hit !== null);
        const best = Math.min(...done.map((k) => sims[k].hit));
        const winners = done.filter((k) => sims[k].hit === best).map((k) => META[k].nm);
        const result = !done.length
          ? `Nobody gets there in ${NSTEPS} steps.`
          : winners.length > 1
            ? `${winners.join(" and ")} tie at ${fmtSteps(best)}.`
            : `${winners[0]} gets there first, in ${fmtSteps(best)}.`;
        return `<b>From your start point:</b> ${result} The winner depends on where you start. <em>Click somewhere else to try again.</em>`;
      };

      const stopAnim = (done = false) => {
        if (timer !== null) {
          clearInterval(timer);
          timer = null;
        }
        playBtn.setAttribute("aria-pressed", "false");
        playBtn.textContent = done ? "↺ Replay steps" : "▶ Animate steps";
      };

      const startAnim = () => {
        stopAnim(false);
        stepN = 1;
        playBtn.setAttribute("aria-pressed", "true");
        playBtn.textContent = "❚❚ Pause";
        render();
        timer = setInterval(() => {
          if (stepN >= NSTEPS) {
            stopAnim(true);
            return;
          }
          stepN += 1;
          render();
          if (stepN >= NSTEPS) stopAnim(true);
        }, 85);
      };

      const render = () => {
        const sgdSim = simulate("sgd", rot, startWorld);
        const adamSim = simulate("adamw", rot, startWorld);
        const muonSim = simulate("muon", rot, startWorld);
        const sims = { sgd: sgdSim, adamw: adamSim, muon: muonSim };
        const isAll = opt === "all";
        const refSim = isAll ? muonSim : sims[opt];
        const meta = META[opt];

        let s = `<defs><clipPath id="ov-clip"><rect x="12" y="24" width="456" height="190" rx="6"/></clipPath></defs>`;

        if (isAll) {
          s += `<text x="14" y="17" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">`;
          s += `<tspan fill="#F39C4B">● SGD</tspan><tspan fill="#6E84A3"> · </tspan>`;
          s += `<tspan fill="#7BAAF0">● AdamW</tspan><tspan fill="#6E84A3"> · </tspan>`;
          s += `<tspan fill="#53C99B">● Muon</tspan><tspan fill="#8FA4C2" class="wide-only"> · ${rot}° · STEP ${stepN}/${NSTEPS}</tspan>`;
          s += `</text>`;
          const fastest = [
            ["SGD", sgdSim.hit, "#F39C4B"],
            ["AdamW", adamSim.hit, "#7BAAF0"],
            ["Muon", muonSim.hit, "#53C99B"],
          ]
            .filter(([, h]) => h !== null)
            .sort((a, b) => a[1] - b[1])[0];
          const badgeTxt = fastest
            ? `${fastest[0].toUpperCase()} @ STEP ${fastest[1]}`
            : `STEP ${stepN}/${NSTEPS}`;
          const badgeCol = fastest ? fastest[2] : "#F39C4B";
          s += `<text x="466" y="17" text-anchor="end" fill="${badgeCol}" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${badgeTxt}</text>`;
        } else {
          s += `<text x="14" y="17" fill="${meta.col}" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">${meta.nm.toUpperCase()} · ${rot}° CANYON<tspan class="wide-only"> · STEP ${stepN}/${NSTEPS}</tspan></text>`;
          s += `<text x="466" y="17" text-anchor="end" fill="${refSim.hit && stepN >= refSim.hit ? "#53C99B" : "#F39C4B"}" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${refSim.hit ? "LOSS < 0.025 @ STEP " + refSim.hit : "STILL BOUNCING"}</text>`;
        }

        s += `<g clip-path="url(#ov-clip)">`;
        s += `<line x1="14" x2="466" y1="${CY}" y2="${CY}" stroke="#192940" stroke-dasharray="3 3"/>`;
        s += `<line x1="${CX}" x2="${CX}" y1="26" y2="212" stroke="#192940" stroke-dasharray="3 3"/>`;

        [0.05, 0.18, 0.42, 0.78, 1.25].forEach((cVal, ci) => {
          const rv = Math.sqrt(2 * cVal);
          const ru = Math.sqrt((2 * cVal) / KAPPA);
          let d = "";
          for (let a = 0; a <= 64; a++) {
            const ang = (a / 64) * Math.PI * 2;
            const [wx, wy] = refSim.toWorld(rv * Math.cos(ang), ru * Math.sin(ang));
            const sx = WX(wx);
            const sy = WY(wy);
            d += (a ? "L" : "M") + sx.toFixed(1) + "," + sy.toFixed(1);
          }
          s += `<path d="${d}Z" fill="none" stroke="#B695F8" stroke-width="${ci === 0 ? 1.4 : 1}" opacity="${(0.52 - ci * 0.08).toFixed(2)}"/>`;
        });

        s += `<text x="20" y="39" fill="#8FA4C2" font-family="JetBrains Mono,monospace" font-size="9.5" paint-order="stroke" stroke="#080E1A" stroke-width="3.5" stroke-linejoin="round" style="pointer-events:none">Click anywhere in the canyon to drop w₀</text>`;

        if (isAll) {
          const racers = [
            { sim: sgdSim, col: "#F39C4B", sw: 2.0, op: 0.88 },
            { sim: adamSim, col: "#7BAAF0", sw: 2.3, op: 0.95 },
            { sim: muonSim, col: "#53C99B", sw: 2.6, op: 1.0 },
          ];
          racers.forEach(({ sim, col, sw, op }) => {
            const slice = sim.pts.slice(0, stepN + 1);
            const pathStr = slice.map(([x, y], i) => (i ? "L" : "M") + WX(x).toFixed(1) + "," + WY(y).toFixed(1)).join("");
            s += `<path d="${pathStr}" fill="none" stroke="${col}" stroke-width="${sw}" opacity="${op}" stroke-linejoin="round"/>`;
            slice.forEach(([x, y], i) => {
              if (i > 0 && i % 4 === 0) {
                s += `<circle cx="${WX(x).toFixed(1)}" cy="${WY(y).toFixed(1)}" r="2.1" fill="${col}" stroke="#080E1A" stroke-width="1"/>`;
              }
            });
          });
          // Draw live racing heads on top of all paths
          racers.forEach(({ sim, col }) => {
            const endPt = sim.pts[Math.min(stepN, sim.pts.length - 1)];
            const ex = WX(endPt[0]).toFixed(1), ey = WY(endPt[1]).toFixed(1);
            s += `<circle cx="${ex}" cy="${ey}" r="7.5" fill="${col}" opacity="0.26"/>`;
            s += `<circle cx="${ex}" cy="${ey}" r="4.4" fill="#FFFFFF" stroke="${col}" stroke-width="2.2"/>`;
          });
        } else {
          if (opt !== "sgd") {
            const sgdSlice = sgdSim.pts.slice(0, stepN + 1);
            const sp = sgdSlice.map(([x, y], i) => (i ? "L" : "M") + WX(x).toFixed(1) + "," + WY(y).toFixed(1)).join("");
            s += `<path d="${sp}" fill="none" stroke="#F39C4B" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.52"/>`;
          }
          const slice = refSim.pts.slice(0, stepN + 1);
          const endPt = slice[slice.length - 1];
          const pathStr = slice.map(([x, y], i) => (i ? "L" : "M") + WX(x).toFixed(1) + "," + WY(y).toFixed(1)).join("");
          s += `<path d="${pathStr}" fill="none" stroke="${meta.col}" stroke-width="2.6" stroke-linejoin="round"/>`;
          slice.forEach(([x, y], i) => {
            if (i === 0 || i % 3 === 0) {
              s += `<circle cx="${WX(x).toFixed(1)}" cy="${WY(y).toFixed(1)}" r="${i === 0 ? 4.5 : 2.3}" fill="${i === 0 ? "#FFFFFF" : meta.col}" stroke="#080E1A" stroke-width="1.2"/>`;
            }
          });
          const ex = WX(endPt[0]).toFixed(1), ey = WY(endPt[1]).toFixed(1);
          s += `<circle cx="${ex}" cy="${ey}" r="8" fill="${meta.col}" opacity="0.28"/>`;
          s += `<circle cx="${ex}" cy="${ey}" r="4.8" fill="#FFFFFF" stroke="${meta.col}" stroke-width="2.2"/>`;
        }

        // Minimum & start markers with dark halos
        s += `<circle cx="${CX}" cy="${CY}" r="4.8" fill="#53C99B" stroke="#080E1A" stroke-width="1.5"/>`;
        s += `<text x="${CX + 9}" y="${CY + 4}" fill="#53C99B" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700" paint-order="stroke" stroke="#080E1A" stroke-width="4" stroke-linejoin="round">w* (min)</text>`;

        const stX = WX(refSim.pts[0][0]);
        const stY = WY(refSim.pts[0][1]);
        s += `<circle cx="${stX.toFixed(1)}" cy="${stY.toFixed(1)}" r="4.6" fill="#FFFFFF" stroke="#080E1A" stroke-width="1.6"/>`;
        const lblAnchor = stX < 84 ? "start" : "end";
        const lblX = stX < 84 ? stX + 8 : stX - 8;
        const lblY = stY < 52 ? stY + 15 : stY - 7;
        s += `<text x="${lblX.toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="${lblAnchor}" fill="#E8EEF7" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700" paint-order="stroke" stroke="#080E1A" stroke-width="4" stroke-linejoin="round">w₀</text>`;
        s += `</g>`;

        svg.innerHTML = s;
        if (isAll) {
          statsEl.innerHTML = `
            <div class="el-stat warn"><span>SGD</span><b>${fmtSteps(sgdSim.hit)}</b></div>
            <div class="el-stat sky"><span>AdamW</span><b>${fmtSteps(adamSim.hit)}</b></div>
            <div class="el-stat ok"><span>Muon</span><b>${fmtSteps(muonSim.hit)}</b></div>
          `;
        } else {
          const endPt = refSim.pts[Math.min(stepN, refSim.pts.length - 1)];
          const curLoss = refSim.lossAt(endPt[0], endPt[1]);
          statsEl.innerHTML = `
            <div class="el-stat sky"><span>Step</span><b>${stepN} / ${NSTEPS}</b></div>
            <div class="el-stat ${curLoss < 0.03 ? "ok" : "warn"}"><span>Current Loss</span><b>${fmtFix(curLoss, 3)}</b></div>
            <div class="el-stat ${refSim.hit && refSim.hit <= 16 ? "ok" : "warn"}"><span>Convergence</span><b>${fmtSteps(refSim.hit)}</b></div>
          `;
        }
        noteEl.innerHTML = isAll && startWorld ? raceFrom(sims) : meta.note(rot);
      };

      svg.addEventListener("click", (ev) => {
        let vx = CX, vy = CY;
        const ctm = typeof svg.getScreenCTM === "function" ? svg.getScreenCTM() : null;
        if (ctm && typeof DOMPoint === "function") {
          const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
          vx = pt.x;
          vy = pt.y;
        } else {
          const rect = svg.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          vx = ((ev.clientX - rect.left) / rect.width) * 480;
          vy = ((ev.clientY - rect.top) / rect.height) * 222;
        }
        vx = clamp(vx, 18, 462);
        vy = clamp(vy, 28, 208);
        const wx = clamp((vx - CX) / SC, -2.5, 2.5);
        const wy = clamp((CY - vy) / SC, -1.05, 1.12);
        startWorld = [wx, wy];
        startAnim();
      });

      rotBtns.forEach((b) => {
        b.onclick = () => {
          stopAnim(false);
          rot = Number(b.dataset.rot);
          startWorld = null;
          stepN = NSTEPS;
          rotBtns.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
          render();
        };
      });
      optBtns.forEach((b) => {
        b.onclick = () => {
          stopAnim(false);
          opt = b.dataset.opt;
          stepN = NSTEPS;
          optBtns.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
          render();
        };
      });
      playBtn.onclick = () => {
        if (timer !== null) {
          stopAnim(false);
          return;
        }
        startAnim();
      };
      render();
    },

    /* -------------------------------------------------------------------
       8. opt_ns5 — Real 5-step Newton-Schulz quintic singular-value squashing
       ------------------------------------------------------------------- */
    opt_ns5(body) {
      let s2Init = 0.05;
      const A = 3.4445;
      const B = -4.775;
      const C = 2.0315;
      const poly = (x) => A * x + B * x * x * x + C * Math.pow(x, 5);

      body.innerHTML = `
        <div class="tbtn-row" data-ns-pre>
          <button type="button" class="tbtn" data-s2="0.05" aria-pressed="true">σ₂ = 0.05 (20:1 default)</button>
          <button type="button" class="tbtn" data-s2="0.02" aria-pressed="false">σ₂ = 0.02 (50:1 steep)</button>
          <button type="button" class="tbtn" data-s2="0.25" aria-pressed="false">σ₂ = 0.25 (4:1 mild)</button>
        </div>
        <div class="sl-box">
          <div class="sl-head">
            <label for="etoy-ns-s2">Smaller singular value σ₂ (against σ₁ = 1.00)</label>
            <output for="etoy-ns-s2" data-ns-out>0.05</output>
          </div>
          <input id="etoy-ns-s2" type="range" min="0.02" max="0.50" step="0.01" value="0.05" data-ns-slider>
        </div>
        <div class="el-svg-box">
          <svg viewBox="0 0 480 206" role="img" aria-label="Newton-Schulz 5-step singular value convergence plot" data-ns-svg></svg>
        </div>
        <div class="el-stats" data-ns-stats></div>
        <p class="el-note-dark" data-ns-note></p>
      `;

      const preBtns = [...body.querySelectorAll("[data-ns-pre] [data-s2]")];
      const slider = body.querySelector("[data-ns-slider]");
      const outEl = body.querySelector("[data-ns-out]");
      const svg = body.querySelector("[data-ns-svg]");
      const statsEl = body.querySelector("[data-ns-stats]");
      const noteEl = body.querySelector("[data-ns-note]");

      const render = () => {
        const s1Init = 1.0;
        const frob = Math.hypot(s1Init, s2Init);
        const hist1 = [s1Init / frob];
        const hist2 = [s2Init / frob];
        for (let step = 0; step < 5; step++) {
          hist1.push(poly(hist1[step]));
          hist2.push(poly(hist2[step]));
        }
        const f1 = hist1[5];
        const f2 = hist2[5];
        const startRatio = s1Init / s2Init;
        const endRatio = Math.max(f1, f2) / Math.max(1e-6, Math.min(f1, f2));

        outEl.textContent = fmtFix(s2Init, 2);
        preBtns.forEach((b) =>
          b.setAttribute("aria-pressed", Math.abs(Number(b.dataset.s2) - s2Init) < 0.005 ? "true" : "false"),
        );

        const ml = 42, mr = 58, mt = 28, mb = 32;
        const pw = 480 - ml - mr;
        const ph = 206 - mt - mb;
        const X = (st) => ml + (st / 5) * pw;
        const Y = (v) => mt + ph - (clamp(v, 0, 1.35) / 1.35) * ph;

        let s = `<text x="${ml}" y="16" fill="#7BAAF0" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">● σ₁ (large)<tspan dx="14" fill="#53C99B">● σ₂ (small)</tspan></text>`;
        s += `<text x="466" y="16" text-anchor="end" fill="#F39C4B" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${fmtFix(startRatio, 1)}:1 → ${fmtFix(endRatio, 2)}:1</text>`;

        // Target band ~0.7..1.0
        s += `<rect x="${ml}" y="${Y(1.0).toFixed(1)}" width="${pw}" height="${(Y(0.7) - Y(1.0)).toFixed(1)}" fill="rgba(83,201,155,0.08)"/>`;
        [0, 0.5, 1.0].forEach((yv) => {
          const yy = Y(yv).toFixed(1);
          s += `<line x1="${ml}" x2="${480 - mr}" y1="${yy}" y2="${yy}" stroke="#1C2E48" stroke-dasharray="${yv === 1.0 ? "4 3" : ""}"/>`;
          s += `<text x="${ml - 6}" y="${(+yy + 3.5).toFixed(1)}" text-anchor="end" fill="#8FA4C2" font-family="JetBrains Mono,monospace" font-size="10">${fmtFix(yv, 1)}</text>`;
        });
        for (let st = 0; st <= 5; st++) {
          const xx = X(st).toFixed(1);
          s += `<line x1="${xx}" x2="${xx}" y1="${mt}" y2="${mt + ph}" stroke="#152236"/>`;
          s += `<text x="${xx}" y="${206 - 10}" text-anchor="middle" fill="#8FA4C2" font-family="JetBrains Mono,monospace" font-size="10">Step ${st}</text>`;
        }

        const p1 = hist1.map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(v).toFixed(1)).join("");
        const p2 = hist2.map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(v).toFixed(1)).join("");
        s += `<path d="${p1}" fill="none" stroke="#7BAAF0" stroke-width="2.6" stroke-linejoin="round"/>`;
        s += `<path d="${p2}" fill="none" stroke="#53C99B" stroke-width="2.6" stroke-linejoin="round"/>`;

        hist1.forEach((v, i) => {
          s += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${i === 5 ? 5 : 3.5}" fill="#7BAAF0" stroke="#080E1A" stroke-width="1.4"/>`;
        });
        hist2.forEach((v, i) => {
          s += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${i === 5 ? 5 : 3.5}" fill="#53C99B" stroke="#080E1A" stroke-width="1.4"/>`;
        });

        // Step-5 value labels cleanly to the right of the Step 5 dots (separated vertically if close)
        let yLbl1 = Y(f1) + 3.5;
        let yLbl2 = Y(f2) + 3.5;
        if (Math.abs(yLbl1 - yLbl2) < 17) {
          const mid = (yLbl1 + yLbl2) / 2;
          if (f1 >= f2) {
            yLbl1 = mid - 7.5;
            yLbl2 = mid + 7.5;
          } else {
            yLbl2 = mid - 7.5;
            yLbl1 = mid + 7.5;
          }
        }
        s += `<text x="${(X(5) + 9).toFixed(1)}" y="${yLbl1.toFixed(1)}" text-anchor="start" fill="#9CC2FF" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${fmtFix(f1, 3)}</text>`;
        s += `<text x="${(X(5) + 9).toFixed(1)}" y="${yLbl2.toFixed(1)}" text-anchor="start" fill="#79E6B9" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${fmtFix(f2, 3)}</text>`;

        svg.innerHTML = s;
        statsEl.innerHTML = `
          <div class="el-stat warn"><span>Start ratio</span><b>${fmtFix(startRatio, 1)} : 1</b></div>
          <div class="el-stat ok"><span>After 5 NS steps</span><b>${fmtFix(endRatio, 2)} : 1</b></div>
          <div class="el-stat sky"><span>Final (<var>σ₁</var>, <var>σ₂</var>)</span><b>(${fmtFix(f1, 3)}, ${fmtFix(f2, 3)})</b></div>
        `;
        noteEl.innerHTML = `Five rounds of <code>p(X) = 3.4445X − 4.7750X³ + 2.0315X⁵</code> squash a <b>${fmtFix(startRatio, 1)}:1</b> gap down to <b>${fmtFix(endRatio, 2)}:1</b>—no slow SVD required.`;
      };

      slider.addEventListener("input", () => {
        s2Init = slider.valueAsNumber;
        render();
      });
      preBtns.forEach((b) => {
        b.onclick = () => {
          s2Init = Number(b.dataset.s2);
          slider.value = String(s2Init);
          render();
        };
      });
      render();
    },

    /* -------------------------------------------------------------------
       9. post_stages — Same model on "Is 97 prime?" across 3 stages
       ------------------------------------------------------------------- */
    post_stages(body) {
      const STAGES = [
        {
          btn: "1. Base Pretrained",
          badge: "Raw text completion",
          out: "Is 97 prime? Is 98 prime? Is 99 prime?\n\nWorksheet 4B — Circle every prime number below 100 and show your work in the margin...",
          note: "<b>Why:</b> Pretraining only optimizes next-token prediction on web text. A bare question looks like the start of a math worksheet, so the model keeps completing the worksheet instead of answering.",
        },
        {
          btn: "2. After SFT",
          badge: "Polite one-breath answer",
          out: "Yes, 97 is a prime number! It is only divisible by 1 and itself, making it the largest two-digit prime.",
          note: "<b>Why:</b> Supervised Fine-Tuning (SFT) teaches turn-taking and helpful assistant tone. It answers cleanly here—but on trickier 4-digit numbers it still blurts out a guess without checking.",
        },
        {
          btn: "3. After RLVR",
          badge: "Verified step-by-step check",
          out: "<think>\nTest primes ≤ √97 ≈ 9.8 → {2, 3, 5, 7}:\n  97 ÷ 2 = 48 r 1  (odd)\n  97 ÷ 3 = 32 r 1  (9 + 7 = 16)\n  97 ÷ 5 = 19 r 2  (ends in 7)\n  97 ÷ 7 = 13 r 6  (7 × 13 = 91)\nNo divisor found → prime.\n</think>\nYes — 97 is prime because none of 2, 3, 5, or 7 divide it evenly.",
          note: "<b>Why:</b> RL with Verifiable Rewards pays off only when an automated checker confirms the final answer—teaching the exact same weights to pause, verify, and catch mistakes.",
        },
      ];

      let idx = 0;

      body.innerHTML = `
        <div class="tbtn-row" data-ps-btns></div>
        <div class="el-stage-term">
          <div class="el-stage-head">
            <span style="font:600 12.5px/1.3 JetBrains Mono,monospace;color:#E8EEF7">Prompt: "Is 97 prime?"</span>
            <span class="el-stage-pill" data-ps-badge></span>
          </div>
          <pre class="el-stage-out" data-ps-out></pre>
        </div>
        <p class="el-note-dark" data-ps-note></p>
      `;

      const btnsEl = body.querySelector("[data-ps-btns]");
      const badgeEl = body.querySelector("[data-ps-badge]");
      const outEl = body.querySelector("[data-ps-out]");
      const noteEl = body.querySelector("[data-ps-note]");

      const render = () => {
        const st = STAGES[idx];
        btnsEl.innerHTML = STAGES.map(
          (item, i) =>
            `<button type="button" class="tbtn" data-ps="${i}" aria-pressed="${i === idx ? "true" : "false"}">${esc(item.btn)}</button>`,
        ).join("");
        btnsEl.querySelectorAll("[data-ps]").forEach((b) => {
          b.onclick = () => {
            idx = Number(b.dataset.ps);
            render();
          };
        });
        badgeEl.textContent = st.badge;
        outEl.textContent = st.out;
        noteEl.innerHTML = st.note;
      };

      render();
    },

    /* -------------------------------------------------------------------
       10. post_grpo — 4-rollout GRPO grader + pass@k complementary odds
       ------------------------------------------------------------------- */
    post_grpo(body) {
      const rewards = [1, 0, 0, 0];
      // [when right, when wrong]
      const SNIPS = [
        ["Tests 2, 3, 5, 7 → concludes prime.", "Tests only 2 and 3, then guesses composite."],
        ["Finds 7 × 13 = 91, 7 × 14 = 98 → prime.", "Claims 97 = 7 × 14 (arithmetic slip)."],
        ["Checks every prime below √97 → prime.", "Stops early and never answers."],
        ["Rules out 91 = 7 × 13 → 97 is prime.", "Confuses 97 with 91 = 7 × 13."],
      ];
      let kTries = 4;

      body.innerHTML = `
        <div class="tbtn-row" data-gr-pre>
          <button type="button" class="tbtn" data-grp="1,0,0,0" aria-pressed="true">1 / 4 right (Goldilocks)</button>
          <button type="button" class="tbtn" data-grp="0,0,0,0" aria-pressed="false">All 4 wrong (σ = 0!)</button>
          <button type="button" class="tbtn" data-grp="1,1,1,1" aria-pressed="false">All 4 right (σ = 0!)</button>
        </div>
        <div class="el-grpo-grid" data-gr-cards></div>
        <div class="el-stats" data-gr-stats></div>
        <div class="sl-box">
          <div class="sl-head">
            <label for="etoy-grpo-k">Rollout tries (k) — probability at least one try is right</label>
            <output for="etoy-grpo-k" data-gr-kout>k = 4 tries</output>
          </div>
          <input id="etoy-grpo-k" type="range" min="1" max="12" step="1" value="4" data-gr-k>
          <div class="wb-track" style="height:14px"><div class="wb-fill" data-gr-bar style="width:68.4%;background:#53C99B"></div></div>
          <p class="el-note-dark" data-gr-odds></p>
        </div>
        <p class="el-note-dark" data-gr-note></p>
      `;

      const grPreBtns = [...body.querySelectorAll("[data-grp]")];
      const cardsEl = body.querySelector("[data-gr-cards]");
      const statsEl = body.querySelector("[data-gr-stats]");
      const kSlider = body.querySelector("[data-gr-k]");
      const kOut = body.querySelector("[data-gr-kout]");
      const kBar = body.querySelector("[data-gr-bar]");
      const oddsEl = body.querySelector("[data-gr-odds]");
      const noteEl = body.querySelector("[data-gr-note]");

      const syncPre = () => {
        const cur = rewards.join(",");
        grPreBtns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.grp === cur ? "true" : "false"));
      };
      grPreBtns.forEach((b) => {
        b.onclick = () => {
          const vals = b.dataset.grp.split(",").map(Number);
          vals.forEach((v, i) => (rewards[i] = v));
          syncPre();
          render();
        };
      });

      const render = () => {
        const n = rewards.length;
        const mu = rewards.reduce((a, b) => a + b, 0) / n;
        const variance = rewards.reduce((a, r) => a + (r - mu) * (r - mu), 0) / n;
        const sigma = Math.sqrt(variance);
        const advs = rewards.map((r) => (sigma > 1e-9 ? (r - mu) / sigma : 0));

        cardsEl.innerHTML = rewards
          .map((r, i) => {
            const win = r === 1;
            const adv = advs[i];
            const advStr = sigma > 1e-9 ? `${adv >= 0 ? "+" : ""}${fmtFix(adv, 2)}` : "0.00";
            const advCol = sigma <= 1e-9 ? "#8FA4C2" : adv >= 0 ? "#53C99B" : "#F07184";
            return `<button type="button" class="el-rollout ${win ? "win" : "lose"}" data-ri="${i}" aria-pressed="${win ? "true" : "false"}">
              <div class="el-rollout-top">
                <span>Attempt #${i + 1}</span>
                <span style="color:${win ? "#53C99B" : "#F07184"}">${win ? "✓ Right (1)" : "✕ Wrong (0)"}</span>
              </div>
              <span class="el-rollout-snip">${esc(SNIPS[i][win ? 0 : 1])}</span>
              <span class="el-rollout-adv" style="color:${advCol}">A${i + 1} = ${advStr}</span>
            </button>`;
          })
          .join("");

        cardsEl.querySelectorAll("[data-ri]").forEach((btn) => {
          btn.onclick = () => {
            const i = Number(btn.dataset.ri);
            rewards[i] = rewards[i] ? 0 : 1;
            syncPre();
            render();
          };
        });

        statsEl.innerHTML = `
          <div class="el-stat sky"><span>Group Mean (<var>μ</var>)</span><b>${fmtFix(mu, 2)}</b></div>
          <div class="el-stat ${sigma > 1e-9 ? "ok" : "warn"}"><span>Group Std (<var>σ</var>)</span><b>${fmtFix(sigma, 3)}</b></div>
          <div class="el-stat ${sigma > 1e-9 ? "ok" : "bad"}"><span>Gradient Signal</span><b>${sigma > 1e-9 ? "Active" : "Zero (σ = 0)"}</b></div>
        `;

        const p = mu;
        const passK = (1 - Math.pow(1 - p, kTries)) * 100;
        kOut.textContent = `k = ${kTries} ${kTries === 1 ? "try" : "tries"} → ${fmtFix(passK, 1)}%`;
        kBar.style.width = `${clamp(passK, 2, 100).toFixed(1)}%`;
        kBar.style.background = passK >= 65 ? "#53C99B" : passK > 0 ? "#F39C4B" : "#F07184";
        oddsEl.innerHTML = `With per-try accuracy <code>p = ${fmt(p * 100, 0)}%</code>, <code>1 − (1 − p)<sup>${kTries}</sup> = <b>${fmtFix(passK, 1)}%</b></code> chance at least one rollout passes the verifier.`;

        noteEl.innerHTML =
          sigma <= 1e-9
            ? `<b>Zero variance warning:</b> When all 4 rollouts get the same score (${mu === 1 ? "all right" : "all wrong"}), <code>σ = 0</code> and GRPO produces <b>zero learning signal</b>—click any card to mix outcomes!`
            : `<b>No value critic needed:</b> GRPO compares the 4 attempts against their own group mean (<code>μ = ${fmtFix(mu, 2)}</code>), reinforcing winners (<code>+${fmtFix(Math.max(...advs), 2)}</code>) and suppressing misses (<code>${fmtFix(Math.min(...advs), 2)}</code>).`;
      };

      kSlider.addEventListener("input", () => {
        kTries = kSlider.valueAsNumber;
        render();
      });
      render();
    },

    /* -------------------------------------------------------------------
       11. pers_taste — Taste Studio (3 A/B pairs -> 4-axis vector + rerank)
       ------------------------------------------------------------------- */
    pers_taste(body) {
      const PAIRS = [
        {
          q: "Prompt 1: Gradient clipping",
          aTitle: "A · Concise + Code",
          aText: "Clip global L2 norm to 1.0 before optimizer.step(): torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0).",
          bTitle: "B · Warm + Narrative",
          bText: "Think of gradient clipping like a shock absorber—when a bumpy batch spikes the slope, it gently smooths the ride...",
        },
        {
          q: "Prompt 2: Failing run",
          aTitle: "A · Direct Diagnosis",
          aText: "Loss spiked 10× at step 410. First: log grad_norm and cut lr 3×; second: inspect batch 410 for empty attention masks.",
          bTitle: "B · Step-by-Step Guide",
          bText: "Don't worry—training crashes happen to everyone! Let's walk calmly through five common causes together...",
        },
        {
          q: "Prompt 3: Paper summary",
          aTitle: "A · Skeptical + Numbers",
          aText: "Claims 1.8× speedup, but tested only up to 1.3B on synthetic sequences and omits all-reduce communication time.",
          bTitle: "B · High-Level Overview",
          bText: "An exciting new method that simplifies attention and makes long-context training more accessible across modern GPUs.",
        },
      ];

      const AXES = [
        { nm: "Terse", col: "#7BAAF0" },
        { nm: "Direct", col: "#53C99B" },
        { nm: "Skeptical", col: "#B695F8" },
        { nm: "Warm / Guided", col: "#F39C4B" },
      ];

      const STYLES = [
        { nm: "Lab-Notebook Terse", vec: [0.55, 0.30, 0.15, 0.00] },
        { nm: "Peer-Reviewer Skeptic", vec: [0.20, 0.25, 0.50, 0.05] },
        { nm: "Balanced Mentor", vec: [0.20, 0.30, 0.15, 0.35] },
        { nm: "Friendly Textbook", vec: [0.05, 0.10, 0.05, 0.80] },
      ];

      // Made-up crowd average, for illustration (its closest style is Balanced Mentor)
      const POP_W = [0.15, 0.20, 0.12, 0.53];
      // Overlap of two mixtures that each sum to 1: 1 = identical, 0 = nothing in common.
      const overlap = (u, v) => u.reduce((acc, x, i) => acc + Math.min(x, v[i]), 0);
      const popOrder = [...STYLES]
        .map((st, idx) => ({ idx, sc: overlap(POP_W, st.vec) }))
        .sort((a, b) => b.sc - a.sc);
      const popRank = new Map(popOrder.map((o, r) => [o.idx, r + 1]));

      const picks = [0, 0, 0]; // 0 = A, 1 = B

      body.innerHTML = `
        <div class="el-taste-pairs" data-pt-pairs></div>
        <div class="el-taste-split">
          <div class="el-panel-dark">
            <h4>Your 4-Axis Personal Taste Vector</h4>
            <div class="word-bars" data-pt-axes></div>
          </div>
          <div class="el-panel-dark">
            <h4>Live Re-Ranked Candidate Styles</h4>
            <div class="el-rank-list" data-pt-ranks></div>
          </div>
        </div>
        <p class="el-note-dark" data-pt-note></p>
      `;

      const pairsEl = body.querySelector("[data-pt-pairs]");
      const axesEl = body.querySelector("[data-pt-axes]");
      const ranksEl = body.querySelector("[data-pt-ranks]");
      const noteEl = body.querySelector("[data-pt-note]");

      const render = () => {
        pairsEl.innerHTML = PAIRS.map(
          (pr, i) => `
          <div class="el-taste-pair">
            <span class="el-taste-q">${esc(pr.q)}</span>
            <div class="el-taste-opts">
              <button type="button" class="el-taste-opt" data-pi="${i}" data-pv="0" aria-pressed="${picks[i] === 0 ? "true" : "false"}">
                <b>${esc(pr.aTitle)}</b>
                <span>${esc(pr.aText)}</span>
              </button>
              <button type="button" class="el-taste-opt" data-pi="${i}" data-pv="1" aria-pressed="${picks[i] === 1 ? "true" : "false"}">
                <b>${esc(pr.bTitle)}</b>
                <span>${esc(pr.bText)}</span>
              </button>
            </div>
          </div>`,
        ).join("");

        pairsEl.querySelectorAll("[data-pi]").forEach((btn) => {
          btn.onclick = () => {
            picks[Number(btn.dataset.pi)] = Number(btn.dataset.pv);
            render();
          };
        });

        // Compute normalized 4-axis taste vector from 3 picks
        const raw = [0.08, 0.08, 0.08, 0.08];
        if (picks[0] === 0) {
          raw[0] += 0.50;
          raw[1] += 0.16;
        } else {
          raw[3] += 0.50;
        }
        if (picks[1] === 0) {
          raw[1] += 0.46;
          raw[0] += 0.16;
        } else {
          raw[3] += 0.44;
          raw[2] += 0.06;
        }
        if (picks[2] === 0) {
          raw[2] += 0.54;
          raw[1] += 0.10;
        } else {
          raw[3] += 0.36;
          raw[0] += 0.10;
        }
        const sum = raw.reduce((a, b) => a + b, 0);
        const w = raw.map((x) => x / sum);

        axesEl.innerHTML = AXES.map((ax, i) => {
          const pct = w[i] * 100;
          return `<div class="wb-row" style="cursor:default;grid-template-columns:minmax(84px,106px) minmax(0,1fr) 44px">
            <span class="wb-lbl">${esc(ax.nm)}</span>
            <div class="wb-track"><div class="wb-fill" style="width:${clamp(pct, 3, 100).toFixed(1)}%;background:${ax.col}"></div></div>
            <span class="wb-pct">${fmt(pct, 0)}%</span>
          </div>`;
        }).join("");

        const ranked = STYLES.map((st, idx) => ({
          idx,
          nm: st.nm,
          score: overlap(w, st.vec),
          popR: popRank.get(idx),
        })).sort((a, b) => b.score - a.score);

        ranksEl.innerHTML = ranked
          .map((item, rIdx) => {
            const rank = rIdx + 1;
            const delta = item.popR - rank;
            const dTxt = delta > 0 ? `↑ +${delta} vs avg` : delta < 0 ? `↓ ${delta} vs avg` : "= same as avg";
            const dCol = delta > 0 ? "#53C99B" : delta < 0 ? "#F39C4B" : "#8FA4C2";
            const matchPct = Math.round(item.score * 100);
            return `<div class="el-rank-row${rank === 1 ? " top" : ""}">
              <div style="display:flex;align-items:center;gap:8px;min-width:0">
                <span class="el-rank-badge">#${rank}</span>
                <span style="font-weight:${rank === 1 ? 700 : 500};color:${rank === 1 ? "#FFFFFF" : "#C8D6EA"};overflow-wrap:anywhere">${esc(item.nm)}</span>
              </div>
              <span class="el-rank-delta" style="color:${dCol}">${dTxt} · ${matchPct}% match</span>
            </div>`;
          })
          .join("");

        const top = ranked[0];
        noteEl.innerHTML =
          top.popR === 1
            ? `With these 3 picks, <b>${esc(top.nm)}</b> stays #1, just as it is for the crowd. Try three A’s or three B’s to see the order change. (The crowd average is made up, for illustration.)`
            : `These <b>3 picks</b> move <b>${esc(top.nm)}</b> from #${top.popR} for the crowd up to <b>#1</b> for you. (The crowd average is made up, for illustration.)`;
      };

      render();
    },

    /* -------------------------------------------------------------------
       12. pers_coin — Blind A/B 95% Wilson Confidence Interval toy
       ------------------------------------------------------------------- */
    pers_coin(body) {
      let nPairs = 50;
      let winPct = 66;

      body.innerHTML = `
        <div class="tbtn-row" data-pc-pre>
          <button type="button" class="tbtn" data-pc="20,65" aria-pressed="false">Small check (n=20, 65%)</button>
          <button type="button" class="tbtn" data-pc="50,66" aria-pressed="true">Default (n=50, 66%)</button>
          <button type="button" class="tbtn" data-pc="100,70" aria-pressed="false">Solid eval (n=100, 70%)</button>
        </div>
        <div class="slider-grid">
          <div class="sl-box">
            <div class="sl-head">
              <label for="etoy-pc-n">Held-out blind pairs (n)</label>
              <output for="etoy-pc-n" data-pc-nout>50 pairs</output>
            </div>
            <input id="etoy-pc-n" type="range" min="10" max="150" step="5" value="50" data-pc-n>
          </div>
          <div class="sl-box">
            <div class="sl-head">
              <label for="etoy-pc-p">Observed win rate</label>
              <output for="etoy-pc-p" data-pc-pout>33 of 50 (66%)</output>
            </div>
            <input id="etoy-pc-p" type="range" min="55" max="85" step="1" value="66" data-pc-p>
          </div>
        </div>
        <div class="el-svg-box">
          <svg viewBox="0 0 480 126" role="img" aria-label="95 percent Wilson confidence interval compared with 50 percent coin flip line" data-pc-svg></svg>
        </div>
        <div class="el-stats" data-pc-stats></div>
        <div class="sl-box">
          <div class="tbtn-row">
            <button type="button" class="tbtn tbtn-play" data-pc-flip>🪙 Flip 20 fair coins (50/50 luck test)</button>
          </div>
          <p class="el-note-dark" data-pc-sim>Click to simulate 20 blind choices from a completely random 50/50 coin — pure luck hits 13/20 (65%) about 1 time in 8!</p>
        </div>
        <p class="el-note-dark" data-pc-note></p>
      `;

      const preBtns = [...body.querySelectorAll("[data-pc-pre] [data-pc]")];
      const nSlider = body.querySelector("[data-pc-n]");
      const pSlider = body.querySelector("[data-pc-p]");
      const nOut = body.querySelector("[data-pc-nout]");
      const pOut = body.querySelector("[data-pc-pout]");
      const svg = body.querySelector("[data-pc-svg]");
      const statsEl = body.querySelector("[data-pc-stats]");
      const flipBtn = body.querySelector("[data-pc-flip]");
      const simEl = body.querySelector("[data-pc-sim]");
      let simTrials = 0;
      let simFalseWins = 0;
      flipBtn.onclick = () => {
        let heads = 0;
        let dots = "";
        for (let i = 0; i < 20; i++) {
          const h = Math.random() < 0.5;
          if (h) heads++;
          dots += `<span style="display:inline-block;width:9px;height:9px;border-radius:50%;margin:0 2px;background:${h ? "#53C99B" : "#30486B"}"></span>`;
        }
        simTrials++;
        const fooled = heads >= 13;
        if (fooled) simFalseWins++;
        simEl.innerHTML =
          `${dots}<br><b>Random coin got ${heads}/20 (${heads * 5}%)</b> ` +
          (fooled
            ? `<span style="color:#F07184">— looks like a 65%+ "win" purely by chance!</span>`
            : `— below the 13/20 mark this time.`) +
          ` <span style="color:#8FA4C2">(Fake ≥65% wins so far: ${simFalseWins}/${simTrials})</span>`;
      };
      const noteEl = body.querySelector("[data-pc-note]");

      const render = () => {
        const z = 1.96;
        const wins = Math.round((nPairs * winPct) / 100); // you cannot win half a pair
        const p = wins / nPairs;
        const pctTxt = `${fmtFix(p * 100, Number.isInteger((wins * 100) / nPairs) ? 0 : 1)}%`;
        const denom = 1 + (z * z) / nPairs;
        const center = (p + (z * z) / (2 * nPairs)) / denom;
        const margin = (z * Math.sqrt((p * (1 - p)) / nPairs + (z * z) / (4 * nPairs * nPairs))) / denom;
        const lo = clamp((center - margin) * 100, 0, 100);
        const hi = clamp((center + margin) * 100, 0, 100);
        const clears = lo > 50.0;

        nOut.textContent = `${nPairs} pairs`;
        pOut.textContent = `${wins} of ${nPairs} (${pctTxt})`;
        preBtns.forEach((b) => {
          const [bn, bp] = b.dataset.pc.split(",").map(Number);
          b.setAttribute("aria-pressed", bn === nPairs && bp === winPct ? "true" : "false");
        });

        const ml = 28, mr = 28;
        const X = (pct) => ml + ((clamp(pct, 25, 95) - 25) / 70) * (480 - ml - mr);
        const x50 = X(50);
        const xLo = X(lo);
        const xHi = X(hi);
        const xObs = X(p * 100);
        const barCol = clears ? "#53C99B" : "#F39C4B";

        let s = `<text x="16" y="18" fill="#7BAAF0" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">95%<tspan class="wide-only"> WILSON CONFIDENCE</tspan> INTERVAL<tspan class="wide-only"> (n = ${nPairs})</tspan></text>`;
        s += `<text x="464" y="18" text-anchor="end" fill="${clears ? "#53C99B" : "#F07184"}" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${clears ? "CLEARS 50% COIN FLIP" : "OVERLAPS 50% CHANCE"}</text>`;

        // Axis ticks
        const ay = 94;
        s += `<line x1="${ml}" x2="${480 - mr}" y1="${ay}" y2="${ay}" stroke="#263B5A" stroke-width="1.5"/>`;
        [30, 40, 50, 60, 70, 80, 90].forEach((t) => {
          const tx = X(t).toFixed(1);
          s += `<line x1="${tx}" x2="${tx}" y1="${ay - 4}" y2="${ay + 4}" stroke="#395276"/>`;
          s += `<text x="${tx}" y="${ay + 18}" text-anchor="middle" fill="${t === 50 ? "#F07184" : "#8FA4C2"}" font-family="JetBrains Mono,monospace" font-size="10" font-weight="${t === 50 ? 700 : 500}">${t}%</text>`;
        });

        // 50% coin-flip vertical crimson line
        s += `<line x1="${x50.toFixed(1)}" x2="${x50.toFixed(1)}" y1="28" y2="${ay}" stroke="#F07184" stroke-width="2" stroke-dasharray="4 3"/>`;
        s += `<text x="${(x50 - 6).toFixed(1)}" y="40" text-anchor="end" fill="#F07184" font-family="JetBrains Mono,monospace" font-size="9.5" font-weight="700">50% coin flip</text>`;

        // Wilson CI bar & observed marker
        const by = 64;
        s += `<line x1="${xLo.toFixed(1)}" x2="${xHi.toFixed(1)}" y1="${by}" y2="${by}" stroke="${barCol}" stroke-width="8" stroke-linecap="round" opacity="0.32"/>`;
        s += `<line x1="${xLo.toFixed(1)}" x2="${xHi.toFixed(1)}" y1="${by}" y2="${by}" stroke="${barCol}" stroke-width="3"/>`;
        s += `<line x1="${xLo.toFixed(1)}" x2="${xLo.toFixed(1)}" y1="${by - 9}" y2="${by + 9}" stroke="${barCol}" stroke-width="2.5"/>`;
        s += `<line x1="${xHi.toFixed(1)}" x2="${xHi.toFixed(1)}" y1="${by - 9}" y2="${by + 9}" stroke="${barCol}" stroke-width="2.5"/>`;
        s += `<circle cx="${xObs.toFixed(1)}" cy="${by}" r="6" fill="#FFFFFF" stroke="${barCol}" stroke-width="2.5"/>`;
        s += `<text x="${xObs.toFixed(1)}" y="${by - 14}" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${pctTxt}</text>`;

        svg.innerHTML = s;
        statsEl.innerHTML = `
          <div class="el-stat ${clears ? "ok" : "bad"}"><span>95% CI Lower</span><b>${fmtFix(lo, 1)}%</b></div>
          <div class="el-stat sky"><span>Observed Win</span><b>${pctTxt}</b></div>
          <div class="el-stat"><span>95% CI Upper</span><b>${fmtFix(hi, 1)}%</b></div>
        `;
        noteEl.innerHTML = clears
          ? `<b>Good evidence of a real preference:</b> Even the conservative lower bound (<b>${fmtFix(lo, 1)}%</b>) sits above the 50% coin-flip line across ${nPairs} blind pairs.`
          : `<b>Too noisy to call:</b> With only ${nPairs} blind pairs, the 95% interval dips down to <b>${fmtFix(lo, 1)}%</b>—your apparent ${pctTxt} win could still be coin-flip luck!`;
      };

      nSlider.addEventListener("input", () => {
        nPairs = nSlider.valueAsNumber;
        render();
      });
      pSlider.addEventListener("input", () => {
        winPct = pSlider.valueAsNumber;
        render();
      });
      preBtns.forEach((b) => {
        b.onclick = () => {
          const [bn, bp] = b.dataset.pc.split(",").map(Number);
          nPairs = bn;
          winPct = bp;
          nSlider.value = String(nPairs);
          pSlider.value = String(winPct);
          render();
        };
      });
      render();
    },
  };

  /* =====================================================================
     1B. SIX "MEET THE MODELS" FLOOR-3 QUANTITATIVE WORKBENCHES
     ===================================================================== */
  const WORKBENCHES = {
    wb_pretrain(body) {
      const CAST = [
        { nm: "Dragon (85.7M)", N: 0.0857, D: 1.71, gpu: "1× 8 GB GPU (15 TF/s est.)", tf: 15, hrUsd: 0.45, note: "Canonical 8 GB Chinchilla 20:1 target from dragon_train.py." },
        { nm: "Chinchilla (70B)", N: 70, D: 1400, gpu: "256× H100 @ 35% MFU", tf: 256 * 346, hrUsd: 256 * 2.5, note: "Hoffmann et al. (2022) compute-optimal 20:1 reference." },
        { nm: "Llama 3 (8B)", N: 8, D: 15000, gpu: "256× H100 @ 35% MFU", tf: 256 * 346, hrUsd: 256 * 2.5, note: "1,875 tokens/param (~94× Chinchilla) to make serving cheap." },
        { nm: "DeepSeek-V3 (37B act.)", N: 37, D: 14800, gpu: "2048× H800 (reported 2.664M H800-h for pretraining)", tf: 2048 * 343, hrUsd: 2048 * 2.0, note: "671B total MoE, 37B active per token → 6 × 37B × 14.8T FLOPs." },
      ];
      let idx = 0;
      body.innerHTML = `
        <div class="tbtn-row" data-wbp-cast></div>
        <div class="el-stats" data-wbp-stats></div>
        <p class="el-note-dark" data-wbp-note></p>
      `;
      const castEl = body.querySelector("[data-wbp-cast]");
      const statsEl = body.querySelector("[data-wbp-stats]");
      const noteEl = body.querySelector("[data-wbp-note]");
      const render = () => {
        const m = CAST[idx];
        const flops = 6 * m.N * 1e9 * m.D * 1e9;
        const ratio = m.D / m.N;
        const hrs = flops / (m.tf * 1e12 * 3600);
        const exp = Math.floor(Math.log10(flops));
        const mant = flops / Math.pow(10, exp);
        const books = (m.D * 1e9) / 1e5; // ~100k tokens per paperback novel
        castEl.innerHTML = CAST.map((c, i) => `<button type="button" class="tbtn" data-ci="${i}" aria-pressed="${i === idx ? "true" : "false"}">${esc(c.nm)}</button>`).join("");
        castEl.querySelectorAll("[data-ci]").forEach((b) => { b.onclick = () => { idx = Number(b.dataset.ci); render(); }; });
        statsEl.innerHTML = `
          <div class="el-stat sky"><span>Compute (6ND)</span><b>${fmtFix(mant, 2)} × 10<sup>${exp}</sup></b></div>
          <div class="el-stat ${ratio <= 25 ? "ok" : "warn"}"><span>Tokens / Active Param</span><b>${fmt(ratio, ratio < 50 ? 1 : 0)} : 1</b></div>
          <div class="el-stat"><span>Novel Equivalent</span><b>${books >= 1e6 ? fmtFix(books / 1e6, 1) + "M novels" : fmt(books, 0) + " novels"}</b></div>
          <div class="el-stat ok"><span>Est. Wall Time</span><b>${hrs < 48 ? fmtFix(hrs, 1) + " h" : fmtFix(hrs / 24, 1) + " days"}</b></div>
        `;
        noteEl.innerHTML = `<b>${esc(m.nm)}</b> (${esc(m.gpu)}): ${esc(m.note)} <span style="color:#8FA4C2">(Modeled estimate; 1 novel ≈ 100k tokens.)</span>`;
      };
      render();
    },

    wb_optimizers(body) {
      const CAST = [
        { nm: "Dragon (85.7M)", totalM: 85.71, twoDFrac: 0.877 },
        { nm: "Llama 3 (8B)", totalM: 8030, twoDFrac: 0.869 },
        { nm: "70B Dense", totalM: 70600, twoDFrac: 0.9702 },
      ];
      let idx = 0;
      body.innerHTML = `
        <div class="tbtn-row" data-wbo-cast></div>
        <div class="el-stats" data-wbo-stats></div>
        <p class="el-note-dark" data-wbo-note></p>
      `;
      const castEl = body.querySelector("[data-wbo-cast]");
      const statsEl = body.querySelector("[data-wbo-stats]");
      const noteEl = body.querySelector("[data-wbo-note]");
      const render = () => {
        const m = CAST[idx];
        const adamGb = (m.totalM * 1e6 * 16) / 1e9; // BF16 w (2) + grad (2) + FP32 master (4) + m (4) + v (4)
        const muonGb = (m.totalM * 1e6 * (m.twoDFrac * 12 + (1 - m.twoDFrac) * 16)) / 1e9;
        const savedGb = adamGb - muonGb;
        const pct = (savedGb / adamGb) * 100;
        castEl.innerHTML = CAST.map((c, i) => `<button type="button" class="tbtn" data-ci="${i}" aria-pressed="${i === idx ? "true" : "false"}">${esc(c.nm)}</button>`).join("");
        castEl.querySelectorAll("[data-ci]").forEach((b) => { b.onclick = () => { idx = Number(b.dataset.ci); render(); }; });
        statsEl.innerHTML = `
          <div class="el-stat warn"><span>Pure AdamW (16 B/p)</span><b>${fmtFix(adamGb, adamGb < 5 ? 2 : 1)} GB</b></div>
          <div class="el-stat ok"><span>Hybrid Muon (~12 B/p 2D)</span><b>${fmtFix(muonGb, muonGb < 5 ? 2 : 1)} GB</b></div>
          <div class="el-stat sky"><span>Static VRAM Saved</span><b>${fmtFix(savedGb, savedGb < 5 ? 2 : 1)} GB (−${fmtFix(pct, 1)}%)</b></div>
        `;
        noteEl.innerHTML = `<b>${esc(m.nm)}:</b> Dropping AdamW’s second-moment buffer <code>v</code> on ${(m.twoDFrac * 100).toFixed(1)}% 2D hidden weights frees <b>${fmtFix(savedGb, savedGb < 5 ? 2 : 1)} GB</b> of static GPU memory before activations even begin.`;
      };
      render();
    },

    wb_tokenizers(body) {
      const CAST = [
        { nm: "Dragon (16k)", V: 16384, d: 640, totalM: 85.71, tied: true },
        { nm: "GPT-2 (50k)", V: 50257, d: 768, totalM: 124.4, tied: true },
        { nm: "Llama 3 (128k)", V: 128256, d: 4096, totalM: 8030, tied: false },
        { nm: "Gemma 2 (256k)", V: 256000, d: 2304, totalM: 2610, tied: true },
      ];
      let idx = 0;
      body.innerHTML = `
        <div class="tbtn-row" data-wbt-cast></div>
        <div class="el-stats" data-wbt-stats></div>
        <p class="el-note-dark" data-wbt-note></p>
      `;
      const castEl = body.querySelector("[data-wbt-cast]");
      const statsEl = body.querySelector("[data-wbt-stats]");
      const noteEl = body.querySelector("[data-wbt-note]");
      const render = () => {
        const m = CAST[idx];
        const embM = ((m.tied ? 1 : 2) * m.V * m.d) / 1e6;
        const share = (embM / m.totalM) * 100;
        const dtype = m.V <= 65536 ? "uint16 (2 B)" : "uint32 (4 B)";
        castEl.innerHTML = CAST.map((c, i) => `<button type="button" class="tbtn" data-ci="${i}" aria-pressed="${i === idx ? "true" : "false"}">${esc(c.nm)}</button>`).join("");
        castEl.querySelectorAll("[data-ci]").forEach((b) => { b.onclick = () => { idx = Number(b.dataset.ci); render(); }; });
        statsEl.innerHTML = `
          <div class="el-stat sky"><span>Embedding Share</span><b>${fmtFix(share, 1)}% (${fmtFix(embM, 1)}M)</b></div>
          <div class="el-stat ${m.V <= 65536 ? "ok" : "warn"}"><span>Shard Width</span><b>${dtype}</b></div>
          <div class="el-stat"><span>Vocabulary (V)</span><b>${fmt(m.V, 0)}</b></div>
        `;
        noteEl.innerHTML = `<b>${esc(m.nm)}:</b> With <code>V = ${fmt(m.V, 0)}</code> and width <code>d = ${m.d}</code> (${m.tied ? "tied" : "untied"}), the vocabulary table accounts for <b>${fmtFix(share, 1)}%</b> of total weights.`;
      };
      render();
    },

    wb_attention(body) {
      const CAST = [
        { nm: "GPT-2 (124M MHA)", L: 12, kvH: 12, dh: 64, mla: false, wGb: 0.25, limit: "GPT-2 itself stops at 1,024 tokens; this shows what its layout would cost beyond that." },
        { nm: "Llama 3 (8B GQA 4:1)", L: 32, kvH: 8, dh: 128, mla: false, wGb: 16.0 },
        { nm: "Llama 3 (70B GQA 8:1)", L: 80, kvH: 8, dh: 128, mla: false, wGb: 140.0 },
        { nm: "DeepSeek-V3 (37B act. MLA)", L: 61, kvH: 1, dh: 576, mla: true, wGb: 74.0 },
      ];
      let idx = 1;
      let ctxK = 32;
      body.innerHTML = `
        <div class="tbtn-row" data-wba-cast></div>
        <div class="sl-box">
          <div class="sl-head">
            <label for="ewb-attn-ctx">Context length (S)</label>
            <output for="ewb-attn-ctx" data-wba-out>32k tokens</output>
          </div>
          <input id="ewb-attn-ctx" type="range" min="4" max="128" step="4" value="32" data-wba-sl>
        </div>
        <div class="el-stats" data-wba-stats></div>
        <p class="el-note-dark" data-wba-note></p>
      `;
      const castEl = body.querySelector("[data-wba-cast]");
      const sl = body.querySelector("[data-wba-sl]");
      const outEl = body.querySelector("[data-wba-out]");
      const statsEl = body.querySelector("[data-wba-stats]");
      const noteEl = body.querySelector("[data-wba-note]");
      const render = () => {
        const m = CAST[idx];
        const S = ctxK * 1024;
        // Decimal GB & KB so Per Token * S = KV Cache cleanly
        const bytesPerTok = m.mla ? m.L * m.dh * 2 : 2 * m.L * m.kvH * m.dh * 2;
        const kvGb = (bytesPerTok * S) / 1e9;
        const kbPerTok = bytesPerTok / 1000;
        // Idealized single-GPU H100 SXM HBM3 bandwidth ceiling (~3.35 TB/s) reading active BF16 weights + KV
        const streamReadGb = m.wGb + kvGb;
        const maxTokS = 3350 / streamReadGb;
        outEl.textContent = `${ctxK}k tokens`;
        castEl.innerHTML = CAST.map((c, i) => `<button type="button" class="tbtn" data-ci="${i}" aria-pressed="${i === idx ? "true" : "false"}">${esc(c.nm)}</button>`).join("");
        castEl.querySelectorAll("[data-ci]").forEach((b) => { b.onclick = () => { idx = Number(b.dataset.ci); render(); }; });
        statsEl.innerHTML = `
          <div class="el-stat sky"><span>KV Cache (BF16)</span><b>${fmtFix(kvGb, kvGb < 1 ? 2 : 1)} GB</b></div>
          <div class="el-stat ok"><span>Per Token</span><b>${fmt(kbPerTok, 1)} KB</b></div>
          <div class="el-stat warn"><span>1× H100 BW Ceiling</span><b>${fmt(maxTokS, 0)} tok/s</b></div>
        `;
        noteEl.innerHTML = `<b>${esc(m.nm)} @ ${ctxK}k context:</b> One conversation holds <b>${fmtFix(kvGb, kvGb < 1 ? 2 : 1)} GB</b> of BF16 KV cache (${fmt(kbPerTok, 1)} KB/tok). Bandwidth ceiling uses active BF16 weights (${fmtFix(m.wGb, m.wGb < 1 ? 2 : 0)} GB; multi-GPU models shard weights across cards). Notice DeepSeek-V3’s MLA latent cache is smaller than Llama 3 8B’s despite 80× more total weights!${m.limit ? ` ${esc(m.limit)}` : ""}`;
      };
      sl.addEventListener("input", () => { ctxK = sl.valueAsNumber; render(); });
      render();
    },

    wb_post(body) {
      let rank = 16;
      let thinkK = 2;
      body.innerHTML = `
        <div class="slider-grid">
          <div class="sl-box">
            <div class="sl-head">
              <label for="ewb-post-r">LoRA rank (r) on 8B model</label>
              <output for="ewb-post-r" data-wbpo-rout>r = 16</output>
            </div>
            <input id="ewb-post-r" type="range" min="4" max="64" step="4" value="16" data-wbpo-r>
          </div>
          <div class="sl-box">
            <div class="sl-head">
              <label for="ewb-post-t">Scratchpad tokens (k)</label>
              <output for="ewb-post-t" data-wbpo-tout>2k tokens</output>
            </div>
            <input id="ewb-post-t" type="range" min="1" max="16" step="1" value="2" data-wbpo-t>
          </div>
        </div>
        <div class="el-stats" data-wbpo-stats></div>
        <p class="el-note-dark" data-wbpo-note></p>
      `;
      const rSl = body.querySelector("[data-wbpo-r]");
      const tSl = body.querySelector("[data-wbpo-t]");
      const rOut = body.querySelector("[data-wbpo-rout]");
      const tOut = body.querySelector("[data-wbpo-tout]");
      const statsEl = body.querySelector("[data-wbpo-stats]");
      const noteEl = body.querySelector("[data-wbpo-note]");
      const render = () => {
        // Llama 3 8B (32 layers): GQA q/o (4096->4096) + k/v (4096->1024) + SwiGLU 3x(4096+14336)
        const loraM = (32 * 2 * (2 * 4096 + 2 * 2560 + 3 * 9216) * rank) / 1e6;
        const pct = (loraM / 8030) * 100;
        // Total KV traffic reading a growing scratchpad of T tokens: 0.5 * T^2 * 131 KB/tok (Llama 3 8B)
        const T = thinkK * 1024;
        const kvTrafficGb = (0.5 * T * T * 131072) / 1e9;
        rOut.textContent = `r = ${rank}`;
        tOut.textContent = `${thinkK}k tokens`;
        statsEl.innerHTML = `
          <div class="el-stat ok"><span>LoRA Trainable</span><b>${fmtFix(loraM, 1)}M (${fmtFix(pct, 2)}%)</b></div>
          <div class="el-stat sky"><span>Adapter Disk Size</span><b>${fmtFix(loraM * 2, 0)} MB (BF16)</b></div>
          <div class="el-stat ${kvTrafficGb > 500 ? "warn" : "ok"}"><span>KV Traffic (1 reply)</span><b>${kvTrafficGb >= 1000 ? fmtFix(kvTrafficGb / 1000, 2) + " TB" : fmtFix(kvTrafficGb, 0) + " GB"}</b></div>
        `;
        noteEl.innerHTML = `<b>Two orthogonal levers:</b> LoRA rank <code>${rank}</code> touches just <b>${fmtFix(pct, 2)}%</b> of an 8B model, while a <code>${thinkK}k</code>-token scratchpad streams <b>${kvTrafficGb >= 1000 ? fmtFix(kvTrafficGb / 1000, 2) + " TB" : fmtFix(kvTrafficGb, 0) + " GB"}</b> of KV cache traffic (growing as <code>O(T²)</code>). Re-reading the 16 GB of weights for each token adds <b>${fmtFix((16 * T) / 1000, 0)} TB</b> more, growing as <code>O(T)</code>.`;
      };
      rSl.addEventListener("input", () => { rank = rSl.valueAsNumber; render(); });
      tSl.addEventListener("input", () => { thinkK = tSl.valueAsNumber; render(); });
      render();
    },

    wb_personal(body) {
      let turns = 1000;
      body.innerHTML = `
        <div class="tbtn-row" data-wbpe-pre>
          <button type="button" class="tbtn" data-t="200" aria-pressed="false">200 turns (casual)</button>
          <button type="button" class="tbtn" data-t="1000" aria-pressed="true">1,000 turns (daily use)</button>
          <button type="button" class="tbtn" data-t="10000" aria-pressed="false">10,000 turns (heavy)</button>
        </div>
        <div class="sl-box">
          <div class="sl-head">
            <label for="ewb-pers-t">Monthly queries using your style</label>
            <output for="ewb-pers-t" data-wbpe-out>1,000 turns</output>
          </div>
          <input id="ewb-pers-t" type="range" min="100" max="10000" step="100" value="1000" data-wbpe-sl>
        </div>
        <div class="el-stats" data-wbpe-stats></div>
        <p class="el-note-dark" data-wbpe-note></p>
      `;
      const preBtns = [...body.querySelectorAll("[data-wbpe-pre] [data-t]")];
      const sl = body.querySelector("[data-wbpe-sl]");
      const outEl = body.querySelector("[data-wbpe-out]");
      const statsEl = body.querySelector("[data-wbpe-stats]");
      const noteEl = body.querySelector("[data-wbpe-note]");
      const render = () => {
        // Illustrative cost model: ICL adds ~2,000 prompt tokens @ $1/1M input = $0.002/turn;
        // Best-of-4 adds ~3 extra 400-tok drafts @ $3/1M output = $0.0036/turn;
        // QLoRA DPO: ~$6.00 all-in budget (includes prep, eval & sweeps; raw 1x H100 compute for 1,000 pairs is ~$0.92).
        const iclUsd = turns * 0.002;
        const bonUsd = turns * 0.0036;
        const dpoUsd = 6.0;
        outEl.textContent = `${fmt(turns, 0)} turns`;
        preBtns.forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.t) === turns ? "true" : "false"));
        statsEl.innerHTML = `
          <div class="el-stat ${iclUsd <= dpoUsd ? "ok" : "warn"}"><span>Winning-Only ICL</span><b>$${fmtFix(iclUsd, 2)}</b></div>
          <div class="el-stat warn"><span>Best-of-4 Proxy</span><b>$${fmtFix(bonUsd, 2)}</b></div>
          <div class="el-stat ${dpoUsd < iclUsd ? "ok" : "sky"}"><span>QLoRA DPO (all-in)</span><b>~$${fmtFix(dpoUsd, 2)}</b></div>
        `;
        noteEl.innerHTML =
          iclUsd < dpoUsd
            ? `<b>ICL wins on cost right now:</b> At ${fmt(turns, 0)} turns, paying extra prompt tokens (~$${fmtFix(iclUsd, 2)}) stays cheaper than a ~$6 all-in QLoRA fine-tune (raw 8B compute is ~$0.92, plus prep/eval/sweeps) — and you can edit examples instantly.`
            : `<b>QLoRA DPO pays back past ~3,000 turns:</b> At ${fmt(turns, 0)} turns, recurring ICL prompt tokens ($${fmtFix(iclUsd, 2)}) surpass a ~$6 all-in adapter run (raw 8B compute ~$0.92 + prep/sweeps). <span style="color:#8FA4C2">(Illustrative model: $1/M in, $3/M out.)</span>`;
      };
      sl.addEventListener("input", () => { turns = sl.valueAsNumber; render(); });
      preBtns.forEach((b) => { b.onclick = () => { turns = Number(b.dataset.t); sl.value = String(turns); render(); }; });
      render();
    },
  };

  /* Mount every elevator toy and Floor-3 workbench present on the page */
  const progress = window.OPProgress || null;
  const articleEl = document.querySelector("article[data-guide-slug]");
  const guideSlug = articleEl ? articleEl.dataset.guideSlug : "";
  const guideTitle = articleEl
    ? articleEl.dataset.guideTitle || document.querySelector("h1")?.textContent?.trim() || guideSlug
    : "";

  if (progress && guideSlug) {
    progress.setLastGuide({
      slug: guideSlug,
      title: guideTitle,
      section: location.hash || "",
    });
  }

  const labProgressEl = document.querySelector("[data-lab-progress]");
  const interactiveCards = [...document.querySelectorAll("[data-etoy], [data-ewb]")];
  const validActivityIds = new Set(
    interactiveCards.map((c) => (c.dataset.etoy ? `toy:${c.dataset.etoy}` : `wb:${c.dataset.ewb}`)),
  );
  const totalActivities = labProgressEl
    ? Number(labProgressEl.dataset.total) || validActivityIds.size
    : validActivityIds.size;
  const completedActivities = new Set();

  const renderActivityProgress = () => {
    if (!labProgressEl) return;
    labProgressEl.textContent = `${completedActivities.size} / ${totalActivities} labs`;
    labProgressEl.classList.toggle("all-done", totalActivities > 0 && completedActivities.size >= totalActivities);
  };

  const markActivityDone = (actKey, persist = true) => {
    if (!actKey || !validActivityIds.has(actKey)) return;
    const [kind, id] = actKey.split(":");
    const card =
      kind === "toy"
        ? document.querySelector(`[data-etoy="${id}"]`)
        : document.querySelector(`[data-ewb="${id}"]`);
    if (card) {
      card.classList.add("explored");
      const floor = card.closest(".el-floor[id]");
      if (floor) {
        const tocLink = document.querySelector(`nav.toc a[href="#${floor.id}"]`);
        if (tocLink) tocLink.classList.add("lab-done");
      }
    }
    if (!completedActivities.has(actKey)) {
      completedActivities.add(actKey);
      renderActivityProgress();
    }
    if (persist && progress && guideSlug) {
      progress.markLab(guideSlug, actKey);
    }
  };

  for (const card of document.querySelectorAll("[data-etoy]")) {
    const id = card.dataset.etoy;
    const body = card.querySelector(".toy-body");
    if (id && body && typeof TOYS[id] === "function") {
      TOYS[id](body);
      const actKey = `toy:${id}`;
      card.addEventListener("click", (ev) => {
        if (ev.target.closest('button, [role="button"]')) markActivityDone(actKey, true);
      });
      card.addEventListener("keydown", (ev) => {
        if ((ev.key === "Enter" || ev.key === " ") && ev.target.closest('[role="button"]')) {
          markActivityDone(actKey, true);
        }
      });
      card.addEventListener("input", () => markActivityDone(actKey, true));
    }
  }
  for (const card of document.querySelectorAll("[data-ewb]")) {
    const id = card.dataset.ewb;
    const body = card.querySelector(".toy-body");
    if (id && body && typeof WORKBENCHES[id] === "function") {
      WORKBENCHES[id](body);
      const actKey = `wb:${id}`;
      card.addEventListener("click", (ev) => {
        if (ev.target.closest('button, [role="button"]')) markActivityDone(actKey, true);
      });
      card.addEventListener("keydown", (ev) => {
        if ((ev.key === "Enter" || ev.key === " ") && ev.target.closest('[role="button"]')) {
          markActivityDone(actKey, true);
        }
      });
      card.addEventListener("input", () => markActivityDone(actKey, true));
    }
  }

  if (progress && guideSlug) {
    for (const savedKey of progress.getLabs(guideSlug)) {
      markActivityDone(savedKey, false);
    }
  }

  /* =====================================================================
     1B. SKIM MODE TOGGLE & PER-SECTION EXPAND (One idea, one interaction,
         one check, then optional depth)
     ===================================================================== */
  const skimToggles = [...document.querySelectorAll("[data-skim-toggle]")];
  const applySkimMode = (enabled, persist = true) => {
    document.body.classList.toggle("skim-mode", enabled);
    skimToggles.forEach((btn) => {
      if (!btn.dataset.labelOff) {
        btn.dataset.labelOff = btn.textContent.trim() || "⚡ Skim mode";
      }
      btn.setAttribute("aria-pressed", enabled ? "true" : "false");
      btn.textContent = enabled ? "⚡ Skim: ON" : btn.dataset.labelOff;
    });
    if (persist) {
      if (progress) progress.setSkim(enabled);
      try {
        sessionStorage.setItem("op_skim", enabled ? "1" : "0");
      } catch {
        // ignore storage errors in restricted contexts
      }
    }
  };
  if (skimToggles.length) {
    let initialSkim = false;
    if (progress) {
      initialSkim = progress.getSkim();
    } else {
      try {
        initialSkim = sessionStorage.getItem("op_skim") === "1";
      } catch {
        initialSkim = false;
      }
    }
    applySkimMode(initialSkim, false);
    skimToggles.forEach((btn) => {
      btn.addEventListener("click", () => {
        applySkimMode(!document.body.classList.contains("skim-mode"), true);
      });
    });
  }

  const expandSection = (sec) => {
    if (!sec) return;
    sec.classList.add("expanded");
    const btn = sec.querySelector("[data-skim-expand]");
    if (btn) {
      btn.setAttribute("aria-expanded", "true");
      if (btn.dataset.labelOpen) btn.textContent = btn.dataset.labelOpen;
    }
  };

  for (const btn of document.querySelectorAll("[data-skim-expand]")) {
    btn.addEventListener("click", () => {
      const sec = btn.closest(".el-floor, #estimates");
      if (!sec) return;
      const expanded = sec.classList.toggle("expanded");
      btn.setAttribute("aria-expanded", String(expanded));
      btn.textContent = expanded
        ? btn.dataset.labelOpen || "Collapse ↑"
        : btn.dataset.labelClosed || "Expand depth ↓";
    });
  }

  const expandForHash = (hash) => {
    if (!hash || hash.length < 2) return;
    const target = document.getElementById(hash.slice(1));
    if (target) expandSection(target.closest(".el-floor, #estimates"));
  };
  expandForHash(location.hash);
  window.addEventListener("hashchange", () => expandForHash(location.hash));
  if (articleEl) {
    articleEl.addEventListener("click", (ev) => {
      const a = ev.target.closest('a[href^="#"]');
      if (a) expandForHash(a.getAttribute("href") || "");
    });
  }

  /* =====================================================================
     2. INTUITION CHECK QUIZZES (Persisted locally via OPProgress)
     ===================================================================== */
  const savedQuizzes = progress && guideSlug ? progress.getQuizzes(guideSlug) : {};
  const allQuizzes = [...document.querySelectorAll(".question")];
  allQuizzes.forEach((quiz, qIdx) => {
    const choices = [...quiz.querySelectorAll("button")];
    const applyChoice = (i, persist = true) => {
      const correct = Number(quiz.dataset.answer);
      if (i < 0 || i >= choices.length) return;
      choices.forEach((c, k) => {
        c.setAttribute("aria-pressed", i === k ? "true" : "false");
        c.classList.toggle("correct", k === correct);
      });
      const ansEl = quiz.querySelector(".answer");
      if (ansEl) {
        ansEl.textContent =
          (correct === i ? "Correct. " : "The answer is " + choices[correct].textContent + ". ") +
          (quiz.dataset.why || "");
      }
      if (persist && progress && guideSlug) {
        progress.setQuiz(guideSlug, qIdx, i, correct === i);
      }
    };
    choices.forEach((choice, i) => {
      choice.onclick = () => applyChoice(i, true);
    });
    const prev = savedQuizzes[String(qIdx)];
    if (prev && Number.isInteger(prev.choice)) {
      applyChoice(prev.choice, false);
    }
  });

  /* =====================================================================
     3. STICKY FLOOR TOC SCROLL SPY & 2px READING PROGRESS BAR
     ===================================================================== */
  const tocLinks = [...document.querySelectorAll("nav.toc a")];
  const jumpLinks = [...tocLinks, ...document.querySelectorAll(".elevator-map a")];
  jumpLinks.forEach((a) => {
    a.addEventListener("click", () => {
      const href = a.getAttribute("href") || "";
      if (href.startsWith("#")) {
        const target = document.getElementById(href.slice(1));
        if (target) expandSection(target.closest(".el-floor, #estimates"));
        if (progress && guideSlug) {
          progress.setLastGuide({ slug: guideSlug, title: guideTitle, section: href });
        }
      }
    });
  });
  if (tocLinks.length && "IntersectionObserver" in window) {
    const map = new Map(
      tocLinks
        .map((a) => [document.getElementById((a.getAttribute("href") || "").slice(1)), a])
        .filter(([el]) => el),
    );
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            tocLinks.forEach((a) => a.classList.remove("on"));
            const link = map.get(entry.target);
            if (link) {
              link.classList.add("on");
              if (progress && guideSlug && entry.target.id) {
                progress.setLastGuide({ slug: guideSlug, title: guideTitle, section: "#" + entry.target.id });
              }
            }
          }
        }
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0 },
    );
    map.forEach((_, sec) => obs.observe(sec));
  }

  const tocProgressBar = document.querySelector(".toc-progress span");
  if (tocProgressBar) {
    let rafId = 0;
    const syncProgress = () => {
      rafId = 0;
      const denom = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = clamp((window.scrollY / denom) * 100, 0, 100);
      tocProgressBar.style.width = pct.toFixed(2) + "%";
    };
    const queue = () => {
      if (!rafId) rafId = requestAnimationFrame(syncProgress);
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    syncProgress();
  }

  /* =====================================================================
     4. INLINE ARXIV #guide-refs HOVER / FOCUS POPOVER TOOLTIPS
     ===================================================================== */
  const guideRefsScript = document.getElementById("guide-refs");
  if (guideRefsScript) {
    let refsMap = null;
    try {
      refsMap = JSON.parse(guideRefsScript.textContent || "{}");
    } catch {
      refsMap = null;
    }
    if (refsMap && typeof refsMap === "object") {
      const popover = document.createElement("div");
      popover.className = "ref-popover";
      popover.setAttribute("role", "tooltip");
      popover.setAttribute("aria-hidden", "true");
      popover.style.position = "fixed";
      popover.style.left = "0px";
      popover.style.top = "0px";
      document.body.appendChild(popover);

      let activeLink = null;
      const hidePopover = () => {
        activeLink = null;
        popover.setAttribute("aria-hidden", "true");
        popover.classList.remove("open");
        popover.style.left = "0px";
        popover.style.top = "0px";
      };

      const showPopover = (link) => {
        const href = link.getAttribute("href") || "";
        const rawAid = href.startsWith("#ref-") ? href.slice(5) : "";
        const ref = refsMap[rawAid];
        if (!ref) return;
        activeLink = link;
        const kickerParts = [ref.byline || "", ref.year || "", rawAid ? `arXiv ${rawAid}` : ""].filter(Boolean);
        popover.innerHTML =
          `<div class="rp-head">${esc(kickerParts.join(" · "))}</div>` +
          `<div class="rp-title">${esc(ref.title || "")}</div>` +
          (ref.summary ? `<p class="rp-sum">${esc(ref.summary)}</p>` : "") +
          `<div class="rp-foot">Click to jump to full citation ↓</div>`;

        const maxW = Math.max(200, window.innerWidth - 24);
        popover.style.maxWidth = maxW + "px";
        popover.setAttribute("aria-hidden", "false");
        popover.classList.add("open");

        const rect = link.getBoundingClientRect();
        const popW = Math.min(popover.offsetWidth || Math.min(340, maxW), maxW);
        const popH = popover.offsetHeight || 140;
        const left = clamp(rect.left + rect.width / 2 - popW / 2, 12, Math.max(12, window.innerWidth - popW - 12));
        const gap = 10;
        const fitsAbove = rect.top - popH - gap >= 12;
        const fitsBelow = rect.bottom + popH + gap <= window.innerHeight - 12;
        const top =
          fitsAbove || !fitsBelow
            ? Math.max(12, rect.top - popH - gap)
            : Math.min(window.innerHeight - popH - 12, rect.bottom + gap);

        popover.style.left = left.toFixed(1) + "px";
        popover.style.top = top.toFixed(1) + "px";
      };

      for (const link of document.querySelectorAll('article a[href^="#ref-"]')) {
        if (link.closest("#sources")) continue;
        link.addEventListener("mouseenter", () => showPopover(link));
        link.addEventListener("mouseleave", () => {
          if (activeLink === link) hidePopover();
        });
        link.addEventListener("focus", () => showPopover(link));
        link.addEventListener("blur", () => {
          if (activeLink === link) hidePopover();
        });
        link.addEventListener("click", hidePopover);
      }
      window.addEventListener("scroll", hidePopover, { passive: true });
      window.addEventListener("resize", hidePopover, { passive: true });
      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape" && activeLink) hidePopover();
      });
    }
  }
})();
