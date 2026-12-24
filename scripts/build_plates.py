"""Plot the figure that opens each guide, from that guide's own equation or data.

scripts/sync.py runs this. Run it alone after changing a plot. Writes assets/plates/*.svg.
"""

import json
from collections import Counter
from html import escape
from math import cos, log10, pi, sin, sqrt
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "plates"
LINE, EMBER, TEXT = "#9FBCE4", "#F39C4B", "#B8C5D6"
W, H = 620, 600
GUIDES_H = 480  # the guides index opens with less text, so its figure is shorter
LEFT, RIGHT, TOP, BOTTOM = 52, 604, 16, 548


def path(points):
    return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in points)


def curve(points, color=LINE, width=1.0, extra=""):
    return f'<path d="{path(points)}" stroke="{color}" stroke-width="{width}"{extra}/>'


def dot(x, y, color=EMBER, r=5):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{color}" stroke="none"/>'


def text(x, y, words, anchor="start", size=15, color=TEXT, family="Manrope, system-ui, sans-serif"):
    return (
        f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-size="{size}" '
        f'fill="{color}" stroke="none" font-family="{family}">{words}</text>'
    )


def axes(x_label, y_label, x_ticks=(), y_ticks=(), bottom=BOTTOM):
    """L-shaped axes with unnumbered ticks at the given pixel positions, and a label at the far end of each."""
    ticks = [f"M{x:.1f} {bottom}v7" for x in x_ticks] + [f"M{LEFT} {y:.1f}h-7" for y in y_ticks]
    return [
        f'<path d="M{LEFT} {TOP}V{bottom}H{RIGHT}{"".join(ticks)}" stroke="{LINE}" stroke-width="1.2"/>',
        text(RIGHT, bottom + 34, x_label, anchor="end"),
        f'<g transform="translate(28 {TOP}) rotate(-90)">{text(0, 0, y_label, anchor="end")}</g>',
    ]


def pretraining():
    """Contours of the fitted Chinchilla loss (arXiv:2203.15556), same constants as guides/lab.js.

    L(N, D) = E + A / N^a + B / D^b. The ember line is the lowest loss at each fixed N * D.
    """
    E, A, a, B, b = 1.69, 406.4, 0.34, 410.7, 0.28
    n0, n1, d0, d1 = 8.0, 12.0, 9.0, 14.4  # log10 of parameters and tokens

    def x(n):
        return LEFT + (n - n0) / (n1 - n0) * (RIGHT - LEFT)

    def y(d):
        return BOTTOM - (d - d0) / (d1 - d0) * (BOTTOM - TOP)

    def best_tokens(n):
        # Lagrange condition for min L at fixed N * D: a A / N^a = b B / D^b.
        return (log10(b * B / (a * A)) + a * n) / b

    def loss(n, d):
        return E + A / 10 ** (a * n) + B / 10 ** (b * d)

    out = []
    steps = 30
    for i in range(steps):
        n = 7.7 + 4.2 * i / (steps - 1)
        level = loss(n, best_tokens(n))
        contour = []
        for j in range(401):
            m = n0 + (n1 - n0) * j / 400
            gap = level - E - A / 10 ** (a * m)
            if gap <= 0:
                continue
            d = log10(B / gap) / b
            if d0 <= d <= d1:
                contour.append((x(m), y(d)))
        if len(contour) > 1:
            major = i % 5 == 0
            out.append(
                f'<path d="{path(contour)}" stroke="{LINE}" stroke-width="{1.5 if major else 0.8}" '
                f'opacity="{0.3 + 0.55 * i / (steps - 1):.2f}"/>'
            )

    # Three fixed budgets, each touching its lowest reachable contour on the ember line.
    ridge = [(n0 + (n1 - n0) * j / 100) for j in range(101)]
    dots = []
    for n in (8.9, 9.9, 10.9):
        total = n + best_tokens(n)
        ends = [(m, total - m) for m in (n - 0.62, n + 0.62)]
        out.append(
            f'<path d="{path([(x(m), y(d)) for m, d in ends])}" stroke="#FFFFFF" '
            'stroke-width="1.2" stroke-dasharray="5 5" opacity=".75"/>'
        )
        dots.append(f'<circle cx="{x(n):.1f}" cy="{y(best_tokens(n)):.1f}" r="5" fill="{EMBER}" stroke="none"/>')
    line = [(x(n), y(best_tokens(n))) for n in ridge if d0 <= best_tokens(n) <= d1]
    out.append(f'<path d="{path(line)}" stroke="{EMBER}" stroke-width="2.6"/>')
    out += dots

    decades = [x(n) for n in range(8, 13)], [y(d) for d in range(9, 15)]
    return out + axes("Bigger model", "More text to read", *decades)


