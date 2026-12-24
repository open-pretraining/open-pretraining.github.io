"""Short labels and drawings for the /timeline/ poster.

LANES gives each lab a colour and its events. POSTER maps an event id to (name, one line). The line must say no more than the event's sourced body in
timeline_data.py. ART holds the inside of a 120 x 100 SVG. Open work stands on the road, so its picture rests
on y=100. Closed work hangs below the road, so its picture starts at y=0. STATS puts one
number from the body where a picture would go. An event with neither shows only its label.
"""

# (lab, colour, side of the road, event ids). On each side the lab that starts first runs closest to the road.
LANES = [
    ("Everyone else", "#C5CCC0", "above", ["shannon", "bengio", "alexnet", "attention", "adam", "bpe", "pile", "rope", "lora", "flash", "muon", "olmo3", "k3"]),
    ("Google", "#9FBCE4", "above", ["transformer", "bert", "chinchilla", "gemini15", "flash8b"]),
    ("Meta", "#B695F8", "above", ["llama", "llama2", "llama31", "llama4"]),
    ("OpenAI", "#F39C4B", "below", ["openai", "ppo", "gpt1", "gpt2", "kaplan", "gpt3", "api", "instructgpt", "chatgpt", "turbo", "gpt4", "mini", "o1", "gptoss", "gpt5", "gpt63"]),
    ("Anthropic", "#F2C75C", "below", ["claude100k", "blocks"]),
    ("DeepSeek", "#53C99B", "below", ["grpo", "dsv2", "dsv3", "r1", "dsv4"]),
]

POSTER = {
    "shannon": ("A guessing game", "Claude Shannon has people guess the next letter"),
    "bengio": ("Words as numbers", "A network learns to guess the next word"),
    "alexnet": ("AlexNet", "Neural networks get good at photos"),
    "attention": ("Attention", "A model can look back at the words it needs"),
    "adam": ("Adam", "A training rule that mostly just works"),
    "bpe": ("Word pieces", "Rare words, cut into chunks"),
    "openai": ("OpenAI founded", "Staff “strongly encouraged to publish”"),
    "transformer": ("The Transformer", "Google builds a model from attention alone"),
    "ppo": ("PPO", "OpenAI shares a way to learn by reward"),
    "gpt1": ("GPT", "OpenAI takes Google’s design and feeds it books"),
    "bert": ("BERT", "Google gives its model away"),
    "gpt2": ("GPT-2", "OpenAI holds the full model back until November"),
    "kaplan": ("Scaling curves", "Bigger gets better, predictably"),
    "gpt3": ("GPT-3", "Same design, over 100 times the size"),
    "pile": ("The Pile", "800 GB of training text, open to all"),
    "rope": ("RoPE", "A Shenzhen company solves word order"),
    "lora": ("LoRA", "Fewer numbers to train when tuning GPT-3"),
    "api": ("GPT-3 for rent", "Anyone can use it, for a price"),
    "instructgpt": ("InstructGPT", "People rank the answers and the model learns"),
    "chinchilla": ("Chinchilla", "A smaller model that read more wins"),
    "flash": ("FlashAttention", "Stanford makes attention faster, for free"),
    "chatgpt": ("ChatGPT", "OpenAI puts a chat window on its model"),
    "llama": ("LLaMA", "Meta builds with public data and public parts"),
    "turbo": ("90% off", "ChatGPT’s model, per million tokens"),
    "gpt4": ("GPT-4", "Raises the bar and stops explaining"),
    "claude100k": ("Claude", "Reads a whole novel in one go"),
    "llama2": ("Llama 2", "Free for business too"),
    "grpo": ("GRPO", "DeepSeek trims OpenAI’s PPO"),
    "gemini15": ("Gemini 1.5", "Takes in an hour of video"),
    "dsv2": ("DeepSeek-V2", "Squeezes the notes a model keeps"),
    "mini": ("GPT-4o mini", "Fifteen cents"),
    "llama31": ("Llama 3.1", "An open model draws level with GPT-4"),
    "o1": ("o1", "Thinks first, in private"),
    "flash8b": ("Smallest Gemini", "Per million tokens"),
    "muon": ("Muon", "A blog post challenges Adam"),
    "dsv3": ("DeepSeek-V3", "GPT-4’s score for 1% of the price"),
    "r1": ("DeepSeek-R1", "Thinks first, and shows its reasoning"),
    "llama4": ("Llama 4 Scout", "Tokens at once, on paper"),
    "gptoss": ("gpt-oss", "OpenAI opens a model again"),
    "gpt5": ("GPT-5", "Per million tokens. The flagship stays closed"),
    "olmo3": ("Olmo 3", "Shares every stage: data, checkpoints, code"),
    "dsv4": ("DeepSeek-V4", "Parameters, trained with Muon"),
    "k3": ("Kimi K3", "Picks up DeepSeek’s memory trick"),
    "gpt63": ("GPT-6.3 Astra", "Over six times GPT-5’s price"),
    "blocks": ("Anthropic’s limits", "Its next Opus will block work on pretraining"),
}

