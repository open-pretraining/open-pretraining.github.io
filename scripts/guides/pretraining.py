"""Guide 1: How Pretraining Actually Works (5-Part Interactive Guide)."""

guide = dict(
    format="elevator",
    slug="pretraining",
    title="How Pretraining Actually Works",
    h1_html="How <span>Pretraining</span> Actually Works",
    quick="compute",
    topic="Scaling laws",
    read_min=5,
    hook="Play fill-in-the-blank trillions of times, and a model quietly learns grammar, logic, and world facts. Then one simple seesaw decides whether to grow the model's brain or hand it more books.",
    summary="An intuitive 5-part guide to LLM pretraining: why next-word prediction builds understanding, how the 6ND compute seesaw trades size against data, how to read the Chinchilla equation, and where modern data curation, MoE, and low-precision papers go next.",
    lead="Training Llama 3 8B meant feeding one neural network 15 trillion tokens — roughly 150 million paperback novels, or reading a whole book every second for nearly five years. Hold the computer budget fixed, though, and doubling the model's size cuts its reading list in half.",
    hero_stats=[
        ("C ≈ 6ND", "FLOPs per dense run: 2 forward, 4 backward per weight per token"),
        ("~150M novels", "Rough paperback equivalent of Llama 3 8B’s 15T-token reading diet"),
        ("~4 passes", "Times you can reread clean text before extra epochs lose steam"),
    ],
    index_facts=[
        ("C ≈ 6ND", "FLOPs per dense training run"),
        ("~20 : 1", "Chinchilla tokens-per-weight balance"),
        ("~4 passes", "before rereading text loses steam"),
    ],
    index_cta="Start from autocomplete to Chinchilla",
    starter_anchor="toy-pretrain_next",
    starter_label="Pretraining: predict the next word",
    floor_stops=[
        ("f0", "Part 1", "Autocomplete on steroids"),
        ("f1", "Part 2", "The fixed-compute seesaw"),
        ("f2", "Part 3", "The Chinchilla equation"),
        ("f3", "Part 4", "Modern twists + workbench"),
        ("f4", "Part 5", "Read the papers"),
    ],
    floors=[
        dict(
            id="f0",
            badge="Part 1 · Intuition (Zero Math)",
            badge_cls="f0",
            title="Autocomplete on steroids",
            prose=[
                "<p>Cover the last word of <i>\"The capital of France is ___\"</i> or <i>\"She dropped the glass and it ___\"</i>. Your brain fills in <b>Paris</b> and <b>shattered</b> before you even realize you are thinking.</p>",
                "<p>Pretraining is that exact guessing game played across a vast library of books, articles, and code. The model reads the first few words, assigns odds to what comes next, checks the real answer hiding right after, and nudges its internal dials so it guesses a little closer next time.</p>",
                "<p>Why does a game this simple teach grammar, logic, and facts? Because you cannot consistently guess the next word in a mystery story, a math proof, or a Python loop unless you track who did what, how numbers add up, and how code runs. Predicting well forces genuine compression of how the world works.</p>",
            ],
            toy=dict(
                id="pretrain_next",
                kicker="Interactive · Play the next-word game",
                sub="Switch prompts and watch how predicting just one next word forces a model to juggle facts, cause-and-effect, and code syntax. The odds are made up for illustration.",
            ),
            callout=(
                "Why nobody has to hand-label the training library",
                "<p>Every sentence already carries its own answer key: word 1 predicts word 2, words 1–2 predict word 3, and so on. That self-graded loop—called <b>self-supervised next-token prediction</b>—is why pretraining scales to trillions of words without human annotators.</p>",
            ),
        ),
        dict(
            id="f1",
            badge="Part 2 · The Core Trade-off",
            badge_cls="f1",
            title="The fixed-compute seesaw",
            prose=[
                "<p>Imagine you have one fixed training budget—a set number of mathematical operations your computers can perform before time runs out. You have two main dials to spend it on: make the model's brain bigger (more weights, <code>N</code>), or let it read more text (more tokens, <code>D</code>).</p>",
                "<p>Every time one weight helps process one token, the math adds up to roughly <b>6 operations</b>: 2 on the forward guess (one multiply and one add) plus 4 on the backward correction (two to pass the error signal back, two to work out that weight’s gradient). Multiply across all weights and all tokens and you get pretraining's conservation law: <b><code>C ≈ 6 N D</code></b>.</p>",
                "<p>Hold your compute budget fixed and that simple product turns into a seesaw. Double the model's parameter count <code>N</code>, and it can only afford to read <b>half</b> as much text <code>D</code>—so the ratio of tokens to weights falls to <b>one quarter</b>. Every weight still sees every token. There are just half as many tokens and twice as many weights to train.</p>",
            ],
            cards=[
                (
                    "Too big, too little reading",
                    "A massive brain that barely opened the textbook. Millions of weights sit half-baked and undertrained.",
                    "",
                ),
                (
                    "The balanced sweet spot",
                    "Brain size and reading volume grow together so there is enough text to train every weight well.",
                    "k",
                ),
                (
                    "Smaller brain, extra reading",
                    "Reads far more text for its size upfront, yet stays compact, nimble, and fast to run once people start chatting with it.",
                    "v",
                ),
            ],
            toy=dict(
                id="pretrain_seesaw",
                kicker="Interactive · Tilt the fixed-compute seesaw",
                sub="Drag model size up and down on one fixed compute budget to watch reading volume (D) halve and the token-to-weight ratio (D / N) plunge to a quarter.",
            ),
            callout=(
                "Why doubling size cuts the token-to-weight ratio by 4×",
                "<p>Halving total tokens <code>D</code> while spreading them across twice as many weights <code>N</code> multiplies two halves together: <code>(½ D) ÷ (2 N) = ¼ (D / N)</code>. That is why giant undertrained models regularly lose to smaller, better-read ones.</p>",
            ),
        ),
        dict(
            id="f2",
            badge="Part 3 · The Real Equation",
            badge_cls="f2",
            title="Decoding the Chinchilla equation",
            prose=[
                "<p>Researchers did not have to guess where that seesaw balances. By training hundreds of models across different sizes and dataset lengths (<a href=\"#ref-2001.08361\">Kaplan et al.</a>, <a href=\"#ref-2203.15556\">Hoffmann et al.</a>), they discovered that prediction error follows one remarkably tidy curve.</p>",
                "<p>Do not let the Greek letters intimidate you. The equation below simply adds three sources of mistake: the unavoidable surprise baked into human language, the error from a finite brain, and the error from a finite library.</p>",
            ],
            eq_decoder=dict(
                eq_tex=r"\htmlClass{tok-s}{L(N, D)} = \htmlClass{tok-d}{E} + \htmlClass{tok-q}{\dfrac{A}{N^{\alpha}}} + \htmlClass{tok-k}{\dfrac{B}{D^{\beta}}}",
                items=[
                    (
                        "L(N, D)",
                        "tok-s",
                        "<b>Validation loss:</b> how surprised the model still is by the next token on text it has never seen. Lower means sharper predictions.",
                        r"L(N, D)",
                    ),
                    (
                        "E",
                        "tok-d",
                        "<b>Irreducible entropy of language:</b> the floor no model can beat. Even a human cannot know with certainty whether a story says <i>\"dog\"</i> or <i>\"cat\"</i>.",
                        r"E",
                    ),
                    (
                        "A / N^α",
                        "tok-q",
                        r"<b>Capacity error (brain size):</b> shrinks smoothly as parameter count \(N\) grows. A tiny model hits a wall no matter how much text it reads.",
                        r"\frac{A}{N^{\alpha}}",
                    ),
                    (
                        "B / D^β",
                        "tok-k",
                        r"<b>Data error (reading volume):</b> shrinks smoothly as training tokens \(D\) grow. A huge model starves without enough fresh text.",
                        r"\frac{B}{D^{\beta}}",
                    ),
                ],
                worked=dict(
                    label="Worked example · Dragon (85.7M, 20:1 Chinchilla)",
                    tex=r"C \approx 6 \times 85.7{\times}10^{6} \times 1.71{\times}10^{9} \approx 8.79{\times}10^{17}\ \text{FLOPs}",
                    note=r"Divide by \(15\ \text{TFLOP/s} \times 3{,}600\ \text{s/h}\) on a consumer 8 GB GPU and you get <b>16.3 hours projected</b> — the exact baseline in Dragon.",
                ),
            ),
            after_prose=[
                "<h3>Why ~20 tokens per weight—and why real models walk past it</h3>",
                r'<p>Because both power-law terms shrink gently (roughly \(\alpha \approx 0.34\) and \(\beta \approx 0.28\)), pouring all your compute into just one term leaves the other term huge. So the best runs shrink both together. The famous <b>~20 tokens per parameter</b> comes from the paper’s other two methods. This fitted equation, taken literally, asks for more text at large scale.</p>',
                "<p>Yet almost every open model you actually download today trains far past 20:1—sometimes hundreds or thousands of tokens per weight (<a href=\"#ref-2407.21783\">Llama 3</a>, <a href=\"#ref-2502.02737\">SmolLM2</a>). Why? Because Chinchilla only optimizes the cost of <b>training once</b>. As <a href=\"#ref-2401.00448\">Sardana et al.</a> showed, if millions of people will query your model after launch, overtraining a smaller model buys faster, lighter inference for the rest of its life.</p>",
            ],
            callout=(
                "Training once vs. driving a billion miles",
                "<p>Chinchilla asks: what is the cheapest way to reach a target skill level once? Deployment asks: which engine burns the least fuel over a billion trips? Spending extra training steps to pack more knowledge into a compact model pays off every time someone hits send.</p>",
            ),
        ),
        dict(
            id="f3",
            badge="Part 4 · Modern Pretraining Papers",
            badge_cls="f3",
            title="What modern pretraining papers add",
            prose=[
                r"<p>Once next-word prediction, the \(C \approx 6ND\) seesaw, and the Chinchilla loss curve are clear, most modern pretraining research lands cleanly in three buckets. None of them repeal Part 3—they bend its trade-offs in your favor.</p>",
            ],
            cards=[
                (
                    "1. Data quality & the 4-pass knee",
                    "Filtering, cleaning, and deduplicating raw web crawls (<a href=\"#ref-2406.17557\">FineWeb</a>, <a href=\"#ref-2406.11794\">DCLM</a>) makes every token teach more. When fresh text runs thin, <a href=\"#ref-2305.16264\">Muennighoff et al.</a> showed repeating clean text works nearly for free up to <b>~4 passes</b>—past that knee, rereading the same pages yields fading gains.",
                    "",
                ),
                (
                    "2. Sparse Mixture-of-Experts (MoE)",
                    "Why wake up the whole brain for every word? Fine-grained MoE models (<a href=\"#ref-2402.07871\">Krajewski et al.</a>, <a href=\"#ref-2412.19437\">DeepSeek-V3</a>) store many specialist weight blocks in memory while routing each token through only a small active slice—growing stored capacity without multiplying per-token FLOPs.",
                    "k",
                ),
                (
                    "3. Low-precision training",
                    "Weights rarely need all 32 bits. Dropping from 16-bit (BF16) to 8-bit (FP8) lets you train a larger model on the same bit-compute budget (<a href=\"#ref-2411.04330\">Kumar et al.</a>), trading tiny rounding noise for real capacity. Even 4-bit can work, until gradients shrink close to the rounding noise (<a href=\"#ref-2505.19115\">Chmiel et al.</a>).",
                    "v",
                ),
            ],
            after_prose=[
                "<p>Put those three levers together and you can decode almost any modern model release note in thirty seconds: how clean was the corpus, how many weights are active per token versus stored in memory, and how many bits did each weight use?</p>",
            ],
            callout=(
                "See all three levers in one hands-on build",
                "<p>Curious how corpus passes, active weights, and precision fit together in real PyTorch code? Jump to <a href=\"../how-to-pretrain-your-dragon/\">How to Pretrain Your Dragon</a> to watch a small model train end-to-end.</p>",
            ),
            workbench=dict(
                id="wb_pretrain",
                summary="Meet the Models: compare Dragon, Chinchilla, Llama 3 & DeepSeek-V3 compute",
                kicker="By the Numbers Workbench · Meet the Models",
                sub="Click a model to plug its active parameter count and token budget straight into C = 6ND and wall-time math.",
            ),
        ),
    ],
    paper_bridge=dict(
        intro="You now have the exact intuition behind modern scaling laws. Open any of these four landmark arXiv papers—you do not need to read every appendix to grasp the core discovery.",
        papers=[
            dict(
                aid="2001.08361",
                label="Scaling Laws for Neural Language Models (Kaplan et al., 2020)",
                accent="",
                start_here="Section 1 and Figure 1—watch smooth straight lines appear on log-log plots with some trends spanning more than seven orders of magnitude.",
                skip_first="Dense appendix derivations on critical batch sizes and architectural micro-sweeps.",
            ),
            dict(
                aid="2203.15556",
                label="Training Compute-Optimal LLMs — Chinchilla (Hoffmann et al., 2022)",
                accent="p2",
                start_here='Section 3’s three ways of fitting L(N, D) and Figure 1 showing why scaling tokens alongside parameters beats giant undertrained models — or open our <a href="../read-chinchilla/">side-by-side Annotated Chinchilla walkthrough →</a>.',
                skip_first="Full downstream benchmark grids at the back—focus on the iso-FLOP valleys first.",
            ),
            dict(
                aid="2406.17557",
                label="The FineWeb Datasets (Penedo et al., 2024)",
                accent="p3",
                start_here="Sections 3.3–3.6 and 4 on filtering, deduplication and educational scoring—same model, different cleaning, clearly different scores.",
                skip_first="Per-dump Common Crawl heuristic regex tables until you build a data pipeline yourself.",
            ),
            dict(
                aid="2305.16264",
                label="Scaling Data-Constrained Language Models (Muennighoff et al., 2023)",
                accent="",
                start_here="Figure 1 and Section 3 mapping the ~4-epoch repetition knee and showing how effective fresh tokens flatten out when data is scarce.",
                skip_first="Curve-fitting sensitivity appendices—the core lesson lives in the decay curve.",
            ),
        ],
        jargon=[
            (
                "Next-token prediction",
                "The core pretraining game: hide the next piece of text, predict odds over the vocabulary, and nudge weights toward the true answer.",
            ),
            (
                "Cross-entropy loss",
                "A surprise score measuring how much probability the model gave the actual next token—lower loss means sharper, less surprised guesses.",
            ),
            (
                "Chinchilla-optimal",
                "Balancing a fixed training compute budget near ~20 tokens per parameter so model-size error and data error shrink together.",
            ),
            (
                "Active vs. total params",
                "In a Mixture-of-Experts model, total params sit in memory while only a small active slice runs math on any given token.",
            ),
        ],
    ),
    quiz=[
        (
            "Hold your compute budget (C ≈ 6ND) fixed and double a dense model's parameter count N. What happens to tokens per weight (D / N)?",
            [
                "Drops to half (2× fewer tokens per weight)",
                "Drops to one quarter (4× fewer tokens per weight)",
                "Stays unchanged at 20 tokens per weight",
            ],
            1,
            "Doubling N halves total reading tokens D. Dividing half as many tokens across twice as many weights leaves one quarter the tokens per parameter.",
        ),
        (
            "Why do most deployed open models train far past Chinchilla's ~20 tokens per parameter?",
            [
                "Because the Chinchilla equation stops working past 20 tokens",
                "To keep the finished model smaller and faster to serve across millions of queries",
                "Because reading more tokens uses zero extra compute",
            ],
            1,
            "Chinchilla minimizes one-time training compute, whereas overtraining a compact model makes every future inference request cheaper and faster.",
        ),
        (
            "You repeat the same clean text corpus 10 times instead of finding fresh text. What does data-constrained scaling say happens past ~4 passes?",
            [
                "Each extra pass delivers shrinking gains as the model memorizes instead of generalizing",
                "Each pass adds the exact same value as brand-new text",
                "Loss immediately jumps back to random guessing",
            ],
            0,
            "Up to ~4 passes over clean deduplicated text works almost like fresh data; beyond that knee, marginal value decays smoothly.",
        ),
    ],
    sources=[
        "2001.08361",
        "2203.15556",
        "2305.16264",
        "2305.17493",
        "2401.00448",
        "2402.00159",
        "2402.07871",
        "2406.11794",
        "2406.17557",
        "2407.21783",
        "2411.04330",
        "2412.19437",
        "2502.02737",
        "2505.19115",
    ],
    verified_date="2026-12-24",
    check="Verified 6ND scaling ratios, Chinchilla L(N, D) notation, and all 14 arXiv IDs against papers.json.",
    revisions=[
        (
            "2026-12-24",
            "Corrections: every weight sees every token, so doubling size quarters the token-to-weight ratio, not each weight’s practice. The fitted equation does not itself give 20:1. Fixed the DeepSeek-V3 hours, the FineWeb pointer and two precision claims, and labeled the next-word odds as made up.",
        ),
        (
            "2026-12-23",
            "Active launch edition — 5-part interactive guide with KaTeX math and Meet-the-Models compute workbench.",
        ),
    ],
)
