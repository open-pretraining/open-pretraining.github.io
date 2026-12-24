"""Guide 2: How Tokenizers Actually Work (5-Part Interactive Guide)."""

guide = dict(
    format="elevator",
    slug="tokenizers",
    title="How Tokenizers Actually Work",
    h1_html="How <span>Tokenizers</span> Actually Work",
    quick="tokenizer",
    topic="Text representation",
    read_min=4,
    hook="A language model never sees a single letter—only a stream of integer IDs. Add one extra entry to a 65,536-token dictionary and your dataset doubles on disk overnight.",
    summary="An intuitive 5-part guide to tokenization: why models read integer IDs instead of letters, how the 65,537 binary cliff doubles shard storage, why Bits Per Byte exposes lying perplexity scores, and how vocabulary scaling, multilingual fertility, SuperBPE, and byte patches work.",
    lead="Your vocabulary holds 65,536 tokens and your training corpus sits neatly in 2 GB on disk. Add one single special token — entry #65,537 — and the exact same text swells to 4 GB overnight.",
    hero_stats=[
        ("65,536", "Ceiling of 2-byte uint16 — entry #65,537 doubles raw shard storage"),
        ("~3.8 B/tok", "Typical English packing; non-Latin scripts often split 2–3× finer"),
        ("k² tax", "Splitting text into k× more pieces inflates prefill attention by k²"),
    ],
    index_facts=[
        ("65,536", "max IDs in 2-byte uint16"),
        ("BPB", "fair yardstick across tokenizers"),
        ("k²", "attention tax from poor script packing"),
    ],
    index_cta="Type text & cross the 65,537 cliff",
    starter_anchor="toy-tok_sandbox",
    starter_label="Tokenizers: type text & watch it split",
    floor_stops=[
        ("f0", "Part 1", "IDs, not letters"),
        ("f1", "Part 2", "The 65,537 storage cliff"),
        ("f2", "Part 3", "Why perplexity lies"),
        ("f3", "Part 4", "Modern twists + workbench"),
        ("f4", "Part 5", "Read the papers"),
    ],
    floors=[
        dict(
            id="f0",
            badge="Part 1 · Intuition (Zero Math)",
            badge_cls="f0",
            title="Computers can't read letters—they read ID numbers",
            prose=[
                "<p>A language model never actually sees the word <i>\"strawberry\"</i> or the letter <i>\"a\"</i>. Before text enters the model, a translator called a <b>tokenizer</b> chops your sentence into pieces and swaps each piece for an integer ID from a numbered dictionary.</p>",
                "<p>Splitting <b>letter by letter</b> keeps the dictionary tiny, yet stretches every paragraph into an exhausting chain of pieces that slows attention to a crawl. Splitting <b>word by word</b> swings to the other extreme: every typo, plural, URL, and code variable bloats the dictionary without end.</p>",
                "<p><b>Byte-Pair Encoding (BPE)</b> (<a href=\"#ref-1508.07909\">Sennrich et al.</a>) finds a smart middle ground. Start with single characters (modern versions start with raw bytes), then repeatedly merge the most common neighbors into reusable Lego bricks—common words like <code>the</code> earn one ID, while rare words like <code>retraining</code> snap together from familiar pieces like <code>re</code> + <code>train</code> + <code>ing</code>.</p>",
            ],
            toy=dict(
                id="tok_sandbox",
                kicker="Interactive · Type your own text",
                sub="Type English prose, Python code, emojis, or non-Latin text and watch it split live into pieces. The 50k and 262k modes use simplified rules; the Dragon mode runs a real 1,024-token merge table.",
            ),
            callout=(
                "Why models sometimes miscount letters in a word",
                "<p>When a tokenizer turns <code>strawberry</code> into just a few integer IDs, the model never directly sees three separate <code>r</code> characters—it only receives opaque IDs and has to remember how that word is spelled!</p>",
            ),
        ),
        dict(
            id="f1",
            badge="Part 2 · Binary Odometer",
            badge_cls="f1",
            title="The 65,537 storage cliff",
            prose=[
                "<p>Once a tokenizer converts a huge library of text into billions of token IDs, those integers get saved to disk as flat binary arrays. Inside a computer, every unsigned integer lives in a fixed-size slot of binary switches (bits).</p>",
                "<p>A 16-bit unsigned integer (<code>uint16</code>, 2 bytes per token) works like a 16-digit binary odometer: it holds exactly <code>2¹⁶ = 65,536</code> distinct slots, numbered <b>0 through 65,535</b>. Store one billion tokens in <code>uint16</code> and the file weighs neatly <b>2 GB</b>.</p>",
                "<p>Now add just <b>one</b> extra special token—bringing your dictionary from 65,536 to <b>65,537</b>. Token #65,537 needs ID <code>65,536</code>, which rolls over into a 17th bit and forces the whole array up to 32-bit integers (<code>uint32</code>, 4 bytes each). Overnight, disk storage doubles from <b>2 GB to 4 GB per billion tokens</b>!</p>",
            ],
            toy=dict(
                id="tok_odometer",
                kicker="Interactive · Cross the 65,537 odometer cliff",
                sub="Step vocabulary size from 65,536 to 65,537 and watch the 17th binary bit light up, doubling raw shard storage instantly.",
            ),
            callout=(
                "The stadium locker-tag rule",
                "<p>Picture a stadium where every locker uses a 4-digit plate (0000 to 9999). Adding locker #10,000 forces you to widen <i>every</i> fixed-width tag in the building to 5 digits. That is why teams reserve chat, tool, and padding tokens before freezing their binary shard format.</p>",
            ),
        ),
        dict(
            id="f2",
            badge="Part 3 · The Real Equation",
            badge_cls="f2",
            title="Decoding Bits Per Byte (why perplexity lies)",
            prose=[
                "<p>Imagine Model A uses a fine-grained dictionary (averaging 3.5 bytes per token) and reports a validation cross-entropy of <b>2.2</b>. Model B uses a coarser dictionary (averaging 5.5 bytes per token) and reports a validation cross-entropy of <b>3.1</b>. Did Model A win?</p>",
                "<p><b>Not so fast!</b> Comparing raw per-token loss across different tokenizers is like comparing <b>miles per tank</b> on two cars whose gas tanks are completely different sizes. When each token packs more bytes, each prediction has to guess more text at once—so raw loss and perplexity look artificially worse even when the model is sharper.</p>",
                "<p>To compare models fairly across any tokenizer, convert to <b>miles per gallon</b>: <b>Bits Per Byte (BPB)</b>—how many yes/no bits of surprise the model spends on each raw UTF-8 byte of original text.</p>",
            ],
            eq_decoder=dict(
                eq_tex=r"\htmlClass{tok-s}{\mathrm{BPB}} = \frac{\htmlClass{tok-q}{\mathcal{L}_{\mathrm{tok}}} / \htmlClass{tok-d}{\ln 2}}{\htmlClass{tok-k}{\mathrm{Bytes}} / \htmlClass{tok-v}{\mathrm{Token}}}",
                items=[
                    (
                        "BPB",
                        "tok-s",
                        "<b>Bits Per Byte:</b> the fair, tokenizer-proof yardstick. Lower means better compression and prediction on the exact same text.",
                        r"\mathrm{BPB}",
                    ),
                    (
                        "L_tok",
                        "tok-q",
                        "<b>Validation cross-entropy:</b> average prediction surprise per token, measured in natural-log units called <i>nats</i>.",
                        r"\mathcal{L}_{\mathrm{tok}}",
                    ),
                    (
                        "ln 2",
                        "tok-d",
                        r"<b>Nats-to-bits converter (\(\approx 0.693\)):</b> turns natural-log surprise into plain base-2 yes/no questions (<i>bits</i>).",
                        r"\ln 2",
                    ),
                    (
                        "Bytes / Token",
                        "tok-k",
                        "<b>Compression ratio:</b> average raw UTF-8 bytes packed inside each token. Dividing by this puts small and large dictionaries on one shared scale.",
                        r"\mathrm{Bytes} / \mathrm{Token}",
                    ),
                ],
                worked=dict(
                    label="Worked example · Model A (raw loss 2.2) vs. Model B (raw loss 3.1)",
                    tex=r"\mathrm{BPB}_A = \frac{2.2 / \ln 2}{3.5} \approx 0.907, \qquad \mathrm{BPB}_B = \frac{3.1 / \ln 2}{5.5} \approx 0.813",
                    note="Put on the same byte-level yardstick, Model B—whose raw loss looked 41% worse—actually beats Model A by <b>10.3%</b>!",
                ),
            ),
            after_prose=[],
            callout=(
                "The golden comparison rule",
                "<p>Never compare raw cross-entropy or perplexity between two models with different tokenizers. Always convert to <b>Bits Per Byte</b> on the exact same raw byte test set.</p>",
            ),
        ),
        dict(
            id="f3",
            badge="Part 4 · Modern Tokenizer Papers",
            badge_cls="f3",
            title="Where modern tokenizer papers are going",
            prose=[
                "<p>Once you understand BPE merges, binary widths, and Bits Per Byte, three active frontiers explain almost every modern tokenizer paper.</p>",
            ],
            cards=[
                (
                    "1. Vocabulary scaling & embedding share",
                    r'Every dictionary entry owns a vector of width \(d\), costing \(V \cdot d\) embedding weights. On a tiny model like our 85M <a href="../how-to-pretrain-your-dragon/">Dragon</a>, an oversized table eats a huge chunk of the model—while on giant models, layers grow as \(d^2\) so even huge tables barely register (<a href="#ref-2407.13623">Tao et al.</a>).',
                    "",
                ),
                (
                    "2. Multilingual fertility tax",
                    r'English ASCII takes 1 UTF-8 byte per letter, whereas scripts like Japanese, Chinese, or Devanagari take 3 bytes. When an English-biased dictionary starves other scripts of merges (<a href="#ref-2402.01035">Dagan et al.</a>), a paragraph splits into \(k\times\) more tokens—shrinking usable context by \(k\) and inflating pairwise prefill attention by <b>\(k^2\)</b>!',
                    "k",
                ),
                (
                    "3. Breaking past fixed dictionaries",
                    "Classic BPE splits on spaces first, capping compression near one word per token. <a href=\"#ref-2503.13423\">SuperBPE</a> merges across spaces into multi-word chunks like <code>in order to</code>, while <a href=\"#ref-2412.09871\">Byte Latent Transformer (BLT)</a> skips fixed vocabularies altogether—grouping predictable bytes into dynamic patches by entropy.",
                    "v",
                ),
            ],
            after_prose=[
                "<p>Newer architectures like <a href=\"#ref-2507.07955\">H-Net</a> go one step further, letting gradients learn where to slice raw byte streams end-to-end—opening a path toward models with no hand-crafted tokenizer at all.</p>",
            ],
            callout=(
                "Why shorter sequences pay off twice",
                "<p>Because self-attention compares every token with earlier tokens, trimming sequence length by just 20% cuts attention pairs by <code>1 − 0.8² = 36%</code>—for free, without touching a single layer of the network.</p>",
            ),
            workbench=dict(
                id="wb_tokenizers",
                summary="Meet the Tokenizers: compare Dragon, GPT-2, Llama 3 & Gemma 2",
                kicker="By the Numbers Workbench · Meet the Tokenizers",
                sub="Compare embedding-table parameter share, shard width, and vocabulary size on four real vocabularies.",
            ),
        ),
    ],
    paper_bridge=dict(
        intro="You now know why tokenizers exist, where the 65,537 storage cliff sits, and how to compare dictionaries fairly in Bits Per Byte. Open any of these four papers next.",
        papers=[
            dict(
                aid="1508.07909",
                label="Subword Units with BPE (Sennrich, Haddow & Birch, 2015)",
                accent="",
                start_here="Section 3.2 and Algorithm 1—a short, crystal-clear Python sketch showing how Byte-Pair Encoding iteratively merges frequent pairs.",
                skip_first="Older phrase-based translation baselines in Section 4.",
            ),
            dict(
                aid="2407.13623",
                label="Scaling Laws with Vocabulary (Tao et al., 2024)",
                accent="p2",
                start_here="Section 1 and Figure 1 showing why larger backbones justify larger vocabularies—and why small models pay a steep embedding tax.",
                skip_first="Appendix FLOP-fitting derivations until you want exact scaling exponents.",
            ),
            dict(
                aid="2503.13423",
                label="SuperBPE: Space Travel for Language Models (Liu et al., 2025)",
                accent="p3",
                start_here="Section 2 explaining why whitespace splitting caps standard BPE compression, and how two-stage curricula merge across spaces into superwords.",
                skip_first="Individual breakdowns across all 30 downstream tasks on your first read.",
            ),
            dict(
                aid="2412.09871",
                label="Byte Latent Transformer: Patches Scale Better Than Tokens (Pagnoni et al., 2024)",
                accent="",
                start_here="Section 2 and Figures 3–4—watch how next-byte surprise (entropy) stretches patches over predictable stretches and zooms in on tricky bytes.",
                skip_first="Local encoder/decoder cross-attention implementation details on a first pass.",
            ),
        ],
        jargon=[
            (
                "BPE merges",
                "The ordered recipe that glues the most common neighboring bytes or subwords into one new dictionary entry.",
            ),
            (
                "Fertility",
                "How many tokens a tokenizer emits per word or unit of meaning—higher fertility means a language is chopped into more pieces.",
            ),
            (
                "Bits Per Byte (BPB)",
                "A fair, tokenizer-independent compression score measuring prediction surprise per raw UTF-8 byte (miles per gallon instead of miles per tank).",
            ),
            (
                "uint16 / uint32 shards",
                "Binary dataset files storing token IDs as 2-byte integers (up to 65,536 vocab) or 4-byte integers (above 65,536 vocab).",
            ),
        ],
    ),
    quiz=[
        (
            "Your dictionary has 65,536 entries stored in uint16 (2 GB per billion tokens). You add one extra special token (#65,537). What happens to raw shard size?",
            [
                "Stays at 2 GB",
                "Grows by a few kilobytes",
                "Doubles to 4 GB because ID 65,536 overflows 16 bits into uint32",
            ],
            2,
            "Zero-based uint16 holds IDs 0..65,535 (65,536 entries). Entry #65,537 needs a 17th bit, forcing every token in the array from 2 bytes to 4 bytes.",
        ),
        (
            "Model A (3.5 bytes/token) has lower per-token cross-entropy than Model B (5.5 bytes/token) on the same text. Why might Model B still be the better model?",
            [
                "Because coarser tokens pack more bytes per guess—converting to Bits Per Byte can flip the winner",
                "Because higher cross-entropy is always better",
                "Because tokenizers do not affect cross-entropy",
            ],
            0,
            "Per-token loss is 'miles per tank.' Dividing by bytes per token in BPB puts both models on the same byte-level yardstick.",
        ),
        (
            "An English-biased tokenizer emits 3× more tokens for a non-Latin passage than for the same meaning in English. How much larger is pairwise prefill attention?",
            [
                "3× larger",
                "6× larger",
                "9× larger (quadratic in sequence length)",
            ],
            2,
            "Because attention compares every token against earlier tokens, a 3× fertility multiplier inflates pairwise prefill work by 3² = 9×.",
        ),
    ],
    sources=[
        "1508.07909",
        "2402.01035",
        "2402.19173",
        "2404.19737",
        "2407.13623",
        "2407.21783",
        "2412.09871",
        "2412.19437",
        "2502.02737",
        "2503.13423",
        "2503.19786",
        "2505.09388",
        "2507.07955",
        "2605.08044",
    ],
    verified_date="2026-12-24",
    check="Verified uint16/uint32 boundary (65,536 → 65,537), BPB formula arithmetic, and all 14 arXiv IDs against papers.json.",
    revisions=[
        (
            "2026-12-24",
            "Corrections: labeled the 50k and 262k toy modes as simplified rules, removed an unsourced “non-Latin tax” figure from the workbench, and fixed the BLT and Sennrich descriptions.",
        ),
        (
            "2026-12-23",
            "Active launch edition — 5-part interactive guide with KaTeX math and Meet-the-Tokenizers workbench.",
        ),
    ],
)
