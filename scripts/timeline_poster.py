"""Lay out and draw the /timeline/ poster: one wide picture, read from left to right."""

from html import escape
from math import log10, sin, tanh

from timeline_art import ART, BIG, GOLD, GREEN, INK, LANES, POSTER, RED, STATS
from timeline_data import CHAPTERS

HEIGHT = 660
ROAD_Y = 318
PRICE_Y = 648
LANE, LANE_STEP = 20, 23  # a lab's lane, and the distance to the next one out
LEAD = 16  # shortest line from the outermost lane to a label
OPENING, CHAPTER_WIDTH, ENDING = 600, 310, 540
GHOST = 375  # width of a giant year
GAP = 26  # least space between neighbours on the same side of the road
SHELF_INSET = 16  # pages and novels start just right of their event's line
STEP = 84  # least distance between consecutive events
WORDS_PER_TOKEN = 0.75
WORDS_PER_PAGE = 384  # 512 tokens, "about a page"
WORDS_PER_NOVEL = 75_000  # Anthropic's own figure for 100,000 tokens
OPEN = {"paper", "weights"}
PAPER = ("#F5F6F0", "#E9ECE2")  # the site's page and its alternate band
EVENTS = [event for chapter in CHAPTERS for event in chapter["events"]]
LAB = {name: lane for lane in LANES for name in lane[3]}


def crosses(event):
    """Whether the line from the event's lane to its label runs over the road."""
    return (LAB[event["id"]][2] == "above") != (event["access"] in OPEN)


def width(event):
    if event["id"] not in ART:
        return 190
    return 244 if event["id"] in BIG else 184


def layout():
    """Give every event and chapter an x position. Returns (x by id, chapter spans, total width)."""
    x, spans = {}, []
    edge = {True: OPENING, False: OPENING}
    last = shelf_text = shelf_end = 0
    for number, chapter in enumerate(CHAPTERS):
        start = max(edge.values()) + 40 if number else 0
        heading = start + 44 if number else OPENING
        edge = {True: heading + CHAPTER_WIDTH, False: heading + CHAPTER_WIDTH}
        for event in chapter["events"]:
            side, half = event["access"] in OPEN, width(event) / 2
            last = x[event["id"]] = max(edge[side] + GAP + half, last + STEP)
            if "context" in event:
                last = x[event["id"]] = max(last, shelf_end)
                shelf_text = last + SHELF_INSET + shelf_width(event["context"])
                shelf_end = shelf_text + 224  # room for the label
            elif crosses(event) and shelf_text - 12 < last < shelf_end:
                last = x[event["id"]] = shelf_end  # keep its line off the label
            edge[side] = last + half
        spans.append((start, heading))
    return x, spans, round(max(edge.values()) + 60 + ENDING)


def road_width(tokens):
    """Pixels, on a log scale: 20 at 512 tokens, 88 at 10 million."""
    return 20 + (log10(tokens) - log10(512)) / (7 - log10(512)) * 68


class Road:
    """The road's centre line and thickness. It widens over about 60 px at each new reading record."""

    def __init__(self, x_of, total):
        records = [(x_of[e["id"]] - 20, road_width(e["context"])) for e in EVENTS if "context" in e]
        self.samples = []
        for x in range(0, total + 13, 12):
            thick = before = 7.0
            for at, new in records:
                thick += (new - before) * (1 + tanh((x - at) / 22)) / 2
                before = new
            self.samples.append((x, ROAD_Y + 5 * sin(x / 260), thick))

    def at(self, x):
        """(centre, thickness) at x."""
        return self.samples[round(x / 12)][1:]

    def outline(self):
        upper = [f"{x} {centre - thick / 2:.1f}" for x, centre, thick in self.samples]
        lower = [f"{x} {centre + thick / 2:.1f}" for x, centre, thick in reversed(self.samples)]
        return "M" + "L".join(upper + lower) + "Z"


