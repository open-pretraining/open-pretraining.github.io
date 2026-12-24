"""Guide 5: How Post-Training & Reasoning Work (Floor-0-to-Paper Elevator)."""

guide = dict(
    format="elevator",
    slug="post-training-and-personal-llms",
    title="How Post-Training & Reasoning Work",
    h1_html="How Post-Training &amp; <span>Reasoning Work</span>",
    quick="rollouts",
    topic="Reasoning & alignment",
    read_min=5,
    hook="Ask a raw pretrained model “Is 97 prime?” and it might simply continue “Is 98 prime? Is 99 prime?” How do we turn an autocomplete mirror into a careful assistant that checks its own work?",
    summary="From autocomplete mirror to SFT imitation, critic-free GRPO, pass@k odds, low-rank LoRA adapters, and the real trade-off of test-time thinking — an intuitive bridge to modern post-training papers.",
    lead="Ask a freshly pretrained model “Is 97 prime?” and it may cheerfully continue “Is 98 prime? Is 99 prime?” — because nobody ever told it to answer instead of imitate a worksheet. Watch one prompt cross Base, SFT, and Verifiable RL, then decode GRPO and LoRA.",
    hero_stats=[
        ("25% → 90%", "Oracle pass@8 jump across 8 tries when a verifier spots the winner"),
        ("< 1% weights", "Share LoRA adapts with two thin strips (W₀ + BA) on an 8B model"),
        ("O(T²) traffic", "How KV-cache memory reads grow as a thinking scratchpad hits T tokens"),
    ],
    index_facts=[
        ("Base → SFT → RL", "three acts from mirror to reasoner"),
        ("25% → 90%", "oracle pass@8 lift with a verifier"),
        ("W₀ + B A", "LoRA’s low-rank adapter strips"),
    ],
    index_cta="Ride the elevator from autocomplete to GRPO & LoRA",
    starter_anchor="toy-post_stages",
    starter_label="Post-training: Base vs. SFT vs. RL",
    floor_stops=[
        ("f0", "Floor 0", "A mirror, not an assistant"),
        ("f1", "Floor 1", "Grading your own drafts"),
        ("f2", "Floor 2", "Decoding GRPO & LoRA"),
        ("f3", "Floor 3", "Trade-off + workbench"),
        ("f4", "Floor 4", "Ready for the real papers"),
    ],
    floors=[
        dict(
            id="f0",
            badge="Floor 0 · The Lobby",
            badge_cls="f0",
            title="A raw pretrained model is a mirror, not an assistant",
            prose=[
                "<p>After reading trillions of words, a freshly pretrained <b>base model</b> knows an astonishing amount of math, code, and history — yet it has no idea it is supposed to <em>help</em> you. Its only habit is continuing whatever pattern sits in front of it.</p>",
                "<p>Ask a raw base model <code>\"Is 97 prime?\"</code> and it may cheerfully autocomplete <code>\"Is 98 prime? Is 99 prime?\"</code> because that looks like a school worksheet! It is not being stubborn; it is simply mirroring the statistical shape of internet text.</p>",
                "<p>Turning that mirror into a thoughtful partner happens in three clean acts: <b>Base</b> (absorb world knowledge), <b>SFT</b> (imitate curated question-and-answer examples so it learns the assistant role), and <b>Verifiable RL</b> (let it attempt hard problems, grade the answers objectively, and discover habits like backtracking and double-checking).</p>",
            ],
            toy=dict(
                id="post_stages",
                kicker="Compare the three acts on one prompt",
                sub="Flip between Base, SFT, and Verifiable RL to watch the same prompt shift from raw continuation to polite imitation to step-by-step self-verification.",
            ),
        ),
        dict(
            id="f1",
            badge="Floor 1 · The Mechanism",
            badge_cls="f1",
            title="Grading against your own drafts (GRPO) & pass@k odds",
            prose=[
                "<p>Classic reinforcement learning (<b>PPO</b>) worked, but it was heavy: alongside the model you wanted to teach, you had to train a second giant neural network — the <b>Critic</b> — solely to guess how promising each partial answer looked.</p>",
                "<p><b>GRPO</b> (Group Relative Policy Optimization) fires the Critic. For each prompt, the model writes a small group of independent drafts, an objective <b>verifier</b> (like a unit test or math checker) grades every finished answer, and the model rewards whichever drafts beat the <b>group’s own average</b>.</p>",
                "<p>Why does sampling a group unlock so much learning? Simple probability: if a model solves a problem on <b>25%</b> of single tries, the odds that <em>all 8</em> independent tries miss are <code>0.75⁸ ≈ 10%</code> — lifting the chance of at least one right answer in the pile to <b>90%</b> (<code>pass@k = 1 − (1 − p)^k</code>). That lift only reaches the user, though, if your verifier can reliably pick the winner out of the pile.</p>",
            ],
            toy=dict(
                id="post_grpo",
                kicker="Roll a group of drafts & watch GRPO grade them",
                sub="Toggle any of the 4 rollouts between pass and fail to shift μ and see how GRPO assigns group-relative advantages — then slide k to see oracle pass@k climb with independent tries.",
            ),
            callout=(
                "Generation vs. selection",
                "Oracle <code>pass@k</code> only promises that <em>at least one</em> right answer is sitting in the stack. In code and math, a compiler or test suite pulls the winner out cleanly; when the grader is noisy, sampling too many tries can surface clever-looking wrong answers instead.",
            ),
        ),
        dict(
            id="f2",
            badge="Floor 2 · The Equations",
            badge_cls="f2",
            title="Decoding GRPO & LoRA",
            prose=[
                "<p>Two compact equations sit at the heart of modern post-training: one turns verifiable pass/fail scores into a clean learning signal, and the other lets you adapt a giant model’s behavior without rewriting billions of weights.</p>",
            ],
            eq_decoder=dict(
                eq_tex=r"\begin{aligned}\text{GRPO:}\quad \htmlClass{tok-q}{A_i} &= \frac{\htmlClass{tok-k}{r_i} - \mu(r)}{\htmlClass{tok-d}{\sigma(r)}} \\[8pt] \text{LoRA:}\quad W &= \htmlClass{tok-s}{W_0} + \htmlClass{tok-v}{B A}\end{aligned}",
                items=[
                    (
                        "Aᵢ",
                        "tok-q",
                        r"<b>Group advantage.</b> How much better (or worse) draft \(i\) scored compared to its siblings on the same prompt. Positive \(A_i\) reinforces the reasoning steps that worked; negative \(A_i\) nudges the model away from dead ends.",
                        r"A_i",
                    ),
                    (
                        "rᵢ",
                        "tok-k",
                        r"<b>Verifiable reward.</b> The objective grade for draft \(i\) — often simply \(1\) when the math check or unit tests pass and \(0\) when they fail.",
                        r"r_i",
                    ),
                    (
                        "σ(r)",
                        "tok-d",
                        "<b>Group spread.</b> Dividing by the group’s standard deviation keeps update sizes steady across prompts. If every draft in a group gets the exact same score, there is no contrast to learn from — and newer variants like Dr. GRPO even drop this divisor to avoid skewing difficulty weights.",
                        r"\sigma(r)",
                    ),
                    (
                        "W₀",
                        "tok-s",
                        "<b>Frozen base weights.</b> The original pretrained matrix, kept untouched so the model preserves its broad language and world knowledge.",
                        r"W_0",
                    ),
                    (
                        "B A",
                        "tok-v",
                        r"<b>Low-rank adapter strips.</b> Instead of retraining an entire square matrix, LoRA learns two thin strips of width \(r\) (say 16 instead of 4,096). Multiplying them creates a full-sized behavioral nudge using less than 1% of the weights.",
                        r"B A",
                    ),
                ],
                worked=dict(
                    label="Worked example · 1 winner out of 4 rollouts & pass@8",
                    tex=r"\mu = 0.25,\ \sigma = 0.433 \implies A_{\mathrm{win}} = +1.73,\ A_{\mathrm{miss}} = -0.58 \qquad \mathrm{pass@}8 = 1 - 0.75^{8} = 90.0\%",
                    note="The lone winner gets 3× the positive push of each miss—and 8 independent tries lift 25% single-shot accuracy to <b>90%</b> when a verifier spots the winner.",
                ),
            ),
            after_prose=[
                r"<p>That low-rank factorization is why adapting a model no longer requires saving a whole fresh copy for every task: keep one frozen base \(W_0\) and swap tiny \(B A\) adapters on top — or merge \(B A\) straight back into \(W_0\) when you are done.</p>",
            ],
        ),
        dict(
            id="f3",
            badge="Floor 3 · The Trade-Off",
            badge_cls="f3",
            title="Why “thinking longer” has a real trade-off",
            prose=[
                "<p>Verifiable RL unlocked a new dial called <b>test-time compute</b>: instead of answering in one breath, a smaller model writes a scratchpad — trying an approach, catching a slip, and verifying the result before replying.</p>",
                "<p>That extra thinking buys real accuracy on verifiable problems, yet it comes with a sneaky memory tax. Every token the model writes is stored in its <b>KV cache</b> (short-term working memory), and every <em>next</em> token has to re-read that entire growing cache from memory. Double the scratchpad length and total memory traffic grows roughly fourfold.</p>",
                "<p>So thinking longer hits a real crossover: letting a compact model spend a few hundred extra tokens on a gnarly bug or proof is a clear win, <em>until</em> reading a sprawling multi-thousand-token scratchpad costs more time and memory bandwidth than simply asking a larger model once.</p>",
            ],
            cards=[
                (
                    "Where thinking longer shines",
                    "Hard, verifiable puzzles — tricky code fixes, algebra, multi-step logic — where checking intermediate work unlocks answers a quick guess misses.",
                    "",
                ),
                (
                    "Where a larger single shot wins",
                    "Broad knowledge recall, snappy interactive replies, or ultra-long chains where re-reading thousands of scratchpad tokens swamps memory bandwidth.",
                    "k",
                ),
            ],
            callout=(
                "What if there is no unit test — just your personal taste?",
                "Verifiable RL shines when an answer is objectively right or wrong. When two answers are equally smart and you want to teach a model <em>your</em> voice, brevity, or candor, head next to <a href=\"../personalization/\">How to Teach a Model Your Taste →</a>.",
            ),
            workbench=dict(
                id="wb_post",
                summary="By the Numbers: LoRA adapter size vs. scratchpad KV-cache traffic",
                kicker="By the Numbers Workbench · Adapters & Thinking Compute",
                sub="Slide LoRA rank and scratchpad length on an 8B model to compare adapter footprint against quadratic KV-cache traffic.",
            ),
        ),
    ],
    paper_bridge=dict(
        intro="You now see why base models autocomplete, how critic-free GRPO grades groups of drafts, why LoRA fits inside two thin strips, and where test-time thinking crosses over. Open any of these four landmark papers next.",
        papers=[
            dict(
                aid="2203.02155",
                label="InstructGPT · The RLHF Blueprint",
                accent="",
                start_here="Figure 2 and Section 3: the classic three-stage pipeline (SFT → reward model → RL) that first turned raw autocomplete into a helpful assistant.",
                skip_first="Detailed labeler-instruction appendices and early safety-taxonomy tables.",
            ),
            dict(
                aid="2106.09685",
                label="LoRA · Low-Rank Adaptation",
                accent="p2",
                start_here="Figure 1 and Section 4.1: the W = W₀ + B A architecture and why initializing B to zero starts cleanly from the pretrained model.",
                skip_first="Subspace-similarity ablations in Section 7 until you want to tune which layers get adapters.",
            ),
            dict(
                aid="2402.03300",
                label="DeepSeekMath · Where GRPO Started",
                accent="p3",
                start_here="Section 4.1 and Figure 4: PPO vs. GRPO side by side, showing how firing the Critic network works in Equation 3.",
                skip_first="Web-corpus filtering pipelines in Section 2 if you came for the RL update.",
            ),
            dict(
                aid="2501.12948",
                label="DeepSeek-R1 · Pure-RL Reasoning",
                accent="p2",
                start_here="Section 2 (DeepSeek-R1-Zero, §§2.2–2.3 & Fig. 1–2): watching self-verification and longer reasoning chains emerge directly from verifiable rewards.",
                skip_first="Long distillation comparison tables in Section 3 on your first read.",
            ),
        ],
        jargon=[
            (
                "SFT",
                "Supervised Fine-Tuning — showing a raw base model curated prompt-and-answer examples so it learns the shape of a helpful assistant.",
            ),
            (
                "Rollout",
                "One complete draft answer generated by the model during reinforcement learning so a verifier can grade it.",
            ),
            (
                "Critic-free RL (GRPO)",
                "Reinforcement learning that drops PPO’s separate Critic network and instead grades each rollout against the average of its sibling rollouts.",
            ),
            (
                "Low-rank adapter (LoRA)",
                "Two thin trainable matrices B and A added alongside a frozen base matrix W₀, steering behavior using a tiny fraction of the weights.",
            ),
        ],
    ),
    quiz=[
        (
            "Why might a freshly pretrained base model respond to “Is 97 prime?” by writing “Is 98 prime? Is 99 prime?”?",
            [
                "It has never seen prime numbers during pretraining",
                "Pretraining teaches next-token pattern completion, not the role of an assistant answering questions",
                "It is waiting for a Critic network to approve its answer",
            ],
            1,
            "A raw base model mirrors the statistical shape of internet text — and a list of math questions often continues with more math questions until SFT teaches it the assistant role.",
        ),
        (
            "A model solves a problem on 50% of independent tries (p = 0.5). What is its oracle pass@2 chance that at least one of two tries succeeds?",
            [
                "50%",
                "75%",
                "100%",
            ],
            1,
            "Both independent tries miss 0.5 × 0.5 = 25% of the time, leaving 1 − 0.25 = 75% oracle coverage — assuming a reliable verifier can spot which draft is right.",
        ),
        (
            "Why does letting a small model write a very long thinking scratchpad eventually lose to asking a larger model once?",
            [
                "Every extra thinking token grows the KV cache that all later tokens must re-read, so memory traffic climbs quadratically",
                "LoRA adapters automatically shut off after 500 output tokens",
                "GRPO forbids answers longer than a single paragraph",
            ],
            0,
            "Because autoregressive decoding re-reads the entire growing KV cache on every new token, ultra-long scratchpads hit a memory-bandwidth wall where a bigger single-shot model is faster and cheaper.",
        ),
    ],
    sources=[
        "1707.06347",
        "2106.09685",
        "2203.02155",
        "2305.14314",
        "2305.18290",
        "2305.20050",
        "2402.01306",
        "2402.03300",
        "2402.09353",
        "2402.14740",
        "2408.03314",
        "2411.15124",
        "2501.12948",
        "2501.19393",
        "2503.14476",
        "2503.20783",
        "2505.24864",
    ],
    verified_date="2026-12-23",
    check="Verified all 17 arXiv citations against papers.json. Checked complementary probability pass@k = 1 − (1 − p)^k (p = 0.25, k = 8 → 89.99%; p = 0.5, k = 2 → 75%), GRPO group-relative advantage formula, LoRA low-rank factorization W = W₀ + B A, and quadratic KV-cache growth in long test-time reasoning chains.",
    revisions=[
        (
            "2026-12-23",
            "Active launch edition — Floor-0 Elevator guide with KaTeX math and LoRA/thinking-compute workbench.",
        ),
    ],
)
