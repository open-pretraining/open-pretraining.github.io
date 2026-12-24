# Website changelog

[Public revisions](https://openpretrain.ai/guides/#corrections) · [Site map](https://openpretrain.ai/sitemap/) · [Research changelog](https://github.com/open-pretraining/open-pretrain/blob/main/CHANGELOG.md) · [Commit history](https://github.com/open-pretraining/open-pretraining.github.io/commits/main/)

## December 2026 — Active launch edition

We are currently finalizing the initial public release of **openpretrain.ai**:

- **240 metadata-checked papers** with search, topic filters, CC0 abstract exports, and standalone calculators.
- **6 Floor-0 Elevator Guides** (*Pretraining*, *Optimizers*, *Tokenizers*, *Attention & Kernels*, *Post-Training & Reasoning*, and *Personalization*) with human-scale physical anchors, 12 interactive toys, build-time KaTeX LaTeX equation decoders, Floor 3 *Meet-the-Models* By-the-Numbers workbenches, and guided bridges into the primary arXiv papers.
- **Hands-on 8 GB Capstone** ([*How to Pretrain Your Dragon (an LLM)*](https://openpretrain.ai/guides/how-to-pretrain-your-dragon/)) unified around `scripts/dragon_train.py`, with 5 interactive SVG labs, KaTeX equations, committed Hatchling diagnostic manifests, and Ollama/OpenCode export steps.
- **Manifesto, site map, and verification disclosures**, with substantive post-launch corrections to be logged below as they occur.

### 2026-12-23 — Site-wide restyle

- New look on every page: Besley headings, navy openings, ruled lists in place of most cards. Guide text, equations and numbers are unchanged.
- Each short guide, the Chinchilla companion, the guides index and About open with a figure plotted by `scripts/build_plates.py` from the guide's own equation or the site's own data.
- Fixed: colliding labels in the Dragon chart on phones, the homepage family tree swapping its explanation under a still mouse, and wide equations that could not be scrolled by keyboard.

### 2026-12-24 — Timeline

- New page, [How language models got here](https://openpretrain.ai/timeline/): an illustrated poster that plays from left to right. 45 moments from 1951 to today sit on colored lanes, one per lab. Open work points up and closed work points down. The dark road between them widens as models read more, and a red bar shows the price. Click a moment to line up everything it was built on, or take the open work away.
- Entries live in `scripts/timeline_data.py`, labels and drawings in `scripts/timeline_art.py`, layout in `scripts/timeline_poster.py`. `scripts/check_timeline.py --sources` finds each cited quote on its live page.
- "Timeline" added to the menu and footer of the guides, home, About, Playground and site map.
- Optimizers guide: published three new demos, then restored the December 23 version the same day because it read better.

### 2026-12-24 — Accuracy and legibility pass

- Checked every guide, demo, calculator and paper note against its sources. Each guide lists its own corrections at the foot; the notes on 41 papers were corrected in the research repository.
- Canyon race: Muon now runs real Newton-Schulz on a 2 × 2 weight matrix instead of being given the canyon's angle. The race still finishes in 14 (SGD), 13 (AdamW) and 10 (Muon) steps at 45°.
- Attention demo: the causal mask now gives both "it" sentences the same weights, because the words before the mask are the same.
- Chinchilla companion: corrected the Epoch AI summary, Kaplan's causes, the appendix guide and several figures.
- Dragon guide: 2.09 GB is now marked as modeled, since no 85.7M training run has been done. The rerun steps now restore the 214-paper corpus the committed runs used. Corrected claims about Muon's token savings, vocabulary size, checkpointing and Ollama export.
- Phones: chart labels are larger and shorter. Desktop charts are unchanged.
- `scripts/sync.py` now rebuilds the Chinchilla companion too. `scripts/check_series.py` checks the canyon race, the attention mask and the Muon memory figures.
