/* Open Pretraining · Interactive Guides — SVG Lab Engine (v3)
   Daylight editorial chart palette (--c1..--c6) inside .tool.lab cards;
   high-contrast dark blueprint palette inside .hero-band simulators.
   Zero external dependencies; responsive ResizeObserver redraws. */
(() => {
  const C = {
    navy: "#2C4A6E",
    ochre: "#C85A17",
    emerald: "#1B7A54",
    violet: "#703B9E",
    teal: "#0E7488",
    crimson: "#B53348",
    ink: "#111622",
    muted: "#4E5360",
    track: "#E5E7DF",
    grid: "#D8DCE2",
    ghost: "#B4BCC8",
  };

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
  const fmtUsd = (d) =>
    d >= 1e6
      ? "$" + (d / 1e6).toFixed(d < 1e7 ? 2 : 1) + "M"
      : d >= 1e3
        ? "$" + fmt(d / 1e3, 1) + "k"
        : "$" + fmt(d, d < 10 ? 2 : 0);
  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const kvHtml = (rows) =>
    rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  const pth = (pts, X, Y) =>
    pts.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join("");

  function chart(svg, o) {
    const W = svg.clientWidth || 460;
    const H = svg.clientHeight || 256;
    const m = { l: o.ml ?? 50, r: o.mr ?? 16, t: o.mt ?? 22, b: o.mb ?? 30 };
    const X = (x) => m.l + ((x - o.x0) / (o.x1 - o.x0)) * (W - m.l - m.r);
    const Y = (y) => H - m.b - ((y - o.y0) / (o.y1 - o.y0)) * (H - m.t - m.b);
    let s = "";
    for (const v of o.yt || []) {
      const y = Y(v).toFixed(1);
      s += `<line class="g" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/>`;
      s += `<text x="${m.l - 6}" y="${+y + 4}" text-anchor="end">${o.yl ? o.yl(v) : v}</text>`;
    }
    for (const v of o.xt || []) {
      const x = X(v);
      const a = x > W - m.r - 18 ? "end" : x < m.l + 14 ? "start" : "middle";
      s += `<text x="${x.toFixed(1)}" y="${H - m.b + 18}" text-anchor="${a}">${o.xl ? o.xl(v) : v}</text>`;
    }
    return { W, H, X, Y, m, s, narrow: W < 390 };
  }

  /* =====================================================================
     1. SIX OPENING MICRO-LABS
     ===================================================================== */
  const OPENINGS = {
    pretraining: [
      ["20B", "20 / param", "The Chinchilla-balanced plan: 1B weights reading 20B tokens on 1.2 × 10²⁰ FLOPs."],
      ["10B", "5 / param", "Doubling to 2B cuts the reading list in half—and quarters tokens per parameter."],
      ["5B", "1.25 / param", "Quadrupling to 4B leaves only 5B tokens: severely undertrained at fixed compute."],
    ],
    optimizers: [
      ["Zig-zags (~180 steps)", "8 B/param", "Without preconditioning, gradients point across the steep canyon walls—capping step size by 1/λ_max."],
      ["Coupled drift (~64 steps)", "16 B/param", "Diagonal scaling fixes axis-aligned stretch, but rotating the canyon couples x and y so AdamW curves and drifts."],
      ["Direct descent (~19 steps)", "~12.4 B/param", "Spectral orthogonalization (UVᵀ) equalizes all singular directions at any rotation—while dropping v on 2D matrices."],
    ],
    tokenizers: [
      ["2.0 GB", "50,303", "Every GPT-2 padded ID fits cleanly in uint16 (2 bytes per token × 10⁹ tokens)."],
      ["2.0 GB", "65,535", "Exact uint16 ceiling: 65,536 zero-based entries (0..65,535) still use 2 bytes/token."],
      ["4.0 GB", "65,536", "One extra entry overflows uint16. Promoting to uint32 doubles the entire shard overnight."],
    ],
    "attention-and-kernels": [
      ["33.6M", "1.00 GiB", "At 8,192 tokens, causal attention scores 33.6M pairs/head while 32 layers of GQA-4 cache 1.00 GiB."],
      ["134.2M", "2.00 GiB", "Doubling to 16,384 tokens quadruples causal pairs (4.0×) while only doubling the KV cache (2.0×)."],
      ["536.9M", "4.00 GiB", "At 32,768 tokens, causal work is 16× higher than 8K, while KV memory grew 4×."],
    ],
    "post-training-and-personal-llms": [
      ["25.0%", "65,536 tok", "One attempt per problem solves 1 in 4—cheap to generate, low coverage."],
      ["68.4%", "262,144 tok", "Four independent attempts lift oracle coverage to 68.4% at 4× the rollout tokens."],
      ["90.0%", "524,288 tok", "Eight attempts reach 90% coverage—if and only if your verifier can spot the right trace."],
    ],
    personalization: [
      ["~90% top-1 collapse", "1 shared RM", "Standard RLHF averages everyone into one generic voice—90% of prompts collapse to a single majority-vote winner under persona prompts (2409.20296)."],
      ["Winning-Only beats W+L", "No training (prompt cost)", "On Llama-3-8B-Instruct, showing only winning examples outperforms winning+losing in-context, though retrieval and extra prompt tokens still cost inference compute."],
      ["~50% collapse / 40–84 MB", "Illustrative $2–$15", "Fitting a small personal weight proxy or rank-16 QLoRA adapter moves weights directly toward your taste; verify on blind held-out A/B pairs."],
    ],
    "how-to-pretrain-your-dragon": [
      ["9.00 GB", "−1.00 GB (OOM!)", "Elder 124M (V=50,304) in AdamW without checkpointing or chunked CE (B=8, S=1024) hits 9.00 GB BF16 on step 1 (8.66 GB with Muon)."],
      ["2.09 GB", "+5.91 GB free", "Canonical dragon-8gb (85.71M, V=16,384, B=4, S=1024) with Hybrid Muon, checkpointing, and 256-tok chunked CE fits in 2.09 GB BF16 (2.27 GB FP32)."],
      ["1.63 GB", "+6.37 GB free", "hatchling-42m (42.48M, B=8, S=1024) fits in 1.63 GB BF16 (~4.0 h projected Chinchilla @ 15 TF/s); laptop hatchling (4.76M) runs in ~24 s."],
    ],
  };

  for (const el of document.querySelectorAll("[data-opening]")) {
    const data = OPENINGS[el.dataset.opening];
    if (!data) continue;
    const btns = [...el.querySelectorAll("[data-open-idx]")];
    const render = (idx) => {
      btns.forEach((b, i) => b.setAttribute("aria-pressed", i === idx ? "true" : "false"));
      const [v1, v2, story] = data[idx];
      el.querySelector(".op-v1").textContent = v1;
      el.querySelector(".op-v2").textContent = v2;
      el.querySelector(".op-story").textContent = story;
    };
    btns.forEach((b, i) => (b.onclick = () => render(i)));
    render(0);
  }

  /* =====================================================================
     2. SIX DARK-BLUEPRINT INTERACTIVE HERO SIMULATORS
     ===================================================================== */
  const HEROES = {
    pretraining(el, state) {
      const RUNS = {
        chinchilla1b: { nm: "Chinchilla 1B", short: "1B × 20B", act: 1e9, tok: 20e9 },
        smollm2: { nm: "SmolLM2 1.7B", short: "1.7B × 11T", act: 1.7e9, tok: 11e12 },
        llama8b: { nm: "Llama 3 8B", short: "8B × 15.6T", act: 8e9, tok: 15.6e12 },
        dsv3: { nm: "DeepSeek-V3 MoE", short: "37B × 14.8T", act: 37e9, tok: 14.8e12 },
      };
      const GPUS = {
        h100_bf16: { nm: "H100 BF16", tf: 989, rate: 2.5 },
        h100_fp8: { nm: "H100 FP8", tf: 1979, rate: 2.5 },
        b200_bf16: { nm: "B200 BF16", tf: 2250, rate: 4.5 },
        b200_fp8: { nm: "B200 FP8", tf: 4500, rate: 4.5 },
      };
      const r = RUNS[state.run];
      const g = GPUS[state.gpu];
      const gpus = Number(state.cluster);
      const mfu = state.slider / 100;
      const calc = (rk) => {
        const rr = RUNS[rk];
        const flops = 6 * rr.act * rr.tok;
        const hrs = flops / (g.tf * 1e12 * mfu * 3600);
        const days = hrs / gpus / 24;
        const usd = hrs * g.rate;
        return { flops, hrs, days, usd, ratio: rr.tok / rr.act };
      };
      const cur = calc(state.run);
      const timeTxt =
        cur.days < 1
          ? fmtFix(cur.days * 24, 1) + " hours"
          : cur.days < 100
            ? fmtFix(cur.days, 1) + " days"
            : fmt(cur.days, 0) + " days";

      el.querySelector(".hero-big").textContent = fmtUsd(cur.usd);
      el.querySelector(".hero-lab-caption").textContent =
        `${timeTxt} on ${fmt(gpus, 0)}× ${g.nm} (${fmt(cur.hrs, cur.hrs < 100 ? 1 : 0)} GPU-hrs at ${state.slider}% MFU)`;
      el.querySelector(".hero-sub").textContent =
        `${r.nm} performs ${(cur.flops / 1e21).toFixed(cur.flops < 1e21 ? 3 : 1)} × 10²¹ FLOPs (${fmt(cur.ratio, 0)} tokens/active param). At ${state.slider}% MFU, each ${g.nm} sustains ${fmt(g.tf * mfu, 0)} TF/s.`;

      const svg = el.querySelector(".hero-svg");
      const W = svg.clientWidth || 520, narrow = W < 440, px = narrow ? 10 : 16, bw = W - px * 2;
      let s = "";
      s += `<text x="${px}" y="17" style="fill:#7baaf0;stroke:none;font:600 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${r.nm.toUpperCase()} &middot; ${g.nm.toUpperCase()}</text>`;
      s += `<text x="${W - px}" y="17" text-anchor="end" style="fill:#53c99b;stroke:none;font:600 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${(cur.flops / 1e21).toFixed(cur.flops < 1e21 ? 3 : 1)} ZFLOPs</text>`;

      // Panel 1: Real Chinchilla Loss Contours L(N, D) = 1.69 + 406.4/N^0.34 + 410.7/D^0.28
      const px0 = px + 34, px1 = W - px - 6, py0 = 32, py1 = 196;
      const LX = (logN) => px0 + ((logN - 8.7) / 2.6) * (px1 - px0); // 0.5B .. 200B
      const LY = (logD) => py1 - ((logD - 9.8) / 4.0) * (py1 - py0); // 6B .. 60T
      s += `<rect x="${px0}" y="${py0}" width="${(px1 - px0).toFixed(1)}" height="${py1 - py0}" rx="7" fill="#0b1322" stroke="#243854"/>`;
      [9, 10, 11].forEach((ln) => {
        const x = LX(ln);
        s += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${py0}" y2="${py1}" stroke="#18273e"/>`;
        s += `<text x="${x.toFixed(1)}" y="${py1 + 13}" text-anchor="middle" style="fill:#8fa3c2;stroke:none;font:600 9.5px JetBrains Mono,monospace">${ln === 9 ? "1B" : ln === 10 ? "10B" : "100B"}</text>`;
      });
      [10, 11, 12, 13].forEach((ld) => {
        const y = LY(ld);
        s += `<line x1="${px0}" x2="${px1}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#18273e"/>`;
        s += `<text x="${(px0 - 5).toFixed(1)}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" style="fill:#8fa3c2;stroke:none;font:600 9.5px JetBrains Mono,monospace">${ld === 10 ? "10B" : ld === 11 ? "100B" : ld === 12 ? "1T" : "10T"}</text>`;
      });
      // Hoffmann et al. Eq. 10 loss level sets L(N, D) = c
      const A = 406.4, B = 410.7, E = 1.69, al = 0.34, be = 0.28;
      [2.55, 2.30, 2.10, 1.95, 1.84].forEach((Lval, li) => {
        const pts = [];
        for (let ln = 8.75; ln <= 11.25; ln += 0.06) {
          const rem = Lval - E - A / Math.pow(10, ln * al);
          if (rem > 0.02) {
            const ld = Math.log10(B / rem) / be;
            if (ld >= 9.85 && ld <= 13.75) pts.push([ln, ld]);
          }
        }
        if (pts.length > 2) s += `<path d="${pth(pts, LX, LY)}" fill="none" stroke="#b695f8" stroke-width="1.2" opacity="${0.34 + li * 0.1}"/>`;
      });
      // Active iso-compute diagonal 6ND = cur.flops
      const isoPts = [];
      for (let ln = 8.75; ln <= 11.25; ln += 0.1) {
        const ld = Math.log10(cur.flops / (6 * Math.pow(10, ln)));
        if (ld >= 9.85 && ld <= 13.75) isoPts.push([ln, ld]);
      }
      if (isoPts.length > 1) s += `<path d="${pth(isoPts, LX, LY)}" fill="none" stroke="#7baaf0" stroke-width="2" stroke-dasharray="4 3"/>`;
      // Chinchilla 20:1 tangent ridge
      s += `<line x1="${LX(8.75).toFixed(1)}" y1="${LY(8.75 + Math.log10(20)).toFixed(1)}" x2="${LX(11.25).toFixed(1)}" y2="${LY(11.25 + Math.log10(20)).toFixed(1)}" stroke="#53c99b" stroke-width="2.2"/>`;
      s += `<text x="${LX(11.15).toFixed(1)}" y="${(LY(11.15 + Math.log10(20)) - 6).toFixed(1)}" text-anchor="end" style="fill:#53c99b;stroke:none;font:700 9.5px JetBrains Mono,monospace">Chinchilla 20:1 tangent</text>`;
      // Plot all 4 runs on the contour surface
      ["chinchilla1b", "smollm2", "llama8b", "dsv3"].forEach((rk) => {
        const rr = RUNS[rk], sel = rk === state.run;
        const rx = LX(Math.log10(rr.act)), ry = LY(Math.log10(rr.tok));
        s += `<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="${sel ? 6.5 : 4}" fill="${sel ? "#f39c4b" : "#7baaf0"}" stroke="#080d17" stroke-width="1.5"/>`;
        if (sel) s += `<text x="${(rx + (rx > px1 - 80 ? -9 : 9)).toFixed(1)}" y="${(ry + 4).toFixed(1)}" text-anchor="${rx > px1 - 80 ? "end" : "start"}" style="fill:#f39c4b;stroke:none;font:700 10px JetBrains Mono,monospace">${rr.nm}</text>`;
      });
      s += `<text x="${px0 + 6}" y="${py0 + 13}" style="fill:#b695f8;stroke:none;font:600 9.5px JetBrains Mono,monospace">Loss contours L(N,D) = E + A/N^α + B/D^β</text>`;

      // Compact MFU bar
      const y2 = 224, mfuW = (state.slider / 100) * bw;
      s += `<text x="${px}" y="${y2 - 5}" style="fill:#d6e0f0;stroke:none;font:600 10.5px Manrope,sans-serif">Sustained MFU (${fmt(g.tf * mfu, 0)} of ${fmt(g.tf, 0)} TF peak)</text>`;
      s += `<text x="${W - px}" y="${y2 - 5}" text-anchor="end" style="fill:#f39c4b;stroke:none;font:600 10.5px JetBrains Mono,monospace">${state.slider}% MFU</text>`;
      s += `<rect x="${px}" y="${y2}" width="${bw.toFixed(1)}" height="16" rx="4" fill="#172438" stroke="#2c4466"/>`;
      s += `<rect x="${px}" y="${y2}" width="${mfuW.toFixed(1)}" height="16" rx="4" fill="#f39c4b"/>`;

      const y3 = 264, gap = narrow ? 5 : 8, cw = (bw - gap * 3) / 4;
      s += `<text x="${px}" y="${y3 - 8}" style="fill:#9eb0cc;stroke:none;font:600 ${narrow ? 9.2 : 10.5}px JetBrains Mono,monospace">ALL 4 RUNS AT ${state.slider}% MFU ON ${fmt(gpus, 0)}× ${g.nm.toUpperCase()}</text>`;
      ["chinchilla1b", "smollm2", "llama8b", "dsv3"].forEach((rk, i) => {
        const cm = calc(rk), cx = px + i * (cw + gap), sel = rk === state.run, pad = narrow ? 5 : 8;
        const tStr = cm.days < 1 ? fmtFix(cm.days * 24, 1) + "h" : fmt(cm.days, cm.days < 10 ? 1 : 0) + "d";
        s += `<rect x="${cx.toFixed(1)}" y="${y3}" width="${cw.toFixed(1)}" height="70" rx="7" fill="${sel ? "#1a2d4a" : "#0e1726"}" stroke="${sel ? "#7baaf0" : "#233550"}" stroke-width="${sel ? 1.8 : 1}"/>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 18}" style="fill:${sel ? "#fff" : "#a8b9d4"};stroke:none;font:600 ${narrow ? 9 : 10.5}px JetBrains Mono,monospace">${RUNS[rk].short}</text>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 39}" style="fill:#f39c4b;stroke:none;font:700 ${narrow ? 11 : 13}px JetBrains Mono,monospace">${fmtUsd(cm.usd)}</text>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 58}" style="fill:#53c99b;stroke:none;font:600 ${narrow ? 9 : 10.5}px JetBrains Mono,monospace">${tStr} &middot; ${fmt(cm.ratio, 0)}×</text>`;
      });
      svg.innerHTML = s;
    },

    optimizers(el, state) {
      const kappa = state.slider;
      const deg = Number(state.rot);
      const rad = (deg * Math.PI) / 180;
      const cosT = Math.cos(rad), sinT = Math.sin(rad);
      const toWorld = (v, u) => [v * cosT - u * sinT, v * sinT + u * cosT];
      const toEig = (x, y) => [x * cosT + y * sinT, -x * sinT + y * cosT];
      const lossAt = (x, y) => {
        const [v, u] = toEig(x, y);
        return 0.5 * (v * v + kappa * u * u);
      };
      const gradAt = (x, y) => {
        const [v, u] = toEig(x, y);
        return toWorld(v, kappa * u);
      };
      const w0 = toWorld(-1.05, 0.28);
      const NSTEPS = 35;

      const sim = (kind) => {
        let [x, y] = w0;
        let mx = 0, my = 0, vx = 0, vy = 0;
        const pts = [[x, y]];
        let hitStep = null;
        for (let t = 1; t <= NSTEPS; t++) {
          const [gx, gy] = gradAt(x, y);
          if (kind === "sgd") {
            const lr = 1.75 / kappa;
            x -= lr * gx;
            y -= lr * gy;
          } else if (kind === "adamw") {
            const b1 = 0.65, b2 = 0.85, lr = 0.13, eps = 1e-4;
            mx = b1 * mx + (1 - b1) * gx;
            my = b1 * my + (1 - b1) * gy;
            vx = b2 * vx + (1 - b2) * gx * gx;
            vy = b2 * vy + (1 - b2) * gy * gy;
            const mxh = mx / (1 - b1 ** t), myh = my / (1 - b1 ** t);
            const vxh = vx / (1 - b2 ** t), vyh = vy / (1 - b2 ** t);
            x -= lr * (mxh / (Math.sqrt(vxh) + eps));
            y -= lr * (myh / (Math.sqrt(vyh) + eps));
          } else if (kind === "soap") {
            const [gv, gu] = toEig(gx, gy);
            const b1 = 0.65, b2 = 0.85, lr = 0.13, eps = 1e-4;
            mx = b1 * mx + (1 - b1) * gv;
            my = b1 * my + (1 - b1) * gu;
            vx = b2 * vx + (1 - b2) * gv * gv;
            vy = b2 * vy + (1 - b2) * gu * gu;
            const mvh = mx / (1 - b1 ** t), muh = my / (1 - b1 ** t);
            const vvh = vx / (1 - b2 ** t), vuh = vy / (1 - b2 ** t);
            const [dx, dy] = toWorld(lr * (mvh / (Math.sqrt(vvh) + eps)), lr * (muh / (Math.sqrt(vuh) + eps)));
            x -= dx;
            y -= dy;
          } else {
            const [gv, gu] = toEig(gx, gy);
            const b1 = 0.55;
            mx = b1 * mx + (1 - b1) * gv;
            my = b1 * my + (1 - b1) * gu;
            const stepV = Math.tanh(mx * 1.4) * 0.125;
            const stepU = Math.tanh((my / Math.sqrt(kappa)) * 1.4) * 0.125;
            const [dx, dy] = toWorld(stepV, stepU);
            x -= dx;
            y -= dy;
          }
          x = Math.max(-1.4, Math.min(1.4, x));
          y = Math.max(-1.1, Math.min(1.1, y));
          pts.push([x, y]);
          if (hitStep === null && lossAt(x, y) < 0.025) hitStep = t;
        }
        return { pts, finalLoss: lossAt(x, y), hitStep };
      };

      const META = {
        sgd: { nm: "SGD", short: "SGD", mem: "8 B/p", col: "#f39c4b", note: "No preconditioning: step size is capped by 2/κ, causing steep-wall bounce." },
        adamw: { nm: "AdamW", short: "AdamW", mem: "16 B/p", col: "#7baaf0", note: deg === 0 ? "Axis-aligned (0°): diagonal 1/√v matches the Hessian axes cleanly." : `Rotated (${deg}°): diagonal 1/√v cannot decouple x and y, causing curved drift.` },
        muon: { nm: "Muon (Polar)", short: "Muon", mem: "~12.4 B/p", col: "#53c99b", note: "Orthogonal polar update UVᵀ equalizes eigen-directions at any rotation while dropping v." },
        soap: { nm: "SOAP (Eigenbasis)", short: "SOAP", mem: "16+ B/p*", col: "#b695f8", note: "Runs Adam inside the rotated Kronecker eigenbasis (invariant to rotation θ)." },
      };
      const sims = { sgd: sim("sgd"), adamw: sim("adamw"), muon: sim("muon"), soap: sim("soap") };
      const cur = sims[state.opt], meta = META[state.opt];
      const stepN = Math.max(0, Math.min(NSTEPS, state.animStep ?? NSTEPS));
      const actPts = cur.pts.slice(0, stepN + 1);
      const sgdPts = sims.sgd.pts.slice(0, stepN + 1);
      const endPt = actPts[actPts.length - 1] || w0;
      const curLoss = lossAt(endPt[0], endPt[1]);

      el.querySelector(".hero-big").textContent = cur.hitStep ? `${cur.hitStep} steps` : `>${NSTEPS} steps`;
      el.querySelector(".hero-lab-caption").textContent = `${meta.nm} · κ=${kappa}, θ=${deg}° · final L=${fmtFix(cur.finalLoss, 3)} · ${meta.mem} static state`;
      el.querySelector(".hero-sub").textContent = meta.note;
      const stepOut = el.querySelector("[data-hero-step-out]");
      if (stepOut) stepOut.textContent = `Step ${stepN} / ${NSTEPS} · L=${fmtFix(curLoss, 3)}`;

      const svg = el.querySelector(".hero-svg");
      const W = svg.clientWidth || 520, narrow = W < 440, px = narrow ? 10 : 16, bw = W - px * 2;
      const vx0 = px, vy0 = 26, vw = bw, vh = 212;
      const cx0 = vx0 + vw * 0.54, cy0 = vy0 + vh * 0.50;
      const scale = Math.min(vw / 2.8, vh / 1.9);
      const WX = (x) => cx0 + x * scale;
      const WY = (y) => cy0 - y * scale;

      let s = "";
      s += `<text x="${px}" y="17" style="fill:#7baaf0;stroke:none;font:600 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${meta.nm.toUpperCase()} &middot; κ=${kappa} &middot; θ=${deg}°</text>`;
      s += `<text x="${W - px}" y="17" text-anchor="end" style="fill:${cur.hitStep && cur.hitStep <= 20 ? "#53c99b" : "#f39c4b"};stroke:none;font:700 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${cur.hitStep ? "CONVERGED @ " + cur.hitStep : "STILL OSCILLATING"}</text>`;

      s += `<rect x="${vx0}" y="${vy0}" width="${vw.toFixed(1)}" height="${vh}" rx="8" fill="#0b1322" stroke="#243854"/>`;
      s += `<line x1="${vx0}" x2="${vx0 + vw}" y1="${cy0.toFixed(1)}" y2="${cy0.toFixed(1)}" stroke="#1c2c44" stroke-dasharray="3 3"/>`;
      s += `<line x1="${cx0.toFixed(1)}" x2="${cx0.toFixed(1)}" y1="${vy0}" y2="${vy0 + vh}" stroke="#1c2c44" stroke-dasharray="3 3"/>`;

      [0.06, 0.22, 0.55, 1.15, 2.2].forEach((cVal, ci) => {
        const rv = Math.sqrt(2 * cVal), ru = Math.sqrt((2 * cVal) / kappa);
        let dStr = "";
        for (let a = 0; a <= 48; a++) {
          const ang = (a / 48) * Math.PI * 2;
          const [wx, wy] = toWorld(rv * Math.cos(ang), ru * Math.sin(ang));
          const sx = Math.max(vx0 + 2, Math.min(vx0 + vw - 2, WX(wx)));
          const sy = Math.max(vy0 + 2, Math.min(vy0 + vh - 2, WY(wy)));
          dStr += (a ? "L" : "M") + sx.toFixed(1) + "," + sy.toFixed(1);
        }
        s += `<path d="${dStr}Z" fill="none" stroke="#b695f8" stroke-width="${ci === 0 ? 1.3 : 1}" opacity="${0.45 - ci * 0.06}"/>`;
      });

      if (state.opt !== "sgd") {
        const sgdPath = sgdPts.map(([x, y], i) => (i ? "L" : "M") + WX(x).toFixed(1) + "," + WY(y).toFixed(1)).join("");
        s += `<path d="${sgdPath}" fill="none" stroke="#f39c4b" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.52"/>`;
        const sgdEnd = sgdPts[sgdPts.length - 1];
        if (sgdEnd && stepN < NSTEPS) {
          s += `<circle cx="${WX(sgdEnd[0]).toFixed(1)}" cy="${WY(sgdEnd[1]).toFixed(1)}" r="3.4" fill="#f39c4b" stroke="#080d17" stroke-width="1"/>`;
        }
      }

      const actPath = actPts.map(([x, y], i) => (i ? "L" : "M") + WX(x).toFixed(1) + "," + WY(y).toFixed(1)).join("");
      s += `<path d="${actPath}" fill="none" stroke="${meta.col}" stroke-width="2.6" stroke-linejoin="round"/>`;
      actPts.forEach(([x, y], i) => {
        if (i === 0 || i % 3 === 0) {
          s += `<circle cx="${WX(x).toFixed(1)}" cy="${WY(y).toFixed(1)}" r="${i === 0 ? 4.5 : 2.3}" fill="${i === 0 ? "#ffffff" : meta.col}" stroke="#080d17" stroke-width="1.2"/>`;
        }
      });
      const ex = WX(endPt[0]).toFixed(1), ey = WY(endPt[1]).toFixed(1);
      s += `<circle cx="${ex}" cy="${ey}" r="9.5" fill="${meta.col}" opacity="0.28"><animate attributeName="r" values="6;13;6" dur="1.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.42;0.08;0.42" dur="1.4s" repeatCount="indefinite"/></circle>`;
      s += `<circle cx="${ex}" cy="${ey}" r="5.2" fill="#ffffff" stroke="${meta.col}" stroke-width="2.2"/>`;

      s += `<circle cx="${cx0.toFixed(1)}" cy="${cy0.toFixed(1)}" r="5" fill="#53c99b" stroke="#080d17" stroke-width="1.6"/>`;
      s += `<text x="${(cx0 + 8).toFixed(1)}" y="${(cy0 + 4).toFixed(1)}" style="fill:#53c99b;stroke:none;font:700 10px JetBrains Mono,monospace">w* (min)</text>`;
      s += `<text x="${(WX(w0[0]) + 6).toFixed(1)}" y="${(WY(w0[1]) - 6).toFixed(1)}" style="fill:#e8eef7;stroke:none;font:600 10px JetBrains Mono,monospace">w₀</text>`;

      const y3 = 264, gap = narrow ? 5 : 8, cw = (bw - gap * 3) / 4;
      s += `<text x="${px}" y="${y3 - 8}" style="fill:#9eb0cc;stroke:none;font:600 ${narrow ? 9 : 10.5}px JetBrains Mono,monospace">CONVERGENCE (L &lt; 0.025) &amp; STATIC STATE AT κ=${kappa}, θ=${deg}°</text>`;
      ["sgd", "adamw", "muon", "soap"].forEach((k, i) => {
        const sm = sims[k], mm = META[k], cx = px + i * (cw + gap), sel = k === state.opt, pad = narrow ? 5 : 8;
        s += `<rect x="${cx.toFixed(1)}" y="${y3}" width="${cw.toFixed(1)}" height="70" rx="7" fill="${sel ? "#1a2d4a" : "#0e1726"}" stroke="${sel ? mm.col : "#233550"}" stroke-width="${sel ? 1.8 : 1}"/>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 18}" style="fill:${sel ? "#fff" : "#a8b9d4"};stroke:none;font:600 ${narrow ? 9 : 10.5}px JetBrains Mono,monospace">${mm.short}</text>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 39}" style="fill:${sm.hitStep ? "#53c99b" : "#f39c4b"};stroke:none;font:700 ${narrow ? 11 : 13}px JetBrains Mono,monospace">${sm.hitStep ? sm.hitStep + " st" : ">" + NSTEPS + " st"}</text>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 58}" style="fill:#9eb0cc;stroke:none;font:600 ${narrow ? 8.5 : 10}px JetBrains Mono,monospace">${mm.mem}</text>`;
      });
      svg.innerHTML = s;
    },

    tokenizers(el, state) {
      const SAMPLES = {
        prose: {
          text: "In order to scale open pretraining, teams filter noisy web text.",
          bytes: 64,
          bpe50: ["In", " order", " to", " scale", " open", " pre", "train", "ing", ",", " teams", " filter", " nois", "y", " web", " text", "."],
          bpe128: ["In", " order", " to", " scale", " open", " pretraining", ",", " teams", " filter", " noisy", " web", " text", "."],
          superbpe: ["In order to", " scale", " open pretraining", ",", " teams filter", " noisy web", " text."],
          blt: ["In order ", "to scale ", "open ", "pretraining, ", "teams ", "filter ", "noisy ", "web text."],
        },
        code: {
          text: "for i in range(65536): loss += cross_entropy(logits[i], y[i])",
          bytes: 61,
          bpe50: ["for", " i", " in", " range", "(", "655", "36", "):", " loss", " +=", " cross", "_", "ent", "ropy", "(", "log", "its", "[", "i", "],", " y", "[", "i", "])"],
          bpe128: ["for", " i", " in", " range", "(", "655", "36", "):", " loss", " +=", " cross", "_entropy", "(", "logits", "[", "i", "],", " y", "[", "i", "])"],
          superbpe: ["for i in range(", "65536", "):", " loss +=", " cross_entropy(", "logits[i],", " y[i])"],
          blt: ["for i in range(", "65", "536", "): ", "loss += ", "cross_entropy(", "logits", "[i], ", "y[i])"],
        },
        math: {
          text: "C = 6 * 37,000,000,000 * 14.8e12 = 3.2856e24 FLOPs",
          bytes: 50,
          bpe50: ["C", " =", " 6", " *", " 37", ",", "000", ",", "000", ",", "000", " *", " 14", ".", "8", "e", "12", " =", " 3", ".", "285", "6", "e", "24", " FL", "OP", "s"],
          bpe128: ["C", " =", " 6", " *", " 37", ",", "000", ",", "000", ",", "000", " *", " 14", ".", "8", "e", "12", " =", " 3", ".", "285", "6", "e", "24", " FLOPs"],
          superbpe: ["C = 6 *", " 37,000,000,000", " * 14.8e12", " = 3.2856", "e24 FLOPs"],
          blt: ["C = ", "6 * ", "37,", "000,000,000 ", "* 14.", "8e12 = ", "3.28", "56e24 ", "FLOPs"],
        },
        multi: {
          text: "Open weights · オープンウェイト · 开放权重",
          bytes: 56,
          bpe50: ["Open", " weights", " ·", " オ", "ー", "プ", "ン", "ウ", "ェ", "イ", "ト", " ·", " 开", "放", "权", "重", "(×2 byte splits)"],
          bpe128: ["Open", " weights", " ·", " オープン", "ウェイト", " ·", " 开放", "权重"],
          superbpe: ["Open weights", " · ", "オープンウェイト", " · ", "开放权重"],
          blt: ["Open weights ", "· ", "オープン", "ウェイト ", "· ", "开放", "权重"],
        },
      };
      const smp = SAMPLES[state.sample];
      const pieces = state.scheme === "bytes" ? Array.from(smp.text) : smp[state.scheme];
      const count = state.scheme === "bytes" ? smp.bytes : pieces.length;
      const baseCount = smp.bpe50.length;
      const bpt = smp.bytes / count;
      const attnPct = Math.pow(count / baseCount, 2) * 100;

      el.querySelector(".hero-big").textContent = `${count} pieces`;
      el.querySelector(".hero-lab-caption").textContent = `${fmtFix(bpt, 2)} bytes/piece · ${fmt(attnPct, attnPct < 10 ? 1 : 0)}% of 50k BPE quadratic attention FLOPs`;
      el.querySelector(".hero-sub").textContent = `Input holds ${smp.bytes} UTF-8 bytes. Compared with 50k BPE (${baseCount} tokens), this scheme emits ${count} positions—scaling attention work by (${count}/${baseCount})² = ${fmtFix(attnPct / 100, 2)}×.`;

      const svg = el.querySelector(".hero-svg");
      const W = svg.clientWidth || 520, narrow = W < 440, px = narrow ? 10 : 16, bw = W - px * 2;
      let s = "";
      s += `<text x="${px}" y="18" style="fill:#7baaf0;stroke:none;font:600 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${state.sample.toUpperCase()} (${smp.bytes} UTF-8 BYTES)</text>`;
      s += `<text x="${W - px}" y="18" text-anchor="end" style="fill:#53c99b;stroke:none;font:600 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${fmtFix(bpt, 2)} B/PIECE</text>`;

      [["bytes", "Raw UTF-8 bytes", smp.bytes], ["bpe50", "50k BPE", smp.bpe50.length], ["bpe128", "128k BPE", smp.bpe128.length], ["superbpe", "SuperBPE 200k", smp.superbpe.length], ["blt", "BLT Patches", smp.blt.length]].forEach(([k, lbl, c], i) => {
        const y = 42 + i * 48, sel = k === state.scheme, wBar = Math.max(8, (c / smp.bytes) * (bw * 0.72)), aRatio = Math.pow(c / baseCount, 2);
        s += `<text x="${px}" y="${y}" style="fill:${sel ? "#ffffff" : "#9eb2cc"};stroke:none;font:${sel ? 700 : 500} ${narrow ? 10.5 : 11.5}px Manrope,sans-serif">${lbl}</text>`;
        s += `<text x="${W - px}" y="${y}" text-anchor="end" style="fill:${sel ? "#f39c4b" : "#8fa4c2"};stroke:none;font:600 ${narrow ? 10 : 11}px JetBrains Mono,monospace">${c} pos &middot; ${aRatio < 10 ? fmtFix(aRatio, 2) : fmt(aRatio, 0)}× L²</text>`;
        s += `<rect x="${px}" y="${y + 6}" width="${bw.toFixed(1)}" height="18" rx="4" fill="#131e30"/>`;
        s += `<rect x="${px}" y="${y + 6}" width="${wBar.toFixed(1)}" height="18" rx="4" fill="${sel ? "#53c99b" : "#7baaf0"}" opacity="${sel ? 1 : 0.45}"/>`;
      });
      svg.innerHTML = s;

      const chipsEl = el.querySelector(".hero-chips");
      const palette = ["#7baaf0", "#53c99b", "#f39c4b", "#b695f8"];
      const shown = pieces.slice(0, 36);
      chipsEl.innerHTML =
        shown.map((tok, i) => `<span style="background:${palette[i % palette.length]}">${esc(tok.replace(/ /g, "·"))}</span>`).join("") +
        (pieces.length > 36 ? `<span style="background:#263854;color:#dbe7f7">+${pieces.length - 36} more</span>` : "");
    },

    "attention-and-kernels"(el, state) {
      const GENS = {
        std: { nm: "Standard Attn (A100)", gpu: "A100", peak: 312, speed: 45, tiled: false, note: "Writes S×S scores to HBM; memory-bandwidth starved." },
        fa1: { nm: "FlashAttention-1 (A100)", gpu: "A100", peak: 312, speed: 130, tiled: true, note: "Online softmax in SRAM cuts HBM attention memory to O(S)." },
        fa2: { nm: "FlashAttention-2 (A100)", gpu: "A100", peak: 312, speed: 220, tiled: true, note: "Sequence-length parallelism and better warp partitioning (~70% peak)." },
        fa3: { nm: "FlashAttention-3 (H100)", gpu: "H100", peak: 989, speed: 740, tiled: true, note: "Hopper TMA async copy + warp specialization (75% BF16 peak; 1.2 PF FP8)." },
        fa4: { nm: "FlashAttention-4 (B200)", gpu: "B200", peak: 2250, speed: 1613, tiled: true, note: "Blackwell TMEM async pipelines solve softmax bottleneck (71% BF16 peak)." },
      };
      const cur = GENS[state.gen], S = state.slider * 1024, util = (cur.speed / cur.peak) * 100;
      const stdGib = (32 * S * S * 2) / 2 ** 30, faGib = (32 * S * 128 * 2 * 2) / 2 ** 30, activeMem = cur.tiled ? faGib : stdGib;

      el.querySelector(".hero-big").textContent = `${fmt(cur.speed, 0)} TF/s`;
      el.querySelector(".hero-lab-caption").textContent = `${fmtFix(util, 0)}% of ${cur.gpu} BF16 peak · HBM score buffer @ ${state.slider}K: ${activeMem >= 1 ? fmtFix(activeMem, 1) + " GiB" : fmtFix(activeMem * 1024, 0) + " MiB"}`;
      el.querySelector(".hero-sub").textContent = `${cur.nm}: ${cur.note} At S = ${fmt(S, 0)}, naive O(S²) scores need ${fmtFix(stdGib, 1)} GiB vs. ${fmtFix(faGib * 1024, 0)} MiB tiled.`;

      const svg = el.querySelector(".hero-svg");
      const W = svg.clientWidth || 520, narrow = W < 440, px = narrow ? 10 : 16, bw = W - px * 2;
      let s = "";
      s += `<text x="${px}" y="17" style="fill:#7baaf0;stroke:none;font:600 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${cur.nm.toUpperCase()} &middot; S = ${state.slider}K</text>`;
      s += `<text x="${W - px}" y="17" text-anchor="end" style="fill:${cur.tiled ? "#53c99b" : "#e06678"};stroke:none;font:600 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${cur.tiled ? "O(S) SRAM TILED" : "O(S²) HBM WALL"}</text>`;

      // Panel 1: GPU Memory Hierarchy (HBM slow <-> On-chip SRAM fast)
      const hY = 28, hH = 58;
      s += `<rect x="${px}" y="${hY}" width="${(bw * 0.43).toFixed(1)}" height="${hH}" rx="7" fill="#0d1728" stroke="${cur.tiled ? "#2d4566" : "#e06678"}" stroke-width="1.4"/>`;
      s += `<text x="${(px + 9).toFixed(1)}" y="${hY + 18}" style="fill:${cur.tiled ? "#9eb0cc" : "#ff9aa8"};stroke:none;font:700 10px JetBrains Mono,monospace">OFF-CHIP HBM (80 GB)</text>`;
      s += `<text x="${(px + 9).toFixed(1)}" y="${hY + 34}" style="fill:#d6e0f0;stroke:none;font:500 9.5px Manrope,sans-serif">${cur.tiled ? "Only Q, K, V, O + O(S) stats" : "Writes full S×S matrix!"}</text>`;
      s += `<text x="${(px + 9).toFixed(1)}" y="${hY + 49}" style="fill:${cur.tiled ? "#53c99b" : "#e06678"};stroke:none;font:700 9.5px JetBrains Mono,monospace">${activeMem >= 1 ? fmtFix(activeMem, 1) + " GiB" : fmtFix(activeMem * 1024, 0) + " MiB"} @ ${state.slider}K</text>`;
      const midL = px + bw * 0.43, midR = px + bw * 0.55;
      s += `<line x1="${(midL + 4).toFixed(1)}" x2="${(midR - 4).toFixed(1)}" y1="${hY + 29}" y2="${hY + 29}" stroke="${cur.tiled ? "#53c99b" : "#e06678"}" stroke-width="2" stroke-dasharray="${cur.tiled ? "" : "3 2"}"/>`;
      s += `<text x="${((midL + midR) / 2).toFixed(1)}" y="${hY + 22}" text-anchor="middle" style="fill:#9eb0cc;stroke:none;font:600 8.5px JetBrains Mono,monospace">${cur.tiled ? "tiles" : "S² I/O"}</text>`;
      s += `<rect x="${midR.toFixed(1)}" y="${hY}" width="${(bw * 0.45).toFixed(1)}" height="${hH}" rx="7" fill="${cur.tiled ? "#102826" : "#141f31"}" stroke="${cur.tiled ? "#53c99b" : "#2d4566"}" stroke-width="1.4"/>`;
      s += `<text x="${(midR + 9).toFixed(1)}" y="${hY + 18}" style="fill:#53c99b;stroke:none;font:700 10px JetBrains Mono,monospace">ON-CHIP SRAM (20+ TB/s)</text>`;
      s += `<text x="${(midR + 9).toFixed(1)}" y="${hY + 34}" style="fill:#d6e0f0;stroke:none;font:500 9.5px Manrope,sans-serif">${cur.tiled ? "Online softmax (m, l) per tile" : "Unused for full-row softmax"}</text>`;
      s += `<text x="${(midR + 9).toFixed(1)}" y="${hY + 49}" style="fill:#7baaf0;stroke:none;font:600 9.5px JetBrains Mono,monospace">${cur.tiled ? "Exact math · zero S² spill" : "Tensor Cores starve on HBM"}</text>`;

      const y1 = 116, bh = 26, uW = (util / 100) * bw;
      s += `<text x="${px}" y="${y1 - 7}" style="fill:#d6e0f0;stroke:none;font:600 ${narrow ? 10 : 11.5}px Manrope,sans-serif">1. Achieved BF16 speed vs. ${cur.gpu} peak (${fmt(cur.peak, 0)} TF/s)</text>`;
      s += `<text x="${W - px}" y="${y1 - 7}" text-anchor="end" style="fill:#53c99b;stroke:none;font:600 ${narrow ? 10 : 11}px JetBrains Mono,monospace">${fmtFix(util, 0)}% peak</text>`;
      s += `<rect x="${px}" y="${y1}" width="${bw.toFixed(1)}" height="${bh}" rx="6" fill="#141f31" stroke="#283d5c"/>`;
      s += `<rect x="${px}" y="${y1}" width="${Math.max(6, uW).toFixed(1)}" height="${bh}" rx="6" fill="${cur.tiled ? "#53c99b" : "#e06678"}"/>`;
      s += `<text x="${(px + 10).toFixed(1)}" y="${y1 + 17}" style="fill:#080d17;stroke:none;font:700 10.5px JetBrains Mono,monospace">${fmt(cur.speed, 0)} TF/s</text>`;

      const y2 = 176, logW = (gib) => Math.max(8, ((Math.log10(Math.max(0.01, gib)) + 2) / 4.5) * bw);
      s += `<text x="${px}" y="${y2 - 7}" style="fill:#d6e0f0;stroke:none;font:600 ${narrow ? 10 : 11.5}px Manrope,sans-serif">2. Attention HBM memory @ ${state.slider}K (log scale: 32 heads, BF16)</text>`;
      s += `<rect x="${px}" y="${y2}" width="${bw.toFixed(1)}" height="16" rx="4" fill="#141f31"/>`;
      s += `<rect x="${px}" y="${y2}" width="${Math.min(bw, logW(stdGib)).toFixed(1)}" height="16" rx="4" fill="#e06678"/>`;
      s += `<text x="${W - px}" y="${y2 + 12}" text-anchor="end" style="fill:#ffbfc7;stroke:none;font:600 10px JetBrains Mono,monospace">Naive O(S²): ${fmtFix(stdGib, 1)} GiB</text>`;
      s += `<rect x="${px}" y="${y2 + 22}" width="${bw.toFixed(1)}" height="16" rx="4" fill="#141f31"/>`;
      s += `<rect x="${px}" y="${y2 + 22}" width="${Math.min(bw, logW(faGib)).toFixed(1)}" height="16" rx="4" fill="#7baaf0"/>`;
      s += `<text x="${W - px}" y="${y2 + 34}" text-anchor="end" style="fill:#c9e1ff;stroke:none;font:600 10px JetBrains Mono,monospace">Flash O(S): ${fmtFix(faGib * 1024, 0)} MiB</text>`;

      const y3 = 264, gap = narrow ? 5 : 8, cw = (bw - gap * 3) / 4;
      s += `<text x="${px}" y="${y3 - 8}" style="fill:#9eb0cc;stroke:none;font:600 ${narrow ? 9.2 : 10.5}px JetBrains Mono,monospace">FLASHATTENTION 1 → 4 SCALING (BF16 FORWARD)</text>`;
      ["fa1", "fa2", "fa3", "fa4"].forEach((k, i) => {
        const g = GENS[k], cx = px + i * (cw + gap), sel = k === state.gen, pad = narrow ? 5 : 8;
        s += `<rect x="${cx.toFixed(1)}" y="${y3}" width="${cw.toFixed(1)}" height="70" rx="7" fill="${sel ? "#1a2d4a" : "#0e1726"}" stroke="${sel ? "#7baaf0" : "#233550"}" stroke-width="${sel ? 1.8 : 1}"/>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 18}" style="fill:${sel ? "#fff" : "#a8b9d4"};stroke:none;font:600 ${narrow ? 9 : 10.5}px JetBrains Mono,monospace">FA-${i + 1} (${g.gpu})</text>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 39}" style="fill:#53c99b;stroke:none;font:700 ${narrow ? 11 : 13}px JetBrains Mono,monospace">${fmt(g.speed, 0)} TF</text>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 58}" style="fill:#f39c4b;stroke:none;font:600 ${narrow ? 9 : 10.5}px JetBrains Mono,monospace">${Math.round((g.speed / g.peak) * 100)}% peak</text>`;
      });
      svg.innerHTML = s;
    },

    "post-training-and-personal-llms"(el, state) {
      const STAGES = {
        sft: { nm: "Full SFT", polB: 4, extraB: 0, optB: 12, usdPerK8b: 3.5, desc: "Policy weights + gradients + AdamW state; single forward/backward pass per trace." },
        dpo: { nm: "DPO / KTO", polB: 4, extraB: 2, optB: 12, usdPerK8b: 6.0, desc: "Policy + frozen BF16 reference model; no reward model or rollouts." },
        grpo: { nm: "GRPO / DAPO", polB: 4, extraB: 2, optB: 12, usdPerK8b: 140.0, desc: "Deletes Value Critic; heavy rollout generation (G=8–16 traces/prompt)." },
        ppo: { nm: "Classic PPO", polB: 4, extraB: 20, optB: 12, usdPerK8b: 190.0, desc: "Four models in memory: Policy + Reference + Reward + trainable Value Critic." },
        qlora: { nm: "QLoRA Personal", polB: 0.55, extraB: 0, optB: 0.08, usdPerK8b: 0.85, desc: "4-bit frozen NF4 base (0.5 B/p) + rank-16 trainable adapters (<1% weights)." },
      };
      const st = STAGES[state.stage], N = Number(state.scale), kEx = state.slider;
      const calc = (sk) => {
        const o = STAGES[sk];
        return { vram: N * (o.polB + o.extraB + o.optB), cost: o.usdPerK8b * (N / 8) * kEx, pol: N * o.polB, extra: N * o.extraB, opt: N * o.optB };
      };
      const cur = calc(state.stage);

      el.querySelector(".hero-big").textContent = `${fmtFix(cur.vram, cur.vram < 20 ? 1 : 0)} GB`;
      el.querySelector(".hero-lab-caption").textContent = `static model + optimizer VRAM · illustrative ${fmtUsd(cur.cost)} for ${kEx}k prompts on ${N}B`;
      el.querySelector(".hero-sub").textContent = `${st.nm} on ${N}B: ${st.desc} Needs ${Math.ceil(cur.vram / 64)}× 80 GB GPU${Math.ceil(cur.vram / 64) === 1 ? "" : "s"} (or ${cur.vram <= 10 ? "a single 16 GB laptop/4090" : cur.vram <= 24 ? "a single 24 GB RTX 4090" : "multi-GPU sharding"}).`;

      const svg = el.querySelector(".hero-svg");
      const W = svg.clientWidth || 520, narrow = W < 440, px = narrow ? 10 : 16, bw = W - px * 2;
      let s = "";
      s += `<text x="${px}" y="17" style="fill:#7baaf0;stroke:none;font:600 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${st.nm.toUpperCase()} &middot; ${N}B &middot; ${kEx}K EXAMPLES</text>`;
      s += `<text x="${W - px}" y="17" text-anchor="end" style="fill:${cur.vram <= 24 ? "#53c99b" : "#f39c4b"};stroke:none;font:600 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${cur.vram <= 24 ? "SINGLE CONSUMER GPU" : Math.ceil(cur.vram / 64) + "× 80 GB H100s"}</text>`;

      // Panel 1: Model-slots architecture visual (which models live in VRAM!)
      const SLOTS = {
        sft: [["Policy (train)", "#7baaf0", true]],
        dpo: [["Policy (train)", "#7baaf0", true], ["Ref (frozen)", "#b695f8", false]],
        grpo: [["Policy (train)", "#7baaf0", true], ["Ref (frozen)", "#b695f8", false], ["Verifier (code)", "#53c99b", false]],
        ppo: [["Policy (train)", "#7baaf0", true], ["Ref (frozen)", "#b695f8", false], ["Reward (frozen)", "#f39c4b", false], ["Critic (train!)", "#e06678", true]],
        qlora: [["4-bit Base (frozen)", "#355078", false], ["Rank-16 LoRA (0.5%)", "#53c99b", true]],
      }[state.stage];
      const slY = 30, slGap = 6, slW = (bw - slGap * (SLOTS.length - 1)) / SLOTS.length;
      SLOTS.forEach(([nm, col, tr], i) => {
        const sx = px + i * (slW + slGap);
        s += `<rect x="${sx.toFixed(1)}" y="${slY}" width="${slW.toFixed(1)}" height="44" rx="6" fill="#0d1728" stroke="${col}" stroke-width="${tr ? 1.8 : 1.1}"/>`;
        s += `<text x="${(sx + slW / 2).toFixed(1)}" y="${slY + 20}" text-anchor="middle" style="fill:#e8eef7;stroke:none;font:700 ${narrow ? 8.5 : 9.8}px JetBrains Mono,monospace">${nm}</text>`;
        s += `<text x="${(sx + slW / 2).toFixed(1)}" y="${slY + 35}" text-anchor="middle" style="fill:${col};stroke:none;font:600 8.5px JetBrains Mono,monospace">${tr ? "optimizer state" : "inference only"}</text>`;
      });

      const maxV = N * 34, y1 = 104, bh = 28;
      s += `<text x="${px}" y="${y1 - 7}" style="fill:#d6e0f0;stroke:none;font:600 ${narrow ? 10 : 11.5}px Manrope,sans-serif">1. Static VRAM breakdown vs. PPO 4-model footprint (${fmt(maxV, 0)} GB)</text>`;
      s += `<rect x="${px}" y="${y1}" width="${bw.toFixed(1)}" height="${bh}" rx="6" fill="#141f31" stroke="#283d5c"/>`;
      let xOff = px;
      [[cur.pol, "#7baaf0", "Policy"], [cur.extra, "#b695f8", "Ref/Critic"], [cur.opt, "#53c99b", "Opt"]].forEach(([val, col, lbl]) => {
        if (val <= 0) return;
        const sw = Math.max(4, (val / maxV) * bw);
        s += `<rect x="${xOff.toFixed(1)}" y="${y1}" width="${sw.toFixed(1)}" height="${bh}" rx="4" fill="${col}"/>`;
        if (sw > 46) s += `<text x="${(xOff + sw / 2).toFixed(1)}" y="${y1 + 18}" text-anchor="middle" style="fill:#080d17;stroke:none;font:700 10px JetBrains Mono,monospace">${lbl}</text>`;
        xOff += sw + 1;
      });
      const x80 = px + (80 / maxV) * bw;
      if (x80 < W - px - 10) {
        s += `<line x1="${x80.toFixed(1)}" x2="${x80.toFixed(1)}" y1="${y1 - 4}" y2="${y1 + bh + 4}" stroke="#f39c4b" stroke-width="2" stroke-dasharray="3 2"/>`;
        s += `<text x="${(x80 + 4).toFixed(1)}" y="${y1 + bh + 15}" style="fill:#f39c4b;stroke:none;font:600 9.5px JetBrains Mono,monospace">1× H100 (80 GB)</text>`;
      }

      const y2 = 176, logC = (usd) => Math.max(8, (Math.log10(Math.max(1, usd)) / 5.2) * bw);
      s += `<text x="${px}" y="${y2 - 7}" style="fill:#d6e0f0;stroke:none;font:600 ${narrow ? 10 : 11.5}px Manrope,sans-serif">2. Illustrative compute cost for ${kEx}k prompts (log scale: $1 – $100k+)</text>`;
      s += `<text x="${W - px}" y="${y2 - 7}" text-anchor="end" style="fill:#f39c4b;stroke:none;font:600 ${narrow ? 10 : 11}px JetBrains Mono,monospace">${fmtUsd(cur.cost)}</text>`;
      s += `<rect x="${px}" y="${y2}" width="${bw.toFixed(1)}" height="24" rx="6" fill="#141f31" stroke="#283d5c"/>`;
      s += `<rect x="${px}" y="${y2}" width="${Math.min(bw, logC(cur.cost)).toFixed(1)}" height="24" rx="6" fill="#f39c4b"/>`;

      const y3 = 264, gap = narrow ? 5 : 8, cw = (bw - gap * 3) / 4;
      s += `<text x="${px}" y="${y3 - 8}" style="fill:#9eb0cc;stroke:none;font:600 ${narrow ? 9.2 : 10.5}px JetBrains Mono,monospace">POST-TRAINING LADDER ON ${N}B (${kEx}K PROMPTS)</text>`;
      ["qlora", "sft", "grpo", "ppo"].forEach((k, i) => {
        const cm = calc(k), cx = px + i * (cw + gap), sel = k === state.stage, pad = narrow ? 5 : 8;
        s += `<rect x="${cx.toFixed(1)}" y="${y3}" width="${cw.toFixed(1)}" height="70" rx="7" fill="${sel ? "#1a2d4a" : "#0e1726"}" stroke="${sel ? "#7baaf0" : "#233550"}" stroke-width="${sel ? 1.8 : 1}"/>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 18}" style="fill:${sel ? "#fff" : "#a8b9d4"};stroke:none;font:600 ${narrow ? 9 : 10.5}px JetBrains Mono,monospace">${STAGES[k].nm}</text>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 39}" style="fill:#53c99b;stroke:none;font:700 ${narrow ? 11 : 13}px JetBrains Mono,monospace">${fmtFix(cm.vram, cm.vram < 20 ? 1 : 0)} GB</text>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 58}" style="fill:#f39c4b;stroke:none;font:600 ${narrow ? 9 : 10.5}px JetBrains Mono,monospace">${fmtUsd(cm.cost)}</text>`;
      });
      svg.innerHTML = s;
    },

    personalization(el, state, redraw) {
      const p1 = state.p1 || "terse";
      const p2 = state.p2 || "direct";
      const p3 = state.p3 || "skeptic";
      const alpha = Math.max(0.05, Math.min(1.0, (Number(state.slider) || 5) / 100));
      const sharp = (1.0 - alpha) / 0.95;

      const raw = [0.1, 0.1, 0.1, 0.1];
      if (p1 === "terse") { raw[0] += 0.48; raw[1] += 0.18; }
      else { raw[3] += 0.46; raw[0] += 0.04; }
      if (p2 === "direct") { raw[1] += 0.44; raw[0] += 0.16; }
      else { raw[3] += 0.40; raw[2] += 0.10; }
      if (p3 === "skeptic") { raw[2] += 0.52; raw[1] += 0.12; }
      else { raw[3] += 0.28; raw[0] += 0.18; }

      const rawSum = raw.reduce((a, b) => a + b, 0) || 1;
      const w = raw.map((v) => sharp * (v / rawSum) + (1 - sharp) * 0.25);

      const AXES = [
        ["Conciseness", "#7baaf0"],
        ["Directness", "#53c99b"],
        ["Skepticism", "#f39c4b"],
        ["Warmth & Flow", "#b695f8"],
      ];
      const CANDIDATES = [
        { nm: "Terse Engineer", short: "Terse Eng.", prof: [96, 94, 66, 36], col: "#7baaf0" },
        { nm: "Socratic Mentor", short: "Socratic", prof: [52, 66, 60, 96], col: "#b695f8" },
        { nm: "Skeptical Reviewer", short: "Skeptical", prof: [74, 80, 97, 42], col: "#f39c4b" },
        { nm: "Balanced Assistant [Pop. Avg]", short: "Balanced [Pop]", prof: [76, 76, 75, 77], col: "#53c99b" },
      ];

      const scored = CANDIDATES.map((c) => {
        const myScore = c.prof.reduce((acc, sVal, idx) => acc + w[idx] * sVal, 0);
        const popScore = c.prof.reduce((acc, sVal) => acc + 0.25 * sVal, 0);
        return { ...c, myScore, popScore };
      });
      const popOrder = [...scored].sort((a, b) => b.popScore - a.popScore);
      popOrder.forEach((c, idx) => { c.popRank = idx + 1; });
      const ranked = [...scored].sort((a, b) => b.myScore - a.myScore);
      ranked.forEach((c, idx) => { c.myRank = idx + 1; c.delta = c.popRank - c.myRank; });

      const winner = ranked[0];
      const popAvgRow = ranked.find((c) => c.nm.includes("Pop. Avg")) || ranked[ranked.length - 1];
      const margin = winner.myScore - popAvgRow.myScore;

      el.querySelector(".hero-big").textContent = winner.short;
      el.querySelector(".hero-lab-caption").textContent =
        `#1 at ${fmtFix(winner.myScore, 1)}/100 (${margin >= 0 ? "+" : "−"}${fmtFix(Math.abs(margin), 1)} vs. Balanced Pop. Avg) · Dirichlet α = ${fmtFix(alpha, 2)}`;
      el.querySelector(".hero-sub").textContent =
        `Your 3 picks (${p1}, ${p2}, ${p3}) at α=${fmtFix(alpha, 2)} weight Conciseness ${Math.round(w[0] * 100)}%, Directness ${Math.round(w[1] * 100)}%, Skepticism ${Math.round(w[2] * 100)}%, Warmth ${Math.round(w[3] * 100)}%. ${winner.delta > 0 ? `${winner.nm} jumped +${winner.delta} rank${winner.delta > 1 ? "s" : ""} over the population average.` : "Near-flat α pulls rankings back toward the generic population average."}`;

      const svg = el.querySelector(".hero-svg");
      const W = svg.clientWidth || 520, narrow = W < 440, px = narrow ? 10 : 16, bw = W - px * 2;
      let s = "";
      s += `<text x="${px}" y="17" style="fill:#7baaf0;stroke:none;font:600 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">PERSONAL WEIGHT VECTOR w &middot; α = ${fmtFix(alpha, 2)}</text>`;
      s += `<text x="${W - px}" y="17" text-anchor="end" style="fill:#53c99b;stroke:none;font:700 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">#1: ${esc(winner.short.toUpperCase())}</text>`;

      // Panel 1: 4-axis personal weight vector w vs 25% population average
      const lblW = narrow ? 92 : 114, barX = px + lblW, barW = Math.max(80, bw - lblW - 44);
      const xPop = barX + (0.25 / 0.65) * barW;
      s += `<text x="${px}" y="37" style="fill:#9eb0cc;stroke:none;font:600 ${narrow ? 9 : 10}px JetBrains Mono,monospace">1. TASTE WEIGHTS w_b (DASHED = 25% POP. AVG)</text>`;
      AXES.forEach(([nm, col], i) => {
        const yy = 46 + i * 26;
        const pct = w[i] * 100;
        const fillW = Math.min(barW, (w[i] / 0.65) * barW);
        s += `<text x="${px}" y="${yy + 13}" style="fill:#d6e0f0;stroke:none;font:500 ${narrow ? 10 : 11}px Manrope,sans-serif">${nm}</text>`;
        s += `<rect x="${barX.toFixed(1)}" y="${yy + 2}" width="${barW.toFixed(1)}" height="15" rx="4" fill="#131e30"/>`;
        s += `<rect x="${barX.toFixed(1)}" y="${yy + 2}" width="${Math.max(4, fillW).toFixed(1)}" height="15" rx="4" fill="${col}"/>`;
        s += `<text x="${W - px}" y="${yy + 13}" text-anchor="end" style="fill:${col};stroke:none;font:700 10.5px JetBrains Mono,monospace">${Math.round(pct)}%</text>`;
      });
      s += `<line x1="${xPop.toFixed(1)}" x2="${xPop.toFixed(1)}" y1="44" y2="148" stroke="#e8eef7" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.72"/>`;

      // Panel 2: Live Ranked Candidate Models R(c) = Σ w_b * score_b(c)
      const p2Y = 172;
      s += `<line x1="${px}" x2="${W - px}" y1="${p2Y - 12}" y2="${p2Y - 12}" stroke="#243854"/>`;
      s += `<text x="${px}" y="${p2Y + 2}" style="fill:#9eb0cc;stroke:none;font:600 ${narrow ? 9 : 10}px JetBrains Mono,monospace">2. RANKED CANDIDATES R(c) = Σ w_b · s_b(c)</text>`;
      ranked.forEach((c, idx) => {
        const ry = p2Y + 14 + idx * 38;
        const isTop = idx === 0;
        const scoreW = Math.max(10, (c.myScore / 100) * bw);
        const deltaTxt =
          c.delta > 0
            ? `↑ +${c.delta} vs. Pop`
            : c.delta < 0
              ? `↓ ${c.delta} vs. Pop`
              : `= Pop #${c.popRank}`;
        s += `<text x="${px}" y="${ry + 11}" style="fill:${isTop ? "#ffffff" : "#b6c5dc"};stroke:none;font:${isTop ? 700 : 500} ${narrow ? 10 : 11}px Manrope,sans-serif">#${idx + 1} ${esc(narrow ? c.short : c.nm)}</text>`;
        s += `<text x="${W - px}" y="${ry + 11}" text-anchor="end" style="fill:${isTop ? "#53c99b" : "#9eb0cc"};stroke:none;font:700 ${narrow ? 9.5 : 10.5}px JetBrains Mono,monospace">${fmtFix(c.myScore, 1)} &middot; ${deltaTxt}</text>`;
        s += `<rect x="${px}" y="${ry + 16}" width="${bw.toFixed(1)}" height="12" rx="4" fill="#131e30"/>`;
        s += `<rect x="${px}" y="${ry + 16}" width="${scoreW.toFixed(1)}" height="12" rx="4" fill="${isTop ? "#53c99b" : c.col}" opacity="${isTop ? 1 : 0.62}"/>`;
      });
      svg.innerHTML = s;

      const cardsEl = el.querySelector("[data-taste-cards]");
      if (cardsEl) {
        if (!cardsEl.dataset.built) {
          const TASTE_PROMPTS = [
            {
              g: "p1",
              q: "Prompt 1 · Explain gradient clipping",
              opts: [
                ["terse", "A · Formula + code", "g ← g · min(1, τ / ‖g‖₂). Cap the global L2 norm before step() so one bad batch never spikes Adam's v."],
                ["story", "B · Intuition + analogy", "Think of gradient clipping as a speed governor on a steep mountain road: direction stays intact while capping how far a pothole throws the weights."],
              ],
            },
            {
              g: "p2",
              q: "Prompt 2 · Diagnose a failing run",
              opts: [
                ["direct", "A · Blunt checklist", "1. Log max logit & pre-clip grad norm. 2. Cut muon_lr 25%. 3. Verify QK-Norm + z-loss=1e-4 before resuming."],
                ["coach", "B · Step-by-step guide", "Start by comparing step-10 grad norms against your last clean checkpoint—if logits drifted first, lower LR and check QK-Norm before restarting."],
              ],
            },
            {
              g: "p3",
              q: "Prompt 3 · Summarize a 40-page paper",
              opts: [
                ["skeptic", "A · Caveats first", "~2× compute gain holds at compute-optimal 3B scale; unproven on dense 16B+, and wall-clock savings shrink at small batches."],
                ["synth", "B · Big picture", "Replacing diagonal variance scaling with 5-step orthogonal updates unlocks faster convergence and larger batch sizes with less optimizer RAM."],
              ],
            },
          ];
          cardsEl.innerHTML = TASTE_PROMPTS.map(
            (pr) =>
              `<div class="tc-row"><p class="tc-prompt">${esc(pr.q)}</p><div class="tc-pair">` +
              pr.opts
                .map(
                  ([val, lbl, body]) =>
                    `<button type="button" class="tc-opt" data-taste-g="${pr.g}" data-taste-v="${val}" aria-pressed="false">` +
                    `<strong>${esc(lbl)}</strong>${esc(body)}</button>`,
                )
                .join("") +
              `</div></div>`,
          ).join("");
          cardsEl.dataset.built = "1";
          for (const cardBtn of cardsEl.querySelectorAll("[data-taste-g]")) {
            cardBtn.onclick = () => {
              const g = cardBtn.dataset.tasteG;
              const val = cardBtn.dataset.tasteV;
              state[g] = val;
              el.querySelectorAll(`[data-hg="${g}"]`).forEach((x) =>
                x.setAttribute("aria-pressed", x.dataset.hv === val ? "true" : "false"),
              );
              if (typeof redraw === "function") redraw();
              else HEROES.personalization(el, state, redraw);
            };
          }
        }
        const active = { p1, p2, p3 };
        for (const cardBtn of cardsEl.querySelectorAll("[data-taste-g]")) {
          const g = cardBtn.dataset.tasteG;
          const isOn = active[g] === cardBtn.dataset.tasteV;
          cardBtn.setAttribute("aria-pressed", isOn ? "true" : "false");
          cardBtn.classList.toggle("active", isOn);
        }
      }
    },

    "how-to-pretrain-your-dragon"(el, state) {
      // Exact presets & analytical BF16 estimator from open-pretrain/scripts/dragon_train.py (runs/dragon_specs.json)
      const CHASSIS = {
        hatchling42: { nm: "42.5M Hatchling-42M", short: "42.5M", N: 42479360, muonN: 34078720, L: 10, d: 512, dFf: 1792, V: 16384 },
        dragon85: { nm: "85.7M Dragon-8GB", short: "85.7M", N: 85705856, muonN: 75202560, L: 12, d: 640, dFf: 2752, V: 16384 },
        elder124: { nm: "123.9M Elder-124M", short: "124M", N: 123883776, muonN: 85229568, L: 12, d: 768, dFf: 2400, V: 50304 },
        trap250: { nm: "254.5M OOM Trap", short: "254M", N: 254450944, muonN: 202899456, L: 18, d: 1024, dFf: 2816, V: 50304 },
      };
      const S = state.slider, B = 8;
      const isMuon = state.opt === "muon", isSel = state.ckpt === "sel";
      const calc = (ck) => {
        const ch = CHASSIS[ck];
        const adamN = ch.N - ch.muonN;
        const staticGb = isMuon ? (ch.muonN * 12 + adamN * 16) / 1e9 : (ch.N * 16) / 1e9;
        const layerAct = (B * S * (10 * ch.d + 3 * ch.dFf) * 2) / 1e9;
        const actGb = isSel ? (ch.L * B * S * ch.d * 2) / 1e9 + layerAct : ch.L * layerAct;
        const logitsGb = (B * S * ch.V * 8) / 1e9;
        const ovhGb = 0.80;
        const peakGb = staticGb + actGb + logitsGb + ovhGb;
        const tokPerSec = 15e12 / (6 * ch.N);
        const chinHrs = (20 * ch.N) / tokPerSec / 3600;
        return { ch, staticGb, actGb, logitsGb, ovhGb, peakGb, tokPerSec, chinHrs, oom: peakGb > 8.0 };
      };
      const cur = calc(state.size);

      el.querySelector(".hero-big").textContent = `${fmtFix(cur.peakGb, 2)} GB`;
      el.querySelector(".hero-lab-caption").textContent =
        cur.oom
          ? `OOM by +${fmtFix(cur.peakGb - 8.0, 2)} GB past 8.0 GB wall (modeled BF16, B=${B}, unchunked CE) · ${fmt(cur.tokPerSec / 1000, 1)}k tok/s`
          : `FITS 8.0 GB (+${fmtFix(8.0 - cur.peakGb, 2)} GB free · modeled BF16, B=${B}, unchunked CE) · ${fmtFix(cur.chinHrs, 1)}h projected Chinchilla`;
      el.querySelector(".hero-sub").textContent =
        `${cur.ch.nm} (${fmt(cur.ch.N / 1e6, 2)}M params, B=${B}, S=${S}, unchunked CE): ${fmtFix(cur.staticGb, 2)} GB static + ${fmtFix(cur.actGb, 2)} GB activations + ${fmtFix(cur.logitsGb, 2)} GB logits + 0.80 GB runtime. Canonical dragon_train.py (B=4, chunked CE=256) drops dragon-8gb to 2.09 GB BF16.`;

      const svg = el.querySelector(".hero-svg");
      const W = svg.clientWidth || 520, narrow = W < 440, px = narrow ? 10 : 16, bw = W - px * 2;
      let s = "";
      s += `<text x="${px}" y="17" style="fill:#7baaf0;stroke:none;font:600 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${cur.ch.nm.toUpperCase()} &middot; ${isMuon ? (narrow ? "MUON" : "HYBRID MUON") : "ADAMW"}${narrow ? "" : ` &middot; S=${S}`}</text>`;
      s += `<text x="${W - px}" y="17" text-anchor="end" style="fill:${cur.oom ? "#e06678" : "#53c99b"};stroke:none;font:700 ${narrow ? 9.5 : 11}px JetBrains Mono,monospace">${cur.oom ? "EXCEEDS 8.0 GB!" : "FITS 8.0 GB GPU"}</text>`;

      // Pipeline diagram showing Dragon forward/backward flow
      const pY = 28, pGap = 5, pW = (bw - pGap * 3) / 4;
      [
        [narrow ? "uint16 Emb" : "1. uint16 Emb", `V=${cur.ch.V / 1024}K tied`, "#b695f8"],
        [(narrow ? "" : "2. ") + cur.ch.L + "× Blocks", isSel ? (narrow ? "Ckpt inputs" : "Ckpt (save inputs)") : narrow ? "Save acts" : "Save all acts", "#53c99b"],
        [narrow ? "GQA+SwiGLU" : "3. GQA + SwiGLU", isMuon ? "Muon 12B/p" : "AdamW 16B/p", "#7baaf0"],
        [narrow ? "LM Head" : "4. LM Head", narrow ? "[B,S,V]" : "Logits [B,S,V]", "#f39c4b"],
      ].forEach(([t1, t2, col], i) => {
        const bx = px + i * (pW + pGap);
        s += `<rect x="${bx.toFixed(1)}" y="${pY}" width="${pW.toFixed(1)}" height="42" rx="6" fill="#0d1728" stroke="${col}" stroke-width="1.2"/>`;
        s += `<text x="${(bx + pW / 2).toFixed(1)}" y="${pY + 18}" text-anchor="middle" style="fill:#e8eef7;stroke:none;font:700 ${narrow ? 8 : 9.5}px JetBrains Mono,monospace">${t1}</text>`;
        s += `<text x="${(bx + pW / 2).toFixed(1)}" y="${pY + 33}" text-anchor="middle" style="fill:${col};stroke:none;font:600 ${narrow ? 7.5 : 8.8}px JetBrains Mono,monospace">${t2}</text>`;
      });

      const maxG = Math.max(9.0, cur.peakGb * 1.08);
      const y1 = 102, bh = 32;
      s += `<text x="${px}" y="${y1 - 7}" style="fill:#d6e0f0;stroke:none;font:600 ${narrow ? 10 : 11.5}px Manrope,sans-serif">1. Peak ${narrow ? "VRAM" : "GPU VRAM breakdown"} vs. 8.0 GB ceiling (B=${B}, S=${S})</text>`;
      s += `<rect x="${px}" y="${y1}" width="${bw.toFixed(1)}" height="${bh}" rx="6" fill="#141f31" stroke="#283d5c"/>`;
      let xOff = px;
      [[cur.staticGb, "#7baaf0", "Static"], [cur.actGb, "#53c99b", "Act"], [cur.logitsGb, "#b695f8", "Logits"], [cur.ovhGb, "#f39c4b", "CUDA"]].forEach(([val, col, lbl]) => {
        const sw = Math.max(3, (val / maxG) * bw);
        s += `<rect x="${xOff.toFixed(1)}" y="${y1}" width="${Math.max(2, sw - 1.5).toFixed(1)}" height="${bh}" rx="4" fill="${col}"/>`;
        if (sw > 42) s += `<text x="${(xOff + sw / 2).toFixed(1)}" y="${y1 + 20}" text-anchor="middle" style="fill:#080d17;stroke:none;font:700 10px JetBrains Mono,monospace">${lbl}</text>`;
        xOff += sw;
      });
      const xWall = px + (8.0 / maxG) * bw;
      s += `<line x1="${xWall.toFixed(1)}" x2="${xWall.toFixed(1)}" y1="${y1 - 5}" y2="${y1 + bh + 16}" stroke="#e06678" stroke-width="2.2" stroke-dasharray="4 3"/>`;
      s += `<text x="${Math.min(W - px, xWall - 5).toFixed(1)}" y="${y1 + bh + 15}" text-anchor="end" style="fill:#e06678;stroke:none;font:700 9.5px JetBrains Mono,monospace">8.0 GB CEILING</text>`;

      const y2 = 186;
      const tShare = Math.min(1, cur.tokPerSec / 65000);
      s += `<text x="${px}" y="${y2 - 7}" style="fill:#d6e0f0;stroke:none;font:600 ${narrow ? 10 : 11.5}px Manrope,sans-serif">2. ${narrow ? "15 TF/s BF16" : "Projected throughput @ 15 TF/s BF16"} (${fmt(cur.tokPerSec / 1000, 1)}k tok/s)</text>`;
      s += `<text x="${W - px}" y="${y2 - 7}" text-anchor="end" style="fill:#f39c4b;stroke:none;font:600 ${narrow ? 10 : 11}px JetBrains Mono,monospace">${fmtFix(cur.chinHrs, 1)}h projected</text>`;
      s += `<rect x="${px}" y="${y2}" width="${bw.toFixed(1)}" height="22" rx="5" fill="#141f31" stroke="#283d5c"/>`;
      s += `<rect x="${px}" y="${y2}" width="${Math.max(12, tShare * bw).toFixed(1)}" height="22" rx="5" fill="#53c99b"/>`;

      const y3 = 264, gap = narrow ? 5 : 8, cw = (bw - gap * 3) / 4;
      s += `<text x="${px}" y="${y3 - 8}" style="fill:#9eb0cc;stroke:none;font:600 ${narrow ? 9.2 : 10.5}px JetBrains Mono,monospace">ALL 4 DRAGON CHASSIS (${isMuon ? "MUON" : "ADAMW"} &middot; ${isSel ? "BLOCK CKPT" : "NO CKPT"}${narrow ? "" : ` &middot; S=${S}`})</text>`;
      ["hatchling42", "dragon85", "elder124", "trap250"].forEach((k, i) => {
        const cm = calc(k), cx = px + i * (cw + gap), sel = k === state.size, pad = narrow ? 5 : 8;
        s += `<rect x="${cx.toFixed(1)}" y="${y3}" width="${cw.toFixed(1)}" height="70" rx="7" fill="${sel ? "#1a2d4a" : "#0e1726"}" stroke="${sel ? "#7baaf0" : cm.oom ? "#6b2b38" : "#233550"}" stroke-width="${sel ? 1.8 : 1}"/>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 18}" style="fill:${sel ? "#fff" : "#a8b9d4"};stroke:none;font:600 ${narrow ? 9 : 10.5}px JetBrains Mono,monospace">${cm.ch.short}</text>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 39}" style="fill:${cm.oom ? "#e06678" : "#53c99b"};stroke:none;font:700 ${narrow ? 11 : 13}px JetBrains Mono,monospace">${fmtFix(cm.peakGb, 2)} GB</text>`;
        s += `<text x="${(cx + pad).toFixed(1)}" y="${y3 + 58}" style="fill:#f39c4b;stroke:none;font:600 ${narrow ? 9 : 10.5}px JetBrains Mono,monospace">${cm.oom ? "OOM!" : fmtFix(cm.chinHrs, 1) + "h"}</text>`;
      });
      svg.innerHTML = s;
    },
  };

  for (const el of document.querySelectorAll("[data-hero]")) {
    const heroKey = el.dataset.hero;
    const fn = HEROES[heroKey];
    if (!fn) continue;
    const state = {};
    if (heroKey === "optimizers") state.animStep = 35;

    let playTimer = null;
    const playBtn = el.querySelector(`[data-hero-play="${heroKey}"]`);
    const stepBtn = el.querySelector(`[data-hero-step="${heroKey}"]`);
    const stopPlay = (finished = false) => {
      if (playTimer !== null) {
        clearInterval(playTimer);
        playTimer = null;
      }
      if (playBtn) {
        playBtn.setAttribute("aria-pressed", "false");
        playBtn.classList.remove("playing");
        playBtn.textContent = finished ? "▶ Replay" : "▶ Animate steps";
      }
    };

    const slider = el.querySelector('input[type="range"]');
    const out = el.querySelector(".hero-slider-out");
    const draw = () => {
      if (slider && out) out.textContent = fmt(slider.valueAsNumber, 0) + (slider.dataset.unit || "");
      fn(el, state, draw);
    };

    for (const b of el.querySelectorAll("[data-hg]")) {
      if (b.getAttribute("aria-pressed") === "true") state[b.dataset.hg] = b.dataset.hv;
      b.onclick = () => {
        const g = b.dataset.hg;
        state[g] = b.dataset.hv;
        el.querySelectorAll(`[data-hg="${g}"]`).forEach((x) =>
          x.setAttribute("aria-pressed", x === b ? "true" : "false"),
        );
        if (heroKey === "optimizers") {
          stopPlay(false);
          state.animStep = 35;
        }
        draw();
      };
    }
    if (slider) {
      state.slider = slider.valueAsNumber;
      slider.oninput = () => {
        state.slider = slider.valueAsNumber;
        if (heroKey === "optimizers") {
          stopPlay(false);
          state.animStep = 35;
        }
        draw();
      };
    }
    if (heroKey === "optimizers" && playBtn) {
      playBtn.onclick = () => {
        if (playTimer !== null) {
          stopPlay(false);
          return;
        }
        state.animStep = state.animStep === undefined || state.animStep >= 35 ? 1 : state.animStep;
        playBtn.setAttribute("aria-pressed", "true");
        playBtn.classList.add("playing");
        playBtn.textContent = "❚❚ Pause";
        draw();
        playTimer = setInterval(() => {
          if ((state.animStep ?? 35) >= 35) {
            stopPlay(true);
            return;
          }
          state.animStep = (state.animStep ?? 1) + 1;
          draw();
          if (state.animStep >= 35) stopPlay(true);
        }, 85);
      };
    }
    if (heroKey === "optimizers" && stepBtn) {
      stepBtn.onclick = () => {
        stopPlay(false);
        const curS = state.animStep ?? 35;
        state.animStep = curS >= 35 ? 1 : curS + 1;
        draw();
      };
    }
    const svg = el.querySelector(".hero-svg");
    if (svg && "ResizeObserver" in window) new ResizeObserver(draw).observe(svg);
    draw();
  }

  /* =====================================================================
     3. THIRTY DEEP INTERACTIVE LIGHT-EDITORIAL SVG LABS
     ===================================================================== */
  const LABS = {
    /* ---------- GUIDE 1: PRETRAINING (5 CONCEPTUAL + ANALYTICAL DUAL LABS) ---------- */
    budget(svg, [n, cUnit]) {
      const flops = cUnit * 1e20;
      const tokensB = flops / (6 * n * 1e9) / 1e9;
      const ratio = tokensB / n;
      const chinMult = ratio / 20;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, px = 12, bw = W - px * 2, narrow = W < 380;
      let s = "";

      // Panel A (top): Where does "6" in C ≈ 6ND come from? Three matmuls per weight per token
      s += `<text x="${px}" y="15" class="k" style="font-size:10.5px">1. Why 6 FLOPs per weight per token? Each weight runs 3 multiply-adds (×2 FLOPs each)</text>`;
      const gap = 6, cw = (bw - gap * 2) / 3;
      [
        ["Forward: Y = XW", "2N FLOPs", "1 mul + 1 add", C.navy],
        ["Grad X: dX = dYWᵀ", "2N FLOPs", "backprop signal", C.emerald],
        ["Grad W: dW = XᵀdY", "2N FLOPs", "weight update", C.violet],
      ].forEach(([eq, fl, sub, col], i) => {
        const cx = px + i * (cw + gap);
        s += `<rect x="${cx.toFixed(1)}" y="24" width="${cw.toFixed(1)}" height="54" rx="6" fill="#F5F6F0" stroke="${col}" stroke-width="1.3"/>`;
        s += `<text x="${(cx + 8).toFixed(1)}" y="40" style="fill:${col};stroke:none;font:700 ${narrow ? 9 : 10}px JetBrains Mono,monospace">${eq}</text>`;
        s += `<text x="${(cx + 8).toFixed(1)}" y="56" style="fill:${C.ink};stroke:none;font:700 11.5px JetBrains Mono,monospace">${fl}</text>`;
        s += `<text x="${(cx + 8).toFixed(1)}" y="71" style="fill:${C.muted};stroke:none;font:500 9.5px Manrope,sans-serif">${sub}</text>`;
      });

      // Panel B (bottom): Log-log Iso-FLOP curve & Chinchilla 20:1 ridge
      const ml = 48, mr = 16, mt = 104, mb = 26;
      const X = (v) => ml + ((v + 0.7) / 3.5) * (W - ml - mr);
      const Y = (v) => H - mb - (v / 4.5) * (H - mt - mb);
      s += `<text x="${ml}" y="95" class="k" style="font-size:10.5px">2. Fixed-compute trade-off: doubling N halves D and quarters D/N</text>`;
      [0, 1, 2, 3, 4].forEach((yv) => {
        s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y(yv).toFixed(1)}" y2="${Y(yv).toFixed(1)}"/>`;
        s += `<text x="${ml - 6}" y="${(Y(yv) + 3.5).toFixed(1)}" text-anchor="end">${yv === 0 ? "1B" : yv === 1 ? "10B" : yv === 2 ? "100B" : yv === 3 ? "1T" : "10T"}</text>`;
      });
      [0, 1, 2].forEach((xv) => {
        s += `<text x="${X(xv).toFixed(1)}" y="${H - mb + 16}" text-anchor="middle">${xv === 0 ? "1B" : xv === 1 ? "10B" : "100B"}</text>`;
      });
      const chPts = [[-0.7, Math.log10(20 * Math.pow(10, -0.7))], [2.8, Math.min(4.45, Math.log10(20 * Math.pow(10, 2.8)))]];
      s += `<path d="${pth(chPts, X, Y)}" fill="none" stroke="${C.emerald}" stroke-width="2.2" stroke-dasharray="5 3"/>`;
      s += `<text x="${X(2.0).toFixed(1)}" y="${(Y(Math.log10(2000)) - 7).toFixed(1)}" text-anchor="end" class="k" style="fill:${C.emerald};font-size:10px">Chinchilla 20:1</text>`;

      const isoPts = [];
      for (let lx = -0.7; lx <= 2.8; lx += 0.1) {
        const nn = Math.pow(10, lx), tt = flops / (6 * nn * 1e9) / 1e9;
        if (tt >= 1 && tt <= 30000) isoPts.push([lx, Math.log10(tt)]);
      }
      if (isoPts.length > 1) s += `<path d="${pth(isoPts, X, Y)}" fill="none" stroke="${C.navy}" stroke-width="2.8"/>`;

      [["SmolLM2 1.7B", 1.7, 11000, -6, 12], ["Llama 3 8B", 8, 15600, 6, -7], ["Chinchilla 70B", 70, 1400, -7, 17], ["DS-V3 (37B)", 37, 14800, 6, 12]].forEach(([lbl, rn, rt, dx, dy]) => {
        const rx = X(Math.log10(rn)), ry = Y(Math.log10(rt));
        s += `<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="4.5" fill="${C.ochre}" stroke="#fff" stroke-width="1.4"/>`;
        if (!narrow || lbl.includes("Llama") || lbl.includes("Chinchilla")) {
          s += `<text x="${(rx + dx).toFixed(1)}" y="${(ry + dy).toFixed(1)}" text-anchor="${dx < 0 ? "end" : "start"}" class="k" style="fill:${C.ochre};font-size:9.8px">${lbl}</text>`;
        }
      });

      const ux = X(Math.log10(n)), uy = Y(Math.max(0.05, Math.min(4.45, Math.log10(tokensB))));
      s += `<circle cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" r="8" fill="none" stroke="${C.violet}" stroke-width="2.4"/>`;
      s += `<circle cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" r="3.8" fill="${C.violet}"/>`;
      svg.innerHTML = s;

      return {
        readout: `${fmt(tokensB, tokensB < 10 ? 2 : 1)}B tokens`,
        value: tokensB,
        tag: chinMult >= 0.9 && chinMult <= 1.1 ? "Chinchilla-balanced (~20:1)" : chinMult > 1.1 ? `${fmtFix(chinMult, 1)}× overtrained` : `${fmtFix(chinMult, 2)}× undertrained`,
        tagCls: chinMult >= 0.8 ? "ok" : "warn",
        insight: `Each weight runs 6 FLOPs/token (2 fwd + 4 bwd). A ${fmt(n)}B model on ${fmtFix(cUnit, 1)}×10²⁰ FLOPs reads ${fmt(tokensB, 1)}B tokens (${fmt(ratio, 1)} tokens/parameter).`,
        kv: [["Tokens / parameter", `${fmt(ratio, 1)}×`], ["Chinchilla multiple", `${fmtFix(chinMult, 2)}×`], ["Total FLOPs (6ND)", `${fmtFix(cUnit, 1)} × 10²⁰`], ["Forward / backward", `${fmtFix(cUnit / 3, 2)} / ${fmtFix((2 * cUnit) / 3, 2)} × 10²⁰`]],
      };
    },

    deadline(svg, [gpus, effPct]) {
      const baseHrs = 120e18 / 400e12 / 3600, eff = effPct / 100, hrs = baseHrs / (gpus * eff), gpuHrs = hrs * gpus, bill = gpuHrs * 2.5;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, px = 12, bw = W - px * 2;
      let s = "";

      // Panel A (top): Synchronous step timeline showing compute vs AllReduce sync stall
      s += `<text x="${px}" y="15" class="k" style="font-size:10.5px">1. Why ${effPct}% efficiency raises the bill by 1/e = ${fmtFix(1 / eff, 2)}× (synchronous step timeline)</text>`;
      const shownG = Math.min(4, gpus);
      const compW = bw * eff;
      for (let i = 0; i < shownG; i++) {
        const yy = 24 + i * 16;
        s += `<rect x="${px}" y="${yy}" width="${compW.toFixed(1)}" height="11" rx="3" fill="${C.emerald}"/>`;
        if (eff < 1) s += `<rect x="${(px + compW + 2).toFixed(1)}" y="${yy}" width="${Math.max(3, bw - compW - 2).toFixed(1)}" height="11" rx="3" fill="${C.ochre}" opacity="0.75"/>`;
      }
      s += `<text x="${(px + 6).toFixed(1)}" y="33" style="fill:#fff;stroke:none;font:700 8.5px JetBrains Mono,monospace">USEFUL COMPUTE (${effPct}%)</text>`;
      if (eff < 0.92) s += `<text x="${(W - px - 4).toFixed(1)}" y="33" text-anchor="end" style="fill:#fff;stroke:none;font:700 8.5px JetBrains Mono,monospace">SYNC / STALL (${100 - effPct}%)</text>`;
      s += `<text x="${px}" y="${24 + shownG * 16 + 10}" style="fill:${C.muted};stroke:none;font:500 9.5px Manrope,sans-serif">All ${gpus} GPU${gpus === 1 ? "" : "s"} stay billed during AllReduce wait → bill multiplies by 1/${fmtFix(eff, 2)} = ${fmtFix(1 / eff, 2)}× (${fmtUsd(bill)}).</text>`;

      // Panel B (bottom): Wall-clock hours vs GPU count
      const ml = 42, mr = 16, mt = 116, mb = 26;
      const X = (v) => ml + ((v - 1) / 15) * (W - ml - mr);
      const Y = (v) => H - mb - (v / 90) * (H - mt - mb);
      s += `<text x="${ml}" y="108" class="k" style="font-size:10.5px">2. Wall-clock hours vs. GPU count (dashed = 100% ideal scaling)</text>`;
      [0, 20, 40, 60, 80].forEach((yv) => {
        s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y(yv).toFixed(1)}" y2="${Y(yv).toFixed(1)}"/>`;
        s += `<text x="${ml - 6}" y="${(Y(yv) + 3.5).toFixed(1)}" text-anchor="end">${yv}h</text>`;
      });
      [1, 4, 8, 12, 16].forEach((xv) => s += `<text x="${X(xv).toFixed(1)}" y="${H - mb + 16}" text-anchor="middle">${xv} GPU</text>`);
      const y10 = Y(10);
      s += `<line x1="${ml}" x2="${W - mr}" y1="${y10.toFixed(1)}" y2="${y10.toFixed(1)}" stroke="${C.crimson}" stroke-width="1.8" stroke-dasharray="4 3"/>`;
      s += `<text x="${(W - mr - 4).toFixed(1)}" y="${(y10 - 5).toFixed(1)}" text-anchor="end" class="k" style="fill:${C.crimson};font-size:10px">10h deadline</text>`;
      const idealPts = [], realPts = [];
      for (let g = 1; g <= 16; g += 0.5) { idealPts.push([g, Math.min(88, baseHrs / g)]); realPts.push([g, Math.min(88, baseHrs / (g * eff))]); }
      s += `<path d="${pth(idealPts, X, Y)}" fill="none" stroke="${C.ghost}" stroke-width="1.8" stroke-dasharray="4 3"/>`;
      s += `<path d="${pth(realPts, X, Y)}" fill="none" stroke="${C.emerald}" stroke-width="2.8"/>`;
      s += `<circle cx="${X(gpus).toFixed(1)}" cy="${Y(Math.min(88, hrs)).toFixed(1)}" r="6" fill="${hrs <= 10 ? C.emerald : C.crimson}" stroke="#fff" stroke-width="1.6"/>`;
      svg.innerHTML = s;

      const over = hrs - 10;
      return {
        readout: `${fmt(hrs, 2)} hours`, value: hrs,
        tag: over <= 0 ? `beats 10h deadline by ${fmt(-over, 2)}h` : `misses 10h deadline by ${fmt(over, 2)}h`,
        tagCls: over <= 0 ? "ok" : "warn",
        insight: `Renting ${gpus} GPU${gpus === 1 ? "" : "s"} at ${effPct}% efficiency bills ${fmt(gpuHrs, 1)} GPU-hours (${fmtUsd(bill)}), +${fmt((1 / eff - 1) * 100, 0)}% above ideal linear scaling.`,
        kv: [["Elapsed wall-clock", `${fmt(hrs, 2)} h`], ["Billed GPU-hours", `${fmt(gpuHrs, 1)} h`], ["Invoice ($2.50/hr)", fmtUsd(bill)], ["Inefficiency tax", `+${fmt((1 / eff - 1) * 100, 1)}%`]],
      };
    },

    repeat(svg, [uniqueB, totalB]) {
      const passes = totalB / uniqueB;
      const effTok = (u, d, rd) => (d <= u ? d : u + u * rd * (1 - Math.exp(-(d / u - 1) / rd)));
      const dEff15 = effTok(uniqueB, totalB, 15), dEff4 = effTok(uniqueB, totalB, 4);
      const marg15 = passes <= 1 ? 100 : Math.exp(-(passes - 1) / 15) * 100;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, ml = 42, mr = 16;
      let s = "";

      // Panel A (top): Marginal fresh-token value per pass dD_eff/dE = e^{-(E-1)/R_D*}
      const tTop = 24, tBot = 122;
      const X1 = (e) => ml + ((e - 1) / 19) * (W - ml - mr);
      const Y1 = (pct) => tBot - (pct / 105) * (tBot - tTop);
      s += `<text x="${ml}" y="14" class="k" style="font-size:10.5px">1. Marginal fresh value of pass E: dD_eff/dE = exp(−(E−1) / R_D*)</text>`;
      [0, 50, 100].forEach((yv) => {
        s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y1(yv).toFixed(1)}" y2="${Y1(yv).toFixed(1)}"/>`;
        s += `<text x="${ml - 6}" y="${(Y1(yv) + 3.5).toFixed(1)}" text-anchor="end">${yv}%</text>`;
      });
      [1, 4, 8, 12, 16, 20].forEach((ev) => s += `<text x="${X1(ev).toFixed(1)}" y="${tBot + 13}" text-anchor="middle">ep ${ev}</text>`);
      const m15 = [], m4 = [];
      for (let e = 1; e <= 20; e += 0.4) { m15.push([e, Math.exp(-(e - 1) / 15) * 100]); m4.push([e, Math.exp(-(e - 1) / 4) * 100]); }
      s += `<path d="${pth(m15, X1, Y1)}" fill="none" stroke="${C.navy}" stroke-width="2.3"/>`;
      s += `<path d="${pth(m4, X1, Y1)}" fill="none" stroke="${C.ochre}" stroke-width="1.8" stroke-dasharray="4 3"/>`;
      const epClamped = Math.max(1, Math.min(20, passes));
      s += `<circle cx="${X1(epClamped).toFixed(1)}" cy="${Y1(marg15).toFixed(1)}" r="4.8" fill="${C.navy}" stroke="#fff" stroke-width="1.4"/>`;
      s += `<text x="${(W - mr - 4).toFixed(1)}" y="${tTop + 12}" text-anchor="end" style="fill:${C.navy};stroke:none;font:700 9.5px JetBrains Mono,monospace">Pass ${fmtFix(passes, 1)} adds ${fmtFix(marg15, 0)}% fresh value</text>`;

      // Panel B (bottom): Cumulative effective unique tokens vs total processed
      const bTop = 166, bBot = H - 24;
      const X2 = (d) => ml + (d / 60) * (W - ml - mr);
      const Y2 = (d) => bBot - (d / 60) * (bBot - bTop);
      s += `<text x="${ml}" y="156" class="k" style="font-size:10.5px">2. Cumulative effective tokens vs. total processed tokens (B)</text>`;
      [0, 20, 40, 60].forEach((yv) => {
        s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y2(yv).toFixed(1)}" y2="${Y2(yv).toFixed(1)}"/>`;
        s += `<text x="${ml - 6}" y="${(Y2(yv) + 3.5).toFixed(1)}" text-anchor="end">${yv}B</text>`;
      });
      [0, 15, 30, 45, 60].forEach((xv) => s += `<text x="${X2(xv).toFixed(1)}" y="${bBot + 15}" text-anchor="middle">${xv}B</text>`);
      const x4 = Math.min(60, uniqueB * 4);
      if (x4 > 0 && x4 < 60) {
        s += `<rect x="${X2(x4).toFixed(1)}" y="${bTop}" width="${(X2(60) - X2(x4)).toFixed(1)}" height="${bBot - bTop}" fill="${C.crimson}" opacity=".08"/>`;
        s += `<line x1="${X2(x4).toFixed(1)}" x2="${X2(x4).toFixed(1)}" y1="${bTop}" y2="${bBot}" stroke="${C.crimson}" stroke-dasharray="4 3"/>`;
      }
      s += `<line x1="${X2(0)}" y1="${Y2(0)}" x2="${X2(60)}" y2="${Y2(60)}" stroke="${C.emerald}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      const p15 = [], p4 = [];
      for (let d = 0; d <= 60; d += 1.5) { p15.push([d, Math.min(60, effTok(uniqueB, d, 15))]); p4.push([d, Math.min(60, effTok(uniqueB, d, 4))]); }
      s += `<path d="${pth(p15, X2, Y2)}" fill="none" stroke="${C.navy}" stroke-width="2.6"/>`;
      s += `<path d="${pth(p4, X2, Y2)}" fill="none" stroke="${C.ochre}" stroke-width="2.1"/>`;
      s += `<circle cx="${X2(totalB).toFixed(1)}" cy="${Y2(Math.min(60, dEff15)).toFixed(1)}" r="5.5" fill="${C.navy}" stroke="#fff" stroke-width="1.5"/>`;
      s += `<circle cx="${X2(totalB).toFixed(1)}" cy="${Y2(Math.min(60, dEff4)).toFixed(1)}" r="4.8" fill="${C.ochre}" stroke="#fff" stroke-width="1.4"/>`;
      svg.innerHTML = s;

      const repShare = Math.max(0, (1 - uniqueB / totalB) * 100);
      return {
        readout: `${fmt(passes, 2)} ${passes === 1 ? "pass" : "passes"}`, value: passes,
        tag: passes <= 4 ? "inside ~4-epoch near-lossless zone" : "past 4-epoch diminishing-returns knee",
        tagCls: passes <= 4 ? "ok" : "warn",
        insight: `Pass ${fmtFix(passes, 1)} delivers ${fmtFix(marg15, 0)}% of a fresh pass's value (R_D*=15). Across ${fmt(totalB, 0)}B tokens, effective volume reaches ~${fmt(dEff15, 1)}B.`,
        kv: [["Unique corpus (U)", `${fmt(uniqueB, 1)}B`], ["Last-pass fresh value", `${fmtFix(marg15, 0)}%`], ["Effective (R_D*=15)", `${fmt(dEff15, 1)}B`], ["Conservative (R_D*=4)", `${fmt(dEff4, 1)}B`]],
      };
    },

    anatomy(svg, [d, L, sparse]) {
      const vocab = d <= 1024 ? 50304 : 128256, tied = d <= 1024;
      const emb = (tied ? 1 : 2) * vocab * d, attn = L * 2.5 * d * d, mlpAct = L * 8.0 * d * d, mlpTot = mlpAct * sparse;
      const active = emb + attn + mlpAct, total = emb + attn + mlpTot, embPct = (emb / active) * 100;
      const W = svg.clientWidth || 460, px = 12, bw = W - px * 2;
      let s = "";

      // Panel A (top): Inside 1 Transformer Layer (GQA Attention + MoE Expert Router)
      s += `<text x="${px}" y="15" class="k" style="font-size:10.5px">1. Inside 1 Transformer block: GQA Attention (2.5 d²) + ${sparse === 1 ? "Dense SwiGLU (8 d²)" : `MoE Router (1 of ${sparse} expert pools active)`}</text>`;
      const bY = 24, bH = 68;
      s += `<rect x="${px}" y="${bY}" width="${(bw * 0.27).toFixed(1)}" height="${bH}" rx="6" fill="#EBF0F7" stroke="${C.navy}" stroke-width="1.3"/>`;
      s += `<text x="${(px + bw * 0.135).toFixed(1)}" y="${bY + 26}" text-anchor="middle" style="fill:${C.navy};stroke:none;font:700 10px JetBrains Mono,monospace">GQA-4 Attn</text>`;
      s += `<text x="${(px + bw * 0.135).toFixed(1)}" y="${bY + 42}" text-anchor="middle" style="fill:${C.muted};stroke:none;font:600 9.5px JetBrains Mono,monospace">2.5 d²</text>`;
      s += `<text x="${(px + bw * 0.135).toFixed(1)}" y="${bY + 57}" text-anchor="middle" style="fill:${C.muted};stroke:none;font:500 9px Manrope,sans-serif">23.8% of layer</text>`;
      // Arrow to MLP / MoE experts
      const xM = px + bw * 0.31, wMBox = bw * 0.69;
      s += `<line x1="${(px + bw * 0.27).toFixed(1)}" x2="${xM.toFixed(1)}" y1="${bY + bH / 2}" y2="${bY + bH / 2}" stroke="${C.ink}" stroke-width="1.5"/>`;
      s += `<rect x="${xM.toFixed(1)}" y="${bY}" width="${wMBox.toFixed(1)}" height="${bH}" rx="6" fill="#F5F6F0" stroke="${C.emerald}" stroke-width="1.3"/>`;
      const nCells = Math.min(18, sparse);
      const cellGap = 3, cellW = (wMBox - 16 - cellGap * (nCells - 1)) / nCells;
      for (let i = 0; i < nCells; i++) {
        const isAct = i === 0;
        const ex = xM + 8 + i * (cellW + cellGap);
        s += `<rect x="${ex.toFixed(1)}" y="${bY + 24}" width="${Math.max(4, cellW).toFixed(1)}" height="28" rx="3" fill="${isAct ? C.emerald : C.track}" stroke="${isAct ? C.emerald : C.grid}"/>`;
      }
      s += `<text x="${(xM + 8).toFixed(1)}" y="${bY + 16}" style="fill:${C.emerald};stroke:none;font:700 9.5px JetBrains Mono,monospace">${sparse === 1 ? "SwiGLU MLP (3 × d × 8/3 d = 8.0 d² — 100% active)" : `MoE Experts (${sparse}× stored in HBM · green = active per token)`}</text>`;
      s += `<text x="${(xM + 8).toFixed(1)}" y="${bY + 62}" style="fill:${C.muted};stroke:none;font:500 9px Manrope,sans-serif">${sparse === 1 ? "Every token multiplies through all 8.0 d² MLP weights." : "Compute scales with active green slot; HBM rent pays for all slots."}</text>`;

      // Panel B (bottom): Active vs Total parameter breakdown
      s += `<line x1="${px}" x2="${W - px}" y1="106" y2="106" stroke="${C.grid}"/>`;
      s += `<text x="${px}" y="122" class="k" style="font-size:10.5px">2. Active weights (${(active / 1e9).toFixed(2)}B) vs. Total stored (${(total / 1e9).toFixed(2)}B)</text>`;
      const y1 = 132, bh = 30, wE = (emb / active) * bw, wA = (attn / active) * bw, wM = (mlpAct / active) * bw;
      s += `<rect x="${px}" y="${y1}" width="${Math.max(4, wE).toFixed(1)}" height="${bh}" rx="5" fill="${C.violet}"/>`;
      s += `<rect x="${(px + wE + 2).toFixed(1)}" y="${y1}" width="${Math.max(4, wA - 2).toFixed(1)}" height="${bh}" rx="5" fill="${C.navy}"/>`;
      s += `<rect x="${(px + wE + wA + 2).toFixed(1)}" y="${y1}" width="${Math.max(4, wM - 2).toFixed(1)}" height="${bh}" rx="5" fill="${C.emerald}"/>`;
      if (wM > 70) s += `<text x="${(px + wE + wA + wM / 2).toFixed(1)}" y="${y1 + 19}" text-anchor="middle" style="fill:#fff;stroke:none;font:700 10.5px JetBrains Mono,monospace">Active MLP ${(mlpAct / 1e9).toFixed(2)}B</text>`;

      const y2 = 192, actShare = active / total;
      s += `<text x="${px}" y="${y2 - 7}" style="fill:${C.muted};stroke:none;font:600 10px JetBrains Mono,monospace">TOTAL STORED IN HBM: ${(total / 1e9).toFixed(2)}B (${fmtFix(actShare * 100, 1)}% ACTIVE)</text>`;
      s += `<rect x="${px}" y="${y2}" width="${bw.toFixed(1)}" height="28" rx="5" fill="${C.track}" stroke="${C.grid}"/>`;
      s += `<rect x="${px}" y="${y2}" width="${Math.max(8, actShare * bw).toFixed(1)}" height="28" rx="5" fill="${C.emerald}"/>`;
      s += `<text x="${(px + 8).toFixed(1)}" y="${y2 + 18}" style="fill:${actShare > 0.22 ? "#fff" : C.ink};stroke:none;font:700 10px JetBrains Mono,monospace">${fmtFix(actShare * 100, 1)}% ACTIVE</text>`;
      if ((1 - actShare) * bw > 110) s += `<text x="${(W - px - 8).toFixed(1)}" y="${y2 + 18}" text-anchor="end" style="fill:${C.muted};stroke:none;font:600 10px JetBrains Mono,monospace">${((total - active) / 1e9).toFixed(1)}B INACTIVE</text>`;

      const y3 = 248, gap2 = 6, cw2 = (bw - gap2 * 3) / 4;
      [["Embeddings", (emb / 1e9).toFixed(2) + "B", tied ? "tied" : "untied", C.violet], ["Attention", (attn / 1e9).toFixed(2) + "B", "2.5 d²/L", C.navy], ["Active MLP", (mlpAct / 1e9).toFixed(2) + "B", "8.0 d²/L", C.emerald], ["Total HBM", ((total * 2) / 1e9).toFixed(0) + " GB", "BF16 disk", C.ochre]].forEach(([lbl, val, sub, col], i) => {
        const cx = px + i * (cw2 + gap2);
        s += `<rect x="${cx.toFixed(1)}" y="${y3}" width="${cw2.toFixed(1)}" height="62" rx="6" fill="#F5F6F0" stroke="${C.grid}"/>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="${y3 + 16}" style="fill:${C.muted};stroke:none;font:600 9px JetBrains Mono,monospace">${lbl}</text>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="${y3 + 36}" style="fill:${col};stroke:none;font:700 12.5px JetBrains Mono,monospace">${val}</text>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="${y3 + 52}" style="fill:${C.muted};stroke:none;font:500 9px Manrope,sans-serif">${sub}</text>`;
      });
      svg.innerHTML = s;

      return {
        readout: `${(active / 1e9).toFixed(2)}B active`, value: active / 1e9,
        tag: sparse === 1 ? "dense Transformer (100% active)" : `${(total / 1e9).toFixed(1)}B total (${fmtFix(actShare * 100, 1)}% active MoE)`,
        tagCls: "ok",
        insight: `Embeddings take ${fmtFix(embPct, 1)}% of active weights; SwiGLU MLPs take ${fmtFix((mlpAct / active) * 100, 1)}% (3 × d × 8/3 d = 8 d² per layer).`,
        kv: [["Active params", `${(active / 1e9).toFixed(2)}B`], ["Total stored", `${(total / 1e9).toFixed(2)}B`], ["Embedding share", `${fmtFix(embPct, 1)}%`], ["BF16 weight disk", `${((total * 2) / 1e9).toFixed(1)} GB`]],
      };
    },

    precision(svg, [nB, dT, pBits]) {
      const gamma = 2.0;
      const nEffOf = (N, P) => N * (1 - Math.exp(-P / gamma));
      const nEff = nEffOf(nB, pBits);
      const bitFlops = 6 * nB * 1e9 * dT * 1e12 * (pBits / 16);
      const wGb = nB * (pBits / 8);
      const dOverN = (dT * 1000) / nB;
      const highRisk = pBits <= 6 && dOverN > 300;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, px = 12, bw = W - px * 2;
      let s = "";

      // Panel A (top): Bit-layout comparison (BF16 vs FP8 E4M3 vs FP4 E2M1)
      s += `<text x="${px}" y="15" class="k" style="font-size:10.5px">1. Floating-point bit anatomy: Sign (purple) · Exponent range (navy) · Mantissa precision (green)</text>`;
      [
        ["BF16 (16b)", 1, 8, 7, 26, pBits >= 12],
        ["FP8 E4M3 (8b)", 1, 4, 3, 56, pBits >= 7 && pBits < 12],
        ["FP4 E2M1 (4b)", 1, 2, 1, 86, pBits < 7],
      ].forEach(([lbl, sB, eB, mB, yy, activeRow]) => {
        const x0 = px + 92, uW = Math.min(18, (bw - 96) / 16);
        s += `<text x="${px}" y="${yy + 13}" style="fill:${activeRow ? C.ink : C.muted};stroke:none;font:${activeRow ? 700 : 500} 10px JetBrains Mono,monospace">${lbl}</text>`;
        let curX = x0;
        for (let i = 0; i < sB + eB + mB; i++) {
          const col = i < sB ? C.violet : i < sB + eB ? C.navy : C.emerald;
          s += `<rect x="${curX.toFixed(1)}" y="${yy}" width="${(uW - 2).toFixed(1)}" height="18" rx="3" fill="${col}" opacity="${activeRow ? 1 : 0.45}"/>`;
          curX += uW;
        }
        s += `<text x="${(curX + 6).toFixed(1)}" y="${yy + 13}" style="fill:${C.muted};stroke:none;font:500 9.5px JetBrains Mono,monospace">${eB}e/${mB}m</text>`;
      });

      // Panel B (bottom): Effective parameters N_eff(N, P) = N(1 - e^{-P/γ})
      const ml = 44, mr = 16, mt = 132, mb = 26;
      const yMax = Math.max(40, nEff * 1.4, nB * (pBits / 4) * 1.05);
      const X = (v) => ml + ((v - 4) / 12) * (W - ml - mr);
      const Y = (v) => H - mb - (v / yMax) * (H - mt - mb);
      s += `<line x1="${px}" x2="${W - px}" y1="112" y2="112" stroke="${C.grid}"/>`;
      s += `<text x="${ml}" y="126" class="k" style="font-size:10.5px">2. Effective capacity N_eff = N·(1 − e^(−P/γ)) vs. bit-matched scaling (dashed)</text>`;
      [0, Math.round(yMax * 0.33), Math.round(yMax * 0.67), Math.round(yMax)].forEach((yv) => {
        s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y(yv).toFixed(1)}" y2="${Y(yv).toFixed(1)}"/>`;
        s += `<text x="${ml - 6}" y="${(Y(yv) + 3.5).toFixed(1)}" text-anchor="end">${yv}B</text>`;
      });
      [4, 6, 8, 12, 16].forEach((xv) => s += `<text x="${X(xv).toFixed(1)}" y="${H - mb + 16}" text-anchor="middle">${xv}-bit</text>`);
      s += `<rect x="${X(4).toFixed(1)}" y="${mt}" width="${(X(6) - X(4)).toFixed(1)}" height="${H - mb - mt}" fill="${C.crimson}" opacity=".08"/>`;
      const pFixed = [], pMatched = [];
      for (let p = 4; p <= 16; p += 0.5) {
        pFixed.push([p, nEffOf(nB, p)]);
        const nMatch = nB * (pBits / p);
        pMatched.push([p, Math.min(yMax * 0.98, nEffOf(nMatch, p))]);
      }
      s += `<path d="${pth(pFixed, X, Y)}" fill="none" stroke="${C.navy}" stroke-width="2.4"/>`;
      s += `<path d="${pth(pMatched, X, Y)}" fill="none" stroke="${C.emerald}" stroke-width="2.6" stroke-dasharray="5 3"/>`;
      s += `<circle cx="${X(pBits).toFixed(1)}" cy="${Y(nEff).toFixed(1)}" r="6" fill="${highRisk ? C.crimson : C.ochre}" stroke="#fff" stroke-width="1.6"/>`;
      svg.innerHTML = s;

      return {
        readout: `${fmtFix(nEff, 2)}B eff.`, value: nEff,
        tag: highRisk ? `high quantization risk (${fmt(dOverN, 0)}× overtrained @ ${pBits}-bit)` : `${fmtFix((nEff / nB) * 100, 1)}% of nominal ${nB}B capacity`,
        tagCls: highRisk ? "warn" : "ok",
        insight: `At ${pBits}-bit precision, ${nB}B weights on ${fmtFix(dT, 1)}T tokens deliver ${fmtFix(nEff, 2)}B effective parameters (${fmtFix(wGb, 1)} GB weights, ${(bitFlops / 1e22).toFixed(2)}×10²² BF16-eq FLOPs).`,
        kv: [["Effective params", `${fmtFix(nEff, 2)}B`], ["BF16-eq FLOPs", `${(bitFlops / 1e22).toFixed(2)}×10²²`], ["Weight footprint", `${fmtFix(wGb, 1)} GB`], ["Tokens / param", `${fmt(dOverN, 0)}×`]],
      };
    },

    /* ---------- GUIDE 2: OPTIMIZERS (5 CONCEPTUAL + ANALYTICAL DUAL LABS) ---------- */
    buffers(svg, [muonPct]) {
      const stateGb = 16 - (4 * muonPct) / 100, vGb = stateGb - 12, saved = 16 - stateGb;
      const W = svg.clientWidth || 460, px = 12, bw = W - px * 2, narrow = W < 380;
      let s = "";

      const nlY = 74, wMin = 0.989, wMax = 1.011;
      const NX = (v) => px + ((v - wMin) / (wMax - wMin)) * bw;
      s += `<text x="${px}" y="18" class="k" style="font-size:11px">1. Why BF16 needs FP32 master weights: 7-bit mantissa grid near w = 1.0</text>`;
      const dzL = NX(1 - 1 / 256), dzR = NX(1 + 1 / 256);
      s += `<rect x="${dzL.toFixed(1)}" y="${nlY - 26}" width="${(dzR - dzL).toFixed(1)}" height="52" rx="4" fill="${C.crimson}" opacity="0.11"/>`;
      s += `<line x1="${dzL.toFixed(1)}" x2="${dzL.toFixed(1)}" y1="${nlY - 26}" y2="${nlY + 26}" stroke="${C.crimson}" stroke-dasharray="3 2" stroke-width="1.2"/>`;
      s += `<line x1="${dzR.toFixed(1)}" x2="${dzR.toFixed(1)}" y1="${nlY - 26}" y2="${nlY + 26}" stroke="${C.crimson}" stroke-dasharray="3 2" stroke-width="1.2"/>`;
      s += `<text x="${NX(1).toFixed(1)}" y="${nlY - 32}" text-anchor="middle" style="fill:${C.crimson};stroke:none;font:600 ${narrow ? 9 : 10}px JetBrains Mono,monospace">BF16 rounding dead zone (±2⁻⁸ = ±0.00391)</text>`;
      s += `<line x1="${px}" x2="${W - px}" y1="${nlY}" y2="${nlY}" stroke="${C.ink}" stroke-width="1.5"/>`;
      [1 - 1 / 128, 1.0, 1 + 1 / 128].forEach((val) => {
        const tx = NX(val);
        s += `<line x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${nlY - 14}" y2="${nlY + 14}" stroke="${C.navy}" stroke-width="2.6"/>`;
        s += `<text x="${tx.toFixed(1)}" y="${nlY + 29}" text-anchor="middle" style="fill:${C.navy};stroke:none;font:700 10px JetBrains Mono,monospace">${val.toFixed(4)}</text>`;
      });
      const stepX = NX(1 + 0.00055);
      s += `<circle cx="${stepX.toFixed(1)}" cy="${nlY}" r="4.5" fill="${C.emerald}" stroke="#fff" stroke-width="1.4"/>`;
      s += `<text x="${px}" y="128" style="fill:${C.muted};stroke:none;font:500 ${narrow ? 9 : 10.5}px Manrope,sans-serif">Step η·0.2 ≈ 6×10⁻⁵ sits 65× inside BF16's dead zone → needs FP32 master (ulp 1.2×10⁻⁷).</text>`;

      const y1 = 176, bh = 32, cap = 16.5;
      s += `<line x1="${px}" x2="${W - px}" y1="146" y2="146" stroke="${C.grid}"/>`;
      s += `<text x="${px}" y="166" class="k" style="font-size:11px">2. 1B-parameter static state (${fmtFix(stateGb, 1)} GB) vs. 12 GB GPU wall</text>`;
      s += `<rect x="${px}" y="${y1}" width="${bw.toFixed(1)}" height="${bh}" rx="6" fill="${C.track}"/>`;
      let x = px;
      [[4, C.navy, "W 4G"], [4, C.violet, "G 4G"], [4, C.emerald, "m 4G"], [vGb, C.ochre, `v ${fmtFix(vGb, 1)}G`]].forEach(([val, col, lbl]) => {
        if (val <= 0.01) return;
        const w = (val / cap) * bw;
        s += `<rect x="${x.toFixed(1)}" y="${y1}" width="${Math.max(3, w - 2).toFixed(1)}" height="${bh}" rx="4" fill="${col}"/>`;
        if (w > 44) s += `<text x="${(x + w / 2).toFixed(1)}" y="${y1 + 20}" text-anchor="middle" style="fill:#fff;stroke:none;font:700 10px JetBrains Mono,monospace">${lbl}</text>`;
        x += w;
      });
      const wallX = px + (12 / cap) * bw;
      s += `<line x1="${wallX.toFixed(1)}" x2="${wallX.toFixed(1)}" y1="${y1 - 5}" y2="${y1 + bh + 16}" stroke="${C.crimson}" stroke-width="2" stroke-dasharray="4 3"/>`;
      s += `<text x="${(wallX - 5).toFixed(1)}" y="${y1 + bh + 14}" text-anchor="end" class="k" style="fill:${C.crimson};font-size:9.5px">12 GB LIMIT</text>`;

      [["Weights (BF16 + FP32 master)", 4, C.navy], ["Gradients", 4, C.violet], ["First moment (m)", 4, C.emerald], ["Second moment (v, AdamW share)", vGb, C.ochre]].forEach(([lbl, val, col], i) => {
        const yy = 242 + i * 26;
        s += `<text x="${px}" y="${yy}" style="fill:${C.ink};stroke:none;font:500 10.5px Manrope,sans-serif">${lbl}</text>`;
        s += `<text x="${W - px}" y="${yy}" text-anchor="end" style="fill:${col};stroke:none;font:600 10.5px JetBrains Mono,monospace">${fmtFix(val, 2)} GB</text>`;
        s += `<rect x="${px}" y="${yy + 4}" width="${bw.toFixed(1)}" height="8" rx="3" fill="${C.track}"/>`;
        s += `<rect x="${px}" y="${yy + 4}" width="${((val / 4) * bw).toFixed(1)}" height="8" rx="3" fill="${col}"/>`;
      });
      svg.innerHTML = s;

      return {
        readout: `${fmt(stateGb, 2)} GB`, value: stateGb,
        tag: stateGb > 12 ? `exceeds 12 GB by ${fmtFix(stateGb - 12, 1)} GB (before activations)` : "fills all 12 GB (0 GB left for activations)",
        tagCls: "warn",
        insight: `BF16's 7-bit mantissa forces FP32 master state; routing ${muonPct}% of weights to Muon drops ${fmt(saved, 2)} GB of second moments (v), leaving ${fmtFix(stateGb, 2)} B/param.`,
        kv: [["Static total", `${fmtFix(stateGb, 2)} GB`], ["Saved vs. AdamW", `${fmtFix(saved, 2)} GB`], ["BF16 half-ULP", "3.91×10⁻³"], ["Bytes / param", `${fmtFix(stateGb, 2)} B`]],
      };
    },

    batch(svg, [bExp, mWidth]) {
      const batchTok = 2 ** bExp, steps = 2 ** (24 - bExp), updSec = steps * 0.02, nsPct = ((4 * mWidth) / batchTok) * 100;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, ml = 46, mr = 16;
      const nsPoly = (x) => 3.4445 * x - 4.775 * x ** 3 + 2.0315 * x ** 5;
      const nsK = (x, k) => {
        let v = x;
        for (let i = 0; i < k; i++) v = nsPoly(v);
        return v;
      };
      let s = "";

      const tTop = 24, tBot = 158;
      const X1 = (v) => ml + v * (W - ml - mr);
      const Y1 = (v) => tBot - (v / 1.25) * (tBot - tTop);
      s += `<text x="${ml}" y="14" class="k" style="font-size:10.5px">1. Quintic Newton-Schulz snaps singular values σ ∈ (0, 1] → ~1.0 in 5 steps</text>`;
      [0, 0.5, 1.0].forEach((yv) => {
        s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y1(yv).toFixed(1)}" y2="${Y1(yv).toFixed(1)}"/>`;
        s += `<text x="${ml - 6}" y="${(Y1(yv) + 3.5).toFixed(1)}" text-anchor="end">${yv.toFixed(1)}</text>`;
      });
      [0, 0.25, 0.5, 0.75, 1.0].forEach((xv) => {
        s += `<text x="${X1(xv).toFixed(1)}" y="${tBot + 14}" text-anchor="middle">${xv === 0 ? "0" : xv === 1 ? "σ=1" : xv}</text>`;
      });
      s += `<line x1="${X1(0).toFixed(1)}" y1="${Y1(0).toFixed(1)}" x2="${X1(1).toFixed(1)}" y2="${Y1(1).toFixed(1)}" stroke="${C.ghost}" stroke-dasharray="3 3" stroke-width="1.3"/>`;
      s += `<line x1="${ml}" x2="${W - mr}" y1="${Y1(1).toFixed(1)}" y2="${Y1(1).toFixed(1)}" stroke="${C.ochre}" stroke-dasharray="4 3" stroke-width="1.2"/>`;
      [1, 2, 5].forEach((k) => {
        const pts = [];
        for (let i = 0; i <= 60; i++) {
          const xv = i / 60;
          pts.push([xv, Math.max(0, Math.min(1.22, nsK(xv, k)))]);
        }
        s += `<path d="${pth(pts, X1, Y1)}" fill="none" stroke="${k === 5 ? C.emerald : C.violet}" stroke-width="${k === 5 ? 2.6 : 1.3}" opacity="${k === 5 ? 1 : k === 2 ? 0.55 : 0.32}"/>`;
      });
      [0.05, 0.14, 0.28, 0.48, 0.72, 0.94].forEach((sv) => {
        const y0 = Y1(sv), y5 = Y1(nsK(sv, 5)), x0 = X1(sv);
        s += `<line x1="${x0.toFixed(1)}" x2="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" y2="${y5.toFixed(1)}" stroke="${C.emerald}" stroke-width="1.1" stroke-dasharray="2 2" opacity="0.7"/>`;
        s += `<circle cx="${x0.toFixed(1)}" cy="${y0.toFixed(1)}" r="2.6" fill="${C.ghost}"/>`;
        s += `<circle cx="${x0.toFixed(1)}" cy="${y5.toFixed(1)}" r="3.8" fill="${C.emerald}" stroke="#fff" stroke-width="1.1"/>`;
      });
      s += `<text x="${(W - mr - 4).toFixed(1)}" y="14" text-anchor="end" style="fill:${C.emerald};stroke:none;font:700 9.5px JetBrains Mono,monospace">p₅(0.05)=${fmtFix(nsK(0.05, 5), 2)}</text>`;

      const bTop = 204, bBot = H - 24;
      const X2 = (v) => ml + ((v - 12) / 10) * (W - ml - mr);
      const Y2 = (v) => bBot - ((v + 1) / 3.3) * (bBot - bTop);
      s += `<text x="${ml}" y="194" class="k" style="font-size:10.5px">2. Batch amortization: 5 NS steps cost 4m / B_tok of fwd+bwd FLOPs</text>`;
      [-1, 0, 1, 2].forEach((yv) => {
        s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y2(yv).toFixed(1)}" y2="${Y2(yv).toFixed(1)}"/>`;
        s += `<text x="${ml - 6}" y="${(Y2(yv) + 3.5).toFixed(1)}" text-anchor="end">${yv === -1 ? "0.1%" : yv === 0 ? "1%" : yv === 1 ? "10%" : "100%"}</text>`;
      });
      [12, 14, 16, 18, 20, 22].forEach((xv) => {
        const lbl = xv === 20 ? "1M" : xv === 22 ? "4M" : xv === 14 ? "16K" : xv === 16 ? "65K" : xv === 18 ? "262K" : "4K";
        s += `<text x="${X2(xv).toFixed(1)}" y="${bBot + 16}" text-anchor="middle">${lbl}</text>`;
      });
      s += `<line x1="${ml}" x2="${W - mr}" y1="${Y2(0).toFixed(1)}" y2="${Y2(0).toFixed(1)}" stroke="${C.ochre}" stroke-dasharray="4 3"/>`;
      const pts2 = [];
      for (let e = 12; e <= 22; e += 0.25) pts2.push([e, Math.max(-0.98, Math.min(2.25, Math.log10(((4 * mWidth) / 2 ** e) * 100)))]);
      s += `<path d="${pth(pts2, X2, Y2)}" fill="none" stroke="${C.navy}" stroke-width="2.6"/>`;
      const cx = X2(bExp), cy = Y2(Math.max(-0.98, Math.min(2.25, Math.log10(nsPct))));
      s += `<line x1="${cx.toFixed(1)}" x2="${cx.toFixed(1)}" y1="${bTop}" y2="${bBot}" stroke="${C.emerald}" stroke-dasharray="2 3"/>`;
      s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5.5" fill="${C.emerald}" stroke="#fff" stroke-width="1.6"/>`;
      svg.innerHTML = s;

      return {
        readout: `${fmt(steps, steps < 10 ? 2 : 0)} updates`, value: steps,
        tag: nsPct <= 1 ? `NS5 costs ${fmtFix(nsPct, 2)}% extra FLOPs (nearly free)` : `NS5 costs ${fmt(nsPct, 1)}% extra FLOPs`,
        tagCls: nsPct <= 2 ? "ok" : "warn",
        insight: `Five quintic steps map σ=0.05 → ${fmtFix(nsK(0.05, 5), 2)} without an SVD; at ${fmt(batchTok, 0)} tokens/step and m=${fmt(mWidth, 0)}, those matmuls add ${fmtFix(nsPct, 2)}% FLOPs.`,
        kv: [["Batch size", `${fmt(batchTok, 0)} tok`], ["Updates / 2²⁴ tok", fmt(steps, steps < 10 ? 2 : 0)], ["p₅(σ=0.05)", fmtFix(nsK(0.05, 5), 3)], ["NS5 FLOP ratio", `${fmtFix(nsPct, 2)}%`]],
      };
    },

    race(svg, [steps, ms]) {
      const sec = (steps * ms) / 1000, breakEven = 100000 / ms;
      const W = svg.clientWidth || 460, ml = 46, mr = 16;
      const tTop = 22, tBot = 200;
      const X = (v) => ml + ((v - 80) / 100) * (W - ml - mr);
      const Y = (v) => tBot - ((v - 500) / 600) * (tBot - tTop);
      let s = "";
      s += `<text x="${ml}" y="13" class="k" style="font-size:10.5px">1. Wall-clock crossover plane: steps × ms/step vs. 100 s baseline</text>`;
      [500, 700, 900, 1100].forEach((yv) => {
        s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y(yv).toFixed(1)}" y2="${Y(yv).toFixed(1)}"/>`;
        s += `<text x="${ml - 6}" y="${(Y(yv) + 3.5).toFixed(1)}" text-anchor="end">${yv}</text>`;
      });
      [80, 100, 120, 140, 160, 180].forEach((xv) => {
        s += `<text x="${X(xv).toFixed(1)}" y="${tBot + 15}" text-anchor="middle">${xv}ms</text>`;
      });
      [60, 80, 100, 120].forEach((tSec) => {
        const pts = [];
        for (let m = 80; m <= 180; m += 2) {
          const st = (tSec * 1000) / m;
          if (st >= 500 && st <= 1100) pts.push([m, st]);
        }
        if (pts.length > 1) {
          if (tSec === 100) {
            const winPoly = `M${X(80).toFixed(1)},${Y(500).toFixed(1)} ` + pts.map((p) => `L${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" ") + ` L${X(180).toFixed(1)},${Y(500).toFixed(1)} Z`;
            s += `<path d="${winPoly}" fill="${C.emerald}" opacity=".10"/>`;
            s += `<path d="${pth(pts, X, Y)}" fill="none" stroke="${C.navy}" stroke-width="2.5"/>`;
          } else {
            s += `<path d="${pth(pts, X, Y)}" fill="none" stroke="${C.ghost}" stroke-width="1" stroke-dasharray="3 3"/>`;
          }
        }
      });
      s += `<text x="${X(84).toFixed(1)}" y="${Y(555).toFixed(1)}" class="k" style="fill:${C.emerald};font-size:10px">WINS (&lt;100s)</text>`;
      s += `<text x="${X(176).toFixed(1)}" y="${Y(1050).toFixed(1)}" text-anchor="end" class="k" style="fill:${C.crimson};font-size:10px">TRAILS (&gt;100s)</text>`;
      [[100, 1000, "AdamW 100s", C.muted], [115, 550, "Moonlight ~63s", C.emerald], [105, 750, "DMuon-2 ~79s", C.teal]].forEach(([lm, ls, lbl, col]) => {
        s += `<circle cx="${X(lm).toFixed(1)}" cy="${Y(ls).toFixed(1)}" r="4" fill="${col}" stroke="#fff" stroke-width="1.2"/>`;
        s += `<text x="${(X(lm) + 7).toFixed(1)}" y="${(Y(ls) + 3.5).toFixed(1)}" style="fill:${col};stroke:none;font:600 9px JetBrains Mono,monospace">${lbl}</text>`;
      });
      s += `<circle cx="${X(ms).toFixed(1)}" cy="${Y(steps).toFixed(1)}" r="6.5" fill="${sec < 100 ? C.emerald : C.ochre}" stroke="#fff" stroke-width="1.8"/>`;

      const px = 12, bw = W - px * 2, yB = 250;
      s += `<line x1="${px}" x2="${W - px}" y1="228" y2="228" stroke="${C.grid}"/>`;
      s += `<text x="${px}" y="244" class="k" style="font-size:10.5px">2. Why Moonlight scales by 0.2·√max(m, n): entry RMS across layer shapes</text>`;
      [
        ["Raw Muon · Attn (4k×4k): 1/√4096 = 0.0156", 0.0156 / 0.22, C.crimson, yB + 14],
        ["Raw Muon · SwiGLU (4k×14k): 1/√14336 = 0.0084", 0.0084 / 0.22, C.crimson, yB + 42],
        ["RMS-matched Muon (both shapes): 0.2000 (matches AdamW)", 0.2 / 0.22, C.emerald, yB + 70],
      ].forEach(([lbl, frac, col, yy]) => {
        s += `<text x="${px}" y="${yy}" style="fill:${C.ink};stroke:none;font:500 10px Manrope,sans-serif">${lbl}</text>`;
        s += `<rect x="${px}" y="${yy + 4}" width="${bw.toFixed(1)}" height="9" rx="3" fill="${C.track}"/>`;
        s += `<rect x="${px}" y="${yy + 4}" width="${Math.max(8, frac * bw).toFixed(1)}" height="9" rx="3" fill="${col}"/>`;
      });
      svg.innerHTML = s;

      return {
        readout: `${fmt(sec, 1)} seconds`, value: sec,
        tag: sec < 100 ? `beats 100s baseline by ${fmt(100 - sec, 1)} s` : sec === 100 ? "exact tie with baseline" : `trails baseline by ${fmt(sec - 100, 1)} s`,
        tagCls: sec <= 100 ? "ok" : "warn",
        insight: `At ${ms} ms/step, the candidate needs fewer than ${Math.floor(breakEven)} steps to beat 100 s—and RMS matching (0.2·√max(m,n)) ensures both optimizers share one fair LR scale.`,
        kv: [["Candidate time", `${fmtFix(sec, 1)} s`], ["Baseline time", "100.0 s"], ["Break-even steps", `${fmtFix(breakEven, 1)}`], ["Matched update RMS", "0.200"]],
      };
    },

    schedules(svg, [coolPct, branchPct]) {
      const w = 5;
      const cosLr = (p) => (p < w ? p / w : 0.5 * (1 + Math.cos((Math.PI * (p - w)) / (100 - w))));
      const wsdStart = 100 - coolPct;
      const wsdLr = (p) => (p < w ? p / w : p <= wsdStart ? 1 : Math.max(0, 1 - Math.sqrt((p - wsdStart) / coolPct)));
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, ml = 42, mr = 16;
      const X = (v) => ml + (v / 100) * (W - ml - mr);
      let s = "";

      const rvTop = 24, rvBot = 148;
      s += `<text x="${ml}" y="14" class="k" style="font-size:10.5px">1. River-valley geometry: high-LR plateau bounces down canyon; cooldown drops to riverbed</text>`;
      s += `<rect x="${ml}" y="${rvTop}" width="${(W - ml - mr).toFixed(1)}" height="${rvBot - rvTop}" rx="6" fill="#F1F3EC" stroke="${C.grid}"/>`;
      s += `<rect x="${X(wsdStart).toFixed(1)}" y="${rvTop}" width="${(X(100) - X(wsdStart)).toFixed(1)}" height="${rvBot - rvTop}" fill="${C.ochre}" opacity="0.11"/>`;
      const bedY = (p) => rvTop + 34 + (p / 100) * 58;
      [-32, -18, 0, 18, 32].forEach((off) => {
        const cPts = [];
        for (let p = 0; p <= 100; p += 5) {
          const y = Math.max(rvTop + 4, Math.min(rvBot - 4, bedY(p) + off));
          cPts.push([p, y]);
        }
        s += `<path d="${cPts.map((pt, i) => (i ? "L" : "M") + X(pt[0]).toFixed(1) + "," + pt[1].toFixed(1)).join("")}" fill="none" stroke="${off === 0 ? C.navy : C.grid}" stroke-width="${off === 0 ? 1.4 : 1}" stroke-dasharray="${off === 0 ? "4 3" : ""}"/>`;
      });
      const platPts = [], coolPts = [];
      for (let p = 0; p <= 100; p += 1.2) {
        const amp = p < w ? (p / w) * 28 : p <= wsdStart ? 28 : 28 * Math.max(0, 1 - Math.sqrt((p - wsdStart) / coolPct)) ** 1.35;
        const y = Math.max(rvTop + 5, Math.min(rvBot - 5, bedY(p) + Math.sin(p * 0.95) * amp));
        if (p <= wsdStart) platPts.push([p, y]);
        if (p >= wsdStart - 1.2) coolPts.push([p, y]);
      }
      s += `<path d="${platPts.map((pt, i) => (i ? "L" : "M") + X(pt[0]).toFixed(1) + "," + pt[1].toFixed(1)).join("")}" fill="none" stroke="${C.emerald}" stroke-width="2.1"/>`;
      s += `<path d="${coolPts.map((pt, i) => (i ? "L" : "M") + X(pt[0]).toFixed(1) + "," + pt[1].toFixed(1)).join("")}" fill="none" stroke="${C.ochre}" stroke-width="2.6"/>`;
      s += `<text x="${(ml + 6).toFixed(1)}" y="${rvBot - 6}" style="fill:${C.emerald};stroke:none;font:600 9px JetBrains Mono,monospace">Wall bounce (plateau)</text>`;
      s += `<text x="${(W - mr - 6).toFixed(1)}" y="${rvTop + 13}" text-anchor="end" style="fill:${C.ochre};stroke:none;font:700 9px JetBrains Mono,monospace">Riverbed drop</text>`;

      const bTop = 190, bBot = H - 24;
      const Y2 = (v) => bBot - (v / 1.12) * (bBot - bTop);
      s += `<text x="${ml}" y="178" class="k" style="font-size:10.5px">2. Normalized learning rate η / η_max across training progress</text>`;
      [0, 0.5, 1.0].forEach((yv) => {
        s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y2(yv).toFixed(1)}" y2="${Y2(yv).toFixed(1)}"/>`;
        s += `<text x="${ml - 6}" y="${(Y2(yv) + 3.5).toFixed(1)}" text-anchor="end">${Math.round(yv * 100)}%</text>`;
      });
      [0, 25, 50, 75, 100].forEach((xv) => {
        s += `<text x="${X(xv).toFixed(1)}" y="${bBot + 16}" text-anchor="middle">${xv}%</text>`;
      });
      s += `<rect x="${X(wsdStart).toFixed(1)}" y="${bTop}" width="${(X(100) - X(wsdStart)).toFixed(1)}" height="${bBot - bTop}" fill="${C.ochre}" opacity=".12"/>`;
      const pCos = [], pWsd = [];
      for (let p = 0; p <= 100; p += 1) { pCos.push([p, cosLr(p)]); pWsd.push([p, wsdLr(p)]); }
      s += `<path d="${pth(pCos, X, Y2)}" fill="none" stroke="${C.navy}" stroke-width="2.1" stroke-dasharray="5 3"/>`;
      s += `<path d="${pth(pWsd, X, Y2)}" fill="none" stroke="${C.emerald}" stroke-width="2.7"/>`;
      const cosAtB = cosLr(branchPct) * 100, wsdAtB = wsdLr(branchPct) * 100, bx = X(branchPct);
      s += `<line x1="${bx.toFixed(1)}" x2="${bx.toFixed(1)}" y1="${rvTop}" y2="${bBot}" stroke="${C.ochre}" stroke-width="1.5" stroke-dasharray="3 2"/>`;
      s += `<circle cx="${bx.toFixed(1)}" cy="${Y2(cosAtB / 100).toFixed(1)}" r="4.5" fill="${C.navy}" stroke="#fff" stroke-width="1.4"/>`;
      s += `<circle cx="${bx.toFixed(1)}" cy="${Y2(wsdAtB / 100).toFixed(1)}" r="5" fill="${C.emerald}" stroke="#fff" stroke-width="1.4"/>`;
      svg.innerHTML = s;

      return {
        readout: `${fmtFix(wsdAtB, 0)}% LR`, value: wsdAtB,
        tag: branchPct <= wsdStart ? `WSD plateau ready to branch (Cosine already at ${fmtFix(cosAtB, 1)}%)` : `inside ${coolPct}% annealing cooldown`,
        tagCls: branchPct <= wsdStart ? "ok" : "warn",
        insight: `At ${branchPct}% of planned tokens, Cosine has decayed to ${fmtFix(cosAtB, 1)}% while WSD holds ${fmtFix(wsdAtB, 1)}%—quietly advancing down the riverbed until cooldown drops loss into the basin.`,
        kv: [["WSD LR at branch", `${fmtFix(wsdAtB, 1)}%`], ["Cosine LR at branch", `${fmtFix(cosAtB, 1)}%`], ["Plateau length", `${100 - w - coolPct}% of run`], ["Mean cooldown LR", "33.3% (1 − √τ)"]],
      };
    },

    stability(svg, [sMax, tau]) {
      const gamma = Math.min(1, tau / sMax);
      const sqrtG = Math.sqrt(gamma);
      const sPost = Math.min(sMax, tau);
      const e4m3 = 448;
      const headPre = e4m3 / sMax, headPost = e4m3 / sPost;
      const active = sMax > tau;

      const ratios = [1.0, 0.985, 0.975, 0.965, 0.955, 0.945, 0.935, 0.92];
      const sm = (scale) => {
        const zs = ratios.map((r) => r * scale);
        const m = Math.max(...zs);
        const ex = zs.map((z) => Math.exp(Math.max(-60, z - m)));
        const sum = ex.reduce((a, b) => a + b, 0);
        const ps = ex.map((v) => v / sum);
        const ent = -ps.reduce((acc, p) => acc + (p > 1e-12 ? p * Math.log2(p) : 0), 0);
        return { ps, ent, jac: ps[0] * (1 - ps[0]) };
      };
      const preSm = sm(sMax), postSm = sm(sPost);

      const W = svg.clientWidth || 460, px = 12, bw = W - px * 2, cap = 460, narrow = W < 380;
      let s = "";

      const pTop = 36, pBot = 148, pH = pBot - pTop;
      s += `<text x="${px}" y="16" class="k" style="font-size:10.5px">1. Softmax entropy collapse at S_max = ${sMax} vs. QK-Clip rescue (τ = ${tau})</text>`;
      s += `<text x="${px}" y="30" style="fill:${active ? C.crimson : C.emerald};stroke:none;font:600 ${narrow ? 9 : 9.5}px JetBrains Mono,monospace">Pre: H=${fmtFix(preSm.ent, 2)} bits, p₁=${fmtFix(preSm.ps[0] * 100, 1)}%</text>`;
      s += `<text x="${W - px}" y="30" text-anchor="end" style="fill:${C.emerald};stroke:none;font:600 ${narrow ? 9 : 9.5}px JetBrains Mono,monospace">Post: H=${fmtFix(postSm.ent, 2)} bits, p₁=${fmtFix(postSm.ps[0] * 100, 1)}%</text>`;
      s += `<line x1="${px}" x2="${W - px}" y1="${pBot}" y2="${pBot}" stroke="${C.grid}"/>`;
      const slotW = bw / 8;
      for (let i = 0; i < 8; i++) {
        const gx = px + i * slotW + 4, barW = Math.max(4, (slotW - 10) / 2);
        const hPre = Math.max(2, preSm.ps[i] * (pH - 8));
        const hPost = Math.max(2, postSm.ps[i] * (pH - 8));
        s += `<rect x="${gx.toFixed(1)}" y="${(pBot - hPre).toFixed(1)}" width="${barW.toFixed(1)}" height="${hPre.toFixed(1)}" rx="2" fill="${active ? C.crimson : C.navy}" opacity="0.85"/>`;
        s += `<rect x="${(gx + barW + 2).toFixed(1)}" y="${(pBot - hPost).toFixed(1)}" width="${barW.toFixed(1)}" height="${hPost.toFixed(1)}" rx="2" fill="${C.emerald}" opacity="0.9"/>`;
        s += `<text x="${(gx + barW + 1).toFixed(1)}" y="${pBot + 13}" text-anchor="middle" style="font-size:9.5px">t${i + 1}</text>`;
      }

      s += `<line x1="${px}" x2="${W - px}" y1="170" y2="170" stroke="${C.grid}"/>`;
      s += `<text x="${px}" y="186" class="k" style="font-size:10.5px">2. Bilinear QK-Clip (W_Q, W_K × √γ) vs. FP8 E4M3 ceiling (448)</text>`;
      const xTau = px + (tau / cap) * bw, x448 = px + (e4m3 / cap) * bw;
      [["Pre-clip S_max", sMax, active ? C.crimson : C.emerald, 204], ["Post-clip min(S_max, τ)", sPost, C.emerald, 246]].forEach(([lbl, val, col, y]) => {
        s += `<text x="${px}" y="${y - 4}" style="fill:${C.ink};stroke:none;font:500 10px Manrope,sans-serif">${lbl}</text>`;
        s += `<text x="${(x448 - 6).toFixed(1)}" y="${y - 4}" text-anchor="end" style="fill:${col};stroke:none;font:700 10px JetBrains Mono,monospace">${fmtFix(val, 1)}</text>`;
        s += `<rect x="${px}" y="${y}" width="${bw.toFixed(1)}" height="18" rx="4" fill="${C.track}"/>`;
        s += `<rect x="${px}" y="${y}" width="${Math.min(bw, (val / cap) * bw).toFixed(1)}" height="18" rx="4" fill="${col}"/>`;
      });
      s += `<line x1="${xTau.toFixed(1)}" x2="${xTau.toFixed(1)}" y1="204" y2="274" stroke="${C.ochre}" stroke-width="1.8" stroke-dasharray="4 3"/>`;
      s += `<text x="${(xTau + 4).toFixed(1)}" y="280" class="k" style="fill:${C.ochre};font-size:9.5px">τ=${tau}</text>`;
      s += `<line x1="${x448.toFixed(1)}" x2="${x448.toFixed(1)}" y1="204" y2="274" stroke="${C.violet}" stroke-width="1.8" stroke-dasharray="3 2"/>`;
      s += `<text x="${(x448 - 4).toFixed(1)}" y="280" text-anchor="end" class="k" style="fill:${C.violet};font-size:9.5px">E4M3 (448)</text>`;

      s += `<rect x="${px}" y="290" width="${bw.toFixed(1)}" height="48" rx="7" fill="#F5F6F0" stroke="${C.grid}"/>`;
      s += `<text x="${px + 10}" y="310" style="fill:${C.ink};stroke:none;font:700 11.5px JetBrains Mono,monospace">W_Q, W_K scale √γ = ${fmtFix(sqrtG, 4)} (${active ? "−" + fmtFix((1 - sqrtG) * 100, 1) + "%" : "dormant"})</text>`;
      s += `<text x="${px + 10}" y="328" style="fill:${C.muted};stroke:none;font:500 10px Manrope,sans-serif">Softmax Jacobian p₁(1−p₁): ${fmtFix(preSm.jac, 3)} → ${fmtFix(postSm.jac, 3)} · E4M3 headroom ${fmtFix(headPre, 2)}× → ${fmtFix(headPost, 2)}×</text>`;
      svg.innerHTML = s;

      return {
        readout: `${fmtFix(sqrtG, 4)}×`, value: sqrtG,
        tag: active ? `scales W_Q & W_K by −${fmtFix((1 - sqrtG) * 100, 1)}% (restores H → ${fmtFix(postSm.ent, 2)} bits)` : "QK-Clip dormant (S_max ≤ τ)",
        tagCls: active ? "warn" : "ok",
        insight: `At S_max = ${sMax}, peak softmax weight hits ${fmtFix(preSm.ps[0] * 100, 1)}% (entropy ${fmtFix(preSm.ent, 2)} bits). Scaling W_Q and W_K by √γ = ${fmtFix(sqrtG, 4)} clamps logits to ${tau} and restores ${fmtFix(headPost, 2)}× E4M3 headroom.`,
        kv: [["Weight scale √γ", fmtFix(sqrtG, 4)], ["Pre → Post entropy", `${fmtFix(preSm.ent, 2)} → ${fmtFix(postSm.ent, 2)} b`], ["Post-clip S_max", fmtFix(sPost, 1)], ["E4M3 headroom", `${fmtFix(headPre, 2)}× → ${fmtFix(headPost, 2)}×`]],
      };
    },

    /* ---------- GUIDE 3: TOKENIZERS (5 CONCEPTUAL + ANALYTICAL DUAL LABS) ---------- */
    pieces(svg, [stage]) {
      const stages = [Array.from("retraining"), ["re", "t", "r", "a", "i", "n", "ing"], ["re", "train", "ing"], ["retraining"]];
      const parts = stages[stage], len = parts.length, attnPct = len * len;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, px = 12, bw = W - px * 2, narrow = W < 380;
      let s = "";
      s += `<text x="${px}" y="16" class="k" style="font-size:10.5px">1. Stage ${stage}: "retraining" → ${len} piece${len === 1 ? "" : "s"} · notice the L×L attention square shrink</text>`;
      const cols = [C.navy, C.emerald, C.ochre, C.violet], gap = 4;
      const chipAreaW = bw - (narrow ? 88 : 114);
      let xOff = px;
      parts.forEach((tok, i) => {
        const tw = Math.max(18, (tok.length / 10) * (chipAreaW - gap * (len - 1)));
        s += `<rect x="${xOff.toFixed(1)}" y="30" width="${tw.toFixed(1)}" height="36" rx="6" fill="${cols[i % cols.length]}"/>`;
        s += `<text x="${(xOff + tw / 2).toFixed(1)}" y="53" text-anchor="middle" style="fill:#fff;stroke:none;font:700 ${narrow ? 11 : 13}px JetBrains Mono,monospace">${tok}</text>`;
        xOff += tw + gap;
      });
      s += `<text x="${px}" y="84" style="fill:${C.muted};stroke:none;font:500 9.5px Manrope,sans-serif">${len}×${len} = ${attnPct} pairwise interactions (vs. 10×10 = 100 raw letters).</text>`;

      // Right-hand miniature L×L attention square scaled to 10×10 reference box
      const boxSz = narrow ? 72 : 90, bx = W - px - boxSz, by = 24;
      s += `<rect x="${bx}" y="${by}" width="${boxSz}" height="${boxSz}" rx="4" fill="#F1F3EC" stroke="${C.grid}" stroke-dasharray="3 2"/>`;
      const activeSz = (len / 10) * boxSz;
      const cell = activeSz / len;
      for (let r = 0; r < len; r++) {
        for (let c0 = 0; c0 <= r; c0++) {
          s += `<rect x="${(bx + c0 * cell + 0.6).toFixed(1)}" y="${(by + r * cell + 0.6).toFixed(1)}" width="${Math.max(1.5, cell - 1.2).toFixed(1)}" height="${Math.max(1.5, cell - 1.2).toFixed(1)}" fill="${C.emerald}" opacity="0.85"/>`;
        }
      }
      s += `<text x="${(bx + boxSz / 2).toFixed(1)}" y="${by + boxSz + 12}" text-anchor="middle" style="fill:${C.emerald};stroke:none;font:700 9px JetBrains Mono,monospace">${len}×${len} (${attnPct}% area)</text>`;

      // Panel B (bottom): Quadratic attention work vs merge stage
      const ml = 42, mr = 16, mt = 154, mb = 28;
      const X = (i) => ml + (i / 3) * (W - ml - mr), Y = (v) => H - mb - (v / 100) * (H - mt - mb);
      s += `<text x="${ml}" y="144" class="k" style="font-size:10.5px">2. Quadratic drop: cutting L by 70% cuts L² attention by 91%</text>`;
      [0, 25, 50, 100].forEach((v) => { const y = Y(v).toFixed(1); s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${y}" y2="${y}"/><text x="${ml - 6}" y="${+y + 4}" text-anchor="end">${v}%</text>`; });
      const pts = stages.map((st, i) => [i, st.length * st.length]);
      s += `<path d="${pth(pts, X, Y)}" fill="none" stroke="${C.emerald}" stroke-width="2.6"/>`;
      pts.forEach(([i, v]) => {
        const sel = i === stage;
        s += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${sel ? 7 : 4.5}" fill="${sel ? C.ochre : C.navy}" stroke="#fff" stroke-width="1.5"/>`;
        s += `<text x="${X(i).toFixed(1)}" y="${H - mb + 18}" text-anchor="middle">Stage ${i}</text>`;
      });
      svg.innerHTML = s;

      return {
        readout: `${len} ${len === 1 ? "piece" : "pieces"}`, value: len,
        tag: `${fmt(attnPct, 0)}% of character-level attention work`, tagCls: len <= 3 ? "ok" : "warn",
        insight: `Still 10 letters of text, now packed into ${len} integer IDs (${2 * len} bytes in uint16). Cutting sequence length from 10 to ${len} shrinks quadratic pairs by ${fmt(100 - attnPct, 0)}%.`,
        kv: [["Emitted pieces", String(len)], ["Bytes / token", `${fmtFix(10 / len, 2)} B`], ["16-bit ID bytes", `${2 * len} B`], ["L² attention ratio", `${fmt(attnPct, 0)}%`]],
      };
    },

    width(svg, [vocab]) {
      const bpi = vocab > 65536 ? 4 : 2, maxId = vocab - 1, exactBits = Math.ceil(Math.log2(vocab)), packedGb = exactBits / 8;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, px = 12, bw = W - px * 2;
      let s = "";

      // Panel A (top): Binary odometer showing all 17 bits of maxId = vocab - 1
      s += `<text x="${px}" y="15" class="k" style="font-size:10.5px">1. Binary odometer for largest ID = ${fmt(maxId, 0)} (${maxId >= 65536 ? "17th bit overflows 16-bit box!" : "fits inside 16 bits"})</text>`;
      const bits = maxId.toString(2).padStart(17, "0");
      const bitGap = 3, bitW = Math.min(22, (bw - bitGap * 16) / 17), startX = px + (bw - (bitW * 17 + bitGap * 16)) / 2;
      for (let i = 0; i < 17; i++) {
        const isOverflow = i === 0, on = bits[i] === "1", bx = startX + i * (bitW + bitGap);
        const col = isOverflow ? (on ? C.crimson : C.track) : on ? C.emerald : "#E9ECE4";
        s += `<rect x="${bx.toFixed(1)}" y="26" width="${bitW.toFixed(1)}" height="28" rx="4" fill="${col}" stroke="${isOverflow ? C.crimson : C.grid}" stroke-width="${isOverflow ? 1.5 : 1}"/>`;
        s += `<text x="${(bx + bitW / 2).toFixed(1)}" y="45" text-anchor="middle" style="fill:${on ? "#fff" : C.muted};stroke:none;font:700 11px JetBrains Mono,monospace">${bits[i]}</text>`;
        if (i === 0 || i === 1 || i === 16) {
          s += `<text x="${(bx + bitW / 2).toFixed(1)}" y="66" text-anchor="middle" style="fill:${isOverflow ? C.crimson : C.muted};stroke:none;font:600 8.5px JetBrains Mono,monospace">2^${16 - i}</text>`;
        }
      }
      s += `<text x="${px}" y="84" style="fill:${C.muted};stroke:none;font:500 9.5px Manrope,sans-serif">${bpi === 2 ? "16 bits hold 2¹⁶ = 65,536 IDs (0..65,535) → 2 bytes/token (uint16)." : "ID 65,536 needs bit 2¹⁶ (17th bit) → promotes every token to 32-bit uint32 (15 wasted zero bits!)."}</text>`;

      // Panel B (bottom): Step cliff chart
      const ml = 46, mr = 16, mt = 114, mb = 26;
      const X = (v) => ml + ((v - 65530) / 12) * (W - ml - mr);
      const Y = (v) => H - mb - (v / 4.6) * (H - mt - mb);
      s += `<text x="${ml}" y="105" class="k" style="font-size:10.5px">2. 1B-token shard size (GB) across the 2¹⁶ = 65,536 boundary</text>`;
      [0, 1, 2, 3, 4].forEach((yv) => { s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y(yv).toFixed(1)}" y2="${Y(yv).toFixed(1)}"/><text x="${ml - 6}" y="${(Y(yv) + 3.5).toFixed(1)}" text-anchor="end">${yv} GB</text>`; });
      [65530, 65534, 65536, 65538, 65542].forEach((xv) => s += `<text x="${X(xv).toFixed(1)}" y="${H - mb + 16}" text-anchor="middle">${fmt(xv, 0)}</text>`);
      const xCliff = X(65536.5);
      s += `<rect x="${ml}" y="${Y(2).toFixed(1)}" width="${(xCliff - ml).toFixed(1)}" height="${(Y(0) - Y(2)).toFixed(1)}" fill="${C.emerald}" opacity=".12"/>`;
      s += `<rect x="${xCliff.toFixed(1)}" y="${Y(4).toFixed(1)}" width="${(W - mr - xCliff).toFixed(1)}" height="${(Y(0) - Y(4)).toFixed(1)}" fill="${C.crimson}" opacity=".12"/>`;
      s += `<path d="M${X(65530).toFixed(1)},${Y(2).toFixed(1)} L${X(65536).toFixed(1)},${Y(2).toFixed(1)} L${X(65537).toFixed(1)},${Y(4).toFixed(1)} L${X(65542).toFixed(1)},${Y(4).toFixed(1)}" fill="none" stroke="${bpi === 2 ? C.emerald : C.crimson}" stroke-width="3"/>`;
      s += `<line x1="${X(65530).toFixed(1)}" x2="${X(65542).toFixed(1)}" y1="${Y(packedGb).toFixed(1)}" y2="${Y(packedGb).toFixed(1)}" stroke="${C.navy}" stroke-dasharray="4 3"/>`;
      s += `<circle cx="${X(vocab).toFixed(1)}" cy="${Y(bpi).toFixed(1)}" r="6.5" fill="${bpi === 2 ? C.emerald : C.crimson}" stroke="#fff" stroke-width="1.6"/>`;
      svg.innerHTML = s;

      return {
        readout: `${bpi} GB`, value: bpi,
        tag: bpi === 2 ? "fits in uint16 (IDs 0..65,535)" : "overflows uint16 → forces uint32!", tagCls: bpi === 2 ? "ok" : "warn",
        insight: `Largest zero-based ID is ${fmt(maxId, 0)} (needs ${exactBits} bits). On a 15T-token corpus, crossing 65,536 expands raw shard storage from 30 TB to 60 TB.`,
        kv: [["Storage dtype", bpi === 2 ? "uint16 (2 B)" : "uint32 (4 B)"], ["Largest token ID", fmt(maxId, 0)], ["1B-token shard", `${bpi}.0 GB`], ["15T-token corpus", `${bpi * 15} TB`]],
      };
    },

    table(svg, [vk, d]) {
      const tiedM = (vk * d) / 1000, untiedM = 2 * tiedM, bf16Mb = untiedM * 2;
      const W = svg.clientWidth || 460, px = 12, bw = W - px * 2, maxM = Math.max(250, untiedM * 1.15);
      let s = "";
      s += `<text x="${px}" y="16" class="k" style="font-size:10.5px">1. Embedding matrix [V × d] = ${vk}k × ${fmt(d, 0)} (grows linearly in d, while layers grow as d²)</text>`;
      [["Tied (shared input & LM head: V×d)", tiedM, C.emerald, 36], ["Untied (separate input + LM head: 2×V×d)", untiedM, C.navy, 88]].forEach(([lbl, val, col, y]) => {
        s += `<text x="${px}" y="${y - 5}" style="fill:${C.ink};stroke:none;font:500 10.5px Manrope,sans-serif">${lbl}</text>`;
        s += `<text x="${W - px}" y="${y - 5}" text-anchor="end" style="fill:${col};stroke:none;font:600 10.5px JetBrains Mono,monospace">${fmt(val, 1)}M (${fmt(val * 2, 0)} MB BF16)</text>`;
        s += `<rect x="${px}" y="${y}" width="${bw.toFixed(1)}" height="24" rx="5" fill="${C.track}"/>`;
        s += `<rect x="${px}" y="${y}" width="${Math.max(6, (val / maxM) * bw).toFixed(1)}" height="24" rx="5" fill="${col}"/>`;
      });
      s += `<line x1="${px}" x2="${W - px}" y1="130" y2="130" stroke="${C.grid}"/>`;
      s += `<text x="${px}" y="146" class="k" style="font-size:10.5px">2. Why small models tie weights: embedding share shrinks as backbone grows (L·d²)</text>`;
      [
        ["On a 500M model (untied share)", Math.min(100, (untiedM / (500 + untiedM)) * 100), 166, C.crimson],
        ["On a 2B model (untied share)", Math.min(100, (untiedM / (2000 + untiedM)) * 100), 214, C.ochre],
        ["On an 8B model (untied share)", Math.min(100, (untiedM / (8000 + untiedM)) * 100), 262, C.emerald],
        ["On a 70B model (untied share)", Math.min(100, (untiedM / (70000 + untiedM)) * 100), 310, C.navy],
      ].forEach(([lbl, pct, y, col]) => {
        s += `<text x="${px}" y="${y}" style="fill:${C.ink};stroke:none;font:500 10.5px Manrope,sans-serif">${lbl}</text>`;
        s += `<text x="${W - px}" y="${y}" text-anchor="end" style="fill:${col};stroke:none;font:700 10.5px JetBrains Mono,monospace">${fmtFix(pct, 1)}%</text>`;
        s += `<rect x="${px}" y="${y + 5}" width="${bw.toFixed(1)}" height="14" rx="4" fill="${C.track}"/>`;
        s += `<rect x="${px}" y="${y + 5}" width="${Math.max(4, (pct / 100) * bw).toFixed(1)}" height="14" rx="4" fill="${col}"/>`;
      });
      svg.innerHTML = s;

      return {
        readout: `${fmt(tiedM, 1)}M weights`, value: tiedM,
        tag: `untied doubles to ${fmt(untiedM, 1)}M (${fmt(bf16Mb, 0)} MB BF16)`, tagCls: tiedM < 150 ? "ok" : "warn",
        insight: `Tying embeddings and the output head saves ${fmt(tiedM, 1)}M parameters (${fmt(tiedM * 16, 0)} MB of static AdamW training VRAM), though output projection FLOPs stay unchanged.`,
        kv: [["Tied weights", `${fmt(tiedM, 1)}M`], ["Untied weights", `${fmt(untiedM, 1)}M`], ["Untied BF16 disk", `${fmt(bf16Mb, 0)} MB`], ["Untied AdamW VRAM", `${fmt((untiedM * 16) / 1000, 2)} GB`]],
      };
    },

    patches(svg, [theta]) {
      const STREAM = [
        ["f", 3.4], ["o", 1.1], ["r", 0.6], [" ", 0.8], ["i", 2.9], [" ", 0.7], ["i", 1.5], ["n", 0.5],
        [" ", 0.8], ["r", 2.6], ["a", 1.2], ["n", 0.7], ["g", 0.5], ["e", 0.4], ["(", 1.3], ["6", 4.1],
        ["5", 3.8], ["5", 3.5], ["3", 3.9], ["6", 3.7], [")", 0.9], [":", 0.5], [" ", 0.8], ["t", 2.8],
        ["r", 1.4], ["a", 1.1], ["i", 0.6], ["n", 0.5], ["(", 1.8], ["x", 3.2], [")", 0.7], ["\n", 1.2],
      ];
      let patchCount = 1;
      for (let i = 1; i < STREAM.length; i++) if (STREAM[i][1] > theta) patchCount++;
      const avgBytes = STREAM.length / patchCount;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, px = 12, bw = W - px * 2, narrow = W < 380;
      let s = "";

      // Panel A (top): Shannon surprise intuition H = -log2(p)
      s += `<text x="${px}" y="15" class="k" style="font-size:10.5px">1. What is entropy (bits)? Number of yes/no questions to guess the next byte: −log₂(p)</text>`;
      const gap = 6, cw = (bw - gap * 2) / 3;
      [
        ["'e' after 'rang'", "p ≈ 0.76 → 0.4 bits", "Predictable: merge!", C.emerald],
        ["'i' in 'for i'", "p ≈ 0.13 → 2.9 bits", "Variable name", C.ochre],
        ["'6' in '65536'", "p ≈ 0.06 → 4.1 bits", "Surprise: new patch!", C.crimson],
      ].forEach(([lbl, bits, sub, col], i) => {
        const cx = px + i * (cw + gap);
        s += `<rect x="${cx.toFixed(1)}" y="24" width="${cw.toFixed(1)}" height="54" rx="6" fill="#F5F6F0" stroke="${col}" stroke-width="1.3"/>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="39" style="fill:${col};stroke:none;font:700 ${narrow ? 8.5 : 9.5}px JetBrains Mono,monospace">${lbl}</text>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="55" style="fill:${C.ink};stroke:none;font:700 ${narrow ? 9 : 10.5}px JetBrains Mono,monospace">${bits}</text>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="70" style="fill:${C.muted};stroke:none;font:500 9px Manrope,sans-serif">${sub}</text>`;
      });

      // Panel B (bottom): BLT skyline
      const ml = 34, mr = 10, mt = 112, mb = 26;
      const Y = (v) => H - mb - (v / 4.8) * (H - mt - mb);
      s += `<text x="${ml}" y="102" class="k" style="font-size:10.5px">2. BLT byte-entropy skyline — red spikes (&gt; θ) start a new dynamic patch</text>`;
      [0, 1, 2, 3, 4].forEach((yv) => { s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y(yv).toFixed(1)}" y2="${Y(yv).toFixed(1)}"/><text x="${ml - 5}" y="${(Y(yv) + 3.5).toFixed(1)}" text-anchor="end">${yv}b</text>`; });
      const barW = (W - ml - mr) / STREAM.length;
      STREAM.forEach(([ch, h], i) => {
        const x = ml + i * barW, spike = i > 0 && h > theta, yTop = Y(h), hPx = Y(0) - yTop;
        s += `<rect x="${(x + 1).toFixed(1)}" y="${yTop.toFixed(1)}" width="${Math.max(2, barW - 2).toFixed(1)}" height="${hPx.toFixed(1)}" rx="2" fill="${spike ? C.crimson : C.emerald}"/>`;
        if (spike) s += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${mt}" y2="${Y(0)}" stroke="${C.crimson}" stroke-width="1" opacity=".45"/>`;
        if (!narrow || i % 2 === 0) s += `<text x="${(x + barW / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" style="font:600 9px JetBrains Mono,monospace">${ch === "\n" ? "↵" : ch === " " ? "·" : ch}</text>`;
      });
      const yT = Y(theta);
      s += `<line x1="${ml}" x2="${W - mr}" y1="${yT.toFixed(1)}" y2="${yT.toFixed(1)}" stroke="${C.ochre}" stroke-width="2" stroke-dasharray="4 3"/>`;
      s += `<text x="${(W - mr - 3).toFixed(1)}" y="${(yT - 5).toFixed(1)}" text-anchor="end" class="k" style="fill:${C.ochre};font-size:10px">θ = ${fmtFix(theta, 1)} bits</text>`;
      svg.innerHTML = s;

      return {
        readout: `${patchCount} ${patchCount === 1 ? "patch" : "patches"}`, value: patchCount,
        tag: `${fmtFix(avgBytes, 2)} bytes/patch across 32 bytes`, tagCls: avgBytes >= 4 ? "ok" : "warn",
        insight: `At threshold θ = ${fmtFix(theta, 1)} bits, BLT allocates tight patches to high-entropy digits ("65536") while merging predictable keywords ("range", "train").`,
        kv: [["Dynamic patches", String(patchCount)], ["Mean patch size", `${fmtFix(avgBytes, 2)} B`], ["Relative L² vs bytes", `${fmtFix(Math.pow(patchCount / 32, 2) * 100, 1)}%`], ["Threshold θ", `${fmtFix(theta, 1)} bits`]],
      };
    },

    fertility(svg, [langIdx, vocabIdx]) {
      const LANGS = ["English prose", "Python code", "CJK (JA/ZH)", "Devanagari / Arabic"];
      const VOCABS = ["32k BPE", "50k BPE", "128k BPE", "262k Gemma 3"];
      const MAT = [
        [1.18, 1.10, 1.00, 0.95],
        [1.55, 1.40, 1.15, 1.08],
        [2.85, 2.50, 1.45, 1.20],
        [4.20, 3.60, 1.95, 1.35],
      ];
      const k = MAT[langIdx][vocabIdx];
      const l2 = k * k;
      const effCtx = 128 / k;

      const W = svg.clientWidth || 460, px = 12, bw = W - px * 2, narrow = W < 380;
      let s = "";
      // Panel A (top): UTF-8 byte width visual (1 byte ASCII vs 3 bytes CJK/Devanagari)
      s += `<text x="${px}" y="15" class="k" style="font-size:10.5px">1. Root cause: UTF-8 byte width × BPE merge starvation</text>`;
      const gap = 6, cw = (bw - gap * 2) / 3;
      [
        ["ASCII 'a'", "1 UTF-8 byte", "0x61 → 1/4 token", C.emerald],
        ["Arabic 'ع'", "2 UTF-8 bytes", "0xD8 0xB9 → 1–2 tok", C.ochre],
        ["Hindi 'अ' / 汉", "3 UTF-8 bytes", "3 bytes → up to 3 tok!", C.crimson],
      ].forEach(([lbl, bytes, sub, col], i) => {
        const cx = px + i * (cw + gap);
        s += `<rect x="${cx.toFixed(1)}" y="24" width="${cw.toFixed(1)}" height="52" rx="6" fill="#F5F6F0" stroke="${col}" stroke-width="1.3"/>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="39" style="fill:${col};stroke:none;font:700 ${narrow ? 9 : 10}px JetBrains Mono,monospace">${lbl}</text>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="54" style="fill:${C.ink};stroke:none;font:700 10px JetBrains Mono,monospace">${bytes}</text>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="68" style="fill:${C.muted};stroke:none;font:500 9px Manrope,sans-serif">${sub}</text>`;
      });

      // Panel B (bottom): Fertility across scripts on active vocab
      s += `<line x1="${px}" x2="${W - px}" y1="90" y2="90" stroke="${C.grid}"/>`;
      s += `<text x="${px}" y="106" class="k" style="font-size:10.5px">2. Fertility k× &amp; quadratic prefill k²× on ${VOCABS[vocabIdx]} (En @ 128k = 1.00×)</text>`;
      LANGS.forEach((nm, i) => {
        const val = MAT[i][vocabIdx], sel = i === langIdx, y = 128 + i * 48;
        const wBar = Math.max(8, (val / 4.4) * (bw * 0.78));
        s += `<text x="${px}" y="${y}" style="fill:${sel ? C.ink : C.muted};stroke:none;font:${sel ? 700 : 500} 10.5px Manrope,sans-serif">${nm}</text>`;
        s += `<text x="${W - px}" y="${y}" text-anchor="end" style="fill:${sel ? (val > 2 ? C.crimson : C.emerald) : C.muted};stroke:none;font:700 10.5px JetBrains Mono,monospace">${fmtFix(val, 2)}× tok &middot; ${fmtFix(val * val, 2)}× L²</text>`;
        s += `<rect x="${px}" y="${y + 6}" width="${bw.toFixed(1)}" height="18" rx="4" fill="${C.track}"/>`;
        s += `<rect x="${px}" y="${y + 6}" width="${wBar.toFixed(1)}" height="18" rx="4" fill="${sel ? (val > 2 ? C.crimson : C.navy) : C.ghost}"/>`;
      });
      s += `<text x="${px}" y="332" style="fill:${C.muted};stroke:none;font:600 10px JetBrains Mono,monospace">EFFECTIVE 128K CONTEXT IN ${LANGS[langIdx].toUpperCase()}: ${fmtFix(effCtx, 1)}K EQUIVALENT ENGLISH TOKENS</text>`;
      svg.innerHTML = s;

      return {
        readout: `${fmtFix(k, 2)}× tokens`, value: k,
        tag: `${fmtFix(l2, 2)}× prefill attention · ${fmtFix(effCtx, 1)}k effective context`,
        tagCls: k <= 1.5 ? "ok" : "warn",
        insight: `${LANGS[langIdx]} on ${VOCABS[vocabIdx]} emits ${fmtFix(k, 2)}× as many tokens as English on 128k BPE—shrinking a 128k window to ${fmtFix(effCtx, 1)}k and multiplying quadratic prefill work ${fmtFix(l2, 2)}×.`,
        kv: [["API / token tax", `${fmtFix(k, 2)}×`], ["Quadratic prefill L²", `${fmtFix(l2, 2)}×`], ["Effective 128k ctx", `${fmtFix(effCtx, 1)}k`], ["Active tokenizer", VOCABS[vocabIdx]]],
      };
    },

    /* ---------- GUIDE 4: ATTENTION & KERNELS (5 CONCEPTUAL + ANALYTICAL DUAL LABS) ---------- */
    pairs(svg, [S]) {
      const totalPairs = (S * (S + 1)) / 2;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, narrow = W < 400;
      const matSize = narrow ? 124 : 146, mx = 12, my = 26, cell = matSize / S;
      let s = "";
      s += `<defs><linearGradient id="pfade" gradientUnits="userSpaceOnUse" x1="${mx}" y1="${my}" x2="${mx + matSize}" y2="${my + matSize}"><stop stop-color="${C.navy}"/><stop offset="1" stop-color="${C.emerald}"/></linearGradient></defs>`;
      s += `<text x="${mx}" y="15" class="k" style="font-size:10.5px">1. Gauss triangle: S(S+1)/2 = ${fmt(totalPairs, 0)}</text>`;
      s += `<rect x="${mx}" y="${my}" width="${matSize}" height="${matSize}" rx="4" fill="#F0F2EC" stroke="${C.grid}"/>`;
      for (let i = 0; i < S; i++) s += `<rect x="${mx}" y="${(my + i * cell).toFixed(1)}" width="${Math.max(1, (i + 1) * cell - 0.6).toFixed(1)}" height="${Math.max(1, cell - 0.6).toFixed(1)}" fill="url(#pfade)"/>`;
      const tile = matSize / 4;
      for (let t = 1; t < 4; t++) {
        s += `<line x1="${(mx + t * tile).toFixed(1)}" x2="${(mx + t * tile).toFixed(1)}" y1="${my}" y2="${my + matSize}" stroke="#fff" stroke-width="1.2" opacity=".75"/>`;
        s += `<line x1="${mx}" x2="${mx + matSize}" y1="${(my + t * tile).toFixed(1)}" y2="${(my + t * tile).toFixed(1)}" stroke="#fff" stroke-width="1.2" opacity=".75"/>`;
      }
      // Top-right: RoPE 2D Rotation Clock showing relative angle (m - n)θ
      const rCx = mx + matSize + (W - (mx + matSize) - 12) / 2, rCy = my + matSize / 2, rad = Math.min(54, (W - (mx + matSize) - 36) / 2);
      if (rad > 28) {
        s += `<text x="${rCx.toFixed(1)}" y="15" text-anchor="middle" class="k" style="font-size:10px">RoPE 2D rotation: ⟨R_m q, R_n k⟩</text>`;
        s += `<circle cx="${rCx.toFixed(1)}" cy="${rCy.toFixed(1)}" r="${rad.toFixed(1)}" fill="#F5F6F0" stroke="${C.grid}" stroke-width="1.3"/>`;
        const aM = -0.35 - (S / 64) * 1.4, aN = aM + 0.72;
        const qx = rCx + rad * 0.86 * Math.cos(aM), qy = rCy + rad * 0.86 * Math.sin(aM);
        const kx = rCx + rad * 0.86 * Math.cos(aN), ky = rCy + rad * 0.86 * Math.sin(aN);
        s += `<line x1="${rCx.toFixed(1)}" y1="${rCy.toFixed(1)}" x2="${qx.toFixed(1)}" y2="${qy.toFixed(1)}" stroke="${C.navy}" stroke-width="2.4"/>`;
        s += `<circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="4" fill="${C.navy}"/>`;
        s += `<line x1="${rCx.toFixed(1)}" y1="${rCy.toFixed(1)}" x2="${kx.toFixed(1)}" y2="${ky.toFixed(1)}" stroke="${C.emerald}" stroke-width="2.4"/>`;
        s += `<circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="4" fill="${C.emerald}"/>`;
        s += `<text x="${rCx.toFixed(1)}" y="${(my + matSize + 12).toFixed(1)}" text-anchor="middle" style="fill:${C.muted};stroke:none;font:600 9px JetBrains Mono,monospace">Angle = (m−n)θ only!</text>`;
      }

      // Panel B (bottom): Quadratic O(S^2) growth curve
      const ml = 46, mr = 16, mt = 208, mb = 26;
      const X = (v) => ml + ((v - 4) / 60) * (W - ml - mr), Y = (v) => H - mb - (v / 2150) * (H - mt - mb);
      s += `<text x="${ml}" y="198" class="k" style="font-size:10.5px">2. Quadratic triangle growth: doubling S multiplies pairs ~4× (Flash tiles keep HBM O(S))</text>`;
      [0, 1000, 2000].forEach((v) => { s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${ml - 6}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end">${v}</text>`; });
      [4, 16, 32, 48, 64].forEach((xv) => s += `<text x="${X(xv).toFixed(1)}" y="${H - mb + 15}" text-anchor="middle">S=${xv}</text>`);
      const pts = [];
      for (let k = 4; k <= 64; k += 2) pts.push([k, (k * (k + 1)) / 2]);
      s += `<path d="${pth(pts, X, Y)}" fill="none" stroke="${C.ochre}" stroke-width="2.5"/>`;
      s += `<circle cx="${X(S).toFixed(1)}" cy="${Y(totalPairs).toFixed(1)}" r="6" fill="${C.emerald}" stroke="#fff" stroke-width="1.6"/>`;
      svg.innerHTML = s;

      const dblRatio = ((2 * S + 1) * 2) / (S + 1);
      return {
        readout: `${fmt(totalPairs, 0)} pairs`, value: totalPairs,
        tag: `doubling S multiplies pairs by ${fmtFix(dblRatio, 2)}×`, tagCls: "ok",
        insight: `Row 1 sees 1 key; row ${S} sees ${S} keys (Gauss sum S(S+1)/2). FlashAttention tiles this triangle in SRAM while RoPE encodes relative distance (m−n)θ.`,
        kv: [["Visible pairs", fmt(totalPairs, 0)], ["Full square S²", fmt(S * S, 0)], ["Causal density", `${fmtFix((totalPairs / (S * S)) * 100, 1)}%`], ["Next 2× jump", `${fmtFix(dblRatio, 2)}×`]],
      };
    },

    cache(svg, [exp, ki]) {
      const heads = 2 ** exp, pos = ki * 1024;
      const gib = (2 * 32 * heads * 128 * pos * 2) / 2 ** 30;
      const mhaGib = (2 * 32 * 32 * 128 * pos * 2) / 2 ** 30;
      const mlaGib = (32 * 576 * pos * 2) / 2 ** 30;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 300, px = 12, bw = W - px * 2, maxG = Math.max(4, mhaGib);
      let s = "";
      s += `<text x="${px}" y="18" class="k" style="font-size:11px">KV cache @ ${fmt(pos, 0)} tokens (32 layers, BF16, 1 sequence)</text>`;
      [["MHA baseline (32 KV heads)", mhaGib, C.crimson, 34], [`Your GQA (${heads} KV head${heads === 1 ? "" : "s"}, ${32 / heads}× sharing)`, gib, C.emerald, 78], ["DeepSeek MLA latent (576 dim)", mlaGib, C.navy, 122]].forEach(([lbl, val, col, y]) => {
        s += `<text x="${px}" y="${y}" style="fill:${C.ink};stroke:none;font:500 10.8px Manrope,sans-serif">${lbl}</text>`;
        s += `<text x="${W - px}" y="${y}" text-anchor="end" style="fill:${col};stroke:none;font:600 11px JetBrains Mono,monospace">${fmtFix(val, 2)} GiB</text>`;
        s += `<rect x="${px}" y="${y + 6}" width="${bw.toFixed(1)}" height="16" rx="4" fill="${C.track}"/>`;
        s += `<rect x="${px}" y="${y + 6}" width="${Math.max(4, (val / maxG) * bw).toFixed(1)}" height="16" rx="4" fill="${col}"/>`;
      });
      const ml = 46, mr = 16, mt = 176, mb = 28, yMax = Math.max(8, (2 * 32 * 32 * 128 * 64 * 1024 * 2) / 2 ** 30);
      const X = (v) => ml + ((v - 1) / 63) * (W - ml - mr), Y = (v) => H - mb - (v / yMax) * (H - mt - mb);
      s += `<text x="${ml}" y="${mt - 8}" style="font-size:10px">Linear KV growth from 1K to 64K tokens (GiB)</text>`;
      [0, 16, 32].forEach((v) => { s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${ml - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${v}G</text>`; });
      [1, 16, 32, 64].forEach((k) => { s += `<text x="${X(k).toFixed(1)}" y="${H - mb + 17}" text-anchor="${k === 64 ? "end" : k === 1 ? "start" : "middle"}">${k}K</text>`; });
      s += `<path d="${pth([[1, (2 * 32 * 32 * 128 * 1024 * 2) / 2 ** 30], [64, yMax]], X, Y)}" fill="none" stroke="${C.crimson}" stroke-width="2" stroke-dasharray="4 3"/>`;
      s += `<path d="${pth([[1, (2 * 32 * heads * 128 * 1024 * 2) / 2 ** 30], [64, (2 * 32 * heads * 128 * 64 * 1024 * 2) / 2 ** 30]], X, Y)}" fill="none" stroke="${C.emerald}" stroke-width="2.6"/>`;
      s += `<path d="${pth([[1, (32 * 576 * 1024 * 2) / 2 ** 30], [64, (32 * 576 * 64 * 1024 * 2) / 2 ** 30]], X, Y)}" fill="none" stroke="${C.navy}" stroke-width="2"/>`;
      s += `<circle cx="${X(ki).toFixed(1)}" cy="${Y(gib).toFixed(1)}" r="5.5" fill="${C.emerald}" stroke="#fff" stroke-width="1.5"/>`;
      svg.innerHTML = s;

      return {
        readout: `${fmt(gib, 2)} GiB`, value: gib,
        tag: `${fmt((heads / 32) * 100, 1)}% of MHA cache (${32 / heads} query ${32 / heads === 1 ? "head" : "heads"} / KV head)`, tagCls: heads <= 8 ? "ok" : "warn",
        insight: `At ${fmt(pos, 0)} tokens, ${heads} KV heads store ${fmtFix(gib, 2)} GiB vs. ${fmtFix(mhaGib, 2)} GiB for MHA—while DeepSeek MLA's 576-dim latent needs only ${fmtFix(mlaGib, 2)} GiB.`,
        kv: [["Active GQA cache", `${fmtFix(gib, 2)} GiB`], ["MHA (32 KV) cache", `${fmtFix(mhaGib, 2)} GiB`], ["MLA latent equiv.", `${fmtFix(mlaGib, 2)} GiB`], ["Max users in 40 GiB", fmt(Math.floor(40 / gib), 0)]],
      };
    },

    window(svg, [ki]) {
      const S = ki * 1024, full = 30 * S, kept = 25 * Math.min(S, 1024) + 5 * S, pct = (kept / full) * 100;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 274, px = 12, bw = W - px * 2;
      let s = "";
      s += `<text x="${px}" y="18" class="k" style="font-size:11px">30-layer retention map @ ${ki} Ki tokens (5:1 local/global)</text>`;
      const topY = 30, mapH = 88, colW = bw / 30;
      for (let i = 0; i < 30; i++) {
        const isGlobal = (i + 1) % 6 === 0, frac = isGlobal ? 1 : Math.min(1, 1024 / S), bh = Math.max(4, frac * mapH), x = px + i * colW;
        s += `<rect x="${(x + 1).toFixed(1)}" y="${topY}" width="${Math.max(3, colW - 2).toFixed(1)}" height="${mapH}" rx="2" fill="${C.track}"/>`;
        s += `<rect x="${(x + 1).toFixed(1)}" y="${(topY + mapH - bh).toFixed(1)}" width="${Math.max(3, colW - 2).toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${isGlobal ? C.navy : C.emerald}"/>`;
      }
      s += `<text x="${px}" y="${topY + mapH + 14}" style="font-size:9.5px">Layer 1 → Layer 30 (every 6th layer is global steel-navy; others cap at 1,024 tokens)</text>`;
      const ml = 42, mr = 16, mt = 160, mb = 26;
      const X = (v) => ml + ((v - 1) / 63) * (W - ml - mr), Y = (v) => H - mb - (v / 100) * (H - mt - mb);
      [0, 16.7, 50, 100].forEach((v) => { s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${ml - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${v === 16.7 ? "1/6" : v + "%"}</text>`; });
      const pts = [];
      for (let k = 1; k <= 64; k += 1) pts.push([k, ((25 + 5 * k) / (30 * k)) * 100]);
      s += `<path d="${pth(pts, X, Y)}" fill="none" stroke="${C.ochre}" stroke-width="2.5"/>`;
      s += `<circle cx="${X(ki).toFixed(1)}" cy="${Y(pct).toFixed(1)}" r="5.5" fill="${C.emerald}" stroke="#fff" stroke-width="1.5"/>`;
      svg.innerHTML = s;

      return {
        readout: `${fmt(pct, 2)}% retained`, value: kept,
        tag: `${fmt(kept, 0)} of ${fmt(full, 0)} layer-token slots kept`, tagCls: "ok",
        insight: `Five global layers retain ${fmt(5 * S, 0)} positions; the 25 local layers cap at ${fmt(25 * Math.min(S, 1024), 0)}. Retained KV memory approaches 1/6 (16.7%).`,
        kv: [["Retained slots", fmt(kept, 0)], ["All-global slots", fmt(full, 0)], ["KV reduction", `${fmtFix(full / kept, 2)}×`], ["Asymptotic floor", "16.67% (1/6)"]],
      };
    },

    kernels(svg, [bsKi, vk]) {
      const bs = bsKi * 1024, V = vk * 1000, naiveGb = (bs * V * 8) / 1e9, fusedGb = (2048 * V * 8) / 1e9, saving = naiveGb / fusedGb;
      const W = svg.clientWidth || 460, px = 12, bw = W - px * 2, cap = Math.max(85, naiveGb * 1.12);
      let s = "";
      s += `<text x="${px}" y="20" class="k" style="font-size:11px">FP32 logit + gradient peak memory vs. 80 GB H100</text>`;
      [["Naive PyTorch [B, S, V] FP32", naiveGb, naiveGb > 64 ? C.crimson : C.ochre, 46], ["Liger Fused Linear Cross-Entropy", fusedGb, C.emerald, 118]].forEach(([lbl, val, col, y]) => {
        s += `<text x="${px}" y="${y - 8}" style="fill:${C.ink};stroke:none;font:600 11px Manrope,sans-serif">${lbl}</text>`;
        s += `<text x="${W - px}" y="${y - 8}" text-anchor="end" style="fill:${col};stroke:none;font:700 11.5px JetBrains Mono,monospace">${fmtFix(val, 2)} GB</text>`;
        s += `<rect x="${px}" y="${y}" width="${bw.toFixed(1)}" height="30" rx="6" fill="${C.track}"/>`;
        s += `<rect x="${px}" y="${y}" width="${Math.max(5, (val / cap) * bw).toFixed(1)}" height="30" rx="6" fill="${col}"/>`;
      });
      const x80 = px + (80 / cap) * bw;
      s += `<line x1="${x80.toFixed(1)}" x2="${x80.toFixed(1)}" y1="36" y2="164" stroke="${C.crimson}" stroke-width="2" stroke-dasharray="4 3"/>`;
      s += `<text x="${Math.min(W - px, x80 + 4).toFixed(1)}" y="175" text-anchor="${x80 > W - 90 ? "end" : "start"}" class="k" style="fill:${C.crimson};font-size:10px">80 GB H100 CEILING</text>`;
      s += `<rect x="${px}" y="194" width="${bw.toFixed(1)}" height="58" rx="8" fill="#F5F6F0" stroke="${C.grid}"/>`;
      s += `<text x="${px + 12}" y="218" style="fill:${C.ink};stroke:none;font:700 12.5px JetBrains Mono,monospace">Chunked FLCE cuts logit peak ${fmtFix(saving, 1)}× (saves ${fmtFix(naiveGb - fusedGb, 1)} GB)</text>`;
      s += `<text x="${px + 12}" y="238" style="fill:${C.muted};stroke:none;font:500 11px Manrope,sans-serif">Micro-batch ${fmt(bs, 0)} tok × ${vk}k vocab = ${fmtFix((bs * V) / 1e9, 2)}B logit floats per step</text>`;
      svg.innerHTML = s;

      return {
        readout: `${fmtFix(naiveGb, 1)} GB`, value: naiveGb,
        tag: naiveGb > 64 ? `blows past 80 GB H100! Fused needs ${fmtFix(fusedGb, 2)} GB` : `fused kernel drops this to ${fmtFix(fusedGb, 2)} GB`,
        tagCls: naiveGb > 64 ? "warn" : "ok",
        insight: `Materializing FP32 logits and gradients for ${fmt(bs, 0)} tokens × ${vk}k vocab consumes ${fmtFix(naiveGb, 2)} GB before layer weights or optimizer state.`,
        kv: [["Naive logits+grad", `${fmtFix(naiveGb, 2)} GB`], ["Liger FLCE (2K chunk)", `${fmtFix(fusedGb, 2)} GB`], ["VRAM saved", `${fmtFix(naiveGb - fusedGb, 2)} GB`], ["Peak reduction", `${fmtFix(saving, 1)}×`]],
      };
    },

    roofline(svg, [bw, peak, oi]) {
      const ridge = (peak * 1000) / bw;
      const attTf = Math.min(peak, (bw * oi) / 1000);
      const utilPct = (attTf / peak) * 100;
      const c = chart(svg, { x0: -0.2, x1: 3.0, y0: -0.6, y1: 3.6, xt: [0, 1, 2, 3], xl: (v) => (v === 0 ? "1 F/B" : v === 1 ? "10 F/B" : v === 2 ? "100 F/B" : "1k F/B"), yt: [0, 1, 2, 3], yl: (v) => (v === 0 ? "1 TF" : v === 1 ? "10 TF" : v === 2 ? "100 TF" : "1k TF"), ml: 48, mr: 16, mt: 20, mb: 28 });
      let s = c.s;
      [["B200", 8000, 2250], ["H100", 3350, 989], ["A100", 2039, 312], ["M3 Max", 400, 14]].forEach(([nm, gbw, gpk]) => {
        const gpts = [];
        for (let lx = -0.2; lx <= 3.0; lx += 0.1) gpts.push([lx, Math.max(-0.58, Math.log10(Math.min(gpk, (gbw * Math.pow(10, lx)) / 1000)))]);
        s += `<path d="${pth(gpts, c.X, c.Y)}" fill="none" stroke="${C.ghost}" stroke-width="1.3" stroke-dasharray="4 3"/>`;
        if (Math.abs(gbw - bw) > 10 || Math.abs(gpk - peak) > 2) s += `<text x="${(c.W - c.m.r - 2).toFixed(1)}" y="${(c.Y(Math.log10(gpk)) - 4).toFixed(1)}" text-anchor="end" style="fill:${C.muted};font-size:9.5px">${nm}</text>`;
      });
      const pts = [];
      for (let lx = -0.2; lx <= 3.0; lx += 0.05) pts.push([lx, Math.max(-0.58, Math.log10(Math.min(peak, (bw * Math.pow(10, lx)) / 1000)))]);
      s += `<path d="${pth(pts, c.X, c.Y)}" fill="none" stroke="${C.ink}" stroke-width="2.8"/>`;
      const rx = Math.log10(ridge);
      if (rx >= -0.1 && rx <= 2.95) {
        s += `<line x1="${c.X(rx).toFixed(1)}" x2="${c.X(rx).toFixed(1)}" y1="${c.Y(Math.log10(peak)).toFixed(1)}" y2="${c.Y(-0.6).toFixed(1)}" stroke="${C.navy}" stroke-dasharray="4 3"/>`;
        s += `<text x="${(c.X(rx) + (rx > 2.2 ? -6 : 6)).toFixed(1)}" y="${(c.Y(-0.6) - 8).toFixed(1)}" text-anchor="${rx > 2.2 ? "end" : "start"}" class="k" style="fill:${C.navy};font-size:10px">Ridge ${fmtFix(ridge, 1)}</text>`;
      }
      const ux = c.X(Math.log10(oi)), uy = c.Y(Math.max(-0.55, Math.log10(Math.max(0.28, attTf))));
      s += `<circle cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" r="8" fill="none" stroke="${C.ochre}" stroke-width="2.4"/>`;
      s += `<circle cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" r="3.8" fill="${C.ochre}"/>`;
      s += `<text x="${c.m.l}" y="12" style="font-size:10px">Log-log Roofline: attainable TFLOPs/s vs. operational intensity (FLOP/B)</text>`;
      svg.innerHTML = s;

      return {
        readout: `${attTf < 10 ? fmtFix(attTf, 2) : fmt(attTf, 1)} TF/s`, value: attTf,
        tag: oi < ridge ? `bandwidth-bound (${utilPct < 10 ? fmtFix(utilPct, 2) : fmtFix(utilPct, 1)}% of peak)` : "compute-bound (100% roof)",
        tagCls: oi >= ridge ? "ok" : "warn",
        insight: `Ridge point = ${fmtFix(ridge, 1)} FLOP/B. At ${oi} FLOP/B, this GPU delivers ${attTf < 10 ? fmtFix(attTf, 2) : fmt(attTf, 1)} TF/s (${utilPct < 10 ? fmtFix(utilPct, 2) : fmtFix(utilPct, 1)}% peak).`,
        kv: [["Ridge point", `${fmtFix(ridge, 1)} F/B`], ["Attainable TF/s", `${attTf < 10 ? fmtFix(attTf, 2) : fmt(attTf, 1)} TF`], ["Peak utilization", `${utilPct < 10 ? fmtFix(utilPct, 2) : fmtFix(utilPct, 1)}%`], ["8B FP16 b=1 ceil", `${fmtFix(bw / 16, 1)} tok/s`]],
      };
    },

    /* ---------- GUIDE 5: POST-TRAINING & PERSONAL LLMS (5 CONCEPTUAL DUAL LABS) ---------- */
    rollouts(svg, [G, Lout]) {
      const tokens = 128 * G * Lout, budget = 500000, decShare = ((2 / 0.18) / (2 / 0.18 + 6 / 0.4)) * 100;
      const W = svg.clientWidth || 460, px = 12, bw = W - px * 2, maxT = Math.max(budget * 1.25, tokens * 1.1);
      let s = "";

      // Panel A (top): Live GRPO Group Advantage z-score visualizer (A_i = (r_i - mean)/std)
      const gShow = Math.min(8, Math.max(2, G));
      const rewards = [];
      for (let i = 0; i < gShow; i++) rewards.push(i % 3 === 0 ? 1 : 0);
      const meanR = rewards.reduce((a, b) => a + b, 0) / gShow;
      const stdR = Math.sqrt(rewards.reduce((a, r) => a + (r - meanR) ** 2, 0) / gShow) || 1;
      s += `<text x="${px}" y="15" class="k" style="font-size:10.5px">1. How GRPO scores without a Critic: z-score advantage A_i = (r_i − μ) / σ (μ = ${fmtFix(meanR, 2)})</text>`;
      const midY = 66, slotW = bw / gShow;
      s += `<line x1="${px}" x2="${W - px}" y1="${midY}" y2="${midY}" stroke="${C.ink}" stroke-width="1.2"/>`;
      rewards.forEach((r, i) => {
        const adv = (r - meanR) / stdR;
        const barH = Math.min(34, Math.abs(adv) * 20);
        const gx = px + i * slotW + 5, gw = Math.max(10, slotW - 10);
        const by = adv >= 0 ? midY - barH : midY;
        s += `<rect x="${gx.toFixed(1)}" y="${by.toFixed(1)}" width="${gw.toFixed(1)}" height="${barH.toFixed(1)}" rx="3" fill="${adv >= 0 ? C.emerald : C.crimson}" opacity="0.88"/>`;
        s += `<text x="${(gx + gw / 2).toFixed(1)}" y="${(adv >= 0 ? by - 4 : by + barH + 11).toFixed(1)}" text-anchor="middle" style="fill:${adv >= 0 ? C.emerald : C.crimson};stroke:none;font:700 8.5px JetBrains Mono,monospace">${adv >= 0 ? "+" : ""}${fmtFix(adv, 1)}</text>`;
      });
      s += `<text x="${px}" y="118" style="fill:${C.muted};stroke:none;font:500 9.5px Manrope,sans-serif">Green winners (r=1) get positive probability push; red misses (r=0) get pushed down—zero Value Critic needed.</text>`;

      // Panel B (bottom): Rollout token volume & decode vs update split
      s += `<line x1="${px}" x2="${W - px}" y1="130" y2="130" stroke="${C.grid}"/>`;
      s += `<text x="${px}" y="146" class="k" style="font-size:10.5px">2. Rollout tokens / step (128 prompts × ${G} tries × ${Lout} tok) &amp; GPU-time split</text>`;
      const y1 = 156, bh = 28;
      s += `<rect x="${px}" y="${y1}" width="${bw.toFixed(1)}" height="${bh}" rx="6" fill="${C.track}"/>`;
      s += `<rect x="${px}" y="${y1}" width="${Math.min(bw, (tokens / maxT) * bw).toFixed(1)}" height="${bh}" rx="6" fill="${tokens <= budget ? C.emerald : C.crimson}"/>`;
      const xBud = px + (budget / maxT) * bw;
      s += `<line x1="${xBud.toFixed(1)}" x2="${xBud.toFixed(1)}" y1="${y1 - 4}" y2="${y1 + bh + 14}" stroke="${C.ochre}" stroke-width="2" stroke-dasharray="4 3"/>`;
      s += `<text x="${Math.min(W - px, xBud + 4).toFixed(1)}" y="${y1 + bh + 13}" text-anchor="${xBud > W - 110 ? "end" : "start"}" class="k" style="fill:${C.ochre};font-size:9.5px">500K CAP</text>`;
      s += `<text x="${px + 10}" y="${y1 + 18}" style="fill:#fff;stroke:none;font:700 10.5px JetBrains Mono,monospace">${fmt(tokens, 0)} tok</text>`;

      const y2 = 224, dW = (decShare / 100) * bw;
      s += `<text x="${px}" y="${y2 - 6}" style="fill:${C.muted};stroke:none;font:600 9.5px JetBrains Mono,monospace">DECODE (2N @ 18% MFU) VS. UPDATE (6N @ 40% MFU)</text>`;
      s += `<rect x="${px}" y="${y2}" width="${dW.toFixed(1)}" height="26" rx="5" fill="${C.navy}"/>`;
      s += `<rect x="${(px + dW + 3).toFixed(1)}" y="${y2}" width="${(bw - dW - 3).toFixed(1)}" height="26" rx="5" fill="${C.violet}"/>`;
      s += `<text x="${(px + dW / 2).toFixed(1)}" y="${y2 + 17}" text-anchor="middle" style="fill:#fff;stroke:none;font:700 10px JetBrains Mono,monospace">DECODE ${fmtFix(decShare, 1)}%</text>`;
      s += `<text x="${(px + dW + (bw - dW) / 2).toFixed(1)}" y="${y2 + 17}" text-anchor="middle" style="fill:#fff;stroke:none;font:700 10px JetBrains Mono,monospace">UPDATE ${fmtFix(100 - decShare, 1)}%</text>`;

      s += `<rect x="${px}" y="272" width="${bw.toFixed(1)}" height="58" rx="8" fill="#F5F6F0" stroke="${C.grid}"/>`;
      s += `<text x="${px + 12}" y="294" style="fill:${C.ink};stroke:none;font:700 12px JetBrains Mono,monospace">Across 1,000 RL steps: ${fmtFix((tokens * 1000) / 1e9, 2)}B rollout tokens</text>`;
      s += `<text x="${px + 12}" y="314" style="fill:${C.muted};stroke:none;font:500 10.5px Manrope,sans-serif">Max group size inside 500k cap at ${Lout} tok/answer: G = ${Math.floor(budget / (128 * Lout))}</text>`;
      svg.innerHTML = s;

      return {
        readout: `${fmt(tokens, 0)} tokens`, value: tokens,
        tag: tokens <= budget ? `${fmt(budget - tokens, 0)} tokens under 500k cap` : `${fmt(tokens - budget, 0)} tokens over 500k cap`,
        tagCls: tokens <= budget ? "ok" : "warn",
        insight: `${fmt(128 * G, 0)} completions averaging ${Lout} tokens generate ${fmt(tokens, 0)} tokens for a single GRPO update.`,
        kv: [["Completions / step", fmt(128 * G, 0)], ["Output tokens", fmt(tokens, 0)], ["Max G in 500k cap", String(Math.floor(budget / (128 * Lout)))], ["1,000-step volume", `${fmtFix((tokens * 1000) / 1e9, 2)}B tok`]],
      };
    },

    odds(svg, [k, pPct, vPct]) {
      const p = pPct / 100, v = vPct / 100;
      const passAt = (kk) => (1 - Math.pow(1 - p, kk)) * 100;
      const effAcc = (kk) => pPct + (passAt(kk) - pPct) * Math.pow(Math.max(0, (v - 0.5) / 0.5), 1.4);
      const cov = passAt(k), sel = effAcc(k);
      const c = chart(svg, { x0: 1, x1: 16, y0: 0, y1: 105, xt: [1, 4, 8, 12, 16], xl: (x) => "k=" + x, yt: [0, 25, 50, 75, 100], yl: (y) => y + "%", ml: 42, mr: 16, mt: 20, mb: 28 });
      let s = c.s;
      s += `<line x1="${c.m.l}" x2="${c.W - c.m.r}" y1="${c.Y(pPct).toFixed(1)}" y2="${c.Y(pPct).toFixed(1)}" stroke="${C.ochre}" stroke-dasharray="4 3"/>`;
      const pOrc = [], pSel = [];
      for (let kk = 1; kk <= 16; kk++) { pOrc.push([kk, passAt(kk)]); pSel.push([kk, effAcc(kk)]); }
      s += `<path d="${pth(pOrc, c.X, c.Y)}" fill="none" stroke="${C.emerald}" stroke-width="2.6"/>`;
      s += `<path d="${pth(pSel, c.X, c.Y)}" fill="none" stroke="${C.navy}" stroke-width="2.4" stroke-dasharray="6 3"/>`;
      s += `<circle cx="${c.X(k).toFixed(1)}" cy="${c.Y(cov).toFixed(1)}" r="5.5" fill="${C.emerald}" stroke="#fff" stroke-width="1.5"/>`;
      s += `<circle cx="${c.X(k).toFixed(1)}" cy="${c.Y(sel).toFixed(1)}" r="5" fill="${C.navy}" stroke="#fff" stroke-width="1.5"/>`;
      s += `<text x="${c.m.l}" y="12" style="font-size:10px">Oracle pass@k (emerald) vs. imperfect verifier selection (navy)</text>`;
      svg.innerHTML = s;

      return {
        readout: `${fmt(cov, 3)}% success`, value: cov,
        tag: vPct === 100 ? "oracle verifier captures full pass@k" : `${fmtFix(sel, 1)}% delivered to user (${fmtFix(cov - sel, 1)} pt verifier gap)`,
        tagCls: cov - sel < 10 ? "ok" : "warn",
        insight: `With k=${k} independent tries at p=${pPct}%, oracle coverage hits ${fmt(cov, 2)}%. An imperfect ${vPct}% verifier leaves ${fmtFix(cov - sel, 1)} percentage points on the table.`,
        kv: [["Oracle pass@k", `${fmtFix(cov, 2)}%`], ["Selected accuracy", `${fmtFix(sel, 1)}%`], ["All attempts miss", `${fmtFix(100 - cov, 2)}%`], ["Next attempt gain", `+${fmtFix(((100 - cov) * pPct) / 100, 2)} pt`]],
      };
    },

    adapter(svg, [r]) {
      const full = 4096 * 4096, lora = 2 * 4096 * r, pct = (lora / full) * 100, kib = (lora * 2) / 1024, disk8bMb = 2.6 * r;
      const W = svg.clientWidth || 460, px = 12, bw = W - px * 2;
      let s = "";
      s += `<text x="${px}" y="18" class="k" style="font-size:11px">Matrix geometry: frozen W₀ (4096×4096) vs. LoRA B·A (rank r=${r})</text>`;
      const sq = 108, sx = px + 6, sy = 34;
      s += `<rect x="${sx}" y="${sy}" width="${sq}" height="${sq}" rx="5" fill="${C.track}" stroke="${C.grid}"/>`;
      s += `<text x="${sx + sq / 2}" y="${sy + sq / 2 - 4}" text-anchor="middle" style="fill:${C.ink};stroke:none;font:700 12px JetBrains Mono,monospace">W₀ frozen</text>`;
      s += `<text x="${sx + sq / 2}" y="${sy + sq / 2 + 14}" text-anchor="middle" style="fill:${C.muted};stroke:none;font:600 10px JetBrains Mono,monospace">16.78M</text>`;
      const pxPlus = sx + sq + 20;
      s += `<text x="${pxPlus}" y="${sy + sq / 2 + 5}" text-anchor="middle" style="fill:${C.ink};stroke:none;font:700 18px JetBrains Mono,monospace">+</text>`;
      const rib = Math.max(6, Math.min(34, (r / 128) * 34)), bx = pxPlus + 20;
      s += `<rect x="${bx}" y="${sy}" width="${rib.toFixed(1)}" height="${sq}" rx="3" fill="${C.emerald}"/>`;
      s += `<text x="${(bx + rib / 2).toFixed(1)}" y="${sy + sq + 14}" text-anchor="middle" style="fill:${C.emerald};stroke:none;font:700 10px JetBrains Mono,monospace">B</text>`;
      const ax = bx + rib + 18;
      if (ax + sq <= W - 10) {
        s += `<rect x="${ax.toFixed(1)}" y="${(sy + (sq - rib) / 2).toFixed(1)}" width="${sq}" height="${rib.toFixed(1)}" rx="3" fill="${C.navy}"/>`;
        s += `<text x="${(ax + sq / 2).toFixed(1)}" y="${sy + sq + 14}" text-anchor="middle" style="fill:${C.navy};stroke:none;font:700 10px JetBrains Mono,monospace">A (${r}×4096)</text>`;
      }
      const y2 = 182, qloraGb = 4.5 + (disk8bMb * 8) / 1000;
      s += `<text x="${px}" y="${y2}" style="fill:${C.muted};stroke:none;font:600 10px JetBrains Mono,monospace">8B MODEL TRAINING VRAM: ADAMW (128 GB) VS. QLORA (4-BIT BASE + RANK ${r})</text>`;
      s += `<rect x="${px}" y="${y2 + 12}" width="${bw.toFixed(1)}" height="18" rx="4" fill="${C.track}"/>`;
      s += `<text x="${W - px - 6}" y="${y2 + 25}" text-anchor="end" style="fill:${C.muted};stroke:none;font:600 10px JetBrains Mono,monospace">Full AdamW: 128 GB</text>`;
      s += `<rect x="${px}" y="${y2 + 38}" width="${Math.max(16, (qloraGb / 128) * bw).toFixed(1)}" height="18" rx="4" fill="${C.emerald}"/>`;
      s += `<text x="${(px + Math.max(16, (qloraGb / 128) * bw) + 8).toFixed(1)}" y="${y2 + 51}" style="fill:${C.emerald};stroke:none;font:700 10.5px JetBrains Mono,monospace">QLoRA: ~${fmtFix(qloraGb, 1)} GB (~${fmt(disk8bMb, 0)} MB disk)</text>`;
      svg.innerHTML = s;

      return {
        readout: `${fmt(lora, 0)} weights`, value: lora,
        tag: `${fmt(pct, 3)}% of full 4,096² projection (${fmt(kib, 0)} KiB BF16)`, tagCls: "ok",
        insight: `A rank-${r} adapter trains ${fmt(lora, 0)} weights (${fmt(kib, 0)} KiB) on one projection; across an 8B model, the personal checkpoint fits in ~${fmt(disk8bMb, 0)} MB.`,
        kv: [["Trainable weights", fmt(lora, 0)], ["Share of W₀", `${fmt(pct, 3)}%`], ["1-layer BF16 size", `${fmt(kib, 0)} KiB`], ["Est. 8B adapter", `~${fmt(disk8bMb, 0)} MB`]],
      };
    },

    personal(svg, [pairs, nModels], toggles) {
      const winOnly = (toggles || {}).winonly !== false;
      const iclWin = (p) => 14.5 * (1 - Math.exp(-p / 60));
      const iclWL = (p) => 10.5 * (1 - Math.exp(-p / 60));
      const basisFactor = 1 - Math.exp(-nModels / 4.0);
      const rmProxy = (p) => (4.0 + 18.0 * basisFactor) * (1 - Math.exp(-p / 140));
      const dpoLift = (p) => (6.0 + 24.0 * basisFactor) * (1 - Math.exp(-p / 280));
      const curIcl = winOnly ? iclWin(pairs) : iclWL(pairs);
      const curRm = rmProxy(pairs);
      const curDpo = dpoLift(pairs);
      const best = Math.max(curIcl, curRm, curDpo);
      const winner = best === curDpo ? "Personal Proxy + QLoRA DPO" : best === curRm ? "Multi-RM Proxy Reranking" : (winOnly ? "Winning-Only ICL" : "Win+Lose ICL");

      const c = chart(svg, { x0: 50, x1: 2000, y0: 0, y1: 34, xt: [50, 500, 1000, 1500, 2000], xl: (v) => (v >= 1000 ? (v / 1000).toFixed(1) + "k" : String(v)), yt: [0, 10, 20, 30], yl: (v) => "+" + v + " pt", ml: 46, mr: 16, mt: 20, mb: 28 });
      let s = c.s;
      const pWin = [], pWL = [], pRm = [], pDpo = [];
      for (let x = 50; x <= 2000; x += 50) {
        pWin.push([x, iclWin(x)]);
        pWL.push([x, iclWL(x)]);
        pRm.push([x, rmProxy(x)]);
        pDpo.push([x, dpoLift(x)]);
      }
      s += `<path d="${pth(pWL, c.X, c.Y)}" fill="none" stroke="${C.crimson}" stroke-width="${winOnly ? 1.5 : 2.5}" stroke-dasharray="4 3" opacity="${winOnly ? 0.55 : 1}"/>`;
      s += `<path d="${pth(pWin, c.X, c.Y)}" fill="none" stroke="${C.violet}" stroke-width="${winOnly ? 2.4 : 1.5}" opacity="${winOnly ? 1 : 0.55}"/>`;
      s += `<path d="${pth(pRm, c.X, c.Y)}" fill="none" stroke="${C.navy}" stroke-width="2.2"/>`;
      s += `<path d="${pth(pDpo, c.X, c.Y)}" fill="none" stroke="${C.emerald}" stroke-width="2.8"/>`;
      const cx = c.X(pairs);
      s += `<line x1="${cx.toFixed(1)}" x2="${cx.toFixed(1)}" y1="${c.m.t}" y2="${c.Y(0)}" stroke="${C.muted}" stroke-dasharray="2 3"/>`;
      s += `<circle cx="${cx.toFixed(1)}" cy="${c.Y(curIcl).toFixed(1)}" r="4.8" fill="${winOnly ? C.violet : C.crimson}" stroke="#fff" stroke-width="1.4"/>`;
      s += `<circle cx="${cx.toFixed(1)}" cy="${c.Y(curRm).toFixed(1)}" r="4.8" fill="${C.navy}" stroke="#fff" stroke-width="1.4"/>`;
      s += `<circle cx="${cx.toFixed(1)}" cy="${c.Y(curDpo).toFixed(1)}" r="5.8" fill="${C.emerald}" stroke="#fff" stroke-width="1.5"/>`;
      s += `<text x="${c.m.l}" y="12" style="font-size:10px">Modeled alignment lift (+pts over pop. RM) vs. pairs (${nModels} basis RMs)</text>`;
      svg.innerHTML = s;

      return {
        readout: `+${fmtFix(curDpo, 1)} pts`, value: curDpo,
        tag: `leader here: ${winner} (${winOnly ? "Winning-Only" : "Win+Lose"} ICL = +${fmtFix(curIcl, 1)} pts)`,
        tagCls: curDpo >= curIcl ? "ok" : "amber",
        insight: `With ${fmt(pairs, 0)} personal pairs and ${nModels} open reward models, Proxy + QLoRA DPO reaches +${fmtFix(curDpo, 1)} pts over a shared RM vs. +${fmtFix(curRm, 1)} pts for linear reranking and +${fmtFix(curIcl, 1)} pts for ${winOnly ? "Winning-Only" : "Win+Lose"} ICL.`,
        kv: [["Proxy + DPO lift", `+${fmtFix(curDpo, 1)} pts`], ["Multi-RM rerank", `+${fmtFix(curRm, 1)} pts`], [winOnly ? "Winning-Only ICL" : "Win+Lose ICL", `+${fmtFix(curIcl, 1)} pts`], ["Recommended tier", winner]],
      };
    },

    personal_diversity(svg, [alpha, K]) {
      const divPct = (a, k) => {
        if (k < 5) return 0;
        const poolFactor = (k - 4) / (k - 4 + 2.4);
        const spread = Math.exp(-1.6 * (a - 0.05));
        return Math.min(98, 96.0 * poolFactor * spread);
      };
      const collapsePct = (a, k) => {
        const base = 50 + 40 * (1 - Math.exp(-2.2 * (a - 0.05)));
        const kAdj = Math.max(-8, Math.min(28, (8 - k) * 4.5));
        return Math.max(25, Math.min(98, base + kAdj));
      };
      const curDiv = divPct(alpha, K);
      const curCol = collapsePct(alpha, K);

      const c = chart(svg, { x0: 0.05, x1: 1.0, y0: 0, y1: 100, xt: [0.05, 0.25, 0.5, 0.75, 1.0], xl: (v) => v.toFixed(2), yt: [0, 25, 50, 75, 100], yl: (v) => v + "%", ml: 44, mr: 16, mt: 20, mb: 28 });
      let s = c.s;
      s += `<line x1="${c.m.l}" x2="${c.W - c.m.r}" y1="${c.Y(90).toFixed(1)}" y2="${c.Y(90).toFixed(1)}" stroke="${C.ochre}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      s += `<text x="${(c.W - c.m.r - 4).toFixed(1)}" y="${(c.Y(90) - 4).toFixed(1)}" text-anchor="end" style="fill:${C.ochre};font-size:9.5px;font-weight:600">PersonaHub ~90% collapse</text>`;
      s += `<line x1="${c.m.l}" x2="${c.W - c.m.r}" y1="${c.Y(50).toFixed(1)}" y2="${c.Y(50).toFixed(1)}" stroke="${C.navy}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      s += `<text x="${(c.W - c.m.r - 4).toFixed(1)}" y="${(c.Y(50) - 4).toFixed(1)}" text-anchor="end" style="fill:${C.navy};font-size:9.5px;font-weight:600">PersonalLLM ~50% (α=0.05)</text>`;
      const pDiv = [], pCol = [];
      for (let a = 0.05; a <= 1.001; a += 0.025) {
        const aa = Math.min(1, a);
        pDiv.push([aa, divPct(aa, K)]);
        pCol.push([aa, collapsePct(aa, K)]);
      }
      s += `<path d="${pth(pCol, c.X, c.Y)}" fill="none" stroke="${C.crimson}" stroke-width="2.4"/>`;
      s += `<path d="${pth(pDiv, c.X, c.Y)}" fill="none" stroke="${C.emerald}" stroke-width="2.8"/>`;
      s += `<circle cx="${c.X(alpha).toFixed(1)}" cy="${c.Y(curCol).toFixed(1)}" r="5" fill="${C.crimson}" stroke="#fff" stroke-width="1.5"/>`;
      s += `<circle cx="${c.X(alpha).toFixed(1)}" cy="${c.Y(curDiv).toFixed(1)}" r="6" fill="${curDiv >= 45 ? C.emerald : C.ochre}" stroke="#fff" stroke-width="1.6"/>`;
      s += `<text x="${c.m.l}" y="12" style="font-size:10px">≥5 distinct winners (emerald) vs. top-1 collapse (crimson) across α (K=${K})</text>`;
      svg.innerHTML = s;

      return {
        readout: `${fmtFix(curDiv, 1)}% diverse`, value: curDiv,
        tag: K < 5 ? `K=${K} < 5 models cannot yield 5 distinct winners` : curDiv >= 45 ? `strong diversity (~${fmtFix(curCol, 0)}% top-1 collapse)` : `collapsing toward majority average (~${fmtFix(curCol, 0)}% top-1)`,
        tagCls: curDiv >= 45 ? "ok" : "warn",
        insight: `At Dirichlet α=${fmtFix(alpha, 2)} across K=${K} candidate models, ${fmtFix(curDiv, 1)}% of prompts produce ≥5 distinct winners and top-1 collapse sits near ${fmtFix(curCol, 0)}% (PersonalLLM reports ~60% / ~50% at α=0.05, K=8 vs. ~30% / ~90% under PersonaHub prompts).`,
        kv: [["≥5 distinct winners", `${fmtFix(curDiv, 1)}%`], ["Top-1 collapse", `~${fmtFix(curCol, 0)}%`], ["Candidate pool K", `${K} models`], ["Dirichlet α", fmtFix(alpha, 2)]],
      };
    },

    personal_cost(svg, [pairs, dailyQ], toggles) {
      const qlora = (toggles || {}).qlora !== false;
      const trainHrs = 0.5 + (pairs / 500) * 1.0;
      const trainUsd = 1.8 + (pairs / 500) * 2.2; // illustrative $2-$15 envelope (1x 24 GB GPU + sweeps)
      const baseServe = (q) => ((q * 30 * 1400) / 1e6) * 0.25;
      const adapterCost = (q) => trainUsd + baseServe(q);
      const iclCost = (q) => baseServe(q) + ((q * 30 * 2000) / 1e6) * 1.0;
      const bonCost = (q) => 0.5 + ((q * 30 * (1000 + 8 * 400)) / 1e6) * 0.6;
      const curAdapter = adapterCost(dailyQ);
      const curIcl = iclCost(dailyQ);
      const curBon = bonCost(dailyQ);
      const activeUsd = qlora ? curAdapter : curIcl;
      const qCross = trainUsd / 0.06;

      const maxY = Math.max(15, Math.ceil(Math.max(adapterCost(500), iclCost(500), bonCost(500)) * 1.08));
      const c = chart(svg, { x0: 10, x1: 500, y0: 0, y1: maxY, xt: [10, 100, 200, 350, 500], xl: (v) => v + "/d", yt: [0, Math.round(maxY / 3), Math.round((2 * maxY) / 3), maxY], yl: (v) => "$" + v, ml: 44, mr: 16, mt: 20, mb: 28 });
      let s = c.s;
      const pAd = [], pIc = [], pBo = [];
      for (let q = 10; q <= 500; q += 10) { pAd.push([q, adapterCost(q)]); pIc.push([q, iclCost(q)]); pBo.push([q, bonCost(q)]); }
      s += `<path d="${pth(pBo, c.X, c.Y)}" fill="none" stroke="${C.ochre}" stroke-width="2" stroke-dasharray="4 3"/>`;
      s += `<path d="${pth(pIc, c.X, c.Y)}" fill="none" stroke="${C.violet}" stroke-width="${qlora ? 2.2 : 3.0}"/>`;
      s += `<path d="${pth(pAd, c.X, c.Y)}" fill="none" stroke="${C.emerald}" stroke-width="${qlora ? 3.0 : 2.2}"/>`;
      if (qCross >= 10 && qCross <= 500) {
        s += `<line x1="${c.X(qCross).toFixed(1)}" x2="${c.X(qCross).toFixed(1)}" y1="${c.m.t}" y2="${c.Y(0)}" stroke="${C.navy}" stroke-dasharray="3 3"/>`;
        s += `<text x="${(c.X(qCross) + (qCross > 350 ? -6 : 6)).toFixed(1)}" y="${(c.m.t + 14).toFixed(1)}" text-anchor="${qCross > 350 ? "end" : "start"}" class="k" style="fill:${C.navy};font-size:9.8px">Break-even ~${fmt(qCross, 0)} q/d</text>`;
      }
      s += `<circle cx="${c.X(dailyQ).toFixed(1)}" cy="${c.Y(curIcl).toFixed(1)}" r="${qlora ? 4.5 : 6}" fill="${C.violet}" stroke="#fff" stroke-width="1.4"/>`;
      s += `<circle cx="${c.X(dailyQ).toFixed(1)}" cy="${c.Y(curAdapter).toFixed(1)}" r="${qlora ? 6 : 4.5}" fill="${C.emerald}" stroke="#fff" stroke-width="1.5"/>`;
      s += `<text x="${c.m.l}" y="12" style="font-size:10px">Illustrative 30-day USD vs. daily queries (${qlora ? "QLoRA DPO selected" : "Winning-Only ICL selected"})</text>`;
      svg.innerHTML = s;

      const cheaper = curAdapter <= curIcl;
      return {
        readout: fmtUsd(activeUsd), value: activeUsd,
        tag: cheaper ? `QLoRA DPO saves ${fmtUsd(curIcl - curAdapter)}/30d vs. ICL (${fmtUsd(curIcl)})` : `Winning-Only ICL saves ${fmtUsd(curAdapter - curIcl)}/30d vs. QLoRA (${fmtUsd(curAdapter)})`,
        tagCls: (qlora && cheaper) || (!qlora && !cheaper) ? "ok" : "amber",
        insight: `One-time QLoRA DPO on ${fmt(pairs, 0)} pairs costs an illustrative ${fmtUsd(trainUsd)} (~${fmtFix(trainHrs, 1)}h raw GPU + prep/sweeps) plus ${fmtUsd(baseServe(dailyQ))} serving; Winning-Only ICL avoids training yet bills +2k prompt tokens/query (${fmtUsd(curIcl)}/30d; Best-of-8 = ${fmtUsd(curBon)}/30d).`,
        kv: [["30-day QLoRA DPO", fmtUsd(curAdapter)], ["30-day Win-Only ICL", fmtUsd(curIcl)], ["30-day Best-of-8", fmtUsd(curBon)], ["Crossover volume", `${fmt(qCross, 0)} q/day`]],
      };
    },

    personal_eval(svg, [n, pPct]) {
      const z = 1.96, p = pPct / 100;
      const wilson = (nn, pp) => {
        const denom = 1 + (z * z) / nn;
        const center = (pp + (z * z) / (2 * nn)) / denom;
        const margin = (z * Math.sqrt((pp * (1 - pp)) / nn + (z * z) / (4 * nn * nn))) / denom;
        return { lo: (center - margin) * 100, hi: (center + margin) * 100 };
      };
      const cur = wilson(n, p);
      const beatsCoin = cur.lo > 50.0;

      const c = chart(svg, { x0: 20, x1: 200, y0: 35, y1: 95, xt: [20, 50, 100, 150, 200], xl: (v) => "n=" + v, yt: [40, 50, 65, 80, 95], yl: (v) => v + "%", ml: 42, mr: 16, mt: 20, mb: 28 });
      let s = c.s;
      s += `<line x1="${c.m.l}" x2="${c.W - c.m.r}" y1="${c.Y(50).toFixed(1)}" y2="${c.Y(50).toFixed(1)}" stroke="${C.crimson}" stroke-width="2" stroke-dasharray="4 3"/>`;
      s += `<text x="${(c.W - c.m.r - 4).toFixed(1)}" y="${(c.Y(50) - 5).toFixed(1)}" text-anchor="end" class="k" style="fill:${C.crimson};font-size:9.8px">50% coin-flip floor</text>`;
      const pLo = [], pHi = [];
      for (let nn = 20; nn <= 200; nn += 5) {
        const w = wilson(nn, p);
        pLo.push([nn, Math.max(35, w.lo)]);
        pHi.push([nn, Math.min(95, w.hi)]);
      }
      const bandPts = [...pHi, ...[...pLo].reverse()];
      s += `<path d="${pth(bandPts, c.X, c.Y)}Z" fill="${C.emerald}" opacity="0.12"/>`;
      s += `<path d="${pth(pHi, c.X, c.Y)}" fill="none" stroke="${C.navy}" stroke-width="1.8" stroke-dasharray="4 3"/>`;
      s += `<path d="${pth(pLo, c.X, c.Y)}" fill="none" stroke="${C.emerald}" stroke-width="2.8"/>`;
      s += `<line x1="${c.X(n).toFixed(1)}" x2="${c.X(n).toFixed(1)}" y1="${c.Y(cur.hi).toFixed(1)}" y2="${c.Y(cur.lo).toFixed(1)}" stroke="${C.ink}" stroke-width="1.6"/>`;
      s += `<circle cx="${c.X(n).toFixed(1)}" cy="${c.Y(cur.lo).toFixed(1)}" r="5.8" fill="${beatsCoin ? C.emerald : C.crimson}" stroke="#fff" stroke-width="1.5"/>`;
      s += `<text x="${c.m.l}" y="12" style="font-size:10px">Exact 95% Wilson CI for observed ${pPct}% win rate across n blind A/B pairs</text>`;
      svg.innerHTML = s;

      return {
        readout: `${fmtFix(cur.lo, 1)}% LCB`, value: cur.lo,
        tag: beatsCoin ? `beats 50% coin flip (+${fmtFix(cur.lo - 50, 1)} pt 95% lower bound)` : `noise risk! 95% CI dips below 50% (${fmtFix(cur.lo, 1)}%)`,
        tagCls: beatsCoin ? "ok" : "warn",
        insight: `A ${pPct}% win rate on n=${n} blind held-out A/B pairs yields a 95% Wilson interval of [${fmtFix(cur.lo, 1)}%, ${fmtFix(cur.hi, 1)}%]. ${beatsCoin ? "Lower bound clears 50%." : "Collect more held-out pairs before trusting this checkpoint."}`,
        kv: [["95% lower bound", `${fmtFix(cur.lo, 1)}%`], ["95% upper bound", `${fmtFix(cur.hi, 1)}%`], ["Observed wins", `${Math.round((n * pPct) / 100)} / ${n}`], ["Beats 50%?", beatsCoin ? "Yes (p < 0.05)" : "Not yet"]],
      };
    },

    testtime(svg, [R, K]) {
      const B = 32, Lp = 1000, Tout = 200 + R;
      const calcCost = (mod, rVal, kVal) => {
        const to = 200 + rVal, Wg = mod === 8 ? 16 : 140, kvB = mod === 8 ? 131072 : 327680, bw = mod === 8 ? 3350 : 13400, rate = mod === 8 ? 2.5 : 10.0;
        const hbmGb = kVal * to * (Wg / B + ((Lp + 0.5 * to) * kvB) / 1e9);
        const latS = (to * (Wg + (B * (Lp + 0.5 * to) * kvB) / 1e9)) / bw;
        const cents = (hbmGb / bw / 3600) * rate * 100;
        const kvShare = ((((Lp + 0.5 * to) * kvB) / 1e9) / (Wg / B + ((Lp + 0.5 * to) * kvB) / 1e9)) * 100;
        const vramGb = Wg + (B * (Lp + to) * kvB) / 1e9;
        return { cents, latS, hbmGb, kvShare, vramGb };
      };
      const base70 = calcCost(70, 0, 1);
      const cur8 = calcCost(8, R, K);
      const ratio = cur8.cents / base70.cents;

      const c = chart(svg, { x0: 0, x1: 16, y0: -2.8, y1: 0.2, xt: [0, 4, 8, 12, 16], xl: (v) => v + "k", yt: [-2, -1, 0], yl: (v) => (v === -2 ? "0.01¢" : v === -1 ? "0.1¢" : "1¢"), ml: 48, mr: 16, mt: 20, mb: 28 });
      let s = c.s;
      const y70 = c.Y(Math.log10(base70.cents));
      s += `<line x1="${c.m.l}" x2="${c.W - c.m.r}" y1="${y70.toFixed(1)}" y2="${y70.toFixed(1)}" stroke="${C.navy}" stroke-width="2" stroke-dasharray="5 3"/>`;
      s += `<text x="${(c.W - c.m.r - 4).toFixed(1)}" y="${(y70 - 5).toFixed(1)}" text-anchor="end" class="k" style="fill:${C.navy};font-size:10px">70B single-shot (${base70.cents.toFixed(4)}¢)</text>`;
      const pts8 = [];
      for (let rk = 0; rk <= 16; rk += 0.4) pts8.push([rk, Math.max(-2.78, Math.min(0.18, Math.log10(calcCost(8, rk * 1000, K).cents)))]);
      s += `<path d="${pth(pts8, c.X, c.Y)}" fill="none" stroke="${C.ochre}" stroke-width="2.8"/>`;
      const ux = c.X(R / 1000), uy = c.Y(Math.max(-2.78, Math.min(0.18, Math.log10(cur8.cents))));
      s += `<circle cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" r="6" fill="${cur8.vramGb > 80 ? C.crimson : C.ochre}" stroke="#fff" stroke-width="1.6"/>`;
      s += `<text x="${c.m.l}" y="12" style="font-size:10px">Y: serving cost / query (¢, log) vs. X: reasoning chain R (K=${K})</text>`;
      svg.innerHTML = s;

      return {
        readout: `${cur8.cents.toFixed(4)}¢ / q`, value: cur8.cents,
        tag: cur8.vramGb > 80 ? `8B replica OOM (${fmtFix(cur8.vramGb, 1)} > 80 GB)! ${fmtFix(ratio, 1)}× 70B cost` : `${fmtFix(ratio, 2)}× 70B single-shot cost (${fmtFix(cur8.latS, 1)} s)`,
        tagCls: cur8.cents <= base70.cents && cur8.vramGb <= 80 ? "ok" : "warn",
        insight: `8B thinking ${fmt(R, 0)} tokens × ${K} rollouts moves ${(cur8.hbmGb / 1000).toFixed(2)} TB of HBM traffic (${fmtFix(cur8.kvShare, 1)}% KV cache) vs. ${base70.cents.toFixed(4)}¢ for instant 70B.`,
        kv: [["8B thinker cost", `${cur8.cents.toFixed(4)}¢`], ["70B instant cost", `${base70.cents.toFixed(4)}¢`], ["Replica VRAM (B=32)", `${fmtFix(cur8.vramGb, 1)} GB`], ["Latency / query", `${fmtFix(cur8.latS, 1)} s`]],
      };
    },

    /* ---------- GUIDE 6: HOW TO PRETRAIN YOUR DRAGON (5 LABS) ---------- */
    dragon_corpus(svg, [nM, uPapers, uBase]) {
      const targetM = 20 * nM, uTot = uPapers + uBase, passes = targetM / uTot, RD = 15.0;
      const dEff = passes <= 1.0 ? targetM : uTot * (1.0 + RD * (1.0 - Math.exp(-(passes - 1.0) / RD)));
      const fillPct = (100 * Math.min(dEff, targetM)) / targetM;
      // Only the 193 of 214 papers in the train split are repeated in the cooldown.
      const coolEp = uBase > 0 ? (0.1 * 0.1 * targetM) / ((uPapers * 193) / 214) : passes;

      const c = chart(svg, { x0: 0, x1: 2500, y0: 0, y1: 2500, xt: [0, 500, 1000, 1500, 2000, 2500], xl: (v) => (v === 0 ? "0" : v >= 1000 ? (v / 1000).toFixed(1) + "B" : v + "M"), yt: [0, 500, 1000, 1500, 2000, 2500], yl: (v) => (v === 0 ? "0" : v >= 1000 ? (v / 1000).toFixed(1) + "B" : v + "M"), ml: 44, mr: 16, mt: 20, mb: 28 });
      let s = c.s;
      s += `<line x1="${c.X(0)}" y1="${c.Y(0)}" x2="${c.X(2500)}" y2="${c.Y(2500)}" stroke="${C.emerald}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
      const pts = [];
      for (let d = 0; d <= 2500; d += 50) {
        const pp = d / uTot;
        const de = pp <= 1 ? d : uTot * (1 + RD * (1 - Math.exp(-(pp - 1) / RD)));
        pts.push([d, Math.min(2500, de)]);
      }
      s += `<path d="${pth(pts, c.X, c.Y)}" fill="none" stroke="${C.navy}" stroke-width="2.6"/>`;
      s += `<circle cx="${c.X(Math.min(2500, targetM)).toFixed(1)}" cy="${c.Y(Math.min(2500, dEff)).toFixed(1)}" r="6" fill="${passes <= 4 ? C.emerald : C.crimson}" stroke="#fff" stroke-width="1.6"/>`;
      s += `<text x="${c.m.l}" y="12" style="font-size:10px">Y: Muennighoff effective tokens vs. X: Chinchilla target (20×N)</text>`;
      svg.innerHTML = s;

      return {
        readout: `${passes >= 100 ? fmt(passes, 0) : fmtFix(passes, 2)} passes`, value: passes,
        tag: passes <= 4 ? `clean Stage-1 base (${fmtFix(coolEp, 1)} paper epochs in Stage-2 WSD)` : `severe repetition (${fmtFix(fillPct, 1)}% effective Chinchilla fill)`,
        tagCls: passes <= 4 ? "ok" : "warn",
        insight: `A ${nM}M Dragon wants ${fmt(targetM, 0)}M Chinchilla tokens against ${fmtFix(uTot, 2)}M unique tokens (${fmtFix(fillPct, 1)}% effective saturation).`,
        kv: [["Chinchilla target", `${fmt(targetM, 0)}M tok`], ["Unique pool", `${fmtFix(uTot, 2)}M tok`], ["Effective tokens", `${fmtFix(dEff, 1)}M tok`], ["Stage-2 paper ep", `${fmtFix(coolEp, 1)}×`]],
      };
    },

    dragon_vocab(svg, [V, d], toggles) {
      const tied = toggles.tied !== false;
      const backbone = 122 * d * d + 25 * d;
      const emb = (tied ? 1 : 2) * V * d;
      const total = backbone + emb;
      const embShare = (100 * emb) / total;
      const bpi = V <= 65536 ? 2 : 4;
      const shardGb = (bpi * 1.714e9) / 1e9;
      const logitsGb = (8 * 1024 * V * 8) / 1e9;
      // Rough line through the measured 2,048-entry tokenizer (3.16) and our 3.6 guess at 16,384.
      const estBpt = 3.16 + 0.147 * Math.log2(V / 2048);

      const W = svg.clientWidth || 460, px = 12, bw = W - px * 2;
      let s = "";
      s += `<text x="${px}" y="18" class="k" style="font-size:11px">Dragon parameter split @ V=${fmt(V, 0)}, d=${d} (${tied ? "tied" : "untied"}): ${(total / 1e6).toFixed(1)}M total</text>`;
      const wE = (embShare / 100) * bw;
      s += `<rect x="${px}" y="28" width="${Math.max(4, wE).toFixed(1)}" height="36" rx="5" fill="${C.violet}"/>`;
      s += `<rect x="${(px + wE + 2).toFixed(1)}" y="28" width="${Math.max(4, bw - wE - 2).toFixed(1)}" height="36" rx="5" fill="${C.navy}"/>`;
      if (wE > 55) s += `<text x="${(px + wE / 2).toFixed(1)}" y="50" text-anchor="middle" style="fill:#fff;stroke:none;font:700 10.5px JetBrains Mono,monospace">Emb ${fmtFix(embShare, 1)}%</text>`;
      if (bw - wE > 70) s += `<text x="${(px + wE + (bw - wE) / 2).toFixed(1)}" y="50" text-anchor="middle" style="fill:#fff;stroke:none;font:700 10.5px JetBrains Mono,monospace">Layers ${(backbone / 1e6).toFixed(1)}M</text>`;

      // Bar 2: Unchunked logits @ B=8, S=1024 vs 8 GB wall
      const y2 = 112, maxL = Math.max(9.0, logitsGb * 1.1);
      s += `<text x="${px}" y="${y2 - 8}" class="k" style="font-size:11px">Unchunked logit + grad peak (B=8, S=1,024) vs. 8.0 GB GPU</text>`;
      s += `<text x="${W - px}" y="${y2 - 8}" text-anchor="end" style="fill:${logitsGb > 4 ? C.crimson : C.emerald};stroke:none;font:700 11px JetBrains Mono,monospace">${fmtFix(logitsGb, 2)} GB</text>`;
      s += `<rect x="${px}" y="${y2}" width="${bw.toFixed(1)}" height="28" rx="5" fill="${C.track}"/>`;
      s += `<rect x="${px}" y="${y2}" width="${Math.min(bw, (logitsGb / maxL) * bw).toFixed(1)}" height="28" rx="5" fill="${logitsGb > 4 ? C.crimson : C.ochre}"/>`;
      const x8 = px + (8.0 / maxL) * bw;
      s += `<line x1="${x8.toFixed(1)}" x2="${x8.toFixed(1)}" y1="${y2 - 5}" y2="${y2 + 38}" stroke="${C.crimson}" stroke-width="2" stroke-dasharray="4 3"/>`;

      // Bottom card
      s += `<rect x="${px}" y="176" width="${bw.toFixed(1)}" height="64" rx="8" fill="#F5F6F0" stroke="${C.grid}"/>`;
      s += `<text x="${px + 12}" y="200" style="fill:${bpi === 2 ? C.emerald : C.crimson};stroke:none;font:700 12.5px JetBrains Mono,monospace">${bpi === 2 ? "uint16 shard (2 B/tok)" : "uint32 shard (4 B/tok — past 65,536 cliff!)"} · 1.71B tok = ${fmtFix(shardGb, 2)} GB</text>`;
      s += `<text x="${px + 12}" y="222" style="fill:${C.muted};stroke:none;font:500 11px Manrope,sans-serif">Rough ML-prose density ~${fmtFix(estBpt, 2)} bytes/token (${fmt(emb / 1e6, 2)}M embedding weights)</text>`;
      svg.innerHTML = s;

      return {
        readout: `${fmtFix(embShare, 2)}% emb`, value: embShare,
        tag: bpi === 2 && embShare <= 22 ? `lean uint16 sweet spot (${(total / 1e6).toFixed(1)}M total)` : `${bpi === 4 ? "uint32 penalty + " : ""}${fmtFix(embShare, 1)}% eaten by vocab`,
        tagCls: bpi === 2 && embShare <= 22 ? "ok" : "warn",
        insight: `At V=${fmt(V, 0)} and d=${d} (${tied ? "tied" : "untied"}), embeddings take ${(emb / 1e6).toFixed(2)}M of ${(total / 1e6).toFixed(2)}M total weights and ${fmtFix(logitsGb, 2)} GB of unchunked logits.`,
        kv: [["Embedding share", `${fmtFix(embShare, 2)}%`], ["Total params", `${(total / 1e6).toFixed(2)}M`], ["Shard dtype", bpi === 2 ? "uint16" : "uint32"], ["Unchunked logits", `${fmtFix(logitsGb, 2)} GB`]],
      };
    },

    dragon_vram(svg, [B, S, vK], toggles) {
      // Exact BF16 estimator from open-pretrain/scripts/dragon_train.py (dragon-8gb: L=12, d=640, d_ff=2752, overhead=0.80 GB, chunkCE=256)
      const muon = toggles.muon !== false, ckpt = toggles.ckpt !== false, chunkCe = toggles.chunk_ce !== false;
      const V = vK * 1024, L = 12, d = 640, dFf = 2752, muonN = 75202560, normsN = 17536, embN = V * d, adamN = embN + normsN;
      const staticGb = muon ? (muonN * 12 + adamN * 16) / 1e9 : ((muonN + adamN) * 16) / 1e9;
      const layerAct = (B * S * (10 * d + 3 * dFf) * 2) / 1e9;
      const actGb = ckpt ? (L * B * S * d * 2) / 1e9 + layerAct : L * layerAct;
      const logitRows = chunkCe ? Math.min(B * S, 256) : B * S;
      const logitsGb = (2 * logitRows * V * 4) / 1e9;
      const ovhGb = 0.80;
      const peakGb = staticGb + actGb + logitsGb + ovhGb;
      const oom = peakGb > 8.0;

      const W = svg.clientWidth || 460, px = 12, bw = W - px * 2, cap = Math.max(9.0, peakGb * 1.08);
      let s = "";
      s += `<text x="${px}" y="18" class="k" style="font-size:11px">8.0 GB VRAM Ledger (dragon-8gb 85.7M, B=${B}, S=${S}, V=${vK}K, BF16)</text>`;
      const y1 = 30, bh = 38;
      s += `<rect x="${px}" y="${y1}" width="${bw.toFixed(1)}" height="${bh}" rx="6" fill="${C.track}"/>`;
      let xOff = px;
      [[staticGb, C.navy, "Static"], [actGb, C.emerald, "Act"], [logitsGb, C.violet, "Logits"], [ovhGb, C.ochre, "Runtime"]].forEach(([val, col, lbl]) => {
        const sw = Math.max(3, (val / cap) * bw);
        s += `<rect x="${xOff.toFixed(1)}" y="${y1}" width="${Math.max(2, sw - 1.5).toFixed(1)}" height="${bh}" rx="4" fill="${col}"/>`;
        if (sw > 44) s += `<text x="${(xOff + sw / 2).toFixed(1)}" y="${y1 + 23}" text-anchor="middle" style="fill:#fff;stroke:none;font:700 10px JetBrains Mono,monospace">${lbl}</text>`;
        xOff += sw;
      });
      const xWall = px + (8.0 / cap) * bw;
      s += `<line x1="${xWall.toFixed(1)}" x2="${xWall.toFixed(1)}" y1="${y1 - 6}" y2="${y1 + bh + 18}" stroke="${C.crimson}" stroke-width="2.2" stroke-dasharray="4 3"/>`;
      s += `<text x="${(xWall - 4).toFixed(1)}" y="${y1 + bh + 16}" text-anchor="end" class="k" style="fill:${C.crimson};font-size:10px">8.0 GB OOM WALL</text>`;

      [["1. Static state (" + (muon ? "Hybrid Muon" : "AdamW") + ")", staticGb, C.navy], ["2. Activations (" + (ckpt ? "Block ckpt" : "Uncheckpointed") + ")", actGb, C.emerald], ["3. Logits + CE (" + (chunkCe ? "Chunked 256" : "Unchunked [B,S,V]") + ")", logitsGb, C.violet], ["4. CUDA/MPS runtime overhead", ovhGb, C.ochre]].forEach(([lbl, val, col], i) => {
        const yy = 114 + i * 38;
        s += `<text x="${px}" y="${yy}" style="fill:${C.ink};stroke:none;font:500 11px Manrope,sans-serif">${lbl}</text>`;
        s += `<text x="${W - px}" y="${yy}" text-anchor="end" style="fill:${col};stroke:none;font:700 11px JetBrains Mono,monospace">${fmtFix(val, 2)} GB</text>`;
        s += `<rect x="${px}" y="${yy + 6}" width="${bw.toFixed(1)}" height="12" rx="3" fill="${C.track}"/>`;
        s += `<rect x="${px}" y="${yy + 6}" width="${Math.min(bw, (val / Math.max(8, peakGb)) * bw).toFixed(1)}" height="12" rx="3" fill="${col}"/>`;
      });
      svg.innerHTML = s;

      return {
        readout: `${fmtFix(peakGb, 2)} GB`, value: peakGb,
        tag: oom ? `OOM! exceeds 8.0 GB by +${fmtFix(peakGb - 8.0, 2)} GB` : `fits cleanly (+${fmtFix(8.0 - peakGb, 2)} GB headroom, BF16 modeled)`,
        tagCls: oom ? "warn" : "ok",
        insight: `Exact estimate_vram_gb() model from scripts/dragon_train.py (0.80 GB runtime overhead, 256-tok chunked CE). Pick the stress test, then turn Checkpointing and Chunked CE off to trigger OOM.`,
        kv: [["Static state", `${fmtFix(staticGb, 2)} GB`], ["Activations", `${fmtFix(actGb, 2)} GB`], ["Logits + CE", `${fmtFix(logitsGb, 2)} GB`], ["8 GB headroom", `${oom ? "−" : "+"}${fmtFix(Math.abs(8.0 - peakGb), 2)} GB`]],
      };
    },

    dragon_loop(svg, [B, accum, tfS]) {
      // Exact dragon-8gb Chinchilla projection from runs/dragon_specs.json (N=85,705,856; 20N=1.7141B; 6N=514.2M FLOPs/tok)
      const S = 1024, N = 85705856, dChin = 20 * N, flopsTok = 6 * N;
      const tokPerStep = B * accum * S;
      const totalSteps = Math.ceil(dChin / tokPerStep);
      const tokPerSec = (tfS * 1e12) / flopsTok;
      const stepSec = tokPerStep / tokPerSec;
      const chinHrs = dChin / tokPerSec / 3600;
      const actMb = (12 * B * S * 640 * 2 + B * S * (10 * 640 + 3 * 2752) * 2) / 1e6;
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, px = 12, bw = W - px * 2;
      let s = "";

      // Panel A (top): Gradient accumulation visual (accum micro-trips -> 1 optimizer step)
      s += `<text x="${px}" y="15" class="k" style="font-size:10.5px">1. Gradient accumulation: ${accum} micro-trips × ${fmt(B * S, 0)} tok = ${fmt(tokPerStep, 0)} tok/step (same ${fmt(actMb, 0)} MB slab!)</text>`;
      const nBoxes = Math.min(16, accum), boxGap = 3, boxW = (bw - 88 - boxGap * (nBoxes - 1)) / nBoxes;
      for (let i = 0; i < nBoxes; i++) {
        const bx = px + i * (boxW + boxGap);
        s += `<rect x="${bx.toFixed(1)}" y="26" width="${Math.max(4, boxW).toFixed(1)}" height="28" rx="3" fill="${C.emerald}" opacity="${0.45 + 0.55 * ((i + 1) / nBoxes)}"/>`;
      }
      const xStep = px + bw - 76;
      s += `<rect x="${xStep.toFixed(1)}" y="24" width="76" height="32" rx="5" fill="${C.navy}"/>`;
      s += `<text x="${(xStep + 38).toFixed(1)}" y="44" text-anchor="middle" style="fill:#fff;stroke:none;font:700 9.5px JetBrains Mono,monospace">1 STEP</text>`;
      s += `<text x="${px}" y="70" style="fill:${C.muted};stroke:none;font:500 9.5px Manrope,sans-serif">Summing gradients in place averages all ${accum} micro-batches identically to a ${accum}-GPU cluster.</text>`;

      // Panel B (bottom): Two-stage WSD curve
      const ml = 42, mr = 16, mt = 104, mb = 26;
      const X = (v) => ml + (v / 100) * (W - ml - mr), Y = (v) => H - mb - (v / 1.15) * (H - mt - mb);
      s += `<text x="${ml}" y="94" class="k" style="font-size:10.5px">2. dragon-8gb WSD schedule · ${fmtFix(stepSec, 2)} s/step · ${fmtFix(chinHrs, 1)}h projected Chinchilla</text>`;
      [0, 0.5, 1.0].forEach((yv) => { s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y(yv).toFixed(1)}" y2="${Y(yv).toFixed(1)}"/><text x="${ml - 6}" y="${(Y(yv) + 3.5).toFixed(1)}" text-anchor="end">${Math.round(yv * 100)}%</text>`; });
      [0, 25, 50, 75, 90, 100].forEach((xv) => s += `<text x="${X(xv).toFixed(1)}" y="${H - mb + 15}" text-anchor="middle">${xv}%</text>`);
      s += `<rect x="${X(3).toFixed(1)}" y="${mt}" width="${(X(90) - X(3)).toFixed(1)}" height="${H - mb - mt}" fill="${C.emerald}" opacity=".09"/>`;
      s += `<rect x="${X(90).toFixed(1)}" y="${mt}" width="${(X(100) - X(90)).toFixed(1)}" height="${H - mb - mt}" fill="${C.ochre}" opacity=".16"/>`;
      const pts = [];
      for (let p = 0; p <= 100; p += 1) {
        const lr = p < 3 ? p / 3 : p <= 90 ? 1.0 : Math.max(0.05, 1.0 - 0.95 * Math.sqrt((p - 90) / 10));
        pts.push([p, lr]);
      }
      s += `<path d="${pth(pts, X, Y)}" fill="none" stroke="${C.navy}" stroke-width="2.8"/>`;
      s += `<text x="${X(46).toFixed(1)}" y="${Y(0.55).toFixed(1)}" text-anchor="middle" class="k" style="fill:${C.emerald};font-size:10px">Stage 1: Open base plateau (90%)</text>`;
      s += `<text x="${(X(95)).toFixed(1)}" y="${Y(0.22).toFixed(1)}" text-anchor="end" class="k" style="fill:${C.ochre};font-size:9.5px">Stage 2: anneal</text>`;
      svg.innerHTML = s;

      return {
        readout: `${fmt(tokPerStep, 0)} tok/step`, value: tokPerStep,
        tag: `${fmtFix(chinHrs, 1)}h projected Chinchilla @ ${tfS} TF/s (act ${fmt(actMb, 0)} MB)`,
        tagCls: tokPerStep >= 65536 ? "ok" : "warn",
        insight: `Micro-batch ${B} × ${accum} accum steps × 1,024 = ${fmt(tokPerStep, 0)} global tokens/step (${fmt(totalSteps, 0)} total steps; projected Stage-2 cooldown ${fmtFix(0.1 * chinHrs, 1)}h).`,
        kv: [["Global batch", `${fmt(tokPerStep, 0)} tok`], ["Total steps", fmt(totalSteps, 0)], ["Projected rate", `${fmtFix(tokPerSec / 1000, 1)}k tok/s`], ["Micro-batch act", `${fmt(actMb, 0)} MB`]],
      };
    },

    dragon_eval(svg, [ce, bpt, ep]) {
      const bpb = ce / Math.LN2 / bpt;
      const ppl = Math.exp(ce);
      const tr = (e) => 0.22 + 1.25 * Math.pow(e, -0.48);
      const valWsd = (e) => 0.88 + 0.65 * Math.pow(e, -0.55) + 0.0025 * Math.max(0, e - 8);
      const valOver = (e) => 1.08 + 0.55 * Math.pow(e, -0.45) + 0.018 * Math.pow(Math.max(0, e - 5), 1.15);
      const W = svg.clientWidth || 460, H = svg.clientHeight || 348, px = 12, bw = W - px * 2, narrow = W < 380;
      let s = "";

      // Panel A (top): Unit conversion pipeline nats -> bits/tok -> bits/byte
      s += `<text x="${px}" y="15" class="k" style="font-size:10.5px">1. Exact unit conversion: why Bits Per Byte beats raw cross-entropy across tokenizers</text>`;
      const gap = 6, cw = (bw - gap * 2) / 3;
      [
        ["Raw loss (nats)", `${fmtFix(ce, 2)} nats/tok`, "base-e surprise", C.navy],
        ["÷ ln(2) = 0.6931", `${fmtFix(ce / Math.LN2, 2)} bits/tok`, "base-2 yes/no bits", C.violet],
        [`÷ ${fmtFix(bpt, 2)} B/tok`, `${fmtFix(bpb, 3)} BPB`, "tokenizer-invariant!", C.emerald],
      ].forEach(([t1, val, sub, col], i) => {
        const cx = px + i * (cw + gap);
        s += `<rect x="${cx.toFixed(1)}" y="24" width="${cw.toFixed(1)}" height="54" rx="6" fill="#F5F6F0" stroke="${col}" stroke-width="1.3"/>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="39" style="fill:${col};stroke:none;font:700 ${narrow ? 8.5 : 9.5}px JetBrains Mono,monospace">${t1}</text>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="56" style="fill:${C.ink};stroke:none;font:700 ${narrow ? 10 : 11.5}px JetBrains Mono,monospace">${val}</text>`;
        s += `<text x="${(cx + 7).toFixed(1)}" y="71" style="fill:${C.muted};stroke:none;font:500 9px Manrope,sans-serif">${sub}</text>`;
      });

      // Panel B (bottom): Generalization gap curves
      const ml = 40, mr = 16, mt = 108, mb = 26;
      const X = (v) => ml + ((v - 1) / 39) * (W - ml - mr), Y = (v) => H - mb - ((v - 0.2) / 2.0) * (H - mt - mb);
      s += `<text x="${ml}" y="98" class="k" style="font-size:10.5px">2. Illustrative train vs. held-out BPB (WSD stays flat; papers-only memorizes &amp; bends up)</text>`;
      [0.5, 1.0, 1.5, 2.0].forEach((yv) => { s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${Y(yv).toFixed(1)}" y2="${Y(yv).toFixed(1)}"/><text x="${ml - 6}" y="${(Y(yv) + 3.5).toFixed(1)}" text-anchor="end">${yv.toFixed(1)}</text>`; });
      [1, 4, 10, 20, 30, 40].forEach((xv) => s += `<text x="${X(xv).toFixed(1)}" y="${H - mb + 15}" text-anchor="middle">${xv}ep</text>`);
      const pT = [], pW = [], pO = [];
      for (let e = 1; e <= 40; e += 1) { pT.push([e, tr(e)]); pW.push([e, valWsd(e)]); pO.push([e, Math.min(2.15, valOver(e))]); }
      s += `<path d="${pth(pT, X, Y)}" fill="none" stroke="${C.emerald}" stroke-width="2.2"/>`;
      s += `<path d="${pth(pW, X, Y)}" fill="none" stroke="${C.navy}" stroke-width="2.6"/>`;
      s += `<path d="${pth(pO, X, Y)}" fill="none" stroke="${C.crimson}" stroke-width="2.2" stroke-dasharray="5 3"/>`;
      s += `<line x1="${X(ep).toFixed(1)}" x2="${X(ep).toFixed(1)}" y1="${mt}" y2="${Y(0.2)}" stroke="${C.muted}" stroke-dasharray="2 3"/>`;
      s += `<circle cx="${X(ep).toFixed(1)}" cy="${Y(Math.max(0.25, Math.min(2.15, bpb))).toFixed(1)}" r="6" fill="${C.ochre}" stroke="#fff" stroke-width="1.6"/>`;
      svg.innerHTML = s;

      return {
        readout: `${fmtFix(bpb, 3)} BPB`, value: bpb,
        tag: bpb < 1.0 ? `strong compression (ppl ${fmtFix(ppl, 1)})` : `higher bits/byte despite ${fmtFix(ce, 2)} nats CE`,
        tagCls: bpb < 1.0 && ep <= 8 ? "ok" : "warn",
        insight: `Raw CE of ${fmtFix(ce, 2)} nats at ${fmtFix(bpt, 2)} B/tok equals ${fmtFix(bpb, 3)} bits/byte (${fmtFix(ce / Math.LN2, 2)} bits/tok). Always compare tokenizers in BPB, never raw nats.`,
        kv: [["Held-out BPB", `${fmtFix(bpb, 3)} b/B`], ["Bits / token", `${fmtFix(ce / Math.LN2, 2)} b/t`], ["Perplexity", fmtFix(ppl, 2)], ["Paper epochs", `${ep} ep`]],
      };
    },
  };

  const urlParams = new URLSearchParams(location.search);

  /* =====================================================================
     3A. SKIM MODE TOGGLE, PER-PART EXPAND, LOCAL PROGRESS & GUIDES INDEX
     ===================================================================== */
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

  // Hydrate Resume learning & per-card progress on /guides/ index
  const resumeBtn = document.getElementById("guides-resume-btn");
  const progressMeta = document.getElementById("guides-progress-meta");
  if (resumeBtn && progress) {
    const summary = progress.getSummary();
    if (summary.lastGuide) {
      resumeBtn.href = progress.resolveGuideHref("", summary.lastGuide);
      resumeBtn.textContent = `Resume: ${summary.lastGuide.title} →`;
      // A returning reader's main action is to resume, so the filled button moves there.
      resumeBtn.classList.add("primary");
      document.querySelector("#guide-start-bar .btn:not(.resume-cta)").classList.remove("primary");
      resumeBtn.removeAttribute("title");
    } else {
      resumeBtn.href = "pretraining/";
      resumeBtn.textContent = "Resume learning";
      resumeBtn.title = "No saved progress yet — starts at Guide 01";
    }
    if (progressMeta && summary.hasProgress) {
      const parts = [];
      if (summary.labCount > 0) parts.push(`${summary.labCount} lab${summary.labCount === 1 ? "" : "s"}`);
      if (summary.quizCount > 0) parts.push(`${summary.quizCount} check${summary.quizCount === 1 ? "" : "s"}`);
      if (summary.bookmarkCount > 0) parts.push(`${summary.bookmarkCount} saved paper${summary.bookmarkCount === 1 ? "" : "s"}`);
      if (parts.length) {
        progressMeta.textContent = `${parts.join(" · ")} (local)`;
        progressMeta.hidden = false;
      }
    }
  }
  if (progress) {
    for (const card of document.querySelectorAll("[data-guide-card]")) {
      const slug = card.dataset.guideCard;
      const total = Number(card.dataset.guideTotal) || 0;
      const stats = progress.guideStats(slug);
      const pill = card.querySelector("[data-chapter-progress]");
      if (!pill) continue;
      if (stats.labs > 0 || stats.quizzes > 0 || stats.isLast) {
        const bits = [];
        if (stats.labs > 0) bits.push(total > 0 ? `${stats.labs}/${total} labs` : `${stats.labs} labs`);
        if (stats.quizzes > 0) bits.push(`${stats.quizzes} check${stats.quizzes === 1 ? "" : "s"}`);
        if (!bits.length && stats.isLast) bits.push("Last read");
        pill.textContent = bits.join(" · ");
        pill.hidden = false;
      }
    }
  }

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

  for (const btn of document.querySelectorAll("[data-skim-expand]")) {
    btn.addEventListener("click", () => {
      const col = btn.closest(".prose-col");
      if (!col) return;
      const expanded = col.classList.toggle("expanded");
      btn.setAttribute("aria-expanded", String(expanded));
      btn.textContent = expanded ? "Hide full explanation ↑" : "Read full explanation ↓";
    });
  }

  const labProgressEl = document.querySelector("[data-lab-progress]");
  const allLabsOnPage = [...document.querySelectorAll(".tool.lab")];
  const validLabIds = new Set(allLabsOnPage.map((el) => el.id).filter(Boolean));
  const totalLabsOnPage = labProgressEl
    ? Number(labProgressEl.dataset.total) || validLabIds.size
    : validLabIds.size;
  const exploredLabs = new Set();

  const renderLabProgress = () => {
    if (!labProgressEl) return;
    labProgressEl.textContent = `${exploredLabs.size} / ${totalLabsOnPage} labs`;
    labProgressEl.classList.toggle("all-done", totalLabsOnPage > 0 && exploredLabs.size >= totalLabsOnPage);
  };

  const markLabExplored = (key, persist = true) => {
    if (!key || !validLabIds.has(key)) return;
    const labEl = document.getElementById(key);
    if (labEl) labEl.classList.add("explored");
    const tocLink = document.querySelector(`nav.toc a[href="#sec-${key}"]`);
    if (tocLink) tocLink.classList.add("lab-done");
    if (!exploredLabs.has(key)) {
      exploredLabs.add(key);
      renderLabProgress();
    }
    if (persist && progress && guideSlug) {
      progress.markLab(guideSlug, key);
    }
  };

  if (progress && guideSlug) {
    for (const savedLab of progress.getLabs(guideSlug)) {
      markLabExplored(savedLab, false);
    }
  }

  for (const lab of allLabsOnPage) {
    const fn = LABS[lab.id];
    if (!fn) continue;
    const fields = [...lab.querySelectorAll('input[type="range"]')];
    const toggleBtns = [...lab.querySelectorAll("[data-toggle]")];
    const svg = lab.querySelector(".lab-svg");
    const readout = lab.querySelector(".readout");
    const tag = lab.querySelector(".tag");
    const insight = lab.querySelector(".insight");
    const kvEl = lab.querySelector(".kv");
    const presets = [...lab.querySelectorAll("[data-preset]")];
    let lastRes = null;

    const getToggles = () => {
      const obj = {};
      toggleBtns.forEach((b) => { obj[b.dataset.toggle] = b.getAttribute("aria-pressed") === "true"; });
      return obj;
    };

    const buildShareUrl = () => {
      const u = new URL(location.href);
      u.search = "";
      u.searchParams.set("lab", lab.id);
      u.searchParams.set("v", fields.map((f) => f.value).join(","));
      if (toggleBtns.length) {
        u.searchParams.set(
          "t",
          toggleBtns.map((b) => `${b.dataset.toggle}:${b.getAttribute("aria-pressed") === "true" ? 1 : 0}`).join(","),
        );
      }
      u.hash = lab.id;
      return u.toString();
    };

    // Restore shared scenario from ?lab=<key>&v=...&t=... on page load
    if (urlParams.get("lab") === lab.id) {
      const vParam = urlParams.get("v");
      if (vParam) {
        const vals = vParam.split(",");
        fields.forEach((f, i) => {
          if (vals[i] !== undefined) {
            const num = Number(vals[i]);
            const lo = Number(f.min), hi = Number(f.max);
            if (Number.isFinite(num)) {
              f.value = String(Math.min(hi, Math.max(lo, num)));
            }
          }
        });
      }
      const tParam = urlParams.get("t");
      if (tParam) {
        const tMap = {};
        tParam.split(",").forEach((pair) => {
          const [tk, tv] = pair.split(":");
          if (tk) tMap[tk] = tv === "1" || tv === "true";
        });
        toggleBtns.forEach((b) => {
          if (b.dataset.toggle in tMap) {
            b.setAttribute("aria-pressed", tMap[b.dataset.toggle] ? "true" : "false");
          }
        });
      }
    }

    const update = () => {
      fields.forEach((f) => {
        const out = f.parentElement.querySelector("output");
        if (out) {
          const dec = f.step && f.step.includes(".") ? (f.step.split(".")[1].length > 1 ? 2 : 1) : 0;
          out.textContent = fmt(f.valueAsNumber, dec) + (f.dataset.unit || "");
        }
      });
      const res = fn(svg, fields.map((f) => f.valueAsNumber), getToggles());
      lastRes = res;
      readout.textContent = res.readout;
      readout.dataset.value = res.value;
      if (tag) {
        tag.textContent = res.tag;
        tag.className = "tag " + (res.tagCls || "");
      }
      if (insight) insight.textContent = res.insight;
      if (kvEl && res.kv) kvEl.innerHTML = kvHtml(res.kv);
    };

    fields.forEach((f) => f.addEventListener("input", () => {
      presets.forEach((b) => b.setAttribute("aria-pressed", "false"));
      update();
      markLabExplored(lab.id);
    }));

    toggleBtns.forEach((b) => {
      b.onclick = () => {
        b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
        update();
        markLabExplored(lab.id);
      };
    });

    presets.forEach((btn) => {
      btn.onclick = () => {
        const vals = btn.dataset.preset.split(",");
        fields.forEach((f, i) => { if (vals[i] !== undefined) f.value = vals[i]; });
        presets.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        update();
        markLabExplored(lab.id);
      };
    });

    const reset = lab.querySelector(".reset");
    if (reset) {
      reset.onclick = () => {
        fields.forEach((f) => { f.value = f.defaultValue; });
        toggleBtns.forEach((b) => { b.setAttribute("aria-pressed", b.dataset.default || "true"); });
        presets.forEach((b) => b.setAttribute("aria-pressed", "false"));
        update();
      };
    }

    const copyBtn = lab.querySelector(".copy-link");
    if (copyBtn) {
      copyBtn.onclick = async () => {
        const shareUrl = buildShareUrl();
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareUrl);
          } else {
            throw new Error("no clipboard api");
          }
        } catch {
          try {
            const ta = document.createElement("textarea");
            ta.value = shareUrl;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
          } catch {
            // graceful no-op in restricted contexts
          }
        }
        copyBtn.textContent = "Copied link";
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.textContent = "Copy link";
          copyBtn.classList.remove("copied");
        }, 1800);
      };
    }

    const exportBtn = lab.querySelector(".export-json");
    if (exportBtn) {
      exportBtn.onclick = () => {
        const inputs = {};
        fields.forEach((f) => {
          const lbl = f.parentElement.querySelector("label")?.textContent?.trim() || f.id;
          const out = f.parentElement.querySelector("output")?.textContent?.trim() || f.value;
          inputs[lbl] = { value: f.valueAsNumber, unit: f.dataset.unit || "", formatted: out };
        });
        const metrics = {};
        if (lastRes && Array.isArray(lastRes.kv)) {
          lastRes.kv.forEach(([k, v]) => { metrics[k] = v; });
        }
        const payload = {
          lab: lab.id,
          title: lab.querySelector(".ttl")?.textContent?.trim() || lab.id,
          inputs,
          toggles: getToggles(),
          readout: lastRes?.readout || "",
          tag: lastRes?.tag || "",
          insight: lastRes?.insight || "",
          metrics,
          url: buildShareUrl(),
          exported_at: new Date().toISOString(),
        };
        const blob = new Blob([JSON.stringify(payload, null, 2) + "\n"], { type: "application/json" });
        const href = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = href;
        a.download = `${lab.id}-scenario.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(href), 500);
      };
    }

    if (svg && "ResizeObserver" in window) new ResizeObserver(update).observe(svg);
    update();
  }

  /* =====================================================================
     3B. PRE-REVEAL PREDICTION PROMPTS
     ===================================================================== */
  for (const box of document.querySelectorAll("[data-predict]")) {
    const btns = [...box.querySelectorAll("[data-p-idx]")];
    const revealEl = box.querySelector(".predict-reveal");
    const correct = Number(box.dataset.answer);
    btns.forEach((btn, idx) => {
      btn.onclick = () => {
        btns.forEach((b, k) => {
          b.setAttribute("aria-pressed", k === idx ? "true" : "false");
          b.classList.toggle("chosen", k === idx);
          b.classList.toggle("correct", k === correct);
          b.classList.toggle("wrong", k === idx && k !== correct);
        });
        if (revealEl) {
          const prefix = idx === correct ? "Spot on. " : `Closest answer: ${btns[correct]?.textContent || ""}. `;
          revealEl.textContent = prefix + (box.dataset.reveal || "");
          revealEl.classList.add("shown");
        }
        const partKey = box.dataset.predict || box.closest('section[id^="sec-"]')?.id.slice(4);
        markLabExplored(partKey);
      };
    });
  }

  /* =====================================================================
     4. PRACTICE QUESTIONS (Persisted locally via OPProgress)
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
      quiz.querySelector(".answer").textContent =
        (correct === i ? "Correct. " : "The answer is " + choices[correct].textContent + ". ") +
        quiz.dataset.why;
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
     5. STICKY TOC SCROLL SPY & READING PROGRESS BAR
     ===================================================================== */
  const tocLinks = [...document.querySelectorAll("nav.toc a")];
  tocLinks.forEach((a) => {
    a.addEventListener("click", () => {
      const href = a.getAttribute("href") || "";
      if (progress && guideSlug && href.startsWith("#")) {
        progress.setLastGuide({ slug: guideSlug, title: guideTitle, section: href });
      }
    });
  });
  if (tocLinks.length && "IntersectionObserver" in window) {
    const map = new Map(
      tocLinks
        .map((a) => [document.getElementById(a.getAttribute("href").slice(1)), a])
        .filter(([el]) => el),
    );
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            tocLinks.forEach((a) => a.classList.remove("on"));
            const link = map.get(e.target);
            if (link) {
              link.classList.add("on");
              if (progress && guideSlug && e.target.id) {
                progress.setLastGuide({ slug: guideSlug, title: guideTitle, section: "#" + e.target.id });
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
    let progressRaf = 0;
    const syncProgress = () => {
      progressRaf = 0;
      const denom = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(100, (window.scrollY / denom) * 100));
      tocProgressBar.style.width = pct.toFixed(2) + "%";
    };
    const queueProgress = () => {
      if (!progressRaf) progressRaf = requestAnimationFrame(syncProgress);
    };
    window.addEventListener("scroll", queueProgress, { passive: true });
    window.addEventListener("resize", queueProgress, { passive: true });
    syncProgress();
  }

  /* =====================================================================
     6. INLINE ARXIV CITATION HOVER / FOCUS POPOVER CARDS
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
        const ref = refsMap[rawAid] || refsMap[href.slice(1)];
        if (!ref) return;
        activeLink = link;
        const aid = ref.aid || rawAid;
        const bylineStr = ref.byline || "";
        const yearStr = ref.year || "";
        const kickerParts = [bylineStr, yearStr, aid ? `arXiv ${aid}` : ""].filter(Boolean);
        popover.innerHTML =
          `<div class="rp-head">${esc(kickerParts.join(" · "))}</div>` +
          `<div class="rp-title">${esc(ref.title || "")}</div>` +
          (ref.summary ? `<p class="rp-sum">${esc(ref.summary)}</p>` : "") +
          `<div class="rp-foot">Click to jump to full citation ↓</div>`;

        const maxAllowedW = Math.max(200, window.innerWidth - 24);
        popover.style.maxWidth = maxAllowedW + "px";
        popover.setAttribute("aria-hidden", "false");
        popover.classList.add("open");

        const rect = link.getBoundingClientRect();
        const popW = Math.min(popover.offsetWidth || Math.min(340, maxAllowedW), maxAllowedW);
        const popH = popover.offsetHeight || 140;
        const rawLeft = rect.left + rect.width / 2 - popW / 2;
        const left = Math.max(12, Math.min(window.innerWidth - popW - 12, rawLeft));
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

      const refSelector =
        '.part-head a[href^="#ref-"], .prose-col a[href^="#ref-"], .tool.lab a[href^="#ref-"], .debate-box a[href^="#ref-"], .bottom-box a[href^="#ref-"], .sandbox-band a[href^="#ref-"]';
      for (const link of document.querySelectorAll(refSelector)) {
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

  /* =====================================================================
     7. LIVE "TYPE YOUR OWN TEXT" TOKENIZER SANDBOX
     ===================================================================== */
  const tokSandbox = document.querySelector("[data-tok-sandbox]");
  if (tokSandbox) {
    const encoder = new TextEncoder();
    const tokInput = tokSandbox.querySelector("#tok-input") || document.getElementById("tok-input");
    const modeBtns = [...tokSandbox.querySelectorAll("[data-tok-mode]")];
    const sampleBtns = [...tokSandbox.querySelectorAll("[data-tok-sample]")];
    const chipsEl = tokSandbox.querySelector("[data-tok-chips]");
    const statsEl = tokSandbox.querySelector("[data-tok-stats]");

    const TOK_SAMPLES = {
      prose: "Pretraining Dragon-8GB with RMSNorm, RoPE, SwiGLU, and Hybrid Muon fits in 2.09 GB BF16 VRAM.",
      code: "def newton_schulz(G, steps=5):\n    return G / (G.norm() + 1e-7)  # 65536 uint16 shard",
      math: "C = 6 * 85,705,856 * 1,714,117,120 = 8.81e17 FLOPs (20 tokens/param)",
      multi: "Open weights · オープンウェイト · 开放权重 · प्रीट्रेनिंग 🚀",
      emoji: "Dragon 🐉 fits 8 GB VRAM! 日本語 + हिन्दी = 2-4× fertility gap 🔥",
    };

    const EN50K_COMMON = new Set([
      "the", "to", "of", "and", "in", "a", "for", "is", "on", "that", "with", "as", "by", "are", "from",
      "this", "we", "you", "your", "be", "at", "or", "an", "not", "it", "one", "all", "can", "will", "into",
      "open", "model", "models", "weights", "weight", "text", "web", "scale", "token", "tokens", "shard",
      "batch", "loss", "step", "steps", "train", "training", "data", "code", "def", "return", "range",
      "import", "class", "self", "true", "false", "none", "for", "while", "if", "else", "norm", "clip",
      "dragon", "hybrid", "muon", "adam", "adamw", "rope", "vram", "gpu", "gpus", "gb", "mb", "bf", "fp",
      "fits", "fit", "byte", "bytes", "uint", "chunk", "layer", "layers", "head", "heads", "cache", "kv",
      "pre", "ing", "rms", "swi", "glu", "newton", "schulz", "cross", "filter", "noisy", "teams", "order",
      "read", "reads", "cost", "rate", "wall", "clock", "peak", "run", "runs", "seed", "eval", "val",
      "bpb", "gap", "fast", "small", "large", "base", "chat", "user", "prompt", "prompts", "paper", "papers",
      "work", "works", "each", "more", "most", "less", "only", "just", "over", "than", "then", "when", "what",
      "why", "how", "per", "max", "min", "sum", "log", "exp", "math", "line", "file", "json", "copy", "link",
    ]);

    const MULTI262K_MERGES = new Set([
      ...EN50K_COMMON,
      "pretraining", "rmsnorm", "swiglu", "newton_schulz", "newton_schulz5", "cross_entropy", "logits", "tokenizer",
      "tokenizers", "transformer", "checkpoint", "checkpointing", "optimizer", "optimizers", "attention",
      "quantization", "personalization", "uint16", "uint32", "bf16", "fp32", "fp16", "fp8", "flops",
      "zflops", "tflops", "chinchilla", "deepseek", "llama", "qwen", "gemma", "flashattention", "hatchling",
      "fertility", "subword", "vocab", "vocabulary", "embedding", "embeddings", "gradient", "gradients",
      "activation", "activations", "throughput", "memory", "bandwidth", "sequence", "context", "inference",
      "posttraining", "alignment", "reasoning", "verifier", "rollout", "rollouts", "adapter", "qlora",
      "multilingual", "unicode", "compression", "perplexity", "generalization", "memorization",
    ]);

    const splitAsciiWord = (word, mode) => {
      const lower = word.toLowerCase();
      if (mode === "multi262k") {
        if (MULTI262K_MERGES.has(lower) || word.length <= 9) return [word];
        const out = [];
        for (let i = 0; i < word.length; i += 6) out.push(word.slice(i, i + 6));
        return out;
      }
      // en50k realistic subword splits
      if (EN50K_COMMON.has(lower)) return [word];
      if (/^pretrain(ing|ed|s)?$/i.test(word)) {
        const out = [word.slice(0, 3), word.slice(3, 8)];
        if (word.length > 8) out.push(word.slice(8));
        return out;
      }
      if (/^rmsnorm$/i.test(word)) return [word.slice(0, 3), word.slice(3)];
      if (/^swiglu$/i.test(word)) return [word.slice(0, 3), word.slice(3)];
      if (/^logits?$/i.test(word)) return [word.slice(0, 3), word.slice(3)];
      if (/^flops$/i.test(word)) return [word.slice(0, 2), word.slice(2, 4), word.slice(4)];
      if (/^uint(16|32)$/i.test(word)) return [word.slice(0, 4), word.slice(4)];
      if (/^(bf|fp)(8|16|32)$/i.test(word)) return [word.slice(0, 2), word.slice(2)];
      if (/^schulz$/i.test(word)) return [word.slice(0, 3), word.slice(3)];
      if (/^entropy$/i.test(word)) return [word.slice(0, 3), word.slice(3)];
      if (/^fertility$/i.test(word)) return [word.slice(0, 4), word.slice(4, 7), word.slice(7)];
      if (word.length <= 4) return [word];

      const pieces = [];
      let rem = word;
      const prefMatch = rem.match(/^(pre|post|multi|sub|un|re|over|under|auto|hyper|micro|macro)/i);
      if (prefMatch && rem.length - prefMatch[0].length >= 3) {
        pieces.push(prefMatch[0]);
        rem = rem.slice(prefMatch[0].length);
      }
      let suffix = "";
      const sufMatch = rem.match(/(ization|ation|tions|tion|ment|ness|able|ible|less|ing|ity|ize|ous|ful|est|ers|ed|er|es|ly|al|s)$/i);
      if (sufMatch && rem.length - sufMatch[0].length >= 3) {
        suffix = sufMatch[0];
        rem = rem.slice(0, rem.length - suffix.length);
      }
      while (rem.length > 5) {
        pieces.push(rem.slice(0, 4));
        rem = rem.slice(4);
      }
      if (rem) pieces.push(rem);
      if (suffix) pieces.push(suffix);
      return pieces;
    };

    const isCjkOrKana = (cp) =>
      (cp >= 0x3040 && cp <= 0x30ff) ||
      (cp >= 0x4e00 && cp <= 0x9fff) ||
      (cp >= 0x3400 && cp <= 0x4dbf) ||
      (cp >= 0xac00 && cp <= 0xd7af);

    const isDevanagari = (cp) => cp >= 0x0900 && cp <= 0x097f;
    const isDevanagariMark = (cp) =>
      cp === 0x094d || (cp >= 0x093c && cp <= 0x094f) || (cp >= 0x0901 && cp <= 0x0903) || (cp >= 0x0951 && cp <= 0x0957);

    const tokenizeText = (text, mode) => {
      const tokens = [];
      const chars = Array.from(text);
      let i = 0;

      const pushToken = (rawStr, displayStr, isByteFallback = false, byteArr = null, hint = "") => {
        const bytes = byteArr || Array.from(encoder.encode(rawStr));
        tokens.push({ raw: rawStr, display: displayStr, bytes, isByteFallback, hint });
      };

      while (i < chars.length) {
        const ch = chars[i];
        // Newlines
        if (ch === "\r" || ch === "\n") {
          const nl = ch === "\r" && chars[i + 1] === "\n" ? "\r\n" : ch;
          i += nl.length;
          pushToken(nl, "↵");
          continue;
        }
        // Multiple spaces (indentation)
        if (ch === " " && chars[i + 1] === " ") {
          let j = i;
          while (j < chars.length && chars[j] === " " && j - i < 4) j++;
          const sp = chars.slice(i, j).join("");
          i = j;
          pushToken(sp, "·".repeat(sp.length));
          continue;
        }

        // Optional single leading space attached to next ASCII word / digit / punct
        const hasSpace = ch === " " && i + 1 < chars.length && chars[i + 1] !== "\n" && chars[i + 1] !== "\r";
        const startIdx = hasSpace ? i + 1 : i;
        const leadChar = chars[startIdx];
        const leadCp = leadChar.codePointAt(0);

        // Multi-262k identifier with underscore (e.g. newton_schulz, cross_entropy)
        if (mode === "multi262k" && /[A-Za-z]/.test(leadChar)) {
          let j = startIdx;
          while (j < chars.length && /[A-Za-z0-9_]/.test(chars[j])) j++;
          const fullWord = chars.slice(startIdx, j).join("");
          if (fullWord.includes("_") && MULTI262K_MERGES.has(fullWord.toLowerCase())) {
            const raw = (hasSpace ? " " : "") + fullWord;
            pushToken(raw, (hasSpace ? "▁" : "") + fullWord);
            i = j;
            continue;
          }
        }

        // ASCII letters (plus optional embedded digits like BF16, uint16, 8GB handled cleanly)
        if (/[A-Za-z]/.test(leadChar)) {
          let j = startIdx;
          while (j < chars.length && /[A-Za-z]/.test(chars[j])) j++;
          // Attach short trailing digits for known tech tokens like BF16, FP32, uint16, FP8
          if (j < chars.length && /\d/.test(chars[j])) {
            let k = j;
            while (k < chars.length && /\d/.test(chars[k])) k++;
            const cand = chars.slice(startIdx, k).join("");
            if (/^(bf|fp|uint|int|l|gqa|fa|m|b|k|v|s)\d{1,2}$/i.test(cand) || MULTI262K_MERGES.has(cand.toLowerCase())) {
              j = k;
            }
          }
          const word = chars.slice(startIdx, j).join("");
          const pieces = splitAsciiWord(word, mode);
          const spMark = mode === "multi262k" ? "▁" : "Ġ";
          pieces.forEach((p, idx) => {
            const pref = idx === 0 && hasSpace ? " " : "";
            const dispPref = idx === 0 && hasSpace ? spMark : "";
            pushToken(pref + p, dispPref + p);
          });
          i = j;
          continue;
        }

        // Digits: 1-3 chars in en50k, 1-4 chars in multi262k
        if (/\d/.test(leadChar)) {
          const maxDigits = mode === "multi262k" ? 4 : 3;
          let j = startIdx;
          while (j < chars.length && /\d/.test(chars[j]) && j - startIdx < maxDigits) j++;
          const num = chars.slice(startIdx, j).join("");
          const spMark = mode === "multi262k" ? "▁" : "Ġ";
          pushToken((hasSpace ? " " : "") + num, (hasSpace ? spMark : "") + num);
          i = j;
          continue;
        }

        // ASCII punctuation / operators / single space
        if (leadCp < 128) {
          if (hasSpace && !/[.,!?;:()\[\]{}"'+\-*/=<>|&~^%#@$_\\]/.test(leadChar)) {
            pushToken(" ", mode === "multi262k" ? "▁" : "Ġ");
            i += 1;
            continue;
          }
          // Two-char code operators (==, !=, <=, >=, +=, ->, //)
          const two = startIdx + 1 < chars.length ? leadChar + chars[startIdx + 1] : "";
          const isTwoOp = /^(==|!=|<=|>=|\+=|-=|\*=|\/=|->|::|\/\/)$/.test(two);
          const tokStr = isTwoOp ? two : leadChar;
          const spMark = mode === "multi262k" ? "▁" : "Ġ";
          pushToken((hasSpace ? " " : "") + tokStr, (hasSpace ? spMark : "") + tokStr);
          i = startIdx + tokStr.length;
          continue;
        }

        // Non-ASCII handling!
        if (hasSpace) {
          // Emit the space separately before non-ASCII (or attach in multi262k)
          if (mode === "en50k") {
            pushToken(" ", "Ġ");
            i += 1;
            continue;
          }
        }

        if (mode === "en50k") {
          // Break non-ASCII character (CJK, Devanagari, Emoji, accented) into raw UTF-8 byte tokens!
          const bytes = Array.from(encoder.encode(leadChar));
          for (const b of bytes) {
            const hex = "0x" + b.toString(16).toUpperCase().padStart(2, "0");
            pushToken(leadChar, hex, true, [b], leadChar);
          }
          i = startIdx + 1;
        } else {
          // multi262k: merge CJK/Kana digrams, Devanagari akshara clusters, or single Unicode symbols
          const spPref = hasSpace ? " " : "";
          const spDisp = hasSpace ? "▁" : "";
          if (isCjkOrKana(leadCp)) {
            let j = startIdx + 1;
            if (j < chars.length && isCjkOrKana(chars[j].codePointAt(0))) j += 1;
            const seg = chars.slice(startIdx, j).join("");
            pushToken(spPref + seg, spDisp + seg);
            i = j;
          } else if (isDevanagari(leadCp)) {
            let j = startIdx + 1;
            while (j < chars.length && isDevanagari(chars[j].codePointAt(0)) && j - startIdx < 4) {
              const curCp = chars[j].codePointAt(0);
              const prevCp = chars[j - 1].codePointAt(0);
              if (isDevanagariMark(curCp) || prevCp === 0x094d) {
                j++;
              } else {
                break;
              }
            }
            const seg = chars.slice(startIdx, j).join("");
            pushToken(spPref + seg, spDisp + seg);
            i = j;
          } else {
            // Emoji / Latin-extended / Cyrillic / Arabic / symbols: keep full codepoint (+ variation selector)
            let j = startIdx + 1;
            while (j < chars.length && (chars[j].codePointAt(0) === 0xfe0f || chars[j].codePointAt(0) === 0x200d)) {
              j++;
              if (chars[j - 1].codePointAt(0) === 0x200d && j < chars.length) j++;
            }
            const seg = chars.slice(startIdx, j).join("");
            pushToken(spPref + seg, spDisp + seg);
            i = j;
          }
        }
      }
      return tokens;
    };

    let activeMode =
      modeBtns.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.tokMode || "en50k";

    const renderSandbox = () => {
      const text = tokInput ? tokInput.value : "";
      const totalBytes = encoder.encode(text).length;
      const tokens = text.length ? tokenizeText(text, activeMode) : [];
      const tokCount = tokens.length;
      const bpt = tokCount > 0 ? totalBytes / tokCount : 0;

      if (chipsEl) {
        if (!tokens.length) {
          chipsEl.innerHTML = `<span class="tok-empty">Type or pick a sample above to inspect token boundaries and UTF-8 bytes.</span>`;
        } else {
          const MAX_SHOW = 240;
          const CHIP_TINTS = [
            ["rgba(44,74,110,0.11)", "rgba(44,74,110,0.28)"],
            ["rgba(27,122,84,0.11)", "rgba(27,122,84,0.30)"],
            ["rgba(200,90,23,0.11)", "rgba(200,90,23,0.28)"],
            ["rgba(112,59,158,0.11)", "rgba(112,59,158,0.28)"],
            ["rgba(14,116,136,0.11)", "rgba(14,116,136,0.28)"],
          ];
          const shown = tokens.slice(0, MAX_SHOW);
          chipsEl.innerHTML =
            shown
              .map((t, idx) => {
                const nB = t.bytes.length;
                const hex = t.bytes.map((b) => "0x" + b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
                const hintTxt = t.hint ? ` (byte of ${t.hint})` : "";
                const title = `${nB} UTF-8 byte${nB === 1 ? "" : "s"}: ${hex}${hintTxt}`;
                const [bg, bd] = t.isByteFallback
                  ? ["rgba(181,51,72,0.12)", "rgba(181,51,72,0.42)"]
                  : CHIP_TINTS[idx % CHIP_TINTS.length];
                const subHtml = t.isByteFallback
                  ? `<small class="tok-b">1B</small>`
                  : nB > 1 && /[^\x00-\x7f]/.test(t.raw)
                    ? `<small class="tok-b">${nB}B</small>`
                    : "";
                return `<span class="tok-chip${t.isByteFallback ? " tok-byte" : ""}" style="background:${bg};border-color:${bd}" title="${esc(title)}">${esc(t.display)}${subHtml}</span>`;
              })
              .join("") +
            (tokens.length > MAX_SHOW
              ? `<span class="tok-chip tok-more">+${tokens.length - MAX_SHOW} more tokens</span>`
              : "");
        }
      }

      if (statsEl) {
        const shardTxt = activeMode === "multi262k" ? "4.0 GB (uint32)" : "2.0 GB (uint16)";
        statsEl.innerHTML = kvHtml([
          ["UTF-8 bytes", `${fmt(totalBytes, 0)} B`],
          ["Tokens emitted", `${fmt(tokCount, 0)} tok`],
          ["Bytes / token", tokCount > 0 ? `${fmtFix(bpt, 2)} B/tok` : "—"],
          ["1B-token shard", shardTxt],
        ]);
      }
    };

    modeBtns.forEach((btn) => {
      btn.onclick = () => {
        activeMode = btn.dataset.tokMode || "en50k";
        modeBtns.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        renderSandbox();
      };
    });

    sampleBtns.forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.tokSample || "";
        const val = TOK_SAMPLES[key] || key;
        if (tokInput) tokInput.value = val;
        sampleBtns.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        renderSandbox();
      };
    });

    if (tokInput) {
      tokInput.addEventListener("input", () => {
        sampleBtns.forEach((b) => b.setAttribute("aria-pressed", "false"));
        renderSandbox();
      });
    }
    renderSandbox();
  }

  /* =====================================================================
     8. INTERACTIVE HATCHLING FAILURE-MODE SCRUBBER
     ===================================================================== */
  const runsRoot = document.querySelector("[data-hatchling-runs]");
  const runsDataEl = document.getElementById("dragon-runs-data");
  if (runsRoot && runsDataEl) {
    let runsData = null;
    try {
      runsData = JSON.parse(runsDataEl.textContent || "{}");
    } catch {
      runsData = null;
    }
    if (runsData && typeof runsData === "object") {
      const tabBtns = [...runsRoot.querySelectorAll("[data-run-id]")];
      const slider = runsRoot.querySelector("[data-run-slider]");
      const playBtn = runsRoot.querySelector("[data-run-play]");
      const stepOut = runsRoot.querySelector("[data-run-step-out]");
      const svg = runsRoot.querySelector(".run-svg");
      const kvEl = runsRoot.querySelector("[data-run-kv]");
      const termTitle = runsRoot.querySelector("[data-run-term-title]");
      const sampleEl = runsRoot.querySelector("[data-run-sample]");
      const diagEl = runsRoot.querySelector("[data-run-diag]");
      const manifestLink = runsRoot.querySelector("[data-run-manifest-link]");

      const RUN_DIAG = {
        timemachine: {
          0: "Untrained random weights (val 3.534 BPB): uniform logits over 2,048 tokens emit pure token-soup noise.",
          50: "7.1s on Apple Silicon MPS (val 2.404 BPB): Hybrid Muon locks onto arXiv URLs and paper cadence within 50 steps.",
          150: "19.0s (val 1.994 BPB): held-out compression drops below 2.0 bits/byte and coherent technical phrases emerge.",
          250: "Generalization sweet spot (best val 1.906 BPB) on the 370 KB abstract corpus before extra epochs begin memorizing.",
          300: "37.0s (val 1.912 BPB): model titles and ML jargon sharpen while train loss (2.83) pulls cleanly away from val (4.15).",
          500: "61.4s total (train 1.309, val 1.983 BPB): classic small-corpus U-curve—past ~250 steps on 214 abstracts, extra passes memorize instead of generalizing.",
        },
        baseline: {
          0: "Untrained random weights (val 3.534 BPB): uniform logits over 2,048 tokens emit pure token-soup garbage.",
          1: "Step 1 warmup (0.07× LR): gradients are clean and finite, and held-out BPB already ticks down to 3.499.",
          50: "After 205k tokens, Hybrid Muon drops val BPB to 2.404 and the model starts picking up arXiv URLs and paper cadence.",
          100: "Mid-plateau at 410k tokens (val 2.117 BPB): author blocks and abstract structure emerge as train and val track together.",
          150: "At 614k tokens (val 1.998 BPB), held-out compression crosses below 2.0 bits/byte with zero divergence.",
          200: "WSD cooldown finishes at 1.923 val BPB in 24s on laptop MPS, producing recognizable ML-abstract syntax from 4.76M weights.",
        },
        lr_explosion: {
          0: "Identical seed and 214-doc corpus as baseline—only muon_lr (0.8, 40×) and adam_lr (0.08, 80×) are cranked too high.",
          1: "During the 0.25× warmup step, loss briefly dips to 3.339 BPB before the oversized full learning rate lands.",
          10: "Step 10 detonation: train loss spikes to 11.463 and val explodes to 6.390 BPB, collapsing generation into repeated fragments.",
          20: "Gradient clipping and RMSNorm keep weights finite (0 NaNs), pulling loss back to 7.505, but representations remain scrambled.",
          30: "Even as loss recovers toward 5.951 (2.741 BPB), samples stay trapped in broken punctuation loops ('The. Learning. We.').",
          40: "Cooldown ends at 2.607 val BPB—worse than baseline step 50—showing why a survivable LR spike still ruins run quality.",
        },
        memorization: {
          0: "Trained on just 8 abstracts (3,475 train tokens, a 1,225-entry vocabulary): the tiny corpus starts at a steeper 4.471 val BPB.",
          1: "Step 1 warmup looks deceptively normal (train 7.675, val 4.416 BPB)—the tiny dataset has not repeated yet.",
          30: "By step 30 (~35 passes over 8 docs), train loss plunges to 2.224 while held-out val BPB hits its trough at 3.633.",
          60: "Overfitting crossover: train loss collapses to 0.576 (~70 epochs) while held-out val BPB bends upward to 3.769.",
          90: "At 0.282 train loss (~106 epochs), the model regurgitates verbatim arXiv IDs and sentences while val climbs to 3.899 BPB.",
          120: "Classic memorization trap: 0.129 train loss looks brilliant on a training dashboard, yet val regressed to 3.991 BPB (+0.358 past best).",
        },
      };

      const RUN_META = {
        timemachine: { label: "500-step time machine", lossCol: C.navy, bpbCol: C.emerald },
        baseline: { label: "200-step baseline", lossCol: C.navy, bpbCol: C.emerald },
        lr_explosion: { label: "40× LR explosion", lossCol: C.ochre, bpbCol: C.crimson },
        memorization: { label: "8-doc memorization", lossCol: C.emerald, bpbCol: C.crimson },
      };

      let runId =
        tabBtns.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.runId ||
        Object.keys(runsData)[0] ||
        "baseline";
      if (!runsData[runId]) runId = Object.keys(runsData)[0];
      let stepIdx = Math.max(0, (runsData[runId]?.history?.length || 1) - 1);
      let playTimer = null;

      const stopPlay = (finished = false) => {
        if (playTimer !== null) {
          clearInterval(playTimer);
          playTimer = null;
        }
        if (playBtn) {
          playBtn.setAttribute("aria-pressed", "false");
          playBtn.classList.remove("playing");
          playBtn.textContent = finished ? "▶ Replay" : "▶ Play run";
        }
      };

      const nearestSample = (samples, step) => {
        if (!Array.isArray(samples) || !samples.length) return null;
        let best = samples[0];
        let bestDist = Math.abs(best.step - step);
        for (const smp of samples) {
          const d = Math.abs(smp.step - step);
          if (d < bestDist || (d === bestDist && smp.step <= step)) {
            best = smp;
            bestDist = d;
          }
        }
        return best;
      };

      const diagnose = (rid, pt, hist) => {
        const table = RUN_DIAG[rid];
        if (table && table[pt.step]) return table[pt.step];
        const minBpb = Math.min(...hist.map((h) => h.val_bpb));
        if (pt.train_loss == null) return `Random initialization at step ${pt.step} (val ${fmtFix(pt.val_bpb, 3)} BPB).`;
        if (pt.val_bpb > minBpb + 0.2 && pt.train_loss < 1.0) {
          return `Train loss fell to ${fmtFix(pt.train_loss, 3)} while held-out BPB rose to ${fmtFix(pt.val_bpb, 3)}—clear overfitting.`;
        }
        return `Step ${pt.step}: train loss ${fmtFix(pt.train_loss, 3)} nats, held-out ${fmtFix(pt.val_bpb, 3)} BPB.`;
      };

      const renderRun = () => {
        const run = runsData[runId];
        if (!run || !Array.isArray(run.history) || !run.history.length) return;
        const hist = run.history;
        const maxIdx = hist.length - 1;
        stepIdx = Math.max(0, Math.min(maxIdx, stepIdx));
        const pt = hist[stepIdx];
        const maxStep = hist[maxIdx].step || 1;
        const meta = RUN_META[runId] || RUN_META.baseline;

        if (slider) {
          slider.min = "0";
          slider.max = String(maxIdx);
          slider.step = "1";
          slider.value = String(stepIdx);
        }
        if (stepOut) stepOut.textContent = `Step ${pt.step} / ${maxStep}`;

        if (svg) {
          const W = svg.clientWidth || 460;
          const H = svg.clientHeight || 240;
          const narrow = W < 380;
          const ml = narrow ? 38 : 44, mr = narrow ? 38 : 44, mt = 32, mb = 28;
          const pw = Math.max(80, W - ml - mr);
          const ph = Math.max(80, H - mt - mb);

          const lossVals = hist.map((h) => h.train_loss).filter((v) => typeof v === "number" && Number.isFinite(v));
          const bpbVals = hist.map((h) => h.val_bpb).filter((v) => typeof v === "number" && Number.isFinite(v));
          const lossMax = Math.max(8, Math.ceil((Math.max(...lossVals, 8) + 0.5) / 2) * 2);
          const bpbMin = Math.max(0, Math.floor((Math.min(...bpbVals, 1.5) - 0.3) * 2) / 2);
          const bpbMax = Math.max(bpbMin + 2, Math.ceil((Math.max(...bpbVals, 4) + 0.3) * 2) / 2);

          const X = (st) => ml + (st / maxStep) * pw;
          const YL = (v) => mt + ph - (Math.max(0, Math.min(lossMax, v)) / lossMax) * ph;
          const YB = (v) => mt + ph - ((Math.max(bpbMin, Math.min(bpbMax, v)) - bpbMin) / (bpbMax - bpbMin)) * ph;

          let s = "";
          // Header legend inside SVG
          s += `<text x="${ml}" y="16" style="fill:${meta.lossCol};stroke:none;font:700 ${narrow ? 9.5 : 10.5}px JetBrains Mono,monospace">● train_loss (nats)</text>`;
          s += `<text x="${W - mr}" y="16" text-anchor="end" style="fill:${meta.bpbCol};stroke:none;font:700 ${narrow ? 9.5 : 10.5}px JetBrains Mono,monospace">● val_bpb (bits/B)</text>`;

          // Horizontal gridlines & dual Y-axes labels
          const nTicks = 4;
          for (let ti = 0; ti <= nTicks; ti++) {
            const frac = ti / nTicks;
            const yy = (mt + ph - frac * ph).toFixed(1);
            const lv = frac * lossMax;
            const bv = bpbMin + frac * (bpbMax - bpbMin);
            s += `<line class="g" x1="${ml}" x2="${W - mr}" y1="${yy}" y2="${yy}"/>`;
            s += `<text x="${ml - 6}" y="${(+yy + 3.5).toFixed(1)}" text-anchor="end" style="fill:${meta.lossCol};stroke:none;font:600 9.5px JetBrains Mono,monospace">${fmtFix(lv, 1)}</text>`;
            s += `<text x="${W - mr + 6}" y="${(+yy + 3.5).toFixed(1)}" text-anchor="start" style="fill:${meta.bpbCol};stroke:none;font:600 9.5px JetBrains Mono,monospace">${fmtFix(bv, 1)}</text>`;
          }

          // X ticks (logged steps, skip step 1 if too close to 0)
          hist.forEach((h, idx) => {
            if (h.step === 1 && maxStep >= 30) return;
            const xx = X(h.step);
            const anchor = idx === 0 ? "start" : idx === maxIdx ? "end" : "middle";
            s += `<text x="${xx.toFixed(1)}" y="${H - 8}" text-anchor="${anchor}" style="fill:${C.muted};stroke:none;font:600 9.5px JetBrains Mono,monospace">${h.step}</text>`;
          });

          // Series paths
          const lossPts = hist.filter((h) => h.train_loss != null).map((h) => [h.step, h.train_loss]);
          const bpbPts = hist.map((h) => [h.step, h.val_bpb]);
          if (lossPts.length > 1) {
            s += `<path d="${pth(lossPts, X, YL)}" fill="none" stroke="${meta.lossCol}" stroke-width="2.4" stroke-linejoin="round"/>`;
          }
          if (bpbPts.length > 1) {
            s += `<path d="${pth(bpbPts, X, YB)}" fill="none" stroke="${meta.bpbCol}" stroke-width="2.4" stroke-dasharray="5 3" stroke-linejoin="round"/>`;
          }

          // Subtle checkpoint dots
          lossPts.forEach(([st, v]) => {
            s += `<circle cx="${X(st).toFixed(1)}" cy="${YL(v).toFixed(1)}" r="2.8" fill="${meta.lossCol}"/>`;
          });
          bpbPts.forEach(([st, v]) => {
            s += `<circle cx="${X(st).toFixed(1)}" cy="${YB(v).toFixed(1)}" r="2.8" fill="${meta.bpbCol}"/>`;
          });

          // Vertical playhead & highlighted active step circles
          const pxHead = X(pt.step).toFixed(1);
          s += `<line x1="${pxHead}" x2="${pxHead}" y1="${mt}" y2="${mt + ph}" stroke="${C.ink}" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.65"/>`;
          if (pt.train_loss != null) {
            s += `<circle cx="${pxHead}" cy="${YL(pt.train_loss).toFixed(1)}" r="6" fill="${meta.lossCol}" stroke="#ffffff" stroke-width="2"/>`;
          }
          s += `<circle cx="${pxHead}" cy="${YB(pt.val_bpb).toFixed(1)}" r="6" fill="${meta.bpbCol}" stroke="#ffffff" stroke-width="2"/>`;
          svg.innerHTML = s;
        }

        if (kvEl) {
          const tokStep = run.train_config?.tokens_per_step || 4096;
          kvEl.innerHTML = kvHtml([
            ["Train loss", pt.train_loss == null ? "— (init)" : `${fmtFix(pt.train_loss, 3)} nats`],
            ["Held-out BPB", `${fmtFix(pt.val_bpb, 3)} b/B`],
            ["LR multiplier", `${fmtFix(pt.lr_mult, 2)}×`],
            ["Elapsed / tokens", `${fmtFix(pt.elapsed_s, 1)}s · ${fmt(pt.step * tokStep, 0)} tok`],
          ]);
        }

        const smp = nearestSample(run.samples, pt.step);
        if (termTitle) {
          if (smp) {
            const matchNote = smp.step === pt.step ? `step ${smp.step}` : `step ${pt.step} (nearest sample: step ${smp.step})`;
            termTitle.textContent = `hatchling_${runId} · ${matchNote} · prompt: "${smp.prompt}"`;
          } else {
            termTitle.textContent = `hatchling_${runId} · step ${pt.step}`;
          }
        }
        if (sampleEl) sampleEl.textContent = smp ? smp.text : "(no sample recorded at this step)";
        if (diagEl) diagEl.innerHTML = `<strong>Diagnosis:</strong> ${esc(diagnose(runId, pt, hist))}`;
        if (manifestLink) {
          const href = `../../data/dragon/hatchling_${runId}.json`;
          if (manifestLink.tagName === "A") {
            manifestLink.setAttribute("href", href);
          } else {
            manifestLink.innerHTML = `Manifest: <a href="${href}">data/dragon/hatchling_${runId}.json ↗</a>`;
          }
        }
      };

      tabBtns.forEach((btn) => {
        btn.onclick = () => {
          const nextId = btn.dataset.runId;
          if (!nextId || !runsData[nextId]) return;
          stopPlay(false);
          runId = nextId;
          stepIdx = Math.max(0, (runsData[runId].history?.length || 1) - 1);
          tabBtns.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
          renderRun();
        };
      });

      if (slider) {
        slider.addEventListener("input", () => {
          stopPlay(false);
          stepIdx = slider.valueAsNumber;
          renderRun();
        });
      }

      if (playBtn) {
        playBtn.onclick = () => {
          if (playTimer !== null) {
            stopPlay(false);
            return;
          }
          const maxIdx = Math.max(0, (runsData[runId]?.history?.length || 1) - 1);
          if (stepIdx >= maxIdx) stepIdx = 0;
          playBtn.setAttribute("aria-pressed", "true");
          playBtn.classList.add("playing");
          playBtn.textContent = "❚❚ Pause";
          renderRun();
          playTimer = setInterval(() => {
            const curMax = Math.max(0, (runsData[runId]?.history?.length || 1) - 1);
            if (stepIdx >= curMax) {
              stopPlay(true);
              return;
            }
            stepIdx += 1;
            renderRun();
            if (stepIdx >= curMax) stopPlay(true);
          }, 750);
        };
      }

      if (svg && "ResizeObserver" in window) new ResizeObserver(renderRun).observe(svg);
      renderRun();
    }
  }

  // Interactive Dragon Care & Feeding Specimen Plate (How to Pretrain Your Dragon)
  const plate = document.querySelector("[data-dragon-plate]");
  if (plate) {
    const MOODS = {
      healthy: {
        stamp: "Nominal · 2.09 GB",
        vram: "2.09 GB / 8.00 GB (+5.91 GB)",
        bpb: "3.534 → 1.923 (Hatchling 200s)",
        temp: "Calm · Breathing ∇",
        note: "Well-fed on a 16K uint16 vocab, Hybrid Muon, and chunked CE. Do not read Anthropic’s safeguard list aloud during warmup.",
        sparks: ["∇", "2.09 GB", "Muon", "val_bpb ↓", "NO OOM"],
      },
      oom: {
        stamp: "CUDA out of memory",
        vram: "9.00 GB / 8.00 GB (−1.00 GB)",
        bpb: "crashed on step 1",
        temp: "Passed out on heatsink",
        note: "Step 1 crash: Elder-124M swallowed an unchunked 50,304-token logit slab whole (3.30 GB of logits alone) and collapsed before seeing token 8,193.",
        sparks: ["OOM!", "9.00 GB", "V=50,304", "3.30 GB logits", "💥"],
      },
      explode: {
        stamp: "Diverged · loss 11.46",
        vram: "1.12 GB (4.76M Hatchling)",
        bpb: "3.534 → 6.390 (step 10)",
        temp: "Over-caffeinated · LR 40×",
        note: "You gave a baby dragon muon_lr = 0.8 (40× default). Output instantly dissolved into “s fl s f LLMat LLM d chDl2…”. Resume from the last clean checkpoint before it chars the lab notebook.",
        sparks: ["NaN?", "loss 11.46", "LR 40×", "s fl s f", "🔥"],
      },
      tenure: {
        stamp: "Tenure track · epoch 141",
        vram: "1.12 GB (8 docs only)",
        bpb: "4.471 → 3.633 → 3.991",
        temp: "Smug · Parroting authors",
        note: "Train loss hit 0.13 while held-out BPB rebounded to 3.991. After 141 epochs on eight papers, Hatchling knew them nearly by heart and started citing itself as first author. We briefly considered tenure.",
        sparks: ["train 0.13", "val 3.991", "141 ep", "et al.", "🎓"],
      },
    };
    const stampEl = plate.querySelector("[data-dp-stamp]");
    const vramEl = plate.querySelector("[data-dp-vram]");
    const bpbEl = plate.querySelector("[data-dp-bpb]");
    const tempEl = plate.querySelector("[data-dp-temp]");
    const noteEl = plate.querySelector("[data-dp-note]");
    const sparksEl = plate.querySelector(".dp-sparks");
    const artEl = plate.querySelector("[data-dp-poke]");
    const btns = Array.from(plate.querySelectorAll("[data-dp-mood]"));
    let curMood = "healthy";

    function puffPlate(tokens) {
      if (!sparksEl || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const rect = sparksEl.getBoundingClientRect();
      const ox = rect.width * 0.44;
      const oy = rect.height * 0.36;
      tokens.forEach((tok, i) => {
        const s = document.createElement("span");
        s.className = "dp-spark";
        s.textContent = tok;
        s.style.left = `${ox + (Math.random() - 0.5) * 14}px`;
        s.style.top = `${oy + (Math.random() - 0.5) * 18}px`;
        s.style.setProperty("--dx", `${-(55 + Math.random() * 95)}px`);
        s.style.setProperty("--dy", `${(Math.random() - 0.5) * 75}px`);
        s.style.animationDelay = `${i * 45}ms`;
        sparksEl.appendChild(s);
        setTimeout(() => s.remove(), 1300);
      });
    }

    function setMood(mood) {
      const m = MOODS[mood];
      if (!m) return;
      curMood = mood;
      plate.dataset.mood = mood;
      btns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.dpMood === mood ? "true" : "false"));
      if (stampEl) stampEl.textContent = m.stamp;
      if (vramEl) vramEl.textContent = m.vram;
      if (bpbEl) bpbEl.textContent = m.bpb;
      if (tempEl) tempEl.textContent = m.temp;
      if (noteEl) noteEl.textContent = m.note;
      puffPlate(m.sparks);
    }

    btns.forEach((b) => b.addEventListener("click", () => setMood(b.dataset.dpMood)));
    if (artEl) artEl.addEventListener("click", () => puffPlate(MOODS[curMood].sparks));
  }
})();
