r"""Guide 7: How to Pretrain Your Dragon (an LLM) — An 8 GB Hands-On Field Guide.

              __====-_  _-====__
        _--^^^#####//      \\#####^^^--_
     _-^##########// (    ) \\##########^-_
    -############//  |\^^/|  \\############-
   /############//   (@::@)   \\############\
                      (    )    fits in 2.09 GB BF16

Complete interactive field guide module matching the Open Pretraining guide
schema, 100% unified with the canonical standalone trainer
`open-pretrain/scripts/dragon_train.py`, `runs/dragon_specs.json`, and the five
committed run manifests (`dragon_8gb_dryrun.json`, `hatchling_timemachine.json`,
`hatchling_baseline.json`, `hatchling_lr_explosion.json`, `hatchling_memorization.json`).
"""

guide = dict(
    slug="how-to-pretrain-your-dragon",
    title="How to Pretrain Your Dragon (an LLM)",
    h1_html="How to Pretrain Your <span>Dragon (an LLM)</span>",
    quick="compute",
    topic="Hands-on 8 GB build",
    hook="An 85.7M language model weighs just 171 MB on disk—smaller than a two-minute phone video. So why does training it the plain way, 16 sequences at a time, need about 10 GB, and how do five clever tricks shrink the peak to a modeled 2.09 GB?",
    summary="Learn why small models blow up consumer GPUs and how to pretrain Dragon (85.71M) in ~2.09 GB BF16 peak VRAM (modeled) using one runnable PyTorch script (scripts/dragon_train.py)—from feeding the right data and sizing a lean uint16 tokenizer to Hybrid Muon, chunked loss, WSD batching, and catching memorization live.",
    lead="A trained 85.7M model takes just <b>171 MB</b> on disk—yet training it the plain way at batch size 16 needs about <b>10 GB</b>, because <b>storing the brain is tiny, while storing the messy scratchpad of learning is not</b>. This build story walks through the five moves that tame an 8 GB card—from a 24-second <b>4.76M Hatchling</b> run on any laptop up to the <b>85.71M Dragon-8GB</b> build (a modeled <b>2.09 GB</b> peak in BF16, or 2.27 GB in FP32 on a Mac; fits 4–8 GB GPUs or free Colab)—all backed by one runnable script (<code>scripts/dragon_train.py</code>) and five real run manifests.",
    index_facts=[
        ("2.09 GB", "dragon-8gb BF16 peak (fits 4–8 GB GPUs, Macs, or Colab)", "modeled"),
        ("5.73M tok", "214-PDF local extraction snapshot (240-paper catalog: 442 KB CC0 abstracts)", ""),
        ("16.3 h proj.", "projected 1.71B Chinchilla run @ 15 TF/s (not executed)", "modeled"),
    ],
    index_cta="Build Dragon locally (~2.1 GB peak VRAM)",
    starter_anchor="dragon_vram",
    starter_label="Dragon: 8.0 GB VRAM ledger",
    opening=dict(
        label="Fitting Dragon inside an 8.0 GB GPU · scripts/dragon_train.py (BF16 mixed precision)",
        choices=[
            "Elder-124M AdamW (OOM!)",
            "dragon-8gb Muon + Ckpt + ChunkCE (Fits!)",
            "hatchling-42m Fast 8 GB Loop (Fits!)",
        ],
        m1="Peak VRAM",
        m2="Free Headroom",
        explain="Decimal GB (10⁹ B) from estimate_vram_gb() in scripts/dragon_train.py (runs/dragon_specs.json): BF16 weights + grads + FP32 master weights + optimizer states (12 B/p Muon 2D, 16 B/p AdamW), BF16 activations, cross-entropy logits, and 0.80 GB CUDA/MPS runtime overhead.",
        stats=[
            ("9.00 GB", "elder-124m (123.88M, V=50,304, B=8, S=1,024) in AdamW with no ckpt/chunkCE — OOMs an 8 GB GPU by 1.00 GB (modeled)", "amber"),
            ("2.09 GB", "canonical dragon-8gb BF16 peak (2.27 GB FP32) leaving +5.91 GB free; hatchling-42m peaks at 1.63 GB BF16 (modeled)", "mint"),
            ("−301 MB", "static VRAM saved on dragon-8gb by routing 75.20M 2D hidden weights (87.7%) to Hybrid Muon instead of AdamW (derived)", ""),
        ],
        lab_spec=dict(
            # Exact values matching lab.js OPENINGS["how-to-pretrain-your-dragon"] & runs/dragon_specs.json
            rows=[
                (
                    "9.00 GB",
                    "−1.00 GB (OOM!)",
                    "Elder 124M (V=50,304) in AdamW without checkpointing or chunked CE (B=8, S=1024) hits 9.00 GB BF16 on step 1 (8.66 GB with Muon).",
                ),
                (
                    "2.09 GB",
                    "+5.91 GB free",
                    "Canonical dragon-8gb (85.71M, V=16,384, B=4, S=1024) with Hybrid Muon, checkpointing, and 256-tok chunked CE fits in 2.09 GB BF16 (2.27 GB FP32).",
                ),
                (
                    "1.63 GB",
                    "+6.37 GB free",
                    "hatchling-42m (42.48M, B=8, S=1024) fits in 1.63 GB BF16 (~4.0 h projected Chinchilla @ 15 TF/s); laptop hatchling (4.76M) runs in ~24 s.",
                ),
            ],
        ),
    ),
    hero=dict(
        toc="8 GB Dragon Builder",
        aria="Interactive 8.0 GB VRAM slab and projected throughput simulator for 42.5M Hatchling-42M, 85.7M Dragon-8GB, 123.9M Elder-124M, and 254.5M OOM Trap across optimizers, activation checkpointing, and sequence length",
        title="The 8 GB Dragon Builder",
        intro="Pick one of the four 8 GB–scale presets from scripts/dragon_train.py, choose Hybrid Muon or AdamW, toggle block checkpointing, and drag sequence length from 256 to 2,048 (above 1,024 is modeled only; the script caps these presets at 1,024). Watch each memory pool stack against the 8.0 GB wall as projected Chinchilla hours update live.",
        legend=[
            ("#38bdf8", "Static state (weights + grads + master + opt)"),
            ("#42dfa9", "Layer activations (Flash SDPA)"),
            ("#b4a0ff", "Logits + CE buffer (unchunked)"),
            ("#f5a65b", "CUDA/MPS runtime + allocator (0.80 GB)"),
        ],
        groups=[
            (
                "size",
                "Model chassis (scripts/dragon_train.py presets)",
                [
                    ("dragon85", "85.7M Dragon-8GB"),
                    ("hatchling42", "42.5M Hatchling-42M"),
                    ("elder124", "123.9M Elder-124M"),
                    ("trap250", "254.5M OOM Trap"),
                ],
            ),
            (
                "opt",
                "Optimizer",
                [
                    ("muon", "Hybrid Muon"),
                    ("adamw", "AdamW"),
                ],
            ),
            (
                "ckpt",
                "Activation checkpointing",
                [
                    ("sel", "Block ckpt"),
                    ("none", "None"),
                ],
            ),
        ],
        slider=("Sequence length (S)", 256, 2048, 256, 1024, " tok"),
        assumptions="Uses the exact BF16 mixed-precision estimator from <code>scripts/dragon_train.py</code> (<code>runs/dragon_specs.json</code>) with <code>B = 8</code>, <b>0.80 GB</b> runtime overhead, and <b>unchunked CE</b> (<code>8·B·S·V</code>) so you can see the full purple logit slab before Part 3 chunks it to 256 tokens (dropping canonical <code>dragon-8gb</code> at <code>B=4</code> to <b>2.09 GB BF16</b>). Chinchilla hours are analytical projections at <code>6·N</code> FLOPs/tok and <b>15.0 TF/s</b> sustained BF16 (not executed runs).",
        lab_spec=dict(
            # Exact model table matching lab.js HEROES["how-to-pretrain-your-dragon"] & runs/dragon_specs.json
            vram_limit_gb=8.0,
            b_micro=8,
            sustained_tflops=15.0,
            cuda_overhead_gb=0.80,
            models=dict(
                hatchling42=dict(
                    label="42.5M Hatchling-42M",
                    V=16384, L=10, H=8, H_kv=2, d=512, d_ff=1792,
                    N=42_479_360, muon_n=34_078_720,
                ),
                dragon85=dict(
                    label="85.7M Dragon-8GB",
                    V=16384, L=12, H=10, H_kv=2, d=640, d_ff=2752,
                    N=85_705_856, muon_n=75_202_560,
                ),
                elder124=dict(
                    label="123.9M Elder-124M",
                    V=50304, L=12, H=12, H_kv=4, d=768, d_ff=2400,
                    N=123_883_776, muon_n=85_229_568,
                ),
                trap250=dict(
                    label="254.5M OOM Trap",
                    V=50304, L=18, H=16, H_kv=4, d=1024, d_ff=2816,
                    N=254_450_944, muon_n=202_899_456,
                ),
            ),
            formulas=[
                "static_gb = (muon_n * 12 + (N - muon_n) * 16) / 1e9 if opt == 'muon' else (N * 16) / 1e9",
                "layer_act_gb = (B * S * (10 * d + 3 * d_ff) * 2) / 1e9",
                "act_gb = (L * B * S * d * 2) / 1e9 + layer_act_gb if ckpt == 'sel' else L * layer_act_gb",
                "logits_gb = (B * S * V * 8) / 1e9",
                "peak_gb = static_gb + act_gb + logits_gb + 0.80",
                "oom = peak_gb > 8.0",
                "tok_per_sec = 15e12 / (6 * N)",
                "chinchilla_tokens = 20 * N",
                "chinchilla_hours = chinchilla_tokens / tok_per_sec / 3600",
            ],
            check_points=dict(
                hatchling42_muon_sel_1024=dict(peak_gb=2.67, tok_s=58852.1, hrs=4.01, oom=False),
                dragon85_muon_sel_1024=dict(peak_gb=3.31, tok_s=29169.5, hrs=16.32, oom=False),
                dragon85_muon_none_2048=dict(peak_gb=9.78, oom=True),
                elder124_adamw_none_1024=dict(peak_gb=9.00, oom=True),
                elder124_muon_sel_1024=dict(peak_gb=6.13, oom=False),
                trap250_adamw_sel_1024=dict(peak_gb=8.78, oom=True),
                trap250_muon_sel_1024=dict(peak_gb=7.96, tok_s=9825.1, hrs=143.88, oom=False),
            ),
        ),
    ),
    parts=[
        # =====================================================================
        # PART 1 — FEEDING THE DRAGON
        # =====================================================================
        dict(
            key="dragon_corpus",
            toc="Papers vs. Chinchilla",
            kicker="Step 1 · Feeding the Dragon",
            title="Why you can’t raise a fluent model on one bookshelf",
            tldr="All 214 papers hold just <b>5.73M tokens</b>—<b>299× short</b> of 85.7M Chinchilla (1.71B)—so pretrain broadly and save papers for a <b>3.3-epoch</b> WSD cooldown.",
            jump_label="Weigh the paper corpus against Chinchilla",
            tool_title="Paper Corpus vs. Chinchilla Demand",
            aria="Chart comparing unique tokens in the 240 abstracts, 214-PDF local full-text snapshot, and open web base corpora against Chinchilla 20N demand and Muennighoff multi-epoch effective token saturation",
            fig_size="t",
            primary_aid="2305.16264",
            prose=[
                "<p><b>The core idea:</b> Imagine trying to learn English from scratch by locking yourself in a closet with 214 academic papers and reading them cover-to-cover <b>300 times</b>. You wouldn't learn flexible language—you'd become a parrot who recites author rosters and footnotes verbatim. Pretraining needs two completely different diets: <em>breadth first</em> to build grammar and world intuition, then <em>specialty focus</em> at the very end. <i>(New to scaling laws? Read <a href=\"../pretraining/\">Guide 01: How Pretraining Actually Works →</a>.)</i></p>",
                "<p><b>Weighing the shelf:</b> Our catalog holds <b>240 open pretraining papers</b> (public CC0 bundle <code>corpus/abstracts.txt</code>: <b>441,854 bytes</b> / ~442 KB, <b>61,918 words</b>; the 214-paper baseline snapshot measured 370,390 bytes and <b>117,314</b> 2K-BPE tokens in <code>scripts/dragon_train.py</code>). Extracting full text from that 214-PDF local snapshot yields <b>~19.9 MB</b> and <b>~5.73M tokens</b> (split by paper count, about <b>5.17M</b> for the 193 train papers and <b>560K</b> for the 21 held-out ones). Under Chinchilla's compute-optimal rule (<a href=\"#ref-2203.15556\">Hoffmann et al.</a>, <code>D ≈ 20 · N</code>), <b><code>hatchling-42m</code> (42.48M)</b> wants <b>850M tokens</b> (<b>~148×</b> the 214 papers), and canonical <b><code>dragon-8gb</code> (85.71M)</b> wants <b>1.71B tokens</b>—<b>~299×</b> the full papers and <b>~14,600×</b> the 214-paper CC0 abstracts.</p>",
                "<p><b>The two-stage fix:</b> Pair a <b>24-second <code>hatchling</code> (4.76M) smoke test</b> on <code>corpus/abstracts.txt</code> with a <b>two-stage Warmup-Stable-Decay (WSD) curriculum</b> (<a href=\"#ref-2404.06395\">MiniCPM</a>, <a href=\"#ref-2502.02737\">SmolLM2</a>, <a href=\"#ref-2403.08763\">Ibrahim et al.</a>). Spend Stage 1 (the flat learning-rate plateau) on filtered open text like <a href=\"#ref-2406.17557\">FineWeb-Edu</a> or <a href=\"#ref-2402.00159\">Dolma</a> so Dragon learns fluent STEM English, then switch via <code>--resume --allow-corpus-change</code> for Stage-2 cooldown on a <b>local papers + open replay</b> mix landing right inside <b>~3.3 clean epochs</b>—safely below the 4-pass memorization wall.</p>",
            ],
            context=[
                "<p><a href=\"#ref-2305.16264\">Muennighoff et al.</a> (<i>Scaling Data-Constrained Language Models</i>) measured where repetition stops paying off. Up to about <b>4 epochs</b>, repeated clean text behaves nearly like fresh data; beyond that knee, marginal gains decay exponentially with saturation constant <code>R<sub>D</sub>* ≈ 15</code>. Even infinite passes over 5.73M unique tokens stall below <code>5.73M × 16 ≈ 91.7M</code> effective tokens—covering just <b>5.3%</b> of the 1.71B-token Chinchilla budget for <code>dragon-8gb</code>.</p>",
                "<p>Why keep <code>corpus/abstracts.txt</code> in the repo if ~442 KB cannot feed an 85.7M model? Because it is 100% CC0-clean, fits in Git, and lets <code>scripts/dragon_train.py --preset hatchling</code> exercise the exact same byte-level BPE builder, 90/10 doc split, GQA+SwiGLU forward pass, Hybrid Muon step, and held-out BPB evaluator in 24 seconds on any laptop before you download gigabytes of Stage-1 shards.</p>",
            ],
            formula="Passes = (20 · N) ÷ (U<sub>papers</sub> + U<sub>base</sub>)   &nbsp;·&nbsp;   D<sub>eff</sub> = U + U · R<sub>D</sub>* · (1 − e<sup>−(Passes − 1) / R<sub>D</sub>*</sup>)",
            formula_tex=r"\begin{gathered}\mathrm{Passes} = \frac{20 N}{U_{\mathrm{papers}} + U_{\mathrm{base}}} \\[6pt] D_{\mathrm{eff}} = U + U \cdot R_D^{*}\!\left(1 - e^{-(\mathrm{Passes}-1)/R_D^{*}}\right)\end{gathered}",
            aside=(
                "Derivation: sizing Stage-2 WSD annealing to land inside the 4-epoch knee",
                [
                    "Run canonical <code>dragon-8gb</code> (85.71M) to Chinchilla scale: <code>D = 20 × 85.71M = 1.714B</code> tokens. A 10% cooldown window holds <code>171.4M</code> tokens; mixing <b>10% local papers + 90% FineWeb-Edu replay</b> feeds <code>17.14M</code> tokens from the 193 train papers (~5.17M unique), which equals <b>3.32 epochs</b>—safely inside Muennighoff's 4-epoch knee.",
                    "In <code>scripts/dragon_train.py</code>, <code>wsd_lr_mult()</code> defaults to a 20% <code>1 − √t</code> cooldown window (<code>342.8M</code> tokens at Chinchilla scale). Using a <b>5% papers + 95% replay</b> mix across that 20% cooldown lands at the exact same <code>17.14M</code> paper tokens (<b>3.32 epochs</b>) while giving replay extra cushion.",
                    "Because WSD keeps the learning rate flat across Stage 1, you train the Stage-1 checkpoint once and can rerun Stage-2 paper annealing in <b>~1.6–3.3 projected hours</b> on an 8 GB GPU whenever new papers enter your catalog.",
                ],
            ),
            sidebar=(
                "214-paper corpus weights vs. dragon-8gb Chinchilla demand",
                [
                    ("240 CC0 abstracts (measured)", "<b>442 KB</b> · 61,918 words (214-paper baseline: 370 KB / <b>117,314</b> 2K-BPE tok; still >14,000× short of 1.71B)."),
                    ("214 full papers (local)", "<b>~19.9 MB</b> · ~3.10M words · <b>~5.73M</b> tok (mean 92.9 KB / 26.8K tok per paper)."),
                    ("193 train / 21 val split", "<b>~5.17M</b> train tok / <b>~560K</b> untouched val tok (estimated by paper count; split before BPE)."),
                    ("Stage-1 FineWeb-Edu slice", "<b>1.54B</b> tokens (90% plateau) → ~3.09 GB on disk as a <code>uint16</code> shard."),
                    ("Stage-2 WSD cooldown", "<b>171.4M</b> tok @ 10% papers (or 342.8M @ 5%) → <b>3.32 epochs</b> on 193 train papers."),
                ],
            ),
            legend=[
                ("#42dfa9", "Effective tokens (Muennighoff R_D*=15)"),
                ("#38bdf8", "Chinchilla 20N target"),
                ("#f5a65b", "Raw unique corpus (U_papers + U_base)"),
                ("#f26d7d", "4-epoch repetition knee"),
            ],
            fields=[
                ("Model size (N)", 10, 125, 5, 85, "M", 45),
                ("Unique paper corpus (U)", 0.05, 50, 0.01, 5.73, "M", 0.09),
                ("Open base corpus (FineWeb-Edu)", 0, 2000, 50, 1500, "M", 0),
            ],
            presets=[
                ("Abstracts-only trap (93K)", [45, 0.09, 0]),
                ("Two-stage Dragon: 1.5B FineWeb + 214 papers", [85, 5.73, 1500]),
                ("214 full papers only (5.73M)", [85, 5.73, 0]),
                ("Hatchling-42M balanced", [40, 5.73, 800]),
            ],
            limits="Computes Chinchilla target D = 20·N and effective tokens via Muennighoff et al. (2305.16264) with R<sub>D</sub>* = 15. Never push copyrighted PDFs to public repos; extract full text locally and commit only recipes or CC0 abstracts. <b>Check:</b> at 85M with 5.73M papers and 1,500M open base, passes = 1.13× (healthy). Click 'Abstracts-only trap (93K)' to watch passes jump to 10,000× while effective tokens stall at 1.44M.",
            lab_spec=dict(
                key="dragon_corpus",
                inputs=["N_m", "U_papers_m", "U_base_m"],
                primary_readout="passes",
                formulas=[
                    "target_m = 20 * N_m",
                    "U_total_m = U_papers_m + U_base_m",
                    "passes = target_m / U_total_m",
                    "R_D = 15.0",
                    "d_eff_m = target_m if passes <= 1.0 else U_total_m * (1.0 + R_D * (1.0 - exp(-(passes - 1.0) / R_D)))",
                    "chinchilla_fill_pct = 100.0 * min(d_eff_m, target_m) / target_m",
                    "cooldown_paper_epochs = (0.10 * 0.10 * target_m) / U_papers_m if U_base_m > 0 else passes",
                ],
                check_default=dict(inputs=[85, 5.73, 1500], readout=1700.0 / 1505.73),
                check_trial=dict(inputs=[45, 0.09, 0], readout=900.0 / 0.09),
            ),
        ),
        # =====================================================================
        # PART 2 — CUTTING THE SCALES (LEAN UINT16 TOKENIZER)
        # =====================================================================
        dict(
            key="dragon_vocab",
            toc="Lean uint16 tokenizer",
            kicker="Step 2 · Cutting the Scales",
            title="Why a 128k vocabulary starves an 85M Dragon",
            tldr="Untied 128k vocabs burn <b>68.6%</b> of weights and <b>8.41 GB</b> of logits; tied <b>16,384</b> fits <code>uint16</code> at <b>12.2%</b> embeddings and <b>1.07 GB</b>.",
            jump_label="Optimize vocabulary size vs. embedding tax",
            tool_title="Vocabulary Size vs. Embedding Tax & Logit Spike",
            aria="Stacked parameter breakdown and unchunked logit memory chart showing how vocabulary size from 4k to 128k alters embedding share, uint16 vs uint32 disk size, and ML prose compression",
            fig_size="t",
            primary_aid="2407.13623",
            prose=[
                "<p><b>The core idea:</b> Every language model begins with a numbered dictionary—a <b>tokenizer</b>—that chops text into integer IDs and gives each ID its own lookup row of weights. Frontier models ship giant dictionaries (128,256 entries in Llama 3; 151,936 in Qwen3), which is great at 70B scale—but bolting a 128k dictionary onto an 85M Dragon is like strapping semi-truck tires onto a Miata: nearly <b>70% of your entire brain</b> disappears into the lookup table before a single Transformer layer gets to think. <i>(New to BPE and the 65,536 binary cliff? Read <a href=\"../tokenizers/\">Guide 02: How Tokenizers Actually Work →</a>.)</i></p>",
                "<p><b>Sizing the dictionary for 85M:</b> <a href=\"#ref-2407.13623\">Tao et al.</a> found that the best dictionary grows with the model: about 39K entries for a 3B model. Dragon is far smaller, so we chose <b>16,384 entries</b> with <b>tied input/output embeddings</b> (sharing one table to read tokens in and predict tokens out). That exact size is our choice, not a figure from the paper. On canonical <b><code>dragon-8gb</code></b> (<code>75.22M</code> non-embedding weights), a tied <b>16,384</b> dictionary spends just <b>10.49M weights (12.2%)</b> on embeddings, leaving <b>87.8%</b> for the 12 layers—versus <b>31.2%</b> in GPT-2's 50k table or <b>68.6%</b> untied at 128k (73.2% at <code>d=768</code> in the lab on the right).</p>",
                "<p><b>Two free hardware wins:</b> Keeping <code>V ≤ 16,384</code> stays cleanly under the <b>65,536 <code>uint16</code> binary cliff</b>, storing every token ID in 2 bytes instead of 4 (holding a 1.71B-token dataset at <b>3.43 GB</b> instead of <b>6.86 GB</b>). Better yet, when the model scores every possible next word at once (<code>8·B·S·V</code> bytes of logits + gradients), shrinking <code>V</code> from 128k to 16,384 slashes that unchunked memory slab from an instant-OOM <b>8.41 GB</b> down to <b>1.07 GB</b>—before Step 3 chops it all the way down to <b>33.6 MB</b>.</p>",
            ],
            context=[
                "<p><a href=\"#ref-2402.01035\">Dagan et al.</a> showed that a tokenizer trained on its own domain (code, in their tests) packs that domain tighter than a general one. A 16,384-entry BPE trained on text that includes ML papers—never your held-out ones—can merge frequent terms like <code>SwiGLU</code>, <code>RMSNorm</code>, <code>FlashAttention</code>, <code>softmax</code>, and <code>arXiv</code> into single IDs. We expect <b>~3.6–3.8 bytes/token</b> on ML prose, but have not measured it (our tiny 2,048-vocab <code>hatchling</code> tokenizer hits <b>3.15 bytes/token</b> on <code>corpus/abstracts.txt</code>).</p>",
                "<p>For Tensor Core alignment, pad <code>vocab_size</code> to a multiple of <b>64</b> (<code>16,384 = 256 × 64</code>; <code>2,048 = 32 × 64</code>). In <code>scripts/dragon_train.py</code>, IDs <code>0..255</code> are raw UTF-8 bytes, ID <code>256</code> is <code>&lt;|eot|&gt;</code> document boundary, and <code>257..V−1</code> are BPE merges. Packing documents end-to-end with <code>EOT_ID = 256</code> ensures zero padding waste in attention heads.</p>",
            ],
            formula="N<sub>emb</sub> = (1 or 2) · V · d   &nbsp;·&nbsp;   Logits VRAM (GB) = 8 · B · S · V ÷ 10⁹   &nbsp;·&nbsp;   Shard GB = (2 or 4) · D ÷ 10⁹",
            formula_tex=r"\begin{gathered}N_{\mathrm{emb}} = (1\text{ or }2)\,V d \qquad \mathrm{Shard\ GB} = \frac{(2\text{ or }4)\,D}{10^{9}} \\[6pt] \mathrm{Logits\ GB} = \frac{8 B S V}{10^{9}}\end{gathered}",
            aside=(
                "Built-in leak-free uint16 BPE in scripts/dragon_train.py (prepare_shards)",
                [
                    "<code>scripts/dragon_train.py</code> ships a zero-dependency pure-Python <code>ByteBPETokenizer</code> (<code>0..255</code> raw bytes, <code>256=&lt;|eot|&gt;</code>, <code>257+</code> merges) and calls <code>prepare_shards()</code> automatically on every run—splitting documents 90/10 <b>before</b> counting BPE merges so held-out validation papers never leak into vocabulary statistics.",
                    "<pre><code># Splits docs 90/10 (216 train / 24 val today), fits BPE on train only,\n"
                    "# asserts max(ids) &lt; vocab_size &lt;= 65536, and writes uint16 shards:\n"
                    "python3 scripts/dragon_train.py --preset hatchling \\\n"
                    "  --corpus corpus/abstracts.txt --steps 200 --out-dir dragon_out\n"
                    "# -&gt; dragon_out/tokenizer.json, dragon_out/train.bin (uint16), dragon_out/val.bin (uint16)</code></pre>",
                    "On <code>corpus/abstracts.txt</code>, pure-Python BPE trains a 2,048-entry vocabulary in <b>2.15 s</b>. The script trains its tokenizer on the whole corpus file, which is far too slow for a multi-gigabyte Stage-1 FineWeb-Edu shard. There, change the code to train on a ~100 MB sample, or swap in Rust-backed Hugging Face <code>tokenizers</code>. Stage 2 then reuses the saved tokenizer via <code>--resume --allow-corpus-change</code>.",
                ],
            ),
            sidebar=(
                "Embedding tax & logit slab across vocabularies (dragon-8gb d=640 vs. d=768 lab)",
                [
                    ("V = 2,048 tied (hatchling)", "0.52M emb (<b>11.0%</b> of 4.76M at d=256) · 3.15 B/tok measured on abstracts."),
                    ("V = 16,384 tied (dragon-8gb)", "10.49M emb (<b>12.2%</b> of 85.71M at d=640; 14.9% at d=768) · 1.07 GB unchunked logits."),
                    ("V = 50,304 tied (elder-124m)", "38.63M emb (<b>31.2%</b> of 123.88M at d=768) · 3.30 GB unchunked logits."),
                    ("V = 65,536 tied (uint16 max)", "Exact 2-byte storage cliff · 4.29 GB unchunked logits at B=8, S=1,024."),
                    ("V = 128,256 untied (Llama 3)", "164.2M emb at d=640 (<b>68.6%</b>; 73.2% at d=768) · <b>8.41 GB logits (OOM!)</b> · <code>uint32</code>."),
                ],
            ),
            legend=[
                ("#b4a0ff", "Embeddings + LM head share"),
                ("#38bdf8", "12-layer Transformer backbone"),
                ("#f5a65b", "Unchunked logits GB (B=8, S=1024)"),
                ("#f26d7d", "65,536 uint16 storage cliff"),
            ],
            fields=[
                ("Vocabulary size (V)", 4096, 131072, 1024, 16384, "", 128000),
                ("Hidden width (d)", 512, 1024, 128, 768, "", 768),
            ],
            toggles=[
                ("tied", "Tie emb + LM head", True),
            ],
            presets=[
                ("Llama 3 scale (V=128k)", [128000, 768]),
                ("Dragon sweet spot (V=16,384)", [16384, 768]),
                ("Ultra-lean (V=8,192)", [8192, 768]),
                ("GPT-2 Nano (V=50,176)", [50176, 768]),
            ],
            limits="Interactive sweep holds a 12-layer GQA-3 SwiGLU backbone (d_ff = 2.5·d; 71.98M non-emb weights at d = 768, following 122·d² + 25·d; canonical dragon-8gb uses d=640, d_ff=2752 for 75.22M non-emb). Unchunked logits use 8·B·S·V bytes at B = 8, S = 1,024. <b>Check:</b> at V = 16,384, d = 768 tied, embedding share is 14.88% (uint16). Click 'Llama 3 scale' to watch share hit 57.73% tied (73.20% untied) and logits hit 8.39 GB.",
            lab_spec=dict(
                key="dragon_vocab",
                inputs=["V", "d"],
                toggles=["tied"],
                primary_readout="emb_share_pct",
                formulas=[
                    "backbone = 122 * d * d + 25 * d",
                    "emb = (1 if tied else 2) * V * d",
                    "total = backbone + emb",
                    "emb_share_pct = 100.0 * emb / total",
                    "bytes_per_id = 2 if V <= 65536 else 4",
                    "shard_1_71b_gb = (bytes_per_id * 1.714e9) / 1e9",
                    "logits_b8_s1024_gb = (8 * 1024 * V * 8) / 1e9",
                    "est_ml_bpt = 2.0 + 0.40 * log2(V / 1024.0)",
                ],
                check_default=dict(inputs=[16384, 768], toggles=dict(tied=True), readout=100.0 * (16384 * 768) / (122 * 768 * 768 + 25 * 768 + 16384 * 768)),
                check_trial=dict(inputs=[128000, 768], toggles=dict(tied=True), readout=100.0 * (128000 * 768) / (122 * 768 * 768 + 25 * 768 + 128000 * 768)),
            ),
        ),
        # =====================================================================
        # PART 3 — THE 8.0 GB MEMORY LEDGER
        # =====================================================================
        dict(
            key="dragon_vram",
            toc="8.0 GB memory ledger",
            kicker="Step 3 · The 8 GB Memory Diet",
            title="Where the invisible 98% of GPU memory hides",
            tldr="85.7M weights take <b>171 MB</b>, yet activations and logits can overflow 8 GB—Muon, checkpointing, and 256-tok chunked CE hold the modeled peak at <b>2.09 GB BF16</b>.",
            jump_label="Balance every megabyte against the 8.0 GB ceiling",
            tool_title="dragon-8gb (85.7M) Peak VRAM Stack vs. 8.0 GB Ceiling",
            aria="Stacked memory ledger from scripts/dragon_train.py showing static weights and optimizer states, layer activations, 256-token chunked cross-entropy logits, and 0.80 GB runtime overhead against a hard 8.0 GB GPU limit",
            fig_size="t",
            primary_aid="2205.05198",
            predict=dict(
                prompt="Stretch Dragon’s vocabulary to 56K (~112M weights, 224 MB in BF16) and train at B=16, S=2,048 with AdamW, no checkpointing and no chunked CE. What eats the most VRAM?",
                options=[
                    "Model weights (~0.22 GB)",
                    "Unchunked logits + activations (~26.6 GB)",
                    "CUDA/MPS runtime overhead (0.80 GB)",
                ],
                answer=1,
                reveal="Unchunked logits + activations dominate (~26.56 GB: 15.03 GB logits + 11.53 GB activations), driving peak VRAM to 29.15 GB—about 130× the BF16 weights. Switching on Muon, block checkpointing and 256-token chunked CE slashes that exact stress test down to 3.87 GB.",
            ),
            prose=[
                "<p><b>The mystery:</b> An 85.71M model's weights take just <b>171 MB</b> in BF16—so how on earth can training blow past <b>8,000 MB</b>? Because in a plain run at batch 16, the weights are only 2% of the story. Three invisible memory monsters sit beside them during every step: <b>optimizer notebooks</b>, <b>saved forward scratchpads</b>, and <b>giant vocabulary guess-sheets</b>. <i>(Want the deep intuition behind attention memory and optimizers? See <a href=\"../attention-and-kernels/\">Guide 03: Attention</a> and <a href=\"../optimizers/\">Guide 04: Optimizers</a>.)</i></p>",
                "<p><b>Monster 1 — Optimizer notebooks (saved 301 MB):</b> Standard AdamW keeps four extra copies of every weight (gradients, FP32 master weights, momentum, and variance = <b>16 bytes/weight</b>, or <b>1.37 GB</b> static). Routing Dragon's <b>75.20M 2D hidden matrices</b> to <b>Hybrid Muon</b> drops AdamW's second-moment buffer (12 bytes/weight), trimming static state to <b>1.07 GB</b>.</p>",
                "<p><b>Monster 2 — Saved scratchpads (cut 7.9×):</b> To run backprop, PyTorch normally saves every intermediate tensor from all 12 layers—<b>1.44 GB</b> at <code>B=4, S=1,024</code> even with <a href=\"#ref-2205.14135\">FlashAttention</a>. Turning on <b>block checkpointing</b> throws away inside-layer scratchpads and recomputes one whole layer at a time during backward (<a href=\"#ref-2205.05198\">Korthikanti et al.</a> describe a selective version that recomputes less), collapsing activations to <b>0.18 GB BF16</b> (0.37 GB FP32).</p>",
                "<p><b>Monster 3 — The vocabulary guess-sheet (cut 16×):</b> Computing loss on all <code>B × S</code> positions at once allocates a massive <code>[B, S, V]</code> logit + gradient slab (<b>0.54 GB</b> at <code>B=4</code>; <b>1.07 GB</b> at <code>B=8</code>). Slicing cross-entropy into <b>256-token chunks</b> (<a href=\"#ref-2410.10989\">Liger Kernel</a> pattern in <code>Dragon._chunked_ce</code>) caps logits at a flat <b>0.034 GB (33.6 MB)</b>! Add <b>0.80 GB</b> of GPU runtime overhead and canonical <b><code>dragon-8gb</code></b> peaks at <b>1.07 + 0.18 + 0.034 + 0.80 = 2.09 GB BF16</b> (<b>+5.91 GB free</b>; <b>2.27 GB FP32</b>)—leaving room for 4–8 GB GPUs, Apple Silicon, or free Colab.</p>",
            ],
            context=[
                "<p>Why does <code>Dragon._chunked_ce()</code> wrap each 256-token slice inside <code>torch.utils.checkpoint</code>? Without per-chunk checkpointing, PyTorch's autograd graph retains every chunk's <code>[256, V]</code> logit tensor in memory until <code>backward()</code> runs—recreating the full <code>[B, S, V]</code> memory spike! Checkpointing each chunk discards the <code>[256, V]</code> logits immediately after computing the scalar sum and recomputes one 33.6 MB slice at a time during backward.</p>",
                "<p>Notice the FP32 vs. BF16 trade-off in <code>runs/dragon_specs.json</code>: on Apple Silicon MPS or CPU (where <code>scripts/dragon_train.py</code> runs FP32 by default), weights (<code>0.34 GB</code>) and grads (<code>0.34 GB</code>) replace BF16 + FP32 master weights (exact same <code>0.69 GB</code> total!), while activations double from <b>0.18 GB → 0.37 GB</b>. Passing <code>--bf16</code> on CUDA enables BF16 autocast (weights and grads stay FP32, the same total) and drops canonical <code>dragon-8gb</code> from <b>2.27 GB FP32</b> to <b>2.09 GB BF16</b>. Without Flash SDPA, eager attention's <code>O(S²)</code> score matrices would add gigabytes at <code>S=2,048</code>, making PyTorch's fused <code>F.scaled_dot_product_attention</code> essential.</p>",
            ],
            formula="Peak GB = Static<sub>opt</sub> + Activations<sub>ckpt</sub> + Logits<sub>chunk256</sub> + 0.80 GB<sub>runtime</sub>   ≤   8.0 GB",
            formula_tex=r"\begin{gathered}\mathrm{Peak\ GB} = \mathrm{Static}_{\mathrm{opt}} + \mathrm{Act}_{\mathrm{ckpt}} + \mathrm{Logits}_{\mathrm{chunk256}} + 0.80\ \mathrm{GB} \\[4pt] \mathrm{Peak\ GB} \le 8.0\ \mathrm{GB}\end{gathered}",
            aside=(
                "Verify your 8 GB envelope before training: scripts/dragon_train.py --dry-run",
                [
                    "No source patches needed—<code>scripts/dragon_train.py</code> ships block checkpointing (<code>grad_checkpoint=True</code>), checkpointed 256-token chunked cross-entropy (<code>ce_chunk_size=256</code>), Flash SDPA, and the analytical VRAM estimator built in. Run <code>--dry-run</code> to audit any preset in under 2 seconds and emit a machine-readable JSON manifest:",
                    "<pre><code>python3 scripts/dragon_train.py \\\n"
                    "  --preset dragon-8gb \\\n"
                    "  --corpus corpus/abstracts.txt \\\n"
                    "  --dry-run \\\n"
                    "  --manifest-out runs/dragon_8gb_dryrun.json</code></pre>",
                    "Actual output recorded in <a href=\"../../data/dragon/dragon_8gb_dryrun.json\"><code>dragon_8gb_dryrun.json</code></a> (<code>fits_8gb_bf16: true</code>, <code>fits_8gb_active: true</code>):",
                    "<pre><code>DRAGON PRETRAIN | preset=dragon-8gb | opt=MUON | precision=FP32\n"
                    "Params: 85,705,856 (85.71M) | Muon 2D: 75,202,560 | AdamW: 10,503,296\n"
                    "Arch:   L=12 d=640 d_ff=2752 GQA=10/2 V=16384 S=1024 ckpt=True chunkCE=256\n"
                    "8GB VRAM Budget (FP32 active loop, B=4x16=65,536 tok/step):\n"
                    "  weights=0.34G grads=0.34G master=0.00G opt=0.38G act=0.37G logits=0.03G overhead=0.80G =&gt; TOTAL=2.27G/8.00G (+5.73G)\n"
                    "  (Ref BF16+FP32 master on CUDA --bf16: act=0.18G =&gt; TOTAL=2.09G/8.00G (+5.91G))</code></pre>",
                ],
            ),
            sidebar=(
                "dragon-8gb exact megabyte ledger (B=4, S=1,024, V=16,384, BF16 modeled)",
                [
                    ("Canonical chassis (85.71M)", "<code>L=12, d=640, d_ff=2752, GQA=10/2, V=16,384, S=1,024, ckpt=True, chunkCE=256</code>."),
                    ("Static (w + g + master + opt)", "<b>1.07 GB</b> Hybrid Muon (vs. <b>1.37 GB</b> AdamW; saves 301 MB)."),
                    ("Activations (Flash SDPA)", "<b>1.44 GB</b> uncheckpointed → drops <b>7.9×</b> to <b>0.18 GB</b> with <code>grad_checkpoint=True</code> (0.37 GB FP32)."),
                    ("Logits + CE buffer", "<b>0.54 GB</b> unchunked → drops <b>16×</b> to <b>0.034 GB</b> (33.6 MB) with <code>ce_chunk_size=256</code>."),
                    ("Runtime + allocator floor", "<b>0.80 GB</b> CUDA/MPS kernels, workspaces, fragmentation."),
                    ("Total peak VRAM", "<b>2.09 GB BF16</b> (<b>2.27 GB FP32</b>) canonical vs. <b>4.15 GB</b> all-off AdamW at B=4 (<b>6.13 GB</b> at B=8)."),
                ],
            ),
            legend=[
                ("#38bdf8", "Static (weights + grads + master + opt)"),
                ("#42dfa9", "Layer activations"),
                ("#b4a0ff", "Logits + CE (chunked 256 vs. full)"),
                ("#f5a65b", "Runtime overhead (0.80 GB)"),
                ("#f26d7d", "Hard 8.0 GB ceiling"),
            ],
            fields=[
                ("Micro-batch (B_micro)", 1, 16, 1, 4, "", 16),
                ("Sequence length (S)", 256, 2048, 256, 1024, " tok", 2048),
                ("Vocab size (V, thousands)", 8, 64, 8, 16, "k", 56),
            ],
            toggles=[
                ("muon", "Hybrid Muon", True),
                ("ckpt", "Block Ckpt", True),
                ("chunk_ce", "Chunked CE (256)", True),
            ],
            presets=[
                ("Stress test (B=16, S=2048, 56k)", [16, 2048, 56]),
                ("dragon-8gb canonical (B=4, S=1024, 16k)", [4, 1024, 16]),
                ("Long context (B=4, S=2048, 16k, modeled)", [4, 2048, 16]),
                ("Big micro-batch (B=16, S=1024, 16k)", [16, 1024, 16]),
            ],
            limits="Exact BF16 estimator from scripts/dragon_train.py (dragon-8gb: L=12, d=640, d_ff=2752, muonN=75,202,560, normsN=17,536, chunk=256, overhead=0.80 GB). <b>Check:</b> at B=4, S=1,024, V=16k with all toggles ON, peak is 2.09 GB (2.27 GB FP32). Click 'Stress test' (B=16, S=2,048, V=56k) to hold peak at 3.87 GB—then toggle all three OFF to watch peak explode to 29.15 GB.",
            lab_spec=dict(
                key="dragon_vram",
                inputs=["B", "S", "V_k"],
                toggles=["muon", "ckpt", "chunk_ce"],
                primary_readout="peak_gb",
                formulas=[
                    "V = V_k * 1024",
                    "L = 12; d = 640; d_ff = 2752; muon_n = 75202560; norms_n = 17536",
                    "emb_n = V * d",
                    "adam_n = emb_n + norms_n",
                    "static_gb = (muon_n * 12 + adam_n * 16) / 1e9 if muon else ((muon_n + adam_n) * 16) / 1e9",
                    "layer_act = (B * S * (10 * d + 3 * d_ff) * 2) / 1e9",
                    "act_gb = (L * B * S * d * 2) / 1e9 + layer_act if ckpt else L * layer_act",
                    "logit_rows = min(B * S, 256) if chunk_ce else (B * S)",
                    "logits_gb = (2 * logit_rows * V * 4) / 1e9",
                    "peak_gb = static_gb + act_gb + logits_gb + 0.80",
                ],
                check_default=dict(inputs=[4, 1024, 16], toggles=dict(muon=True, ckpt=True, chunk_ce=True), readout=2.0870),
                check_trial=dict(inputs=[16, 2048, 56], toggles=dict(muon=True, ckpt=True, chunk_ce=True), readout=3.8712),
            ),
        ),
        # =====================================================================
        # PART 4 — TEACHING DRAGON TO BREATHE FIRE
        # =====================================================================
        dict(
            key="dragon_loop",
            toc="Grad accum, Muon & WSD",
            kicker="Step 4 · Teaching Dragon to Breathe Fire",
            title="How an 8 GB GPU runs a 65K–131K global batch",
            tldr="Gradient accumulation hits <b>65K–131K tok/step</b> in a <b>183 MB</b> slab, while Hybrid Muon + WSD projects 1.71B Chinchilla in <b>16.3 h</b> (15 TF/s).",
            jump_label="Tune micro-batch, grad accum, and WSD schedule",
            tool_title="Gradient Accumulation, WSD Curve & Wall-Clock Planner",
            aria="Dual chart showing gradient accumulation micro-trips alongside the WSD warmup-stable-decay learning rate schedule and projected dragon-8gb Chinchilla wall-clock hours",
            fig_size="dual",
            primary_aid="2502.16982",
            prose=[
                "<p><b>The core idea:</b> Fitting inside 8 GB solves memory, but updating weights after just 4 tiny sequences (4,096 tokens) is like steering a car by staring two feet ahead—every noisy sentence yanks the wheel. Real pretraining wants <b>65,536 to 131,072 tokens per update</b>. <b>Gradient accumulation</b> solves this like hauling groceries in 16 small trips before updating your ledger: run <code>B_micro = 4</code> through the GPU <code>16</code> times, sum <code>loss / 16</code> in place inside <code>p.grad</code>, and take one clean optimizer step using the exact same <b>183 MB</b> activation slab.</p>",
                "<p><b>Why Hybrid Muon + WSD?</b> Inside <code>scripts/dragon_train.py</code>, <b>Muon</b> handles all <b>75.20M 2D hidden matrices</b> (<b>87.7%</b> of weights, using 5 fast Newton-Schulz steps and Moonlight's <code>0.2·√max(rows, cols)</code> scaling from <a href=\"#ref-2502.16982\">Liu et al.</a>) while <b>AdamW</b> handles embeddings and 1D norms. Instead of a rigid Cosine schedule that forces you to guess total steps up front, <b>Warmup-Stable-Decay (WSD)</b> (<a href=\"#ref-2404.06395\">MiniCPM</a>, <a href=\"#ref-2405.18392\">Hägele et al.</a>) cruises flat so you can branch any checkpoint into a short cooldown—with per-head <b>QK-Norm</b> (<a href=\"#ref-2309.14322\">Wortsman et al.</a>) and gradient clipping (<code>1.0</code>) blocking spikes. <i>(See <a href=\"../optimizers/\">Guide 04: Optimizers</a> for the foggy-canyon race.)</i></p>",
                "<p><b>Honest wall-clock math:</b> Full Chinchilla durations below are <b>analytical projections (not executed)</b> from <a href=\"../../data/dragon/dragon_specs.json\"><code>dragon_specs.json</code></a> at <b>15.0 TF/s</b> sustained BF16 (~<b>29.2k tok/s</b>): <code>dragon-8gb</code>'s <b>1.71B-token</b> run projects to <b>16.3 hours</b> (26,156 steps at 65K batch), and <code>hatchling-42m</code>'s <b>850M-token</b> run projects to <b>4.0 hours</b>. Before spending an hour on a GPU, the 4.76M <code>hatchling</code> smoke run verifies the entire loop in <b>24.1 seconds</b> (measured).</p>",
            ],
            context=[
                "<p>Why does quintic Newton-Schulz orthogonalization help? In <a href=\"../../data/dragon/dragon_specs.json\"><code>dragon_specs.json</code></a>, we verified <code>newton_schulz5()</code> on a badly conditioned test matrix <code>diag(1.0, 0.05)</code> (condition number <b>20.0</b>): 5 steps with coefficients <code>(3.4445, −4.7750, 2.0315)</code> compress the singular values to <code>[0.7578, 0.6978]</code>—a condition number of <b>1.086</b> (<b>18.4× compression</b>). <a href=\"#ref-2505.02222\">Shah et al.</a> found Muon needs about 10–15% fewer tokens than AdamW to reach the same loss, and that the edge holds at large batch sizes. On <code>dragon-8gb</code> it also saves 301 MB.</p>",
                "<p>Spec-sheet TFLOPs overstate consumer card speed: an 8 GB RTX 4060 peaks at 30.2 TF/s BF16 with FP32 accumulation and sustains roughly 15–18 TF/s under real memory/recompute overhead, while an RTX 3070 sustains ~15 TF/s. These are rough estimates, and Macs run far slower. Drag the TF/s slider in the planner to match your measured throughput from a 200-step benchmark.</p>",
            ],
            formula="B<sub>glob</sub> = B<sub>micro</sub> · A<sub>accum</sub> · S   &nbsp;·&nbsp;   WSD<sub>decay</sub>(p) = 0.05 + 0.95 · (1 − √p)   &nbsp;·&nbsp;   Hours<sub>proj</sub> = (20·N · 6·N) ÷ (TF/s · 3,600)",
            formula_tex=r"\begin{gathered}B_{\mathrm{glob}} = B_{\mathrm{micro}} A_{\mathrm{accum}} S \quad\cdot\quad \mathrm{WSD}(p) = 0.05 + 0.95(1 - \sqrt{p}) \\[6pt] \mathrm{Hours}_{\mathrm{proj}} = \frac{120 N^{2}}{\mathrm{TF/s} \cdot 3600}\end{gathered}",
            aside=(
                "Canonical two-stage WSD CLI commands using scripts/dragon_train.py",
                [
                    "Everything runs through one script—no separate config patches required. Use <code>--stop-at</code> to halt Stage 1 right at the end of the WSD plateau while preserving the full <code>--steps</code> schedule horizon, then resume on your Stage-2 paper + replay corpus with <code>--resume --allow-corpus-change</code> (which automatically reuses the saved Stage-1 tokenizer and optimizer states). The script holds out a random 10% of whatever file you give it, so keep your 21 validation papers out of the Stage-2 file yourself.",
                    "<pre><code># 0) Dry-run VRAM check (&lt;2 s) — writes reproducible JSON manifest\n"
                    "python3 scripts/dragon_train.py --preset dragon-8gb \\\n"
                    "  --corpus corpus/abstracts.txt --dry-run \\\n"
                    "  --manifest-out runs/dragon_8gb_dryrun.json\n\n"
                    "# 1) Stage 1 (80% constant-LR plateau on FineWeb-Edu, B=4 x grad_accum=16 = 65,536 tok/step)\n"
                    "#    Full 1.71B Chinchilla horizon = 26,156 steps; dragon_train.py WSD decay starts at 80% (step 20,925)\n"
                    "python3 scripts/dragon_train.py --preset dragon-8gb --bf16 \\\n"
                    "  --corpus data/fineweb_edu_stage1.txt \\\n"
                    "  --optimizer muon --steps 26156 --stop-at 20925 --save-every 2000 \\\n"
                    "  --out-dir checkpoints/dragon8gb --manifest-out runs/dragon_stage1.json\n\n"
                    "# 2) Stage 2 (final 20% 1-sqrt(t) cooldown on 5% local 193 papers + 95% replay = 3.32 paper epochs)\n"
                    "python3 scripts/dragon_train.py --preset dragon-8gb --bf16 \\\n"
                    "  --corpus data/stage2_papers_replay.txt \\\n"
                    "  --optimizer muon --steps 26156 \\\n"
                    "  --resume checkpoints/dragon8gb/checkpoint.pt --allow-corpus-change \\\n"
                    "  --out-dir checkpoints/dragon8gb --manifest-out runs/dragon_stage2.json</code></pre>",
                    "Want a 131K global batch at half the activation memory? Pass <code>--batch-size 2 --grad-accum 64 --steps 13078 --stop-at 10463</code>—identical 131,072 tokens/step with a <b>91 MB</b> activation slab.",
                ],
            ),
            sidebar=(
                "Projected full-run budgets (not executed) vs. measured 24 s smoke test",
                [
                    ("dragon-8gb @ 15 TF/s (proj.)", "<b>29.2k tok/s</b> → 1.71B Chinchilla in <b>16.3 h projected</b> (Stage-2 10% tail: ~1.6 h)."),
                    ("dragon-8gb @ 18 TF/s (proj.)", "<b>35.0k tok/s</b> → 1.71B Chinchilla in <b>13.6 h projected</b> (RTX 4060 BF16)."),
                    ("hatchling-42m @ 15 TF/s (proj.)", "<b>58.9k tok/s</b> → 850M Chinchilla in <b>4.0 h projected</b> (~5.0 h @ 12 TF/s MPS)."),
                    ("hatchling 4.76M (measured)", "<b>33.9k tok/s</b> on Apple Silicon MPS FP32 → 200 steps (819K tok) in <b>24.1 s</b>."),
                ],
            ),
            legend=[
                ("#38bdf8", "WSD learning rate multiplier"),
                ("#42dfa9", "Stage 1: Open base plateau (90% sketch; 80% CLI default)"),
                ("#f5a65b", "Stage 2: Paper annealing (10% sketch; 20% CLI default)"),
                ("#b4a0ff", "Global batch tokens / step"),
            ],
            fields=[
                ("Micro-batch (B_micro)", 1, 8, 1, 4, "", 2),
                ("Grad accumulation steps", 1, 64, 1, 16, "×", 64),
                ("GPU sustained rate (TF/s)", 8, 45, 1, 15, " TF", 15),
            ],
            presets=[
                ("2× global batch at ½ VRAM (B=2, acc=64)", [2, 64, 15]),
                ("dragon-8gb default 65K batch (B=4, acc=16)", [4, 16, 15]),
                ("dragon-8gb 131K batch (B=4, acc=32)", [4, 32, 15]),
                ("Apple Silicon laptop (B=2, acc=32, 12 TF)", [2, 32, 12]),
            ],
            limits="Exact dragon-8gb Chinchilla projection from runs/dragon_specs.json (N=85,705,856; 20N=1.714B tok; 6N=514.2M FLOPs/tok; S=1,024; not executed). <b>Check:</b> at B=4, accum=16, 15 TF/s, B_glob=65,536 tok/step (26,156 steps, 16.3 h projected, 183 MB micro-batch activations). Click preset 1 (B=2, accum=64) to double B_glob to 131,072 while halving activation VRAM to 91 MB.",
            lab_spec=dict(
                key="dragon_loop",
                inputs=["B_micro", "grad_accum", "tf_s"],
                primary_readout="tokens_per_step",
                formulas=[
                    "S = 1024; N = 85_705_856; D_chinchilla = 20 * N; flops_tok = 6 * N",
                    "tokens_per_step = B_micro * grad_accum * S",
                    "total_steps = ceil(D_chinchilla / tokens_per_step)",
                    "tok_per_sec = (tf_s * 1e12) / flops_tok",
                    "step_sec = tokens_per_step / tok_per_sec",
                    "chinchilla_hours = D_chinchilla / tok_per_sec / 3600.0",
                    "stage2_hours = 0.10 * chinchilla_hours",
                    "act_ckpt_mb = (12 * B_micro * S * 640 * 2 + B_micro * S * (10 * 640 + 3 * 2752) * 2) / 1e6",
                ],
                check_default=dict(inputs=[4, 16, 15], readout=65536.0),
                check_trial=dict(inputs=[2, 64, 15], readout=131072.0),
            ),
        ),
        # =====================================================================
        # PART 5 — PROVING DRAGON LEARNED
        # =====================================================================
        dict(
            key="dragon_eval",
            toc="Held-out BPB & manifests",
            kicker="Step 5 · Catching It Cheating",
            title="Did Dragon actually learn—or memorize the answer key?",
            tldr="Raw nats hide tokenizer bloat (<b>0.962</b> beats <b>1.021 BPB</b> despite higher CE); only leak-free held-out <b>BPB</b> catches memorization U-curves like <b>3.633 → 3.991</b>.",
            jump_label="Test BPB invariance and inspect committed run manifests",
            tool_title="Bits Per Byte (BPB) & Memorization-vs-Generalization Monitor",
            aria="Unit conversion pipeline from cross-entropy nats to bits per byte alongside train versus held-out BPB curves showing memorization U-curves",
            fig_size="dual",
            primary_aid="2309.14322",
            prose=[
                "<p><b>The core idea:</b> A falling training-loss chart only proves backprop works—not that your model learned anything useful. A student who memorizes the practice exam gets 100% in study hall and bombs the final. That is why <code>scripts/dragon_train.py</code> locks away <b>10% of papers before the tokenizer even sees them</b> (193 train vs. 21 unseen validation papers) and grades everything in <b>Bits Per Byte (BPB)</b>—the tokenizer-proof “miles per gallon” yardstick where <code>2.40 nats</code> at <code>3.60 B/tok</code> (<b>0.962 BPB</b>) beats <code>2.30 nats</code> at <code>3.25 B/tok</code> (<b>1.021 BPB</b>).</p>",
                "<p><b>Watch four real runs succeed—and fail—live below:</b> Rather than cherry-picking one pretty curve, we ran and committed <b>four live <code>hatchling</code> (4.76M) runs</b> plus the <b><code>dragon-8gb</code> dry-run</b> (<a href=\"../../data/dragon/dragon_8gb_dryrun.json\"><code>dragon_8gb_dryrun.json</code></a>, <a href=\"../../data/dragon/dragon_specs.json\"><code>dragon_specs.json</code></a>) on Apple Silicon MPS (<code>seed=42</code>, <code>corpus/abstracts.txt</code>). In the <b>healthy baseline</b> (<a href=\"../../data/dragon/hatchling_baseline.json\"><code>hatchling_baseline.json</code></a>, 200 steps, 24.1 s), held-out <code>val_bpb</code> drops cleanly <b>3.534 → 1.923</b> (and the 500-step <a href=\"../../data/dragon/hatchling_timemachine.json\"><code>hatchling_timemachine.json</code></a> bottoms out at <b>1.906</b> at step 250 before gently overfitting to <b>1.983</b> by step 500) as step-0 gibberish matures into recognizable ML-abstract phrasing.</p>",
                "<p><b>The two sabotage runs tell you what breaks in the wild:</b> Cranking LR 40×/80× too high (<a href=\"../../data/dragon/hatchling_lr_explosion.json\"><code>hatchling_lr_explosion.json</code></a>) detonates by step 10—<code>train_loss</code> hits <b>11.46</b> and <code>val_bpb</code> explodes <b>3.534 → 6.390</b> into pure fragment soup. Starving diversity to just 8 papers (<a href=\"../../data/dragon/hatchling_memorization.json\"><code>hatchling_memorization.json</code></a>, 141 epochs) collapses <code>train_loss</code> from <b>7.68 → 0.13</b> while held-out <code>val_bpb</code> bends into a textbook U-curve (<b>4.471 → 3.633 → 3.991</b>) as the model parrots author names. Scrub every checkpoint and generated text sample in the <a href=\"#hatchling-runs\">interactive Hatchling run scrubber</a> directly below!</p>",
                "<p><b>Taking your Dragon local (Ollama &amp; OpenCode):</b> Remember that a freshly pretrained <code>checkpoint.pt</code> is a raw autocomplete mirror—head to <a href=\"../post-training-and-personal-llms/\">Guide 05: Post-Training &amp; Reasoning</a> to turn it into an assistant, or write an exporter to Safetensors, then convert to GGUF via <a href=\"https://github.com/ggml-org/llama.cpp\"><code>llama.cpp</code></a> for <a href=\"https://docs.ollama.com/import\">Ollama ↗</a> and <a href=\"https://opencode.ai/docs/providers/\">OpenCode ↗</a> (copy-paste commands in the drawer below).</p>",
            ],
            context=[
                "<p>Inspecting step-by-step text samples confirms what the curves show: by step 200, <code>hatchling_baseline.json</code> moves from byte noise to <i>\"We introduce ju-scale language model, and training tokens in the position... In this paper, we provide...\"</i> (<code>val_bpb</code> <b>3.534 → 2.404 → 2.117 → 1.998 → 1.923</b>). Under <code>hatchling_lr_explosion.json</code>, output dissolves into fragments (<i>\"s fl s f LLMat LLM d chDl2...\"</i>); under <code>hatchling_memorization.json</code> (3,475 train tokens across 8 docs), <code>val_bpb</code> rebounds <b>3.633 (step 30) → 3.769 → 3.899 → 3.991 (step 120)</b> while parroting bibliographies (<i>\"Huang, scal- key, Zhu, Ming Zhang, MT-bot Arena... Ruihang Yang...\"</i>).</p>",
                "<p>To wire local Ollama weights—either your own post-trained GGUF imported via <code>ollama create dragon-85m -f Modelfile</code> or an open-weight coding model—into OpenCode, serve with <code>OLLAMA_CONTEXT_LENGTH=32768 ollama serve</code> (or <code>ollama launch opencode</code>) and point <code>~/.config/opencode/opencode.json</code> at <code>http://localhost:11434/v1</code>.</p>",
                "<p>Following <a href=\"#ref-2309.14322\">Wortsman et al.</a> and <a href=\"#ref-2501.00656\">OLMo 2</a>, pair held-out <code>val_bpb</code> with sample generation at every <code>--eval-every</code> checkpoint. Pre-clip grad norm helps too: log what <code>clip_grad_norm_</code> returns (the script does not yet). A single-step blip that recovers within 20 steps is usually an ugly table or hex block; a spike that never fully recovers, like <code>hatchling_lr_explosion.json</code> (<b>6.39 → 2.61</b> BPB, still worse than the baseline), calls for resuming the last clean checkpoint (<code>--resume</code>) at 0.5–0.75× learning rate and checking <code>qk_norm</code> and gradient clipping (<code>1.0</code>). Memorization U-curves like <code>hatchling_memorization.json</code> mirror the repetition penalty <a href=\"#ref-2107.06499\">Lee et al.</a> documented—fix them with more unique Stage-1 data, not more epochs.</p>",
                "<p>A decade of public algorithmic progress (<a href=\"#ref-2403.05812\">Epoch AI</a>: ~3×/year effective compute multiplier across 2012–2023) is what makes an 85.7M GQA + SwiGLU + QK-Norm + Hybrid Muon + WSD stack viable on a single 8 GB card. Full 1.71B-token Chinchilla runs were not executed for this guide; every full-scale <code>dragon-8gb</code> duration and end-of-Stage-2 BPB range is explicitly labeled as a projection alongside our measured Hatchling manifests.</p>",
            ],
            formula="BPB = (val_ce ÷ ln 2) ÷ (UTF-8 Bytes ÷ Tokens)   &nbsp;·&nbsp;   Uniform-guess BPB = log₂(V) ÷ (Bytes/tok)",
            formula_tex=r"\begin{gathered}\mathrm{BPB} = \frac{\mathcal{L}_{\mathrm{val}} / \ln 2}{\mathrm{Bytes} / \mathrm{Token}} \\[6pt] \mathrm{Uniform\ guess} = \frac{\log_2 V}{\mathrm{Bytes} / \mathrm{Token}}\end{gathered}",
            aside=(
                "Reproduce all 5 committed manifests + Ollama GGUF import & OpenCode config",
                [
                    "<b>1. Rerun all five committed experiments</b> in a clean Python virtualenv with only <code>torch</code> and <code>numpy</code>. They used the 214-paper corpus. Today’s 240 papers give different numbers, so to match ours, first restore it in the research repo with <code>git show 4025e83:corpus/abstracts.txt &gt; corpus/abstracts.txt</code>:",
                    "<pre><code>uv venv dragon-venv &amp;&amp; uv pip install --python dragon-venv/bin/python torch numpy\n\n"
                    "# 1. Canonical dragon-8gb VRAM envelope dry-run (2.09 GB BF16 / 2.27 GB FP32)\n"
                    "dragon-venv/bin/python scripts/dragon_train.py --preset dragon-8gb --corpus corpus/abstracts.txt \\\n"
                    "  --dry-run --manifest-out runs/dragon_8gb_dryrun.json\n\n"
                    "# 2. Measured Hatchling 500-step Time Machine (61.4 s, val_bpb 3.534 -&gt; 1.906 @ 250 -&gt; 1.983 @ 500)\n"
                    "dragon-venv/bin/python scripts/dragon_train.py --preset hatchling --corpus corpus/abstracts.txt \\\n"
                    "  --steps 500 --eval-every 50 --optimizer muon --seed 42 --manifest-out runs/hatchling_timemachine.json\n\n"
                    "# 3. Measured Hatchling baseline (200 steps, 24.1 s, val_bpb 3.534 -&gt; 1.923)\n"
                    "dragon-venv/bin/python scripts/dragon_train.py --preset hatchling --corpus corpus/abstracts.txt \\\n"
                    "  --steps 200 --eval-every 50 --optimizer muon --seed 42 --manifest-out runs/hatchling_baseline.json\n\n"
                    "# 4. Measured high-LR explosion (step 10 spike to val_bpb 6.390)\n"
                    "dragon-venv/bin/python scripts/dragon_train.py --preset hatchling --corpus corpus/abstracts.txt \\\n"
                    "  --steps 40 --eval-every 10 --optimizer muon --muon-lr 0.8 --adam-lr 0.08 --seed 42 \\\n"
                    "  --manifest-out runs/hatchling_lr_explosion.json\n\n"
                    "# 5. Measured 8-doc memorization U-curve (train_loss 7.68 -&gt; 0.13; val_bpb 4.471 -&gt; 3.633 -&gt; 3.991)\n"
                    "dragon-venv/bin/python scripts/dragon_train.py --preset hatchling --corpus corpus/abstracts.txt \\\n"
                    "  --max-docs 8 --steps 120 --eval-every 30 --optimizer muon --seed 42 \\\n"
                    "  --manifest-out runs/hatchling_memorization.json</code></pre>",
                    "<b>2. Import a custom Dragon checkpoint into Ollama (Safetensors → GGUF → Modelfile):</b> the script has no exporter, and Llama’s layout has no slot for Dragon’s QK-Norm. So first write a converter from <code>checkpoint.pt</code> to a layout that has one, such as Qwen3’s. Once you have a Hugging Face Safetensors directory (<code>config.json</code> + <code>model.safetensors</code> + <code>tokenizer.json</code>), convert to GGUF with <a href=\"https://github.com/ggml-org/llama.cpp\"><code>llama.cpp</code></a> and register it with Ollama (<a href=\"https://docs.ollama.com/import\">import docs ↗</a>):",
                    "<pre><code># Convert HF Safetensors directory to GGUF\n"
                    "python3 llama.cpp/convert_hf_to_gguf.py ./dragon-85m-hf --outfile ./dragon-85m.gguf --outtype bf16\n\n"
                    "# Create Modelfile and import into Ollama\n"
                    "printf 'FROM ./dragon-85m.gguf\\n' &gt; Modelfile\n"
                    "ollama create dragon-85m -f Modelfile\n"
                    "ollama run dragon-85m \"We introduce \"</code></pre>",
                    "<b>3. Wire local Ollama into OpenCode:</b> remember that an 85.7M base checkpoint only completes raw text—for tool calling and repo editing in OpenCode, finish <a href=\"../post-training-and-personal-llms/\">SFT/RLVR post-training</a> or serve a post-trained open-weight coding model (e.g., <code>qwen3:8b</code>) with a 32K context window via <code>OLLAMA_CONTEXT_LENGTH=32768 ollama serve</code> (or <code>ollama launch opencode</code>) and save <code>~/.config/opencode/opencode.json</code> (<a href=\"https://opencode.ai/docs/providers/\">OpenCode providers docs ↗</a>):",
                    "<pre><code>{\n"
                    "  \"$schema\": \"https://opencode.ai/config.json\",\n"
                    "  \"provider\": {\n"
                    "    \"local\": {\n"
                    "      \"npm\": \"@ai-sdk/openai-compatible\",\n"
                    "      \"name\": \"Ollama (local)\",\n"
                    "      \"options\": { \"baseURL\": \"http://localhost:11434/v1\", \"apiKey\": \"ollama\" },\n"
                    "      \"models\": {\n"
                    "        \"qwen3:8b\": { \"name\": \"Qwen3 8B Local\" },\n"
                    "        \"dragon-85m\": { \"name\": \"Dragon 85M (base completion)\" }\n"
                    "      }\n"
                    "    }\n"
                    "  },\n"
                    "  \"model\": \"local/qwen3:8b\"\n"
                    "}</code></pre>",
                ],
            ),
            sidebar=(
                "Measured committed Hatchling manifests vs. projected dragon-8gb full run",
                [
                    ("hatchling_baseline.json (measured)", "4.76M Muon, 200 steps in <b>24.1 s</b>: <code>val_bpb</code> <b>3.534 → 1.923</b>, <code>train_loss</code> 7.67 → 3.51 (40.2 MB ckpt)."),
                    ("hatchling_lr_explosion.json (measured)", "4.76M Muon @ <code>0.8/0.08</code> LR: step-10 spike <code>val_bpb</code> <b>3.534 → 6.390</b>, <code>train_loss</code> 11.46."),
                    ("hatchling_memorization.json (measured)", "4.76M on 8 docs (120 steps): <code>train_loss</code> <b>7.68 → 0.13</b> while <code>val_bpb</code> U-curves <b>4.471 → 3.633 → 3.991</b>."),
                    ("dragon_8gb_dryrun.json (modeled, no training step)", "85.71M <code>dragon-8gb</code>: <b>2.09 GB BF16</b> / <b>2.27 GB FP32</b> (<code>fits_8gb_bf16: true</code>)."),
                    ("dragon-8gb 1.71B full run (projected)", "Not executed: uniform-guess baseline <b>3.89 BPB</b> (<code>ln 16,384 / (ln 2 · 3.60)</code>); illustrative Stage-2 target <b>~0.90–1.05 BPB</b>."),
                ],
            ),
            legend=[
                ("#42dfa9", "Train BPB (193 papers)"),
                ("#38bdf8", "Held-out BPB (21 unseen papers, WSD)"),
                ("#f26d7d", "Held-out BPB (papers-only overfit)"),
                ("#f5a65b", "Your current BPB reading"),
            ],
            fields=[
                ("Held-out cross-entropy (nats)", 1.50, 4.50, 0.05, 2.40, " nat", 2.30),
                ("Tokenizer density (bytes/tok)", 2.20, 5.20, 0.05, 3.60, " B/t", 3.25),
                ("Paper epochs completed", 1, 40, 1, 4, " ep", 24),
            ],
            presets=[
                ("Lower CE trap (2.30 nat, 3.25 B/t, 24 ep)", [2.30, 3.25, 24]),
                ("Dragon WSD sweet spot (4 ep)", [2.40, 3.60, 4]),
                ("Strong Dragon (2.10 nat, 3.60 B/t)", [2.10, 3.60, 4]),
                ("Early checkpoint (4.20 nat, 1 ep)", [4.20, 3.60, 1]),
            ],
            limits="BPB conversion (val_ce / ln 2) / (bytes/tok) is exact for any byte-complete tokenizer on the same UTF-8 text. The curves below illustrate train/val dynamics (compare against the measured U-curve in hatchling_memorization.json). <b>Check:</b> at 2.40 nats and 3.60 B/tok, BPB is 0.962 bits/byte. Click 'Lower CE trap' (2.30 nats, 3.25 B/tok) to see BPB worsen to 1.021 despite lower raw cross-entropy.",
            lab_spec=dict(
                key="dragon_eval",
                inputs=["ce_nats", "bpt", "epochs"],
                primary_readout="bpb",
                formulas=[
                    "bpb = (ce_nats / Math.LN2) / bpt",
                    "bits_per_token = ce_nats / Math.LN2",
                    "perplexity = Math.exp(ce_nats)",
                    "train_bpb(e) = 0.22 + 1.25 * Math.pow(e, -0.48)",
                    "val_bpb_wsd(e) = 0.88 + 0.65 * Math.pow(e, -0.55) + 0.0025 * Math.max(0, e - 8)",
                    "val_bpb_papers_only(e) = 1.08 + 0.55 * Math.pow(e, -0.45) + 0.018 * Math.pow(Math.max(0, e - 5), 1.15)",
                ],
                check_default=dict(inputs=[2.40, 3.60, 4], readout=(2.40 / 0.6931471805599453) / 3.60),
                check_trial=dict(inputs=[2.30, 3.25, 24], readout=(2.30 / 0.6931471805599453) / 3.25),
            ),
        ),
    ],
    takeaway="Fitting Dragon (85.71M) inside 8.0 GB comes down to accounting for every tensor pool inside one reproducible trainer (scripts/dragon_train.py). Pair a tied 16,384-entry uint16 vocabulary (12.2% of weights) with Hybrid Muon on the 75.20M 2D hidden matrices, block checkpointing, and checkpointed 256-token chunked cross-entropy to hold the modeled peak at 2.09 GB BF16 (2.27 GB FP32) with 0.80 GB runtime overhead budgeted up front. Accumulate micro-batches into a 65K–131K global step, pretrain Stage 1 on open text before a ~3.3-epoch WSD cooldown on the 193 training papers, and verify learning—not memorization—with held-out Bits Per Byte manifests.",
    quiz=[
        (
            "All 214 full papers total ~5.73M tokens. Roughly how many full passes would canonical dragon-8gb (85.71M) need to hit Chinchilla's 20×N (1.71B tokens) using ONLY those 214 papers?",
            ["~4 passes", "~30 passes", "~299 passes"],
            2,
            "1,714M ÷ 5.73M ≈ 299 passes—about 75× past Muennighoff's 4-epoch knee. That is why Dragon pretrains Stage 1 on an open corpus and saves the 193 train papers for a ~3.3-epoch WSD cooldown.",
        ),
        (
            "You drop B_micro from 4 to 2 to halve activation VRAM, while raising grad_accum from 32 to 64 (S = 1,024). What happens to the global batch size per optimizer step?",
            ["It halves to 65,536 tokens", "It stays identical at 131,072 tokens", "It doubles to 262,144 tokens"],
            1,
            "B_glob = B_micro × grad_accum × S = 2 × 64 × 1,024 = 131,072 tokens—identical to 4 × 32 × 1,024 while cutting micro-batch activations from 183 MB to 91 MB.",
        ),
        (
            "Tokenizer A (3.60 B/tok) scores 2.40 nats on the 21 held-out papers. Tokenizer B (3.25 B/tok) scores 2.30 nats on those same papers. Which model predicts them better?",
            ["Tokenizer A (0.962 vs. 1.021 BPB)", "Tokenizer B (2.30 < 2.40 nats)", "They tie because cross-entropy is scale-free"],
            0,
            "Divide nats by (ln 2 × bytes/tok): Tokenizer A = (2.40 / 0.6931) / 3.60 = 0.962 bits/byte, beating Tokenizer B's (2.30 / 0.6931) / 3.25 = 1.021 bits/byte.",
        ),
    ],
    timeline=[
        ("2015–19", "BPE & AdamW Foundations (1508.07909, 1711.05101)", "Subword BPE made compact vocabularies practical. Decoupled weight decay (AdamW) became the standard 16 B/param workhorse."),
        ("2022", "Chinchilla, FlashAttention & Selective Checkpointing (2203.15556, 2205.14135, 2205.05198)", "Three papers reshaped small-GPU training in one year: 20×N token scaling, O(S) IO-aware exact attention, and selective activation recompute."),
        ("2023", "Data-Constrained Scaling & High-Density Textbooks (2305.16264, 2306.11644, 2309.14322)", "Muennighoff measured the 4-epoch wall. Phi textbooks showed data quality beats raw size. Wortsman mapped QK-Norm and logit stability rules."),
        ("2024", "WSD, Open Corpora, Vocab Scaling & Liger Kernels (2404.06395, 2406.17557, 2407.13623, 2410.10989)", "MiniCPM and Hägele spread WSD annealing. FineWeb-Edu and Dolma opened base data. Tao et al. found the best vocabulary grows with the model, and Liger Kernel popularized chunked CE."),
        ("2025", "Muon Hybrid & Data-Centric Small Models (2502.16982, 2505.02222, 2502.02737, 2501.00656)", "Moonlight and Essential AI scaled Hybrid Muon (12 B/p on 2D matrices). SmolLM2 (up to 1.7B) and OLMo 2 (7B to 32B) used staged data curricula."),
        ("2026", "Single-Card 8 GB Modern Recipes (scripts/dragon_train.py)", "RMSNorm, RoPE, GQA, QK-Norm, SwiGLU, Flash SDPA, 16K uint16 BPE, Hybrid Muon, block ckpt, 256-tok chunked CE, and WSD fit an 85.71M stack in a modeled 2.09 GB BF16."),
    ],
    open_questions=[
        ("What clean synthetic recipe can expand 214 papers without model collapse?", "Rewriting proofs, equations, and Q&A from the 214 papers can grow 5.73M tokens by 5–10×. Unchecked synthetic loops still risk flattening rare notation and spreading math bugs."),
        ("Does Muon's ~1.5–2× step edge over AdamW hold during Stage-2 annealing?", "Muon's orthogonal updates shine on the stable plateau. Momentum resets and LR coupling during short domain cooldowns remain open at sub-150M scale."),
        ("Should an 85.7M Dragon spend compute on Multi-Token Prediction (MTP) or next-token loss?", "DeepSeek-V3 proved MTP works at 671B scale. At 85.7M weights, an extra head fights for scarce hidden width—making BPB tests on 8 GB GPUs a sharp weekend project."),
        ("How small can a domain model shrink before broad Stage-1 data stops helping?", "Below 30M weights, tight capacity forces a harder trade between broad fluency and sharp ML focus. Mapping the Pareto curve from 4.76M Hatchling to 124M Elder stays open."),
    ],
    debates=[
        dict(
            title="Should a small domain LLM train on pure domain text, or pretrain broadly and anneal?",
            claim_a=(
                "Pure Domain / Textbook-First",
                "Inspired by Textbooks Are All You Need (2306.11644), this camp argues an 85.7M model cannot spare weights on web chatter. Spend every weight on clean technical prose, math, and code.",
            ),
            claim_b=(
                "Broad Open Stage 1 + WSD Domain Annealing",
                "Citing Muennighoff et al. (2305.16264), MiniCPM (2404.06395), and Ibrahim et al. (2403.08763), this camp notes 214 papers hold just 5.73M tokens. Pure paper training forces ~299 epochs and memorization—as demonstrated live in hatchling_memorization.json—without a 1B+ base like FineWeb-Edu (2406.17557).",
            ),
            verdict="At 5.73M paper tokens, pure domain training loses on held-out BPB. Broad Stage-1 text (FineWeb-Edu or Dolma) plus a ~3.3-epoch WSD cooldown wins.",
            aids=["2306.11644", "2305.16264", "2404.06395", "2406.17557"],
        ),
        dict(
            title="On an 8 GB GPU, shrink the vocab to 16K or keep a standard 50K–128K tokenizer?",
            claim_a=(
                "Lean 8K–16K Domain-Matched uint16 BPE",
                "Tao et al. (2407.13623) found the best vocabulary grows with compute, so a small model wants a smaller one. On dragon-8gb (d=640), V = 16,384 keeps embeddings at 12.2%, stays uint16, and cuts unchunked logit VRAM 3–8×.",
            ),
            claim_b=(
                "Standard 50K–128K Shared Tokenizer",
                "Reusing GPT-2 50K or Llama 3 128K keeps eval pipelines uniform. It also allows logit distillation from larger teachers and tighter compression on code or non-English text.",
            ),
            verdict="Unless you distill logits from a fixed teacher, a 16,384 uint16 domain BPE wins on 8 GB cards. If you keep V ≥ 50K, checkpointed chunked CE (2410.10989) is mandatory.",
            aids=["2407.13623", "2402.01035", "2410.10989"],
        ),
        dict(
            title="Is Hybrid Muon worth the extra code over AdamW at 42M–124M scale?",
            claim_a=(
                "Hybrid Muon (2D Hidden) + AdamW (Emb/Norms)",
                "Moonlight (2502.16982) and Essential AI (2505.02222) show Muon drops second moments on 87.7% of dragon-8gb's weights, saving 301 MB. It widens critical batch size and hits target loss in fewer tokens with minimal Newton-Schulz overhead.",
            ),
            claim_b=(
                "Pure AdamW + Standard Cosine/WSD",
                "AdamW (1711.05101) has ten years of tuning rules and one LR instead of two. Native fused CUDA kernels also narrow wall-clock gaps at small micro-batches.",
            ),
            verdict="With scripts/dragon_train.py's default split (muon_lr = 0.02, adam_lr = 6e-4, scale 0.2·√max(m,n)), Muon saves 301 MB. We have not compared its loss with AdamW at this size, so run --optimizer adamw as your clean A/B baseline.",
            aids=["2502.16982", "2505.02222", "1711.05101"],
        ),
    ],
    sources=[
        "2203.15556",
        "2305.16264",
        "2406.17557",
        "2402.00159",
        "2306.11644",
        "2404.06395",
        "2502.02737",
        "2403.05812",
        "2403.08763",
        "2407.13623",
        "2402.01035",
        "1508.07909",
        "2205.05198",
        "2205.14135",
        "2410.10989",
        "1711.05101",
        "2502.16982",
        "2505.02222",
        "2405.18392",
        "2305.13245",
        "2501.00656",
        "2309.14322",
        "2107.06499",
    ],
    verified_date="2026-12-24",
    check="Unified 100% with scripts/dragon_train.py and runs/dragon_specs.json across all 5 presets (4.76M hatchling, 42.48M hatchling-42m, 85.71M dragon-8gb, 123.88M elder-124m, 254.45M trap-250m) and 0.80 GB runtime overhead. Verified modeled VRAM (2.09 GB BF16 / 2.27 GB FP32 canonical dragon-8gb; 9.00 GB elder-124m AdamW OOM), projected 16.3 h Chinchilla @ 15 TF/s (clearly labeled projected/not executed), 5 committed JSON manifests (dragon_8gb_dryrun, hatchling_timemachine, hatchling_baseline, hatchling_lr_explosion, hatchling_memorization), and all 23 arXiv IDs against papers.json.",
    revisions=[
        ("2026-12-24", "Corrections: marked 2.09 GB as modeled, since no 85.7M training run has been done. The opening now states the batch size behind its 10 GB figure. The run commands now say how to restore the 214-paper corpus they used. Muon’s token saving is 10–15%, not 1.4–2.0×. Fixed claims about vocabulary size, checkpointing, the learning-rate spike and Ollama export."),
        ("2026-12-23", "Active launch edition — unified around canonical scripts/dragon_train.py specs (85.71M dragon-8gb, 2.09 GB BF16, 16.3 h projected), KaTeX formulas, 5 committed run manifests, and Ollama/OpenCode export steps."),
    ],
)