STATS = {
    "lora": "10,000×",
    "turbo": "$2",
    "flash8b": "3.75¢",
    "llama4": "10 million",
    "gpt5": "$1.25",
    "dsv4": "1.6 trillion",
}

BIG = {"transformer", "gpt3", "chatgpt", "dsv3"}

INK, RED, GREEN, BLUE, GOLD = "#0F1C2D", "#D9531E", "#1F9D6F", "#3B7BD0", "#FFCF5C"


def lines(x, y, widths, gap=9, color=INK, weight=3):
    d = "".join(f"M{x} {y + i * gap}h{w}" for i, w in enumerate(widths))
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{weight}"/>'


def rect(x, y, w, h, fill="#fff", r=2):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"/>'


def circle(x, y, r, fill="#fff"):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"/>'


def path(d, fill="none", stroke=INK, weight=3):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{weight}"/>'


def words(x, y, text, size="", color=INK):
    """size: "" (22px), "n" (26px), "m" (14px)."""
    return f'<text x="{x}" y="{y}" text-anchor="middle" class="{size}" fill="{color}">{text}</text>'


def tile(x, y, letter, fill="#fff"):
    return rect(x, y, 27, 34, fill, 3) + words(x + 13.5, y + 25, letter)


def lock(x, y, scale=1.0, unlocked=False, fill=GOLD):
    shackle = "M8 20V11a10 10 0 0 1 20 0" + ("" if unlocked else "V20")
    return (
        f'<g transform="translate({x} {y}) scale({scale})">{path(shackle, weight=5)}{rect(1, 20, 34, 27, fill, 4)}'
        f'{path("M18 30v7", weight=5)}</g>'
    )


