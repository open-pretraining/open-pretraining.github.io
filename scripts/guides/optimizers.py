"""Guide 4: How Optimizers Actually Work (5-Part Interactive Guide)."""

guide = dict(
    format="elevator",
    slug="optimizers",
    title="How Optimizers Actually Work",
    h1_html="How Optimizers <span>Actually Work</span>",
    quick="optimizer",
    topic="How models learn",
    read_min=5,
    hook="Imagine standing on the steep wall of a narrow canyon in thick fog. Why does walking straight downhill bounce you from wall to wall instead of carrying you along the valley floor?",
    summary="From walking downhill in thick fog to AdamW, Muon’s 5-step Newton-Schulz matrix updates, BF16 master weights, WSD river-valley schedules, and QK-Clip — an intuitive bridge to real optimizer papers.",
    lead="At step 1,400 of a trillion-token run, loss is gliding smoothly — then one attention head spikes and turns the whole model into <code>NaN</code>. Start in a foggy 2D canyon with zero math, watch why rotating the valley breaks AdamW, and see how Muon and QK-Clip keep weights moving.",
    hero_stats=[
        ("20:1 → 1.09:1", "Singular-value squeeze from 5 rounds of Newton-Schulz"),
        ("0.0039", "BF16 rounding dead zone near 1.0 — smaller upward steps vanish without FP32 masters"),
        ("~25% less", "Total static training memory when Muon drops AdamW’s v buffer on 2D layers"),
    ],
    index_facts=[
        ("20:1 → 1.09:1", "5-step Newton-Schulz squeeze"),
        ("16 → ~12.5 B", "static bytes/weight with Muon"),
        ("√(τ / S_max)", "QK-Clip attention guardrail"),
    ],
    index_cta="From the foggy canyon to Muon",
    starter_anchor="toy-opt_valley",
    starter_label="Optimizers: foggy canyon race",
    floor_stops=[
        ("f0", "Part 1", "Walking downhill in thick fog"),
        ("f1", "Part 2", "Weights as 2D matrices"),
        ("f2", "Part 3", "Decoding AdamW & Muon"),
        ("f3", "Part 4", "Craft + VRAM workbench"),
        ("f4", "Part 5", "Ready for the real papers"),
    ],
    floors=[
        dict(
            id="f0",
            badge="Part 1 · Intuition",
            badge_cls="f0",
            title="Walking downhill in thick fog",
            prose=[
                "<p>Training a neural network is a blindfolded hike toward lower error. At every step, calculus hands you just one local clue: the <b>gradient</b> — which way slopes steepest downhill right beneath your boots.</p>",
                "<p>Here is the trap: a real loss surface is never a round bowl. It is a <b>long, narrow canyon</b> whose side walls slope many times steeper than the gentle floor leading to the exit. Follow the steepest slope blindly (plain <b>SGD</b>), and you rocket down one wall, overshoot the floor, climb the opposite wall, and bounce back and forth, wasting much of each step going sideways.</p>",
                "<p><b>AdamW</b> cures that bounce when the canyon lines up with the grid (<code>0°</code>) by giving every weight its own shock absorber — shrinking steps across steep walls and stretching them along the flat floor. Twist the canyon diagonally (<code>45°</code>) so directions couple together, though, and per-knob scaling loses its edge: in the toy below it takes about twice as many steps.</p>",
            ],
            toy=dict(
                id="opt_valley",
                kicker="Play with the canyon",
                sub="Press Animate steps at 0° to see AdamW cure SGD’s wall-to-wall bounce — then flip to 45° to watch diagonal coupling trip AdamW up while Muon keeps its pace.",
            ),
            after_prose=[
                "<p>Notice what just happened at <code>45°</code>: the canyon did not get any steeper, yet twisting it broke AdamW’s clean shortcut. To walk straight through coupled directions, the optimizer has to see how weights work <em>together</em>.</p>",
            ],
        ),
        dict(
            id="f1",
            badge="Part 2 · The Big Shift",
            badge_cls="f1",
            title="Why treating weights as a matrix changes everything",
            prose=[
                "<p>AdamW looks at a hidden layer of weights and sees millions of unrelated volume knobs, rescaling each entry by its own gradient history. <b>Muon</b> steps back and treats each hidden layer as what it truly is: a <b>2D matrix</b> that stretches and rotates incoming signals along coupled directions.</p>",
                "<p>Most raw gradient matrices are heavily lopsided — a few loud directions (large <b>singular values</b>) dominate the update while quieter, useful features barely move. The ideal geometric fix is the matrix’s <b>polar factor <code>UVᵀ</code></b>, which preserves every direction while mapping every nonzero singular value to an exact <b>1.0</b> so faint directions learn just as fast as loud ones.</p>",
                "<p>Running an exact SVD on every step would be far too slow, so Muon approximates the polar factor with <b>five fast polynomial steps (quintic Newton-Schulz, <code>NS₅</code>)</b>. Crucially, five steps do <em>not</em> snap singular values to an exact <code>1.0</code>: on <code>diag(1.0, 0.05)</code> — a <b>20:1</b> imbalance — <code>NS₅</code> outputs <b><code>(0.698, 0.758)</code></b>, compressing a 20:1 spread down to <b>1.09:1</b> in five quick rounds (about 15 matrix multiplies).</p>",
            ],
            toy=dict(
                id="opt_ns5",
                kicker="Watch 5 polynomial steps flatten a spectrum",
                sub="Step through Muon’s quintic Newton-Schulz iteration to see quiet singular values surge upward while loud ones settle — compressing 20:1 to 1.09:1 without paying for an SVD.",
            ),
            callout=(
                "Ideal polar factor vs. 5-step Newton-Schulz",
                r"An exact polar factor \(U V^{\top}\) snaps every nonzero singular value to <b>1.000</b>. Muon’s 5-step quintic approximation lands near 1, roughly 0.7 to 1.1, rather than exactly on it (mapping \(\mathrm{diag}(1.0, 0.05)\) to \(0.698\) and \(0.758\)), yet still crushes a 20:1 spread down to <b>1.09:1</b> using pure matrix multiplications.",
            ),
        ),
        dict(
            id="f2",
            badge="Part 3 · The Equations",
            badge_cls="f2",
            title="Decoding AdamW & Muon side by side",
            prose=[
                "<p>Now open any modern pretraining paper and you will see two update equations everywhere. With the foggy canyon and the 2D matrix picture in mind, every symbol translates cleanly into plain English.</p>",
            ],
            eq_decoder=dict(
                eq_tex=r"\begin{aligned}\text{AdamW:}\quad \Delta w &= -\htmlClass{tok-q}{\eta} \cdot \frac{\htmlClass{tok-k}{\hat{m}}}{\htmlClass{tok-d}{\sqrt{\hat{v}} + \varepsilon}} \\[8pt] \text{Muon:}\quad \Delta W &= -\htmlClass{tok-q}{\eta} \cdot \htmlClass{tok-s}{\mathrm{NS}_{5}(M)}\end{aligned}",
                items=[
                    (
                        "η",
                        "tok-q",
                        "<b>Learning rate (step size).</b> How far you stride once you choose a direction. Too large and you fly off the canyon walls; too small and progress stalls.",
                        r"\eta",
                    ),
                    (
                        "m̂ / M",
                        "tok-k",
                        "<b>Momentum (memory of direction).</b> A running average of recent gradients. Random left-right jitters cancel out while steady progress down the valley floor adds up.",
                        r"\hat{m}\;/\;M",
                    ),
                    (
                        "√v̂ + ε",
                        "tok-d",
                        r"<b>AdamW’s per-knob curvature scale.</b> Divides each weight’s step by the root-mean-square size of its past gradients (plus tiny \(\varepsilon\) to avoid dividing by zero). Great on axis-aligned canyons, blind to diagonal coupling — and storing \(v\) adds an extra full-precision buffer per weight.",
                        r"\sqrt{\hat{v}} + \varepsilon",
                    ),
                    (
                        "NS₅(M)",
                        "tok-s",
                        r"<b>Muon’s matrix orthogonalization.</b> Runs 5 quintic Newton-Schulz steps on the 2D momentum matrix \(M\), compressing its singular-value spread toward ~1:1. It fixes coupled directions directly <em>and</em> drops AdamW’s \(v\) buffer on 2D hidden layers (while keeping AdamW for norms, embeddings and the output head).",
                        r"\mathrm{NS}_{5}(M)",
                    ),
                ],
                worked=dict(
                    label="Worked example · QK-Clip bilinear rescale (τ = 100, spike = 400)",
                    tex=r"\gamma = \sqrt{\frac{\tau}{S_{\max}}} = \sqrt{\frac{100}{400}} = 0.50 \implies (0.50\,Q)(0.50\,K)^{\top} = 0.25\,QK^{\top}",
                    note=r"Rescaling both \(W_Q\) and \(W_K\) by \(0.50\) multiplies their dot product by \(0.50^2 = 0.25\), snapping a \(400\) logit spike cleanly back to \(100\).",
                ),
            ),
            after_prose=[
                r"<p>What about the <b>W</b> in AdamW? <b>Decoupled weight decay</b> gently shrinks weights toward zero <em>outside</em> the \(1 / \sqrt{\hat{v}}\) division. Put L2 penalty inside the gradient instead and large-variance weights get divided by a huge \(\sqrt{\hat{v}}\), dodging regularization.</p>",
            ],
        ),
        dict(
            id="f3",
            badge="Part 4 · Modern Craft",
            badge_cls="f3",
            title="Three quiet tricks behind many modern training runs",
            prose=[
                "<p>Choosing AdamW or Muon gives you the engine. Keeping a long training run numerically alive relies on three quiet ideas that solve real floating-point and geometry traps.</p>",
            ],
            cards=[
                (
                    "1. Why BF16 needs an FP32 master copy",
                    r"Half-precision <b>BF16</b> keeps only 7 mantissa bits, so adjacent representable numbers near \(1.0\) sit \(2^{-7} \approx 0.0078\) apart. Add less than half a tick (\(0.0039\)) to \(1.0\) and it rounds straight back to \(1.0\). The update is lost. Because real steps are often \(\sim 10^{-4}\), mixed-precision runs keep a full-precision <b>FP32 master copy</b> to accumulate tiny updates safely.",
                    "",
                ),
                (
                    "2. WSD river-valley schedules",
                    "Classic Cosine decay forces you to guess your final token count before step 1. <b>Warmup-Stable-Decay (WSD)</b> holds a steady high learning rate across a long plateau — bouncing off canyon walls while making fast downstream progress — then drops the rate in a short cooldown so weights settle onto the riverbed. Any plateau checkpoint can be extended or branched without starting over.",
                    "k",
                ),
                (
                    "3. QK-Norm & QK-Clip",
                    r"If query and key projections drift into alignment, a single attention logit can spike into the hundreds. Softmax then collapses to a one-hot spike whose gradient vanishes, freezing learning. <b>QK-Norm</b> normalizes queries and keys up front, while Kimi K2’s <b>QK-Clip</b> rescales spiking heads by \(\sqrt{\tau / S_{\max}}\) so the bilinear product \(Q K^{\top}\) stays safely capped.",
                    "v",
                ),
            ],
            callout=(
                "Why rectangular layers need one tiny scale factor",
                r"A semi-orthogonal \(m \times n\) matrix has entry RMS \(1 / \sqrt{\max(m, n)}\), so wide MLP layers and square attention layers would step at different magnitudes under raw Muon. Multiplying updates by \(0.2 \cdot \sqrt{\max(m, n)}\) matches AdamW’s steady ~0.2 update scale so one learning rate transfers cleanly across shapes.",
            ),
            workbench=dict(
                id="wb_optimizers",
                summary="Meet the Runs: compare AdamW vs. Hybrid Muon static GPU memory",
                kicker="By the Numbers Workbench · Meet the Runs",
                sub="Compare pure AdamW (16 B/param) against Hybrid Muon (~12 B/param on 2D weights) across real model sizes.",
            ),
        ),
    ],
    paper_bridge=dict(
        intro="You now carry the canyon intuition, the 5-step polar-factor trick, both landmark equations, and the three stability guardrails. Open any of these four papers and you will recognize the core ideas on sight.",
        papers=[
            dict(
                aid="1711.05101",
                label="AdamW · Decoupled Weight Decay",
                accent="",
                start_here="Section 2 and Algorithm 2: why standard L2 regularization breaks inside Adam and how one decoupled decay line fixes it.",
                skip_first="The CIFAR-10 and ImageNet cosine-restart sweeps in Section 4 — Algorithm 2 already holds the lasting lesson.",
            ),
            dict(
                aid="2404.06395",
                label="MiniCPM · WSD Learning-Rate Schedules",
                accent="p2",
                start_here="Section 4 (WSD Learning Rate Scheduler): why holding a flat peak LR and annealing at the end matches Cosine while freeing you from fixed horizons.",
                skip_first="Model-specific downstream evaluation tables later in the paper.",
            ),
            dict(
                aid="2502.16982",
                label="Muon Is Scalable for LLM Training",
                accent="p3",
                start_here="Section 2 (Algorithm & Update-RMS Matching): how 5-step Newton-Schulz, weight decay, and 0.2·√max(m, n) scaling make Muon drop into LLM runs.",
                skip_first="Distributed sharding diagrams until you are ready to optimize multi-node communication.",
            ),
            dict(
                aid="2507.20534",
                label="Kimi K2 · MuonClip & QK-Clip",
                accent="p2",
                start_here="Section 2.1 (MuonClip): the surgical √(τ / S_max) bilinear rescale that prevented runaway attention logits across trillion-token training.",
                skip_first="Agentic post-training and tool-use sections later in the technical report.",
            ),
        ],
        jargon=[
            (
                "Condition number κ",
                "How lopsided a valley is — the ratio of its steepest wall curvature to its flattest floor curvature. Higher κ means worse zig-zagging.",
            ),
            (
                "Preconditioning",
                "Rescaling or rotating a gradient before taking a step so a narrow canyon behaves more like a round bowl.",
            ),
            (
                "Polar factor (UVᵀ)",
                "The nearest semi-orthogonal matrix to a gradient: same directions, all nonzero singular values equalized to 1.0 (approximated cheaply by 5-step Newton-Schulz).",
            ),
            (
                "Master weights",
                "The full-precision FP32 copy of model weights kept alongside BF16 copies so tiny gradient updates are not swallowed by 7-bit mantissa rounding.",
            ),
        ],
    ),
    quiz=[
        (
            "Why does AdamW still zig-zag when a narrow loss canyon is rotated diagonally (45°)?",
            [
                "AdamW turns off momentum whenever a gradient has negative entries",
                "AdamW rescales each coordinate axis independently, so it cannot undo curvature coupled across coordinates",
                "AdamW can only optimize 1D bias vectors, not 2D weight matrices",
            ],
            1,
            "AdamW’s 1 / √v̂ scaling acts like an axis-aligned shock absorber. That turns a 0° canyon into a round bowl, but leaves diagonal 45° coupling untouched — which is why matrix optimizers like Muon help.",
        ),
        (
            "Apply Muon’s 5-step quintic Newton-Schulz polynomial to diag(1.0, 0.05) (a 20:1 singular-value spread). What comes out?",
            [
                "Exact (1.000, 1.000), identical to a full SVD polar factor",
                "Roughly (0.698, 0.758) — a 1.09:1 ratio, tightly compressed without landing on exact 1.0",
                "Still roughly (1.000, 0.050) — five steps barely change faint directions",
            ],
            1,
            "Five quintic Newton-Schulz steps land near 1 rather than snapping to the exact polar factor UVᵀ, yet still compress a 20:1 spread down to 1.09:1 using fast matrix multiplies.",
        ),
        (
            "Under QK-Clip with cap τ = 100, a head’s maximum attention logit spikes to S_max = 400. By what factor are W_Q and W_K each rescaled?",
            [
                "0.50× each, because QKᵀ is bilinear and 0.50 × 0.50 = 0.25 brings 400 down to 100",
                "0.25× each, quartering both weight matrices",
                "0.75× each, trimming 25% off both matrices",
            ],
            0,
            "Because attention logits depend on the product of queries and keys, scaling both W_Q and W_K by √(τ / S_max) = √(100 / 400) = 0.50 scales QKᵀ by 0.50² = 0.25, clamping the peak logit cleanly to 100.",
        ),
    ],
    sources=[
        "1711.05101",
        "2203.03466",
        "2302.06675",
        "2309.14322",
        "2310.18313",
        "2404.06395",
        "2405.15682",
        "2405.18392",
        "2409.03137",
        "2409.11321",
        "2409.12517",
        "2502.07529",
        "2502.16982",
        "2505.02222",
        "2505.13416",
        "2507.20534",
        "2610.37647",
    ],
    verified_date="2026-12-24",
    check="Verified all 17 arXiv citations against papers.json. Checked ideal polar factor UVᵀ vs. 5-step quintic Newton-Schulz behavior on diag(1.0, 0.05) → (0.698, 0.758) (20:1 → 1.09:1), BF16 mantissa spacing ulp(1.0) = 2⁻⁷ (rounding dead zone 2⁻⁸ ≈ 0.0039), Muon rectangular RMS matching 0.2·√max(m, n), and Kimi K2 QK-Clip bilinear rescaling √(τ / S_max).",
    revisions=[
        (
            "2026-12-24",
            "Corrections: Muon in the canyon race now runs real Newton-Schulz on a small weight matrix instead of being given the canyon’s angle. Five rounds are about 15 matrix multiplies. Memory savings now leave the output head to AdamW. Fixed the MiniCPM section pointer.",
        ),
        (
            "2026-12-23",
            "Active launch edition — 5-part interactive guide with KaTeX math and AdamW vs. Muon memory workbench.",
        ),
    ],
)
