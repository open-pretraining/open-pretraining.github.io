"""Guide 6: How to Teach a Model Your Taste (Floor-0-to-Paper Elevator)."""

guide = dict(
    format="elevator",
    slug="personalization",
    title="How to Teach a Model Your Taste",
    h1_html="How to Teach a Model <span>Your Taste</span>",
    quick="personal",
    topic="Individual taste",
    read_min=4,
    hook="Standard alignment averages thousands of human raters into one polite middle-of-the-road voice. How do you teach a model your taste when two answers are equally smart and reasonable people disagree?",
    summary="Why average-human RLHF feels bland, what PersonalLLM actually proved about persona collapse and Winning-Only ICL, decoding the personal reward vector, and testing a blind held-out A/B workflow honestly.",
    lead="You score 13 wins out of 20 blind replies (65%) and celebrate — until you realize a completely dumb 50/50 coin hits 13/20 purely by luck about one time in eight. Build your own taste profile live, flip real coins against your eyes, and separate published findings from workflows worth testing.",
    hero_stats=[
        ("~90% → ~50%", "PersonalLLM collapse rate: persona prompts vs. sparse taste mixtures"),
        ("1 in 8", "Odds a fair 50/50 coin hits ≥ 13/20 (65%) purely by chance"),
        ("50–100 pairs", "Blind held-out A/B checks needed so a 65%–70% win clears chance"),
    ],
    index_facts=[
        ("~90% vs. ~50%", "persona prompt vs. mixture collapse"),
        ("Winning-Only", "beats Win+Lose in-context (Llama-3-8B)"),
        ("n ≥ 50–100", "blind A/B pairs to beat coin luck"),
    ],
    index_cta="Build your taste profile & step into the papers",
    starter_anchor="toy-pers_taste",
    starter_label="Personalization: live Taste Studio",
    floor_stops=[
        ("f0", "Floor 0", "Why average feels bland"),
        ("f1", "Floor 1", "Learned taste or lucky coin?"),
        ("f2", "Floor 2", "Decoding the reward vector"),
        ("f3", "Floor 3", "Ladder + cost workbench"),
        ("f4", "Floor 4", "Ready for the real papers"),
    ],
    floors=[
        dict(
            id="f0",
            badge="Floor 0 · The Lobby",
            badge_cls="f0",
            title="Why “average human” feels bland to everyone",
            prose=[
                "<p>Standard RLHF asks thousands of crowd raters to vote on model replies, then compresses all those votes into <b>one single reward model</b>. That works nicely when one reply is plainly broken or unhelpful — everyone agrees on the winner.</p>",
                "<p>Real personalization begins when <b>two answers are equally smart</b> and reasonable people genuinely disagree. Do you want a blunt three-line checklist or a patient walkthrough? Skeptical caveats up front or a warm big-picture synthesis?</p>",
                "<p>Average those tastes together and you do not get a voice everyone loves — you get a polite, hedged compromise that feels slightly off to almost everyone. Pick between equally accurate replies below and watch your own taste pull away from the crowd average.</p>",
            ],
            toy=dict(
                id="pers_taste",
                kicker="Taste Studio · pick what feels right to you",
                sub="Choose between equally accurate engineering answers on three everyday prompts. Watch your inferred taste vector shift and reorder candidate models away from the population average.",
            ),
        ),
        dict(
            id="f1",
            badge="Floor 1 · Findings vs. Workflow",
            badge_cls="f1",
            title="Did it actually learn your taste — or did you get lucky?",
            prose=[
                "<p><b>Reported findings from PersonalLLM (<code>2409.20296</code>):</b> First, simply pasting a demographic persona into a prompt barely escapes the average voice. Across the 1,000-prompt test set (from 10,402 open-ended prompts), 500 distinct PersonaHub personas still collapsed onto the exact same majority winner <b>~90% of the time</b>, whereas sparse individual preference mixtures cut that collapse to <b>~50%</b>.</p>",
                "<p>Second, when steering <b>Llama-3-8B-Instruct</b> in-context with a user’s past choices, showing <b>Winning-Only examples</b> beat showing Winning + Losing pairs. Attention has no “anti-copy” switch: putting rejected answers inside the prompt still primes the model to echo the very phrasing you disliked!</p>",
                "<p><b>A proposed single-user workflow worth testing:</b> Before trusting any personalized setup, lock away a held-out split of real prompts and run a <b>blind, position-randomized A/B test</b> against your baseline. Tiny vibe checks fool everyone: preferring your tuned model on <b>13 of 20</b> blind pairs (<b>65%</b>) still has a <b>Wilson 95% lower bound of 43.3%</b> — well below a 50% coin flip.</p>",
            ],
            toy=dict(
                id="pers_coin",
                kicker="Blind A/B Wilson confidence toy",
                sub="Slide held-out sample size and observed win rate to see when the Wilson 95% lower bound actually clears 50% — and why 13/20 is still indistinguishable from luck.",
            ),
            callout=(
                "Keep taste separate from truth",
                "Always split your blind evaluation into two slices: a <b>subjective taste slice</b> (where you want the Wilson 95% lower bound cleanly above 50%) and a <b>factual guardrail slice</b> (code, math, honest pushback) so your model cannot win your vote simply by flattering you.",
            ),
        ),
        dict(
            id="f2",
            badge="Floor 2 · The Equation",
            badge_cls="f2",
            title="Decoding the personal reward vector",
            prose=[
                "<p>Training a brand-new reward network from scratch on 100 personal choices overfits immediately. <b>PersonalLLM (<code>2409.20296</code>)</b> shows a much cleaner geometric idea: express each person’s taste as a personal blend over existing open reward models.</p>",
            ],
            eq_decoder=dict(
                eq_tex=r"\begin{aligned}\htmlClass{tok-q}{R_i(x, y)} &= \sum_{b=1}^{B} \htmlClass{tok-k}{w_{b,i}} \cdot \htmlClass{tok-d}{\mathrm{RM}_b(x, y)} \\[6pt] \htmlClass{tok-s}{w_i} &\sim \htmlClass{tok-s}{\mathrm{Dirichlet}(\alpha)}\end{aligned}",
                items=[
                    (
                        "Rᵢ(x, y)",
                        "tok-q",
                        r"<b>Person \(i\)’s personal score</b> for reply \(y\) to prompt \(x\). Instead of one global judge for everyone, each user gets their own scoring rule.",
                        r"R_i(x, y)",
                    ),
                    (
                        "w_{b,i}",
                        "tok-k",
                        "<b>Your individual taste weights.</b> A short vector saying how strongly <em>you</em> value each reward axis — say, high weight on conciseness and candor, low weight on chatty warmth. Fitting 5–10 scalar weights needs orders of magnitude fewer pairs than updating millions of parameters.",
                        r"w_{b,i}",
                    ),
                    (
                        "RM_b(x, y)",
                        "tok-d",
                        "<b>Frozen open base reward models.</b> Off-the-shelf scorers that already capture useful dimensions like clarity, depth, brevity, and helpfulness.",
                        r"\mathrm{RM}_b(x, y)",
                    ),
                    (
                        "Dirichlet(α)",
                        "tok-s",
                        r"<b>Taste sharpness.</b> Small \(\alpha\) (like PersonalLLM’s \(0.05\)) concentrates each user’s weight on 1–2 distinct axes so diverse styles stay alive. Raising \(\alpha\) blurs everyone back into the same uniform average.",
                        r"\mathrm{Dirichlet}(\alpha)",
                    ),
                ],
                worked=dict(
                    label="Worked example · Same 65% win rate, n = 20 vs. n = 100 blind pairs",
                    tex=r"\mathrm{CI}_{95\%}(13/20) = [43.3\%,\ 81.9\%], \qquad \mathrm{CI}_{95\%}(65/100) = [55.3\%,\ 73.6\%]",
                    note="At \(n = 20\), the 95% Wilson floor dips below 50% (indistinguishable from a coin flip); at \(n = 100\), the exact same 65% clears 50% cleanly.",
                ),
            ),
            after_prose=[
                r"<p>What about those rejected examples you had to hide from in-context prompts? Inside <b>weight space</b>, <b>DPO (<code>2305.18290</code>)</b> flips the script: its gradient directly contrasts chosen (\(y^{+}\)) against rejected (\(y^{-}\)) completions, raising the probability of your preferred style while actively pushing rejected habits down — with no in-context copying.</p>",
            ],
        ),
        dict(
            id="f3",
            badge="Floor 3 · Practical Ladder",
            badge_cls="f3",
            title="Choosing your workflow without hype",
            prose=[
                "<p>No personalization method is free — every rung simply chooses <em>where</em> you pay: extra prompt tokens on every turn, extra draft generations, or a small one-time fine-tuning job.</p>",
            ],
            cards=[
                (
                    "1. Winning-Only ICL",
                    "<b>Start here</b> with 10–100 liked examples when you want instant edits and zero weight training. Leave rejected answers out of the prompt so attention does not copy them.<br><b>Honest trade-off:</b> skips training, yet still pays extra prompt tokens and KV-cache work on <em>every single turn</em>.",
                    "",
                ),
                (
                    "2. Personal Proxy + Best-of-N",
                    "<b>Next rung</b> once you have ~100–300 pairwise choices: fit your lightweight weights <code>wᵢ</code> over open reward models, draft <code>N</code> candidates, and pick the highest-scoring match.<br><b>Honest trade-off:</b> pays <code>N×</code> draft generation plus scorer passes per query (also great offline for curating clean pairs).",
                    "k",
                ),
                (
                    "3. Small QLoRA DPO Adapter",
                    "<b>Worth testing</b> once you have 300–1,000+ clean preference pairs and steady daily use: run a one-time <b>QLoRA + DPO</b> fine-tune into a tiny portable adapter so everyday turns run at normal prompt length.<br><b>Honest trade-off:</b> requires upfront training and tuning — always verify it on blind held-out pairs against your ICL baseline first.",
                    "v",
                ),
            ],
            callout=(
                "Need verifiable math or code reasoning instead?",
                "When answers can be checked by a compiler or proof rather than subjective taste, head over to <a href=\"../post-training-and-personal-llms/\">How Post-Training &amp; Reasoning Work →</a>.",
            ),
            workbench=dict(
                id="wb_personal",
                summary="By the Numbers: ICL prompt cost vs. Best-of-N vs. QLoRA DPO",
                kicker="By the Numbers Workbench · Illustrative Cost Crossover",
                sub="Slide monthly usage to see where recurring in-context prompt tokens cross a one-time QLoRA DPO fine-tune.",
            ),
        ),
    ],
    paper_bridge=dict(
        intro="You now know why average RLHF flattens voice, why Winning-Only ICL beat Win+Lose in-context, how personal reward vectors work, and why blind Wilson bounds keep self-tests honest. Open these four papers next.",
        papers=[
            dict(
                aid="2409.20296",
                label="PersonalLLM · Mixtures & Winning-Only ICL",
                accent="",
                start_here="Sections 3 and 4: the ~90% vs. ~50% persona-collapse result, the Dirichlet(α = 0.05) reward mixture, and the Llama-3-8B-Instruct Winning-Only ICL finding.",
                skip_first="Full per-reward-model appendix tables on your first pass.",
            ),
            dict(
                aid="2305.18290",
                label="DPO · Direct Preference Optimization",
                accent="p2",
                start_here="Section 4: how pairwise chosen-vs-rejected updates steer weights directly without running an online RL reward loop.",
                skip_first="Appendix A proofs until you want the complete Bradley-Terry derivation.",
            ),
            dict(
                aid="2305.14314",
                label="QLoRA · 4-Bit Low-Rank Adapters",
                accent="p3",
                start_here="Section 2 (4-bit NormalFloat & Double Quantization): how freezing a quantized base lets a small personal adapter train without cluster-scale memory.",
                skip_first="Early chatbot-arena hyperparameter sweeps in Section 4.",
            ),
            dict(
                aid="2404.16019",
                label="PRISM · Participatory Preference Data",
                accent="p2",
                start_here="Sections 2–4: real multi-turn preference data across 1,500 people in 75 countries showing how upfront stated preferences diverge from live choices.",
                skip_first="Survey-questionnaire appendices until you design your own evaluation rubric.",
            ),
        ],
        jargon=[
            (
                "Preference pair (x, y+, y−)",
                "One prompt x paired with two replies: y+ (the reply you preferred) and y− (the reply you passed over).",
            ),
            (
                "Dirichlet mixture",
                "A rule for drawing weights across reward axes: small α produces sharp individual tastes, while large α blurs everyone back into an average.",
            ),
            (
                "Winning-Only ICL",
                "Guiding a model with only past liked examples in the prompt — omitting disliked ones so attention does not echo rejected habits.",
            ),
            (
                "Wilson lower bound",
                "A conservative statistical floor on your true blind A/B win rate, showing whether a win streak clears a 50% coin flip or is still noise.",
            ),
        ],
    ),
    quiz=[
        (
            "In PersonalLLM (2409.20296), why did Winning-Only in-context examples beat Winning + Losing pairs on Llama-3-8B-Instruct?",
            [
                "Losing examples doubled gradient backpropagation memory",
                "Attention still copies phrasing and style habits from rejected text placed inside the prompt",
                "Llama-3-8B-Instruct ignores any prompt containing more than two examples",
            ],
            1,
            "In-context learning has no negative gradient sign flip — putting rejected replies in the context window primes attention toward the very patterns you want to avoid. Save negative contrast for weight updates like DPO.",
        ),
        (
            "When 500 PersonaHub demographic prompts rated answers across PersonalLLM’s prompts, roughly how often did they still collapse onto one single majority winner?",
            [
                "~90% of prompts (nearly double the ~50% collapse rate of sparse Dirichlet mixtures)",
                "~50% of prompts (matching sparse reward mixtures)",
                "~15% of prompts (demographic personas eliminated collapse)",
            ],
            0,
            "Demographic persona prompts barely move an RLHF model off its polite majority prior — collapsing onto one winner ~90% of the time vs. ~50% under PersonalLLM’s sparse Dirichlet(α = 0.05) mixtures.",
        ),
        (
            "You run a blind, position-randomized A/B test on 20 held-out prompts and prefer your personal adapter on 13 of 20 (65%). What does the Wilson 95% lower bound tell you?",
            [
                "Ship it — 65% is already a statistically proven improvement",
                "Inconclusive — the 95% lower bound is 43.3%, still below a 50% coin flip",
                "Your adapter is definitively worse than the base model",
            ],
            1,
            "At n = 20 and 65% wins, the Wilson 95% lower bound sits at 43.3%. Collect at least n = 50–100 blind held-out pairs (plus a factual guardrail slice) before trusting the lift.",
        ),
    ],
    sources=[
        "2106.09685",
        "2203.02155",
        "2304.11406",
        "2305.14314",
        "2305.18290",
        "2310.05344",
        "2310.11564",
        "2311.03285",
        "2402.01306",
        "2402.05070",
        "2402.08925",
        "2403.13787",
        "2404.16019",
        "2405.14734",
        "2406.08673",
        "2406.20094",
        "2408.10075",
        "2409.20296",
        "2503.09925",
        "2504.07070",
    ],
    verified_date="2026-12-23",
    check="Verified all 20 arXiv citations against papers.json. Separated reported PersonalLLM (2409.20296) findings (~90% vs. ~50% top-1 collapse on the 1,000-prompt test set of 10,402 prompts, Winning-Only ICL outperforming Win+Lose on Llama-3-8B-Instruct, Dirichlet α = 0.05 mixtures) and PRISM (2404.16019) findings (1,500 users, 75 countries) from the proposed single-user blind A/B workflow. Verified exact Wilson 95% lower bound at n = 20, 13/20 = 65% → 43.3%.",
    revisions=[
        (
            "2026-12-23",
            "Active launch edition — Floor-0 Elevator guide with KaTeX math, coin-flip simulator, and cost-crossover workbench.",
        ),
    ],
)