def newton_schulz(matrix):
    """Muon's five quintic rounds on a 2 x 2 matrix [a, b, c, d]. Same as newtonSchulz in guides/elevator.js."""

    def mul(p, q):
        return [p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3], p[2] * q[0] + p[3] * q[2], p[2] * q[1] + p[3] * q[3]]

    norm = sqrt(sum(v * v for v in matrix))
    x = [v / norm for v in matrix]
    for _ in range(5):
        gram = mul(x, [x[0], x[2], x[1], x[3]])
        cubed = mul(gram, x)
        fifth = mul(gram, cubed)
        x = [3.4445 * a - 4.775 * b + 2.0315 * c for a, b, c in zip(x, cubed, fifth)]
    return x


def optimizers():
    """The guide's canyon toy at 45 degrees: SGD bounces, Muon walks down the floor.

    Loss is (v^2 + 16 u^2) / 2 in the canyon's own axes. SGD steps as in opt_valley in guides/elevator.js. Muon does too,
    except that its step size shrinks to zero here; the toy keeps it fixed.
    """
    steep, cx, cy, scale = 16, 311, 300, 108
    c = cos(pi / 4)

    def place(v, u):
        return cx + scale * c * (v - u), cy - scale * c * (v + u)

    out = []
    for i in range(1, 17):
        rv = 0.24 * i
        ring = [place(rv * cos(a), rv / sqrt(steep) * sin(a)) for a in (2 * pi * j / 180 for j in range(181))]
        out.append(curve(ring, width=1.5 if i % 5 == 0 else 0.8, extra=f' opacity="{0.95 - 0.045 * i:.2f}"'))

    v, u = -2.9, 0.62
    sgd = [(v, u)]
    for _ in range(40):
        rate = 1.82 / steep
        v, u = v - rate * v, u - rate * steep * u
        sgd.append((v, u))
    # Muon on a real 2 x 2 weight matrix whose two rows walk the same canyon. We draw the first row.
    weights, momentum = [*sgd[0], 1.6, 0.55], [0.0] * 4
    muon = [sgd[0]]
    for step in range(60):
        grad = [w * (steep if i % 2 else 1) for i, w in enumerate(weights)]
        momentum = [0.55 * m + 0.45 * g for m, g in zip(momentum, grad)]
        rate = 0.14 * (1 - step / 60)
        weights = [w - rate * o for w, o in zip(weights, newton_schulz(momentum))]
        muon.append(tuple(weights[:2]))
    out.append(curve([place(*p) for p in sgd], "#FFFFFF", 1.3, ' opacity=".85"'))
    out.append(curve([place(*p) for p in muon], EMBER, 2.8))
    out += [dot(*place(*sgd[0]), color="#FFFFFF"), dot(*place(0, 0), r=6)]
    x0, y0 = place(*sgd[0])
    out += [text(x0 + 14, y0 + 22, "Start"), text(cx + 14, cy + 26, "Lowest loss")]
    return out


def tokenizers():
    """Token IDs written in binary, one per row. ID 65,536 is the first that needs a 17th bit."""
    rows, bits, first = 24, 17, 65536 - 12
    step_x, step_y, left, top = 26, 24, 158, 18
    out = []
    for r in range(rows):
        token = first + r
        y = top + r * step_y
        for k in range(bits):
            x = left + k * step_x
            place_value = bits - 1 - k
            if token >> place_value & 1:
                color = EMBER if place_value == 16 else LINE
                out.append(f'<rect x="{x}" y="{y}" width="18" height="15" rx="2" fill="{color}" stroke="none"/>')
            elif place_value < 16 or token < 65536:
                out.append(f'<path d="M{x + 5} {y + 7.5}h8" stroke="{LINE}" stroke-width="1.2" opacity=".4"/>')
        if token in (65535, 65536):
            color = EMBER if token == 65536 else "#FFFFFF"
            out.append(text(left - 18, y + 14, f"{token:,}", anchor="end", size=19, color=color))
    return out


def attention():
    """Where "it" looks in each sentence. Weights match the attn_arcs toy in guides/elevator.js."""
    words = ["The", "animal", "didn\u2019t", "cross", "the", "street", "because", "it", "was", "too"]
    source, step, top, mid = 7, 51, 34, 311
    sides = [
        (-1, "tired.", {1: 64, 10: 22, 5: 6, 3: 5, 2: 3}),
        (1, "wide.", {5: 68, 10: 20, 1: 5, 3: 4, 0: 3}),
    ]
    serif = "Georgia, serif"

    def y(i):
        return top + i * step

    out = []
    for side, last, weights in sides:
        x = mid + side * 80
        for target, share in sorted(weights.items(), key=lambda item: item[1]):
            y0, y1 = y(source) - 6, y(target) - 6
            reach = side * (44 + 0.62 * abs(y1 - y0))
            strong = share > 50
            out.append(
                f'<path d="M{x} {y0}C{x + reach:.0f} {y0} {x + reach:.0f} {y1} {x} {y1}" '
                f'stroke="{EMBER if strong else LINE}" stroke-width="{share / 9 if strong else 0.8 + share / 8:.1f}" '
                f'opacity="{1 if strong else 0.75}"/>'
            )
        out.append(text(mid + side * 9, y(10), last, "end" if side < 0 else "start", 23, "#FFFFFF", serif))
    for i, word in enumerate(words):
        out.append(text(mid, y(i), word, "middle", 23, EMBER if i == source else "#FFFFFF", serif))
    return out