ART = {
    "shannon": tile(2, 60, "T") + tile(32, 60, "H") + tile(62, 60, "E") + tile(92, 60, "?", GOLD)
    + path("M105 50q-2-26-28-26M84 16l-9 8 9 8"),
    "bengio": rect(10, 56, 38, 30, GOLD, 4) + words(29, 76, "cat", "m")
    + path("M52 71h12M59 65l6 6-6 6")
    + rect(70, 26, 40, 72, "#fff", 4) + rect(78, 36, 24, 10, BLUE, 2) + rect(78, 52, 16, 10, RED, 2)
    + rect(78, 68, 26, 10, GREEN, 2) + rect(78, 84, 12, 8, GOLD, 2),
    "alexnet": rect(14, 22, 92, 76, r=3) + rect(23, 31, 74, 50, "#BFD8F5") + circle(80, 44, 7, GOLD)
    + path("M23 81l22-29 16 19 10-10 26 20z", GREEN) + lines(38, 90, [44]),
    "attention": "".join(rect(4 + i * 29, 78, 23, 20, GOLD if i == 3 else "#fff") for i in range(4))
    + path("M102 74Q58-6 15 72", stroke=RED, weight=6) + path("M102 74Q74 24 44 72M102 74Q90 54 73 72", weight=2.5),
    "adam": path("M10 20q18 76 50 76t50-76", "none", INK, 3.5)
    + path("M20 40L36 67L48 84L60 93", "none", RED, 3.5)
    + circle(20, 40, 5.5, GOLD) + circle(36, 67, 5.5, GOLD) + circle(48, 84, 5.5, GOLD) + circle(60, 93, 6.5, GREEN),
    "bpe": rect(6, 54, 30, 42, BLUE, 4) + words(21, 80, "un", "m", "#fff")
    + rect(42, 54, 36, 42, GOLD, 4) + words(60, 80, "seen", "m")
    + rect(84, 54, 30, 42, GREEN, 4) + words(99, 80, "ing", "m", "#fff")
    + path("M39 24v74M81 24v74", stroke=RED, weight=2.5) + circle(39, 18, 5, "#fff") + circle(81, 18, 5, "#fff"),
    "openai": path("M22 98V20h54v78", "#fff") + path("M30 98V28h38v70z", GOLD) + path("M76 20l28 13v65H76z", GREEN)
    + circle(85, 62, 2.5) + path("M8 98h104"),
    "transformer": rect(8, 70, 46, 28, BLUE, 3) + rect(66, 70, 46, 28, BLUE, 3) + rect(8, 38, 46, 26, GOLD, 3)
    + rect(66, 38, 46, 26, GOLD, 3) + rect(66, 8, 46, 24, RED, 3)
    + path("M31 38V20h29v31h6M61 46l6 5-6 5M89 8V2M31 70v-6M89 70v-6M89 38v-6"),
    "ppo": path("M14 96a46 46 0 0 1 92 0z", "#fff")
    + path("M35 58a46 46 0 0 1 50 0L60 96z", GREEN)
    + path("M35 44v20M85 44v20", stroke=RED, weight=4)
    + path("M60 96L77 57", stroke=INK, weight=4.5) + circle(60, 96, 6, GOLD),
    "gpt1": path("M30 14h42l18 18v66H30z", "#fff") + path("M72 14v18h18") + lines(40, 44, [40, 40, 34, 40, 22], 10),
    "bert": rect(20, 52, 80, 46, BLUE) + rect(14, 36, 92, 18, BLUE) + rect(52, 36, 16, 62, GOLD, 0)
    + path("M60 36q-34-4-28-20 10-12 28 20 18-32 28-20 6 16-28 20z", GOLD),
    "gpt2": path("M34 2h40l16 16v66H34z", "#fff") + lines(44, 28, [34, 34, 20], 10) + lock(56, 44, 1.15),
    "kaplan": path("M16 14v82h92", "none", INK, 3.5)
    + path("M26 24L98 84", "none", RED, 4)
    + circle(26, 24, 5, GOLD) + circle(50, 44, 5, GOLD) + circle(74, 64, 5, GOLD) + circle(98, 84, 5, GOLD),
    "gpt3": circle(68, 50, 47, RED) + circle(10, 92, 4.4, RED) + words(68, 50, "175", "n", "#fff") + words(68, 69, "billion", "m", "#fff"),
    "pile": rect(16, 80, 88, 18, BLUE) + rect(26, 62, 72, 18) + rect(14, 44, 78, 18, GOLD) + rect(30, 28, 66, 16, GREEN)
    + rect(22, 12, 60, 16, RED) + lines(34, 71, [40]) + lines(24, 53, [30]),
    "rope": circle(60, 56, 42) + path("M60 56V22", weight=5) + path("M60 56L89 39", stroke=RED, weight=5)
    + path("M60 56L94 72", stroke=BLUE, weight=5) + circle(60, 56, 5, INK) + path("M70 6q28 4 40 28M112 21l-2 13-12-4"),
    "api": path("M60 0v14") + path("M26 34L60 12l34 22v58H26z", GOLD) + circle(60, 32, 5) + words(60, 74, "$60", "n"),
    "instructgpt": rect(10, 62, 32, 36) + rect(44, 38, 34, 60, GOLD) + rect(80, 74, 32, 24) + words(26, 88, "2") + words(61, 76, "1", "n")
    + words(96, 93, "3", "m") + path("M61 6l5 9 10 1-7 7 2 10-10-5-10 5 2-10-7-7 10-1z", RED),
    "chinchilla": path("M88 90q28-6 24-34-14 0-24 18", "#8C97A8") + circle(36, 24, 16, "#C4CCD8") + circle(72, 24, 16, "#C4CCD8")
    + path("M28 25a8 8 0 0 1 16 0M64 25a8 8 0 0 1 16 0", "#F2B5A7", "none") + path("M12 98q-4-34 12-48 30-24 60 0 18 16 12 48z", "#C4CCD8")
    + circle(40, 57, 3, INK) + circle(68, 57, 3, INK) + path("M50 66h8l-4 5z", INK) + path("M30 68l-22-3M30 73l-21 5M78 68l22-3M78 73l21 5", weight=2)
    + path("M32 98V80l22 5 22-5v18z", RED) + path("M54 85v13"),
    "flash": path("M68 4L24 58h28l-10 40 50-58H62z", GOLD),
    "chatgpt": path("M12 4h96q8 0 8 8v50q0 8-8 8H58L34 94V70H12q-8 0-8-8V12q0-8 8-8z", "#fff") + circle(36, 38, 7, RED)
    + circle(60, 38, 7, GOLD) + circle(84, 38, 7, GREEN),
    "llama": path("M34 99V74M46 99V76M70 99V76M82 99V74", weight=7)
    + path("M26 60q0-10 12-10h26V22q0-10 9-12l1-9 6 8 6-6 1 10q14 3 14 11 0 7-10 7h-3v34q0 17-18 17H42q-16 0-16-22z", "#fff")
    + circle(84, 21, 1.5, INK) + path("M65 44h22", stroke=RED, weight=6),
    "gpt4": rect(28, 2, 64, 88) + lines(38, 16, [44, 30], 11, weight=7) + lines(38, 40, [20]) + path("M64 40h18", stroke=RED, weight=7)
    + lines(38, 54, [44, 44, 24], 12, weight=7),
    "claude100k": path("M60 20Q36 4 8 12v66q28-8 52 8 24-16 52-8V12Q84 4 60 20z", "#fff") + path("M60 20v66")
    + lines(20, 30, [28, 28, 28, 18], 11) + lines(72, 34, [14, 28, 28, 18], 11) + path("M92 9v34l7-7 7 7V11", RED),
    "llama2": rect(14, 42, 92, 56, GREEN, 5) + path("M42 42V28q0-8 8-8h20q8 0 8 8v14")
    + path("M14 66h92") + rect(50, 58, 20, 16, GOLD, 2),
    "grpo": rect(14, 62, 18, 36, "#C5CCC0", 2) + rect(40, 22, 18, 76, GREEN, 2)
    + rect(66, 70, 18, 28, "#C5CCC0", 2) + rect(92, 34, 18, 64, GOLD, 2)
    + path("M6 52h108", stroke=RED, weight=3.5),
    "gemini15": rect(8, 14, 104, 62, INK, 4) + rect(28, 24, 64, 42, BLUE) + path("M52 34v22l20-11z", "#fff")
    + "".join(rect(x, y, 6, 6, r=1) for x in (15, 99) for y in (22, 42, 62)),
    "dsv2": rect(46, 22, 28, 76, GOLD) + lines(53, 36, [14, 14, 14, 14, 8], 11, weight=2.5)
    + path("M4 60h30M24 49l11 11-11 11M116 60H86M96 49L85 60l11 11", weight=5),
    "mini": circle(60, 44, 40, GOLD) + circle(60, 44, 31, "none") + words(60, 53, "15¢", "n"),
    "llama31": path("M60 98V16M38 98h44M12 30h96", weight=5) + circle(60, 16, 6, GOLD) + path("M22 30L8 64h28zM98 30L84 64h28z", weight=2.5)
    + path("M4 64h36q-4 14-18 14T4 64z", GREEN) + path("M80 64h36q-4 14-18 14T80 64z", RED),
    "o1": path("M30 60q-22 0-22-18t20-19Q34 2 58 4q20-4 30 14 24 0 24 22T88 60z", "#fff") + circle(34, 73, 7) + circle(22, 89, 4.5) + lock(43, 13, 0.92),
    "muon": circle(60, 58, 39) + path("M52 6h16M60 6v13M92 24l7-7", weight=6) + path("M60 58L82 36", stroke=RED, weight=6) + circle(60, 58, 5, INK)
    + path("M60 27v6M60 83v6M29 58h6M85 58h6"),
    "dsv3": circle(46, 52, 46, GOLD) + words(46, 61, "$30", "n") + circle(107, 93, 4.4, GREEN) + path("M107 82V68") + words(106, 60, "27¢", "m"),
    "r1": path("M30 72q-22 0-22-20t20-21Q34 8 58 10q20-4 30 14 24 0 24 24T88 72z", "#fff") + circle(34, 83, 6) + circle(22, 95, 3.5)
    + lines(34, 34, [46, 52, 32], 12, GREEN, 5),
    "gptoss": lock(24, 1, 2.05, unlocked=True, fill=GREEN),
    "olmo3": rect(26, 18, 18, 40, BLUE) + rect(50, 8, 18, 50) + rect(74, 24, 20, 34, RED) + path("M4 98V56h112v42z", GREEN)
    + words(60, 82, "everything", "m", "#fff"),
    "k3": path("M6 40h16q-6-16 8-16t8 16h20v18q16-6 16 9t-16 9v22H6z", BLUE) + path("M62 40h50v58H62V80q16 4 16-13t-16-13z", "#fff"),
    "gpt63": path("M60 2l14 30 33 4-24 23 6 33-29-16-29 16 6-33L13 36l33-4z", "#fff") + words(60, 60, "$8"),
    "blocks": path("M24 38v52M96 38v52M12 90h24M84 90h24", weight=5) + rect(6, 14, 108, 24, r=3)
    + path("M22 15h16L24 37H8zM56 15h16L58 37H42zM90 15h16L92 37H76z", RED, "none") + rect(6, 14, 108, 24, "none", 3),
}
