# Website changelog

[Public revisions](https://openpretrain.ai/guides/#corrections) · [Site map](https://openpretrain.ai/sitemap/) · [Research changelog](https://github.com/open-pretraining/open-pretrain/blob/main/CHANGELOG.md) · [Commit history](https://github.com/open-pretraining/open-pretraining.github.io/commits/main/)

## December 2026 — Active launch edition

We are currently finalizing the initial public release of **openpretrain.ai**:

- **214 metadata-checked papers** with search, topic filters, CC0 abstract exports, and standalone calculators.
- **6 Floor-0 Elevator Guides** (*Pretraining*, *Optimizers*, *Tokenizers*, *Attention & Kernels*, *Post-Training & Reasoning*, and *Personalization*) with human-scale physical anchors, 12 interactive toys, build-time KaTeX LaTeX equation decoders, Floor 3 *Meet-the-Models* By-the-Numbers workbenches, and guided bridges into the primary arXiv papers.
- **Hands-on 8 GB Capstone** ([*How to Pretrain Your Dragon (an LLM)*](https://openpretrain.ai/guides/how-to-pretrain-your-dragon/)) unified around `scripts/dragon_train.py`, with 5 interactive SVG labs, KaTeX equations, committed Hatchling diagnostic manifests, and Ollama/OpenCode export steps.
- **Manifesto, site map, and verification disclosures**, with substantive post-launch corrections to be logged below as they occur.

### 2026-12-23 — Site-wide restyle

- New look on every page: Besley headings, navy openings, ruled lists in place of most cards. Guide text, equations and numbers are unchanged.
- Each short guide, the Chinchilla companion, the guides index and About open with a figure plotted by `scripts/build_plates.py` from the guide's own equation or the site's own data.
- Fixed: colliding labels in the Dragon chart on phones, the homepage family tree swapping its explanation under a still mouse, and wide equations that could not be scrolled by keyboard.

### 2026-12-24 — Timeline and the optimizers guide

- New page, [How language models got here](https://openpretrain.ai/timeline/): an illustrated poster that plays from left to right. 45 moments from 1951 to today sit on colored lanes, one per lab. Open work points up and closed work points down. The dark road between them widens as models read more, and a red bar shows the price. Click a moment to line up everything it was built on, or take the open work away.
- Entries live in `scripts/timeline_data.py`, labels and drawings in `scripts/timeline_art.py`, layout in `scripts/timeline_poster.py`. `scripts/check_timeline.py --sources` finds each cited quote on its live page.
- "Timeline" added to the menu and footer of the guides, home, About, Playground and site map.
- Optimizers guide: turn the canyon to any angle and plot who slows down, round a lopsided update into a near-circle, and add 0.003 to 1 in BF16.
- Corrected the canyon toy and the guide's opening picture. Muon's path used to be computed with the canyon's angle given to it. Both now run Muon's Newton-Schulz rounds on a real 2 × 2 weight matrix.
