"""Guide 3: How Attention Actually Works (5-Part Interactive Guide)."""

guide = dict(
    format="elevator",
    slug="attention-and-kernels",
    title="How Attention Actually Works",
    h1_html="How <span>Attention</span> Actually Works",
    quick="attention",
    topic="Memory & context",
    read_min=5,
    hook="A word like \"it\" or \"bank\" means nothing in isolation—its meaning snaps into focus only by glancing at its neighbors. That glance is just three sticky notes, one famous equation, and a clever desk-versus-warehouse memory trick.",
    summary="An intuitive 5-part guide to Transformer self-attention: why context gives words meaning, how Query/Key/Value sticky notes blend information, how to decode softmax(QKᵀ/√dₖ)V and RoPE, and why modern papers obsess over FlashAttention, KV caches, GQA, and MLA.",
    lead="An 80 GB datacenter GPU carries the math power of a supercomputer — yet while typing a reply word by word, it uses only a sliver of that power, because it is waiting on memory. Start with two sentences where one word flips who “it” means, and climb straight to FlashAttention and KV caches.",
    hero_stats=[
        ("O(S²) → O(S)", "FlashAttention memory leap by tiling inside fast on-chip SRAM"),
        ("4× – 8× smaller", "KV-cache shrinkage when GQA lets query heads share one binder"),
        ("11.3× wider", "How much dot products inflate at head_dim = 128 without ÷ √dₖ"),
    ],
    index_facts=[
        ("Q · Kᵀ / √dₖ", "how words score relevance"),
        ("O(S²) → O(S)", "FlashAttention memory leap"),
        ("GQA & MLA", "sharing & compressing KV notes"),
    ],
    index_cta="Watch words look back & decode QKV",
    starter_anchor="toy-attn_arcs",
    starter_label="Attention: watch words look back",
    floor_stops=[
        ("f0", "Part 1", "Context gives meaning"),
        ("f1", "Part 2", "Three sticky notes"),
        ("f2", "Part 3", "The famous equation"),
        ("f3", "Part 4", "FlashAttn + KV workbench"),
        ("f4", "Part 5", "Read the papers"),
    ],
    floors=[
        dict(
            id="f0",
            badge="Part 1 · Intuition (Zero Math)",
            badge_cls="f0",
            title="One word can't know what it means alone",
            prose=[
                "<p>Picture the word <b>\"bank\"</b> floating by itself on a blank page. Are you imagining a muddy river edge or a vault holding money? You cannot tell until you glance at its neighbor: <i>\"river bank\"</i> snaps one picture into focus, while <i>\"bank account\"</i> snaps another.</p>",
                "<p>Now read this classic pair of sentences: <i>\"The animal didn't cross the street because <b>it</b> was too tired.\"</i> Your mind immediately links <b>it</b> back to <b>animal</b>. Swap just the final word to <b>wide</b>—<i>\"because <b>it</b> was too wide\"</i>—and that invisible link jumps right over to <b>street</b>.</p>",
                "<p>That invisible glance is <b>self-attention</b>. Before a model predicts what comes next, every word scans the other words it is allowed to see, decides which ones are relevant right now, and blends their information into its own meaning. The example below lets words look both ways. Chat models look only backward, so they settle what <i>\"it\"</i> means at a later word.</p>",
            ],
            toy=dict(
                id="attn_arcs",
                kicker="Interactive · Flip one word and watch attention jump",
                sub="Toggle \"tired\" vs. \"wide\" (and \"river bank\" vs. \"bank account\") to see how context redirects where a word looks. The weights are made up for illustration.",
            ),
            callout=(
                "Why reading word-by-word wasn't enough",
                "<p>Older sequence models tried to cram a whole paragraph into one running summary one word at a time—like playing telephone down a long hallway. Attention lets any word reach straight back to any earlier word in a single hop.</p>",
            ),
        ),
        dict(
            id="f1",
            badge="Part 2 · The Mechanics",
            badge_cls="f1",
            title="Three sticky notes: Query, Key, and Value",
            prose=[
                "<p>How does a computer let words \"glance\" at one another using only numbers? Every word writes down <b>three tiny lists of numbers</b>—think of them as three colored sticky notes pinned to each token.</p>",
            ],
            cards=[
                (
                    "1. Query (Q)",
                    "<b>\"What am I looking for?\"</b> The word <code>it</code> writes a note asking: <i>\"Who is the subject that can feel tired here?\"</i>",
                    "",
                ),
                (
                    "2. Key (K)",
                    "<b>\"What label do I advertise?\"</b> Each earlier word wears a name tag: <code>animal</code> advertises <i>living creature</i>; <code>street</code> advertises <i>wide place</i>.",
                    "k",
                ),
                (
                    "3. Value (V)",
                    "<b>\"What info do I share if picked?\"</b> The actual meaning payload a word hands over once its Key matches someone's Query.",
                    "v",
                ),
            ],
            toy=dict(
                id="attn_sticky",
                kicker="Interactive · Aim the Query sticky note",
                sub="Move the two sliders to rotate a word's Query toward different Keys and watch the dot-product scores turn into softmax percentages.",
            ),
            after_prose=[
                "<h3>Scoring matches with a plain dot product</h3>",
                "<p>To test whether a Query matches a Key, multiply matching slots and add them up—a <b>dot product</b>. Notes pointing the same way score high (<code>[1, 0] · [1, 0] = 1</code>), while unrelated notes score zero (<code>[1, 0] · [0, 1] = 0</code>).</p>",
                "<p>Next, <b>softmax</b> converts those raw scores into friendly percentages that sum to 100%—say, 82% on <code>animal</code>, 12% on <code>street</code>, and 6% spread elsewhere. Finally, the word mixes everyone's <b>Value</b> notes using those exact percentages to form its updated, context-aware meaning.</p>",
            ],
            callout=(
                "No peeking into the future",
                "<p>When generating text left-to-right, a word is only allowed to read earlier words. Before softmax runs, a <b>causal mask</b> sets every future word's score to <code>−∞</code> so its final percentage becomes an exact 0%.</p>",
            ),
        ),
        dict(
            id="f2",
            badge="Part 3 · The Real Equation",
            badge_cls="f2",
            title="Decoding the famous equation",
            prose=[
                "<p>You already understand the entire algorithm. In 2017, <a href=\"#ref-1706.03762\">Attention Is All You Need</a> packed those three sticky notes, the dot-product check, and the softmax blend into one compact equation. Let's decode every symbol from left to right.</p>",
            ],
            eq_decoder=dict(
                eq_tex=r"\mathrm{Attention}\!\left(\htmlClass{tok-q}{Q},\,\htmlClass{tok-k}{K},\,\htmlClass{tok-v}{V}\right) = \htmlClass{tok-s}{\mathrm{softmax}}\!\left(\frac{\htmlClass{tok-q}{Q}\htmlClass{tok-k}{K^{\top}}}{\htmlClass{tok-d}{\sqrt{d_k}}}\right)\htmlClass{tok-v}{V}",
                items=[
                    (
                        "Q",
                        "tok-q",
                        "<b>All Queries:</b> every word's \"what am I looking for?\" sticky note stacked into one table.",
                        r"Q",
                    ),
                    (
                        "Kᵀ",
                        "tok-k",
                        r"<b>All Keys transposed:</b> flipped sideways so multiplying \(QK^{\top}\) computes every word-to-word dot product in one shot.",
                        r"K^{\top}",
                    ),
                    (
                        "√dₖ",
                        "tok-d",
                        "<b>The calming knob:</b> dividing by the square root of sticky-note length keeps scores from growing so huge that softmax turns spiky (99.9% vs. 0%).",
                        r"\sqrt{d_k}",
                    ),
                    (
                        "softmax",
                        "tok-s",
                        "<b>Percentage converter:</b> turns raw compatibility scores (logits) into positive weights that add up to 100%.",
                        r"\mathrm{softmax}",
                    ),
                    (
                        "V",
                        "tok-v",
                        "<b>All Values:</b> multiplied by those percentages to blend the chosen words' payloads into the output.",
                        r"V",
                    ),
                ],
                worked=dict(
                    label="Worked example · Llama 3 8B KV cache at 32k context (BF16)",
                    tex=r"2 \times 32\text{ layers} \times 8\text{ KV heads} \times 128\text{ dim} \times 2\text{ B} \times 32{,}768 \approx 4.29\text{ GB}",
                    note="One 32k-token conversation eats <b>4.3 GB</b> of KV cache—and every new output word has to stream all 4.3 GB out of HBM.",
                ),
            ),
            after_prose=[
                "<h3>How does attention know word order? Clock hands (RoPE)</h3>",
                "<p>A plain dot product compares sticky notes without knowing whether two words sat side-by-side or pages apart. Modern decoders solve this with <b>Rotary Position Embeddings (RoPE)</b> (<a href=\"#ref-2104.09864\">Su et al.</a>): picture tiny clock hands rotating each word's Query and Key according to its position. Take their dot product and only the <b>relative angle between the hands</b>—their distance apart—survives!</p>",
                "<h3>Why multi-head attention? Parallel sticky-note pads</h3>",
                "<p>Language juggles many relationships at once: pronouns, verb tenses, punctuation, and facts from ten paragraphs ago. <b>Multi-head attention</b> gives every word several independent sticky-note pads in parallel so one head can link <i>it → animal</i> while another matches closing brackets.</p>",
            ],
            callout=(
                "Why √dₖ specifically?",
                r"<p>Add up \(d_k\) random unit-sized numbers and the sum's typical spread grows like \(\sqrt{d_k}\) (for \(d_k = 128\), that is about \(11.3\times\) wider!). Dividing by \(\sqrt{d_k}\) brings the spread right back to 1 so gradients stay calm and steady.</p>",
            ),
        ),
        dict(
            id="f3",
            badge="Part 4 · Modern Attention Papers",
            badge_cls="f3",
            title="Why modern papers obsess over FlashAttention & KV cache",
            prose=[
                "<p>The Part 3 equation is clean, yet two memory bottlenecks hit hard as prompts stretch from paragraphs to whole codebases. Almost every modern attention systems paper solves one of these two physical limits.</p>",
            ],
            cards=[
                (
                    "1. FlashAttention: Desk vs. Warehouse",
                    r'A chip pairs a tiny, blazing-fast desk right beside its math cores (<b>SRAM</b>) with a huge, slower warehouse (<b>HBM</b>). Standard attention dumps the entire \(S \times S\) score grid into the warehouse; <a href="#ref-2205.14135">FlashAttention</a> works in small tiles on the desk using an online running-average softmax—giving the <b>exact same result</b> with only \(O(S)\) memory.',
                    "",
                ),
                (
                    "2. KV Cache: Reading vs. Writing",
                    "Reading your prompt checks all words in parallel, keeping math cores busy. Writing a reply one word at a time is different: to avoid recomputing past Keys and Values, the model saves them in a growing <b>KV cache</b>—and hauling that entire cache out of the warehouse for each new word, on top of the model’s own weights, slows long chats more and more.",
                    "k",
                ),
                (
                    "3. Sharing & compressing sticky notes",
                    "Why keep a separate Key and Value binder for every single query head? <b>Grouped-Query Attention (GQA)</b> (<a href=\"#ref-2305.13245\">Ainslie et al.</a>) lets several query heads share one KV binder, and <b>Multi-Head Latent Attention (MLA)</b> (<a href=\"#ref-2405.04434\">DeepSeek-V2</a>) compresses Keys and Values into one compact latent index card!",
                    "v",
                ),
            ],
            after_prose=[
                "<p>Once attention itself stops clogging memory, two more clean ideas help. For serving, <a href=\"#ref-2309.06180\">PagedAttention</a> borrows virtual-memory paging so many chats share KV memory without fragmentation. For training, fused kernels like <a href=\"#ref-2410.10989\">Liger Kernel</a> keep final vocabulary logits from spiking memory.</p>",
            ],
            callout=(
                "Same sticky notes, less waiting",
                "<p>Notice the pattern across FlashAttention 1–4 (<a href=\"#ref-2307.08691\">FA2</a>, <a href=\"#ref-2407.08608\">FA3</a>, <a href=\"#ref-2603.05451\">FA4</a>), GQA, and MLA: the core intuition from Part 2 never disappears—the first FlashAttention, GQA and MLA move or store fewer bytes, while FA2 to FA4 mostly keep the chip’s math units busier.</p>",
            ),
            workbench=dict(
                id="wb_attention",
                summary="Meet the Models: measure real KV-cache GB & H100 bandwidth ceiling",
                kicker="By the Numbers Workbench · Meet the Models",
                sub="Compare MHA (GPT-2), GQA (Llama 3 8B/70B), and MLA (DeepSeek-V3) at context lengths from 4k to 128k tokens.",
            ),
        ),
    ],
    paper_bridge=dict(
        intro="You now recognize every piece of the attention stack—from Q/K/V sticky notes and RoPE clock hands to SRAM tiling and KV compression. Open these four papers and watch the diagrams click.",
        papers=[
            dict(
                aid="1706.03762",
                label="Attention Is All You Need (Vaswani et al., 2017)",
                accent="",
                start_here="Section 3.2 (Scaled Dot-Product and Multi-Head Attention) and Figure 2—every box matches the sticky-note flow you just learned.",
                skip_first="Encoder-decoder cross-attention and older translation tables in Section 6 on a first read.",
            ),
            dict(
                aid="2104.09864",
                label="RoFormer: Rotary Position Embedding (Su et al., 2021)",
                accent="p2",
                start_here="Section 3.2 and Figure 1—see how rotating 2D pairs by token index turns absolute position into relative distance inside Q · K.",
                skip_first="Complex-plane algebraic proofs in Section 3.4 until you want the formal derivation.",
            ),
            dict(
                aid="2205.14135",
                label="FlashAttention: IO-Aware Exact Attention (Dao et al., 2022)",
                accent="p3",
                start_here="Section 2's SRAM vs. HBM memory hierarchy figure and Section 3.1's tiled online-softmax walkthrough.",
                skip_first="Algorithm 4's backward-pass tiling indices on your first pass.",
            ),
            dict(
                aid="2305.13245",
                label="GQA: Grouped-Query Attention (Ainslie et al., 2023)",
                accent="",
                start_here="Figure 2 contrasting MHA, GQA, and MQA side by side—then follow the thread to DeepSeek-V2's MLA (2405.04434) for low-rank KV compression.",
                skip_first="Full uptraining checkpoint ablation grids until you are converting a model yourself.",
            ),
        ],
        jargon=[
            (
                "Causal mask",
                "Setting future words' scores to −∞ before softmax so a word can't peek ahead.",
            ),
            (
                "Logits",
                "Raw, unnormalized match scores before softmax converts them into clean percentages.",
            ),
            (
                "head_dim (dₖ)",
                "The length of each head's Query and Key sticky-note vectors—whose square root scales dot products.",
            ),
            (
                "SRAM vs. HBM",
                "Tiny, ultra-fast on-chip desk memory (SRAM) versus huge, slower off-chip warehouse memory (HBM).",
            ),
        ],
    ),
    quiz=[
        (
            "Why does attention divide the dot products QKᵀ by √dₖ before applying softmax?",
            [
                "To cut the number of tokens in half",
                "To keep score variance near 1 so softmax doesn't collapse into spiky 99.9%/0% weights",
                "To hide future words from earlier words",
            ],
            1,
            "Dot products of length dₖ grow in spread like √dₖ; dividing brings them back into a gentle range so softmax stays smooth and trainable.",
        ),
        (
            "How does FlashAttention shrink attention memory from O(S²) to O(S) without losing accuracy?",
            [
                "It drops distant tokens past a fixed sliding window",
                "It tiles small blocks in fast on-chip SRAM using an exact running-average softmax, never writing the full S × S grid to HBM",
                "It rounds all attention weights to 1 bit",
            ],
            1,
            "Online softmax rescales each running tile to the exact final maximum, producing the same mathematical output while avoiding O(S²) warehouse storage.",
        ),
        (
            "Switching from 32 KV heads (MHA) to 8 shared KV heads (GQA-8) leaves what fraction of the KV cache?",
            [
                "One quarter (25%)",
                "Half (50%)",
                "No change",
            ],
            0,
            "KV-cache size scales directly with the number of stored KV heads: 8 ÷ 32 = 25%, cutting cache memory by 4×.",
        ),
    ],
    sources=[
        "1706.03762",
        "2104.09864",
        "2205.14135",
        "2211.17192",
        "2305.13245",
        "2307.08691",
        "2309.00071",
        "2309.06180",
        "2310.01889",
        "2405.04434",
        "2407.08608",
        "2410.10989",
        "2502.11089",
        "2603.05451",
    ],
    verified_date="2026-12-24",
    check="Verified QKV equation decoding, RoPE relative-angle intuition, FlashAttention O(S) tiling, GQA/MLA cache sharing, and all 14 arXiv IDs against papers.json.",
    revisions=[
        (
            "2026-12-24",
            "Corrections: with the causal mask on, both “it” sentences now show the same weights, as they must. The √dₖ toy now uses the 11.3× the text states. Fixed the GQA-8 name and what limits decoding speed, and labeled the toy weights as made up.",
        ),
        (
            "2026-12-23",
            "Active launch edition — 5-part interactive guide with KaTeX math and Meet-the-Models KV-cache workbench.",
        ),
    ],
)