def post_training():
    """pass@k = 1 - (1 - p)^k. The ember curve is the guide's worked example: 25% alone, 90% in 8 tries."""
    tries = 16

    def x(k):
        return LEFT + (k - 1) / (tries - 1) * (RIGHT - LEFT)

    def y(p):
        return BOTTOM - p * (BOTTOM - TOP)

    def odds(p, k):
        return 1 - (1 - p) ** k

    ks = [1 + (tries - 1) * j / 150 for j in range(151)]
    singles = [0.01, 0.02, 0.03, 0.045, 0.06, 0.08, 0.1, 0.13, 0.16, 0.2, 0.3, 0.36, 0.43, 0.51, 0.6, 0.7, 0.81]
    out = [curve([(x(k), y(odds(p, k))) for k in ks], width=0.9, extra=' opacity=".7"') for p in singles]
    out.append(f'<path d="M{x(8):.1f} {BOTTOM}V{y(odds(0.25, 8)):.1f}" stroke="#FFFFFF" stroke-dasharray="5 5"/>')
    out.append(curve([(x(k), y(odds(0.25, k))) for k in ks], EMBER, 2.8))
    out += [dot(x(k), y(odds(0.25, k))) for k in (1, 8)]
    out.append(text(x(8) + 12, BOTTOM - 16, "8 tries: 90%", color="#FFFFFF"))
    return out + axes("More tries", "Chance one is right", [x(k) for k in range(1, 17)], [y(p / 4) for p in range(5)])


def personalization():
    """Wilson intervals around a 65% win rate as blind pairs add up. Ember is the 95% lower bound."""
    n0, n1, p0, p1 = 6, 160, 0.25, 0.95

    def x(n):
        return LEFT + (n - n0) / (n1 - n0) * (RIGHT - LEFT)

    def y(p):
        return BOTTOM - (p - p0) / (p1 - p0) * (BOTTOM - TOP)

    def bound(n, z, side, rate=0.65):
        center = rate + z * z / (2 * n)
        spread = z * sqrt(rate * (1 - rate) / n + z * z / (4 * n * n))
        return (center + side * spread) / (1 + z * z / n)

    ns = [n0 + (n1 - n0) * j / 200 for j in range(201)]
    out = []
    for i in range(1, 13):
        z = 0.245 * i  # The eighth line is z = 1.96, the 95% interval.
        for side in (-1, 1):
            if i == 8 and side < 0:
                continue
            line = [(x(n), y(bound(n, z, side))) for n in ns if p0 <= bound(n, z, side) <= p1]
            out.append(curve(line, width=1.6 if i == 8 else 0.9, extra=f' opacity="{1 if i == 8 else 0.6}"'))
    out.append(f'<path d="M{LEFT} {y(0.5):.1f}H{RIGHT}" stroke="#FFFFFF" stroke-width="1.2" stroke-dasharray="5 5"/>')
    out.append(curve([(x(n), y(bound(n, 1.96, -1))) for n in ns if bound(n, 1.96, -1) >= p0], EMBER, 2.8))
    out += [dot(x(n), y(bound(n, 1.96, -1))) for n in (20, 100)]
    out.append(text(RIGHT, y(0.5) + 24, "Coin flip", anchor="end", color="#FFFFFF"))
    ticks = [x(n) for n in range(20, 161, 20)], [y(p / 10) for p in range(3, 10)]
    return out + axes("More blind pairs", "Win rate", *ticks)