def reading(tokens):
    """(amount, size, pages, novels) for a context record. Pages and novels are drawn one for one."""
    words = tokens * WORDS_PER_TOKEN
    novels = round(words / WORDS_PER_NOVEL)
    pages = 0 if novels else round(words / WORDS_PER_PAGE)
    count, unit = (novels, "novel") if novels else (pages, "page")
    amount = f"{tokens // 1_000_000} million" if tokens >= 1_000_000 else f"{tokens:,}"
    return f"{amount} tokens", f"about a {unit}" if count == 1 else f"about {count} {unit}s", pages, novels


def shelf_grid(tokens):
    """(rows, items per row, pixels per item) for the pages or novels in one reading."""
    _, _, pages, novels = reading(tokens)
    rows = 2 if novels > 20 else 4 if pages > 8 else 1
    return rows, -(-(novels or pages) // rows), 11 if novels else 10


def shelf_width(tokens):
    _, per_row, pitch = shelf_grid(tokens)
    return per_row * pitch


def shelf(event, x, road):
    """The pages or novels that fit in one reading, set in the road beside their label."""
    amount, size, pages, novels = reading(event["context"])
    left = x + SHELF_INSET
    thick = road.at(left + 60)[1]
    count = novels or pages
    rows, per_row, pitch = shelf_grid(event["context"])
    if novels:
        tall = thick * (0.36 if rows == 2 else 0.62)
    else:
        tall = 10
    items = []
    for i in range(count):
        row, column = divmod(i, per_row)
        item_x = left + column * pitch
        y = road.at(item_x)[0] + (row - (rows - 1) / 2) * (tall + (6 if novels else 2.5)) - tall / 2
        color, short = "#FFFFFF", 0
        if novels:
            color = (GOLD, "#FFFFFF", RED, "#8DB6F0", GREEN)[(i * 7 + row * 2) % 5]
            short = i * 5 % 4 * 1.6
        items.append(
            f'<rect x="{item_x:.0f}" y="{y + short:.1f}" width="{pitch - 2}" height="{tall - short:.1f}" rx="1" '
            f'fill="{color}" style="--i:{column}"/>'
        )
    text_x = left + per_row * pitch + 10
    y = road.at(text_x + 70)[0]
    if thick < 40:
        label = f'<text x="{text_x:.0f}" y="{y + 4.5:.1f}" class="t">{amount}, {size}</text>'
    else:
        label = (
            f'<text x="{text_x:.0f}" y="{y - 2:.1f}" class="amount">{amount}</text>'
            f'<text x="{text_x:.0f}" y="{y + 16:.1f}" class="t">{size} in one go</text>'
        )
    return f'<g class="shelf" data-x="{left:.0f}">{"".join(items)}{label}</g>'


def prices(x_of, total):
    """The price of a million tokens, one pixel per dollar. Below $2 the true bar is thinner than the line drawn."""
    records = [event for event in EVENTS if "price" in event]
    thin = next(event["price"] for event in records if event["price"] < 1)
    out = []
    for event, after in zip(records, [*records[1:], None]):
        left = x_of[event["id"]] - width(event) / 2
        right = x_of[after["id"]] - width(after) / 2 if after else total - ENDING
        dollars = event["price"]
        tall = max(dollars, 2)
        inside = tall > 40
        label = f"${dollars:g}" if dollars >= 1 else f"{dollars * 100:g}¢"
        out.append(
            f'<rect x="{left:.0f}" y="{PRICE_Y - tall:.1f}" width="{right - left:.0f}" height="{tall:.1f}" fill="{RED}"/>'
            f'<text x="{left + 10:.0f}" y="{PRICE_Y - tall + 38 if inside else PRICE_Y - tall - 8:.0f}" class="price{" in" if inside else ""}">'
            f'{label}<tspan dx="7" class="t">to read a million tokens{", thinner than this line" if dollars == thin else ""}</tspan></text>'
        )
    return "".join(out)


def mark(event, x, lanes):
    name, line = POSTER[event["id"]]
    side, big = event["access"] in OPEN, event["id"] in BIG
    edge = lanes.edge(x, side, width(event) / 2)
    place = f"bottom:{HEIGHT - edge + LEAD + 4:.0f}px" if side else f"top:{edge + LEAD + 4:.0f}px"
    art = ""
    if event["id"] in ART:
        scale = 0.94 if big else 0.78
        art = (
            f'<svg class="art" viewBox="0 0 120 100" width="{118 * scale:.0f}" height="{98 * scale:.0f}" aria-hidden="true">'
            f'<g fill="#fff" stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">{ART[event["id"]]}</g></svg>'
        )
    stat = f'<strong>{STATS[event["id"]]}</strong>' if event["id"] in STATS else ""
    say = f'<span class="say"><small>{event["date"][:4]}</small><b>{escape(name)}</b>{stat}<span>{escape(line)}</span></span>'
    return (
        f'<a class="mark {"up" if side else "down"}{" grand" if big else ""}" href="#{event["id"]}" data-id="{event["id"]}" '
        f'style="left:{x - width(event) / 2:.0f}px;width:{width(event)}px;{place}">{say + art if side else art + say}</a>'
    )


class Lanes:
    """One strip per lab, hugging the road from the lab's first event to the end of the poster."""

    def __init__(self, x_of, road, total):
        self.x_of, self.road, self.total = x_of, road, total
        self.start = {lab: x_of[names[0]] - 46 - 8 * len(lab) for lab, _, _, names in LANES}
        self.slot = {}
        for side in ("above", "below"):
            row = [lab for lab, _, where, _ in LANES if where == side]
            assert row == sorted(row, key=self.start.get), f"lanes {side} the road must start in order"
            self.slot.update({lab: (-1 if side == "above" else 1) * (i + 1) for i, lab in enumerate(row)})
        self.pins = [(x_of[event["id"]], *sorted(self.reach(event))) for event in EVENTS]

    def y(self, lab, x):
        """The middle of a lab's lane at x."""
        centre, thick = self.road.at(x)
        slot = self.slot[lab]
        return centre + (1 if slot > 0 else -1) * (thick / 2 + 3 + LANE / 2 + (abs(slot) - 1) * LANE_STEP)

    def edge(self, x, up, half=0):
        """The outside of whatever runs past x on one side, measured over x - half to x + half."""
        ys = []
        for at in range(round(x - half), round(x + half) + 1, 12):
            at = max(0, min(self.total, at))
            centre, thick = self.road.at(at)
            ys.append(centre - thick / 2 if up else centre + thick / 2)
            ys += [
                self.y(lab, at) + (-LANE / 2 if up else LANE / 2)
                for lab, slot in self.slot.items() if (slot < 0) == up and self.start[lab] <= at
            ]
        return min(ys) if up else max(ys)

    def draw(self):
        out = []
        for lab, color, _, names in LANES:
            first, out_dir = self.start[lab], 1 if self.slot[lab] > 0 else -1
            xs = [first, *range(round(first / 12 + 2) * 12, self.total + 1, 12), self.total]
            inner = [f"{x:.0f} {self.y(lab, x) - out_dir * LANE / 2:.1f}" for x in xs]
            outer = [f"{x + (18 if x == first else 0):.0f} {self.y(lab, x) + out_dir * LANE / 2:.1f}" for x in xs]
            out.append(f'<path d="M{"L".join(inner + outer[::-1])}Z" fill="{color}"/>')
            out += [f'<text x="{x:.0f}" y="{self.y(lab, x + 40) + 5:.1f}" class="lab">{lab}</text>' for x in self.names(lab, first + 24)]
        return "".join(out)

    def names(self, lab, x):
        """Where to print a lab's name: at the start of its lane, then about once a screen, clear of every pin."""
        wide, spots = 8 * len(lab), []
        while x + wide < self.total - ENDING:
            y = self.y(lab, x + wide / 2)
            hits = [at for at, upper, lower in self.pins if x - 20 < at < x + wide + 20 and upper - 20 < y < lower + 20]
            if hits:
                x = max(hits) + 21
            else:
                spots.append(x)
                x += 760
        return spots

    def reach(self, event):
        """(y on the lane, y at the label) for an event's line."""
        x, up = self.x_of[event["id"]], event["access"] in OPEN
        return self.y(LAB[event["id"]][0], x), self.edge(x, up, width(event) / 2) + (-LEAD if up else LEAD)

    def pin(self, event):
        """The ringed marker on the lab's lane and its line out to the label."""
        x, color = self.x_of[event["id"]], LAB[event["id"]][1]
        y, end = self.reach(event)
        return (
            f'<g class="pin"><path d="M{x:.0f} {y:.1f}V{end:.1f}" stroke="#fff" stroke-width="5"/><path d="M{x:.0f} {y:.1f}V{end:.1f}" stroke="{INK}" stroke-width="2"/>'
            f'<circle cx="{x:.0f}" cy="{y:.1f}" r="13" fill="#fff"/><circle cx="{x:.0f}" cy="{y:.1f}" r="9" fill="{color}"/><circle cx="{x:.0f}" cy="{y:.1f}" r="4.5" fill="{INK}"/></g>'
        )


def ghost_years(x_of, ends):
    """The year in giant pale figures, wherever one fits inside its era without touching the last."""
    out, shown, clear = [], None, OPENING
    for chapter, end in zip(CHAPTERS, ends):
        for event in chapter["events"]:
            year, left = event["date"][:4], x_of[event["id"]] - width(event) / 2
            if year != shown and left >= clear and left + GHOST <= end:
                out.append(f'<text x="{left:.0f}" y="585" class="year">{year}</text>')
                shown, clear = year, left + GHOST + 40
    return "".join(out)


def render(opening, ending):
    """Return (poster HTML, x by id, total width). `opening` and `ending` are the first and last panels' HTML."""
    assert set(POSTER) == {event["id"] for event in EVENTS}, "every event needs a poster label"
    assert set(ART) <= set(POSTER) and BIG <= set(ART)
    assert sorted(LAB) == sorted(POSTER) == sorted(name for lane in LANES for name in lane[3]), "every event needs one lane"
    assert set(STATS) <= set(POSTER) - set(ART)
    x_of, spans, total = layout()
    road = Road(x_of, total)
    lanes = Lanes(x_of, road, total)
    ends = [start for start, _ in spans[1:]] + [total]
    eras = "".join(
        f'<rect x="{start:.0f}" width="{end - start:.0f}" height="{HEIGHT}" fill="{PAPER[number % 2]}"/>'
        for number, ((start, _), end) in enumerate(zip(spans, ends))
    )
    shelves = "".join(shelf(event, x_of[event["id"]], road) for event in EVENTS if "context" in event)
    headings = "".join(
        f'<div class="era" id="{chapter["id"]}" style="left:{heading:.0f}px"><p>{chapter["years"]}</p><h2>{chapter["title"]}</h2></div>'
        f'<p class="tale" style="left:{heading:.0f}px;top:{lanes.edge(heading + 140, False, 140) + 20:.0f}px">{chapter["intro"]}</p>'
        for chapter, (_, heading) in zip(CHAPTERS, spans)
    )
    pins = "".join(map(lanes.pin, EVENTS))
    marks = "".join(mark(event, x_of[event["id"]], lanes) for event in EVENTS)
    box = f'width="{total}" height="{HEIGHT}" viewBox="0 0 {total} {HEIGHT}" aria-hidden="true"'
    html = f'''<div class="poster" style="width:{total}px;height:{HEIGHT}px">
<svg class="ground" {box}>{eras}{ghost_years(x_of, ends)}<g class="bands">{lanes.draw()}<path d="{road.outline()}" fill="{INK}"/>{pins}{shelves}{prices(x_of, total)}</g></svg>
<div class="opening" style="width:{OPENING}px;--below:{lanes.edge(OPENING / 2, False, OPENING / 2) + 20:.0f}px">{opening}</div>{headings}
<svg class="arcs" {box}></svg>
{marks}
<div class="ending" style="width:{ENDING}px;--below:{lanes.edge(total - ENDING / 2, False, ENDING / 2) + 20:.0f}px">{ending}</div>
</div>'''
    return html, x_of, total