def chinchilla():
    """Fixed-compute valleys from the paper's fitted loss, with D = C / 6N. Ember joins the valley floors."""
    E, A, a, B, b = 1.69, 406.4, 0.34, 410.7, 0.28
    n0, n1, l0, l1 = 8.0, 12.2, 1.78, 3.28

    def x(n):
        return LEFT + (n - n0) / (n1 - n0) * (RIGHT - LEFT)

    def y(value):
        return BOTTOM - (value - l0) / (l1 - l0) * (BOTTOM - TOP)

    def loss(n, budget):
        return E + A / 10 ** (a * n) + B / 10 ** (b * (budget - log10(6) - n))

    out, floors = [], []
    for i in range(19):
        budget = 19.6 + 0.3 * i
        valley = [(n0 + (n1 - n0) * j / 400) for j in range(401)]
        line = [(x(n), y(loss(n, budget))) for n in valley if loss(n, budget) <= l1]
        out.append(curve(line, width=1.6 if i % 4 == 0 else 0.8, extra=f' opacity="{0.45 + 0.025 * i:.2f}"'))
        low = min(valley, key=lambda n: loss(n, budget))
        if n0 < low < n1:
            floors.append((x(low), y(loss(low, budget))))
    out.append(curve(floors, EMBER, 2.8))
    out += [dot(*floor) for floor in floors[::4]]
    return out + axes("Bigger model", "Higher loss", [x(n) for n in range(8, 13)], [y(2 + i / 4) for i in range(6)])


def about():
    """Every paper in the catalog, stacked by the quarter it was published."""
    papers = json.loads((ROOT / "papers.json").read_text(encoding="utf-8"))
    published = Counter((int(p["published"][:4]), (int(p["published"][5:7]) - 1) // 3) for p in papers)
    first, last = min(published)[0], max(published)[0]
    step = (RIGHT - LEFT) / (4 * (last - first + 1))
    tall = max(published.values())
    rise = min((BOTTOM - 40) / tall, step * 1.5)
    r = min(step, rise) * 0.4
    out = []
    for (year, quarter), count in sorted(published.items()):
        x = LEFT + (4 * (year - first) + quarter + 0.5) * step
        color = EMBER if (year, quarter) == max(published) else LINE
        out += [dot(x, BOTTOM - 10 - rise * (i + 0.5), color, round(r, 1)) for i in range(count)]
    out.append(f'<path d="M{LEFT} {BOTTOM}H{RIGHT}" stroke="{LINE}" stroke-width="1.2"/>')
    out.append(text(LEFT, H - 26, first))
    out.append(text(RIGHT, H - 26, last, anchor="end"))
    return out


def guides():
    """The site's own 500-step Hatchling run: training loss, and what the model wrote along the way."""
    run = json.loads((ROOT / "data" / "dragon" / "hatchling_timemachine.json").read_text(encoding="utf-8"))
    losses = {h["step"]: h["train_loss"] for h in run["history"] if h["train_loss"] is not None}
    first, last = min(losses), max(losses)
    max_loss, bottom = 8.6, GUIDES_H - 52

    def x(step):
        return LEFT + (step - first) / (last - first) * (RIGHT - LEFT)

    def y(loss):
        return bottom - loss / max_loss * (bottom - TOP)

    def wrote(step, limit):
        """The prompt, dimmed, then the first whole words of the sample that fit in `limit` characters."""
        sample = next(s for s in run["samples"] if s["step"] == step)
        words, line = sample["text"].removeprefix(sample["prompt"]).split("\n")[0].split(), ""
        while words and len(line) + len(words[0]) < limit:
            line += " " + words.pop(0)
        return f'<tspan fill="{TEXT}">{escape(sample["prompt"].strip())}</tspan>{escape(line)}'

    out = [curve([(x(s), y(v)) for s, v in sorted(losses.items())], EMBER, 2.8)]
    mono = "JetBrains Mono, ui-monospace, Menlo, monospace"
    # The run logs no training loss at step 0, so that sample sits on the step 1 point.
    # The curve only falls, so the space above and right of each point is free; the last point has it below.
    for sampled, plotted, limit in ((0, first, 24), (50, 50, 28), (150, 150, 20), (last, last, 26)):
        px, py = x(plotted), y(losses[plotted])
        tx, ty, anchor = (px, py + 29, "end") if plotted == last else (px + 18, py - 28, "start")
        out += [
            dot(px, py),
            text(tx, ty, f"Step {sampled}", anchor),
            text(tx, ty + 22, wrote(sampled, limit), anchor, 16, "#FFFFFF", mono),
        ]
    ticks = [x(s) for s in range(100, last + 1, 100)], [y(n) for n in range(2, 9, 2)]
    return out + axes("More training", "Higher loss", *ticks, bottom=bottom)


PLATES = {
    "guides": guides,
    "pretraining": pretraining,
    "optimizers": optimizers,
    "tokenizers": tokenizers,
    "attention-and-kernels": attention,
    "post-training-and-personal-llms": post_training,
    "personalization": personalization,
    "read-chinchilla": chinchilla,
    "about": about,
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, plot in PLATES.items():
        body = "\n".join(plot())
        height = GUIDES_H if plot is guides else H
        (OUT / f"{name}.svg").write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {height}" fill="none" '
            f'stroke-linecap="round" stroke-linejoin="round">\n{body}\n</svg>\n',
            encoding="utf-8",
        )


if __name__ == "__main__":
    main()
