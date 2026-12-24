// Drives the /timeline/ poster: play, drag, step, trace a moment back or forward, take the open work away.
// Without this script the poster still scrolls and every entry is listed under it.
(() => {
  const stage = document.getElementById("tl-stage");
  const bar = document.getElementById("tl-bar");
  const cards = document.getElementById("tl-cards");
  const dots = bar.querySelector(".tl-dots");
  const slider = bar.querySelector("input");
  const tip = bar.querySelector(".tl-tip");
  const speedBtn = bar.querySelector("[data-speed]");
  const eraBtns = [...bar.querySelectorAll("[data-era]")];
  const arcs = stage.querySelector(".arcs");
  const tree = document.querySelector(".tl-tree");
  const flipBtn = tree.querySelector("[data-flip]");
  const status = bar.querySelector(".tl-status");
  const now = Object.fromEntries([...bar.querySelectorAll("[data-now]")].map((el) => [el.dataset.now, el]));
  const { total, road: ROAD_Y, events, chapters = [] } = JSON.parse(document.getElementById("tl-data").textContent);
  const ids = Object.keys(events);
  const chapterById = Object.fromEntries(chapters.map((c) => [c.id, c]));
  const marks = new Map([...stage.querySelectorAll(".mark")].map((el) => [el.dataset.id, el]));
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const BASE_SPEED = 130;
  const WORDS_PER_TOKEN = 0.75;

  const children = Object.fromEntries(ids.map((id) => [id, []]));
  for (const id of ids) {
    for (const parent of events[id].from) children[parent].push(id);
  }

  let current = null;
  let traced = null;
  let tracedDir = null;
  let frame = 0; // the running camera move, if any
  let playing = false;
  let rewinding = false;
  let speedMult = 1;

  const reach = () => Math.max(1, stage.scrollWidth - stage.clientWidth);
  // The playhead slides from the left edge to the right one as the poster scrolls, so it can reach both ends.
  const playhead = () => (stage.scrollLeft / reach()) * total;
  const scrollFor = (x) => (x / total) * reach();

  /* Numbers in the bar */

  function sayWords(count) {
    if (!count) return "–";
    const rounded = Number(count.toPrecision(3));
    return rounded >= 1e6 ? `${rounded / 1e6} million words` : `${rounded.toLocaleString("en-US")} words`;
  }

  const rolling = new Map();
  function roll(el, to) {
    const { value: from = 0, raf } = rolling.get(el) || {};
    if (from === to) return;
    cancelAnimationFrame(raf);
    const entry = { value: to };
    rolling.set(el, entry);
    if (!from || !to || still.matches) {
      el.textContent = sayWords(to);
      return;
    }
    const start = performance.now();
    (function tick(time) {
      const t = Math.min(1, Math.max(0, time - start) / 600);
      el.textContent = sayWords(t < 1 ? from * (to / from) ** t : to);
      if (t < 1) entry.raf = requestAnimationFrame(tick);
    })(start);
  }

  function show(id) {
    if (id === current) return;
    if (current) {
      marks.get(current).classList.remove("now");
      document.getElementById(current).classList.remove("now");
    }
    current = id;
    marks.get(id).classList.add("now");
    document.getElementById(id).classList.add("now");
    const { year, tokens, price, era } = events[id];
    now.year.textContent = year;
    roll(now.reading, tokens * WORDS_PER_TOKEN);
    roll(now.dollar, price ? (1e6 / price) * WORDS_PER_TOKEN : 0);
    eraBtns.forEach((btn) => btn.setAttribute("aria-current", btn.dataset.era === era ? "true" : "false"));
  }

  function nearest(x) {
    return ids.reduce((best, id) => (Math.abs(events[id].x - x) < Math.abs(events[best].x - x) ? id : best));
  }

  /* Camera */

  function halt() {
    cancelAnimationFrame(frame);
    frame = 0;
    rewinding = false;
    if (playing) {
      playing = false;
      label(playhead() > total - 2 ? "again" : "play");
    }
  }

  function label(state) {
    const [icon, text] = { play: ["▶", "Play"], pause: ["❚❚", "Pause"], again: ["↺", "Again"] }[state];
    bar.querySelector("[data-play]").innerHTML = `<span aria-hidden="true">${icon}</span> ${text}`;
  }

  function glide(to, ms, done) {
    halt();
    if (still.matches) {
      stage.scrollLeft = to;
      done?.();
      return;
    }
    const from = stage.scrollLeft;
    const start = performance.now();
    (function tick(time) {
      const t = Math.min(1, Math.max(0, time - start) / ms);
      stage.scrollLeft = from + (to - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        done?.();
      }
    })(start);
  }

  function play() {
    halt();
    trace(null);
    playing = true;
    label("pause");
    if (stage.scrollLeft >= reach() - 2) stage.scrollLeft = 0;
    let at = stage.scrollLeft; // kept as a float: browsers round scrollLeft
    let last = performance.now();
    (function tick(time) {
      at += (Math.min(100, Math.max(0, time - last)) / 1000) * BASE_SPEED * speedMult;
      last = time;
      stage.scrollLeft = at;
      if (at >= reach()) halt();
      else frame = requestAnimationFrame(tick);
    })(last);
  }

  function goTo(id, ms = 700) {
    glide(scrollFor(events[id].x), ms);
    show(id);
  }

  /* Trace a moment back (what it was built on) or forward (what it led to) */

  function ancestorsOf(id, found = new Set()) {
    for (const parent of events[id].from) {
      if (!found.has(parent)) ancestorsOf(parent, found.add(parent));
    }
    return found;
  }

  function descendantsOf(id, found = new Set()) {
    for (const child of children[id]) {
      if (!found.has(child)) descendantsOf(child, found.add(child));
    }
    return found;
  }

  function trace(id, dir = "auto") {
    const anc = id ? ids.filter((name) => ancestorsOf(id).has(name)) : [];
    const desc = id ? ids.filter((name) => descendantsOf(id).has(name)) : [];
    let mode = null;
    let line = [];
    if (id) {
      if (dir === "forward" && desc.length) {
        mode = "forward";
        line = desc;
      } else if (dir === "back" && anc.length) {
        mode = "back";
        line = anc;
      } else if (anc.length) {
        mode = "back";
        line = anc;
      } else if (desc.length) {
        mode = "forward";
        line = desc;
      }
    }
    const lit = new Set(line.length ? (mode === "forward" ? [id, ...line] : [...line, id]) : []);
    if (lit.size) takeAway(false);
    traced = lit.size ? id : null;
    tracedDir = lit.size ? mode : null;
    for (const el of [stage, dots]) el.classList.toggle("tracing", lit.size > 0);
    dots.querySelectorAll("i").forEach((el) => el.classList.toggle("lit", lit.has(el.dataset.dot)));

    // Keep the whole lineup inside [24, total - 24] so nothing clips off-screen on narrow viewports or deep chains.
    const pad = 24;
    const slot = lit.size ? Math.min(186, Math.max(118, (stage.clientWidth - pad * 2) / lit.size)) : 186;
    const span = slot * lit.size;
    let start = pad;
    if (lit.size) {
      if (span <= stage.clientWidth - pad * 2) {
        start = stage.scrollLeft + (stage.clientWidth - span) / 2;
      } else if (mode === "forward") {
        start = stage.scrollLeft + pad;
      } else {
        start = stage.scrollLeft + stage.clientWidth - pad - span;
      }
      start = Math.max(pad, Math.min(total - pad - span, start));
      if (span > stage.clientWidth - pad * 2) {
        const wantScroll = mode === "forward" ? start - pad : start + span - stage.clientWidth + pad;
        stage.scrollLeft = Math.max(0, Math.min(reach(), wantScroll));
      }
    }
    const end = start + span;
    const spot = new Map([...lit].map((name, i) => [name, start + slot * (i + 0.5)]));
    marks.forEach((el, name) => {
      el.classList.toggle("lit", lit.has(name));
      el.classList.toggle("focus", name === traced);
      if (lit.has(name)) el.classList.add("in");
      const base = el.style.bottom ? stage.clientHeight - parseFloat(el.style.bottom) : parseFloat(el.style.top);
      el.style.transform = lit.has(name)
        ? `translate(${spot.get(name) - events[name].x}px, ${ROAD_Y - base}px) scale(${Math.min(1, slot / 165)})`
        : "";
    });

    const ground = lit.size ? `<path pathLength="1" class="line" d="M${start} ${ROAD_Y}H${end}"/>` : "";
    arcs.classList.toggle("dense", lit.size > 12);
    arcs.innerHTML = ground + [...lit].flatMap((name) => events[name].from
      .filter((parent) => lit.has(parent))
      .map((parent) => {
        const [a, b] = [spot.get(parent), spot.get(name)];
        const drop = ROAD_Y + Math.min(230, 40 + (b - a) * 0.3);
        return `<path pathLength="1" d="M${a} ${ROAD_Y}C${a + (b - a) * 0.15} ${drop} ${b - (b - a) * 0.15} ${drop} ${b} ${ROAD_Y}"/>`;
      })).join("");

    tree.hidden = !lit.size;
    if (lit.size) {
      if (mode === "back") {
        const open = line.filter((name) => events[name].open).length;
        const steps = line.length === 1 ? "one earlier step" : `${line.length} earlier steps`;
        const share = open === line.length ? (open === 1 ? "It is open." : "All of them are open.") : `${open} of them ${open === 1 ? "is" : "are"} open.`;
        tree.querySelector("p").textContent = `${events[id].name} stands on ${steps}. ${share}`;
      } else {
        const closed = line.filter((name) => !events[name].open).length;
        const steps = line.length === 1 ? "one later step" : `${line.length} later steps`;
        const extra = closed ? `, including ${closed} closed ${closed === 1 ? "model" : "models"}` : "";
        tree.querySelector("p").textContent = `${events[id].name} leads to ${steps}${extra}.`;
      }
      if (mode === "back" && desc.length) {
        flipBtn.hidden = false;
        flipBtn.textContent = `What it led to (${desc.length})`;
      } else if (mode === "forward" && anc.length) {
        flipBtn.hidden = false;
        flipBtn.textContent = `Built on (${anc.length})`;
      } else {
        flipBtn.hidden = true;
      }
    }
  }

  function takeAway(gone) {
    if (gone === stage.classList.contains("without")) return;
    if (gone) trace(null);
    for (const el of [stage, dots]) el.classList.toggle("without", gone);
    document.querySelectorAll("[data-away]").forEach((el) => {
      el.setAttribute("aria-pressed", gone);
      el.textContent = gone ? "Put it back" : el.closest(".poster") ? "Take it away" : "Take the open work away";
    });
    status.textContent = gone ? status.dataset.awayText : "";
  }

  /* Scrubber hover/drag preview */

  function showTip(fraction) {
    if (!tip) return;
    const clamped = Math.max(0, Math.min(1, fraction));
    const id = nearest(clamped * total);
    tip.textContent = `${events[id].year} · ${events[id].name}`;
    tip.style.left = `${Math.max(8, Math.min(92, clamped * 100))}%`;
    tip.hidden = false;
  }

  function hideTip() {
    if (tip) tip.hidden = true;
  }

  /* Events */

  let queued = false;
  stage.addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      slider.value = (playhead() / total) * 1000;
      if (!traced && !rewinding) show(nearest(playhead()));
    });
  }, { passive: true });

  slider.addEventListener("input", () => {
    halt();
    trace(null);
    const frac = slider.value / 1000;
    stage.scrollLeft = scrollFor(frac * total);
    showTip(frac);
  });
  slider.addEventListener("pointermove", (event) => {
    const box = slider.getBoundingClientRect();
    if (box.width) showTip((event.clientX - box.left) / box.width);
  });
  slider.addEventListener("pointerleave", hideTip);
  slider.addEventListener("blur", hideTip);
  slider.addEventListener("change", hideTip);

  document.querySelectorAll("[data-play]").forEach((el) => el.addEventListener("click", () => (playing ? halt() : play())));
  document.querySelectorAll("[data-away]").forEach((el) => el.addEventListener("click", () => {
    halt();
    takeAway(!stage.classList.contains("without"));
  }));

  if (speedBtn) {
    speedBtn.addEventListener("click", () => {
      speedMult = speedMult === 1 ? 2 : 1;
      speedBtn.textContent = `${speedMult}×`;
      speedBtn.setAttribute("aria-pressed", speedMult === 2 ? "true" : "false");
    });
  }

  eraBtns.forEach((btn) => btn.addEventListener("click", () => {
    const ch = chapterById[btn.dataset.era];
    if (!ch) return;
    trace(null);
    goTo(ch.first);
  }));

  function step(by) {
    trace(null);
    goTo(ids[Math.max(0, Math.min(ids.length - 1, ids.indexOf(current) + by))]);
  }
  bar.querySelectorAll("[data-step]").forEach((el) => el.addEventListener("click", () => step(Number(el.dataset.step))));

  document.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Escape") {
      if (traced) {
        trace(null);
        event.preventDefault();
      }
      return;
    }
    const target = event.target;
    if (target.closest("input, textarea, select")) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    } else if (event.key === " " && !target.closest("button, a")) {
      event.preventDefault();
      playing ? halt() : play();
    }
  });

  tree.querySelector("[data-back]").addEventListener("click", () => trace(null));
  flipBtn.addEventListener("click", () => {
    if (traced) trace(traced, tracedDir === "back" ? "forward" : "back");
  });

  // Links to a moment, from the poster, an entry or the address bar, move the poster and light up its line.
  document.getElementById("main").addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    const id = link?.hash.slice(1);
    if (id && events[id]) {
      event.preventDefault();
      history.replaceState(null, "", link.hash);
      const wantDir = link.dataset.trace || "auto";
      const again = traced === id && (wantDir === "auto" || tracedDir === wantDir);
      halt();
      if (!link.classList.contains("mark")) stage.scrollLeft = scrollFor(events[id].x);
      trace(again ? null : id, wantDir);
      show(id);
    } else if (event.target.closest(".poster") && !event.target.closest("button")) {
      trace(null);
    }
  });

  // Drag with a mouse. Touch and trackpads already scroll sideways; dragging during a trace pans the tree.
  let drag = null;
  stage.addEventListener("pointerdown", (event) => {
    halt();
    if (event.pointerType === "mouse" && event.button === 0) drag = { x: event.clientX, left: stage.scrollLeft, moved: false };
  });
  addEventListener("pointermove", (event) => {
    if (!drag) return;
    const by = event.clientX - drag.x;
    if (Math.abs(by) > 5) {
      drag.moved = true;
      stage.classList.add("dragging");
    }
    if (drag.moved) stage.scrollLeft = drag.left - by;
  });
  addEventListener("resize", () => {
    if (traced) trace(traced, tracedDir);
  });
  addEventListener("pointerup", () => {
    stage.classList.remove("dragging");
    if (drag?.moved) addEventListener("click", (event) => { event.stopPropagation(); event.preventDefault(); }, { capture: true, once: true });
    drag = null;
  });
  stage.addEventListener("dragstart", (event) => event.preventDefault());
  stage.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) halt();
  }, { passive: true });

  /* Start */

  bar.hidden = false;
  cards.classList.add("one");
  marks.forEach((el, id) => el.classList.toggle("falls", events[id].falls));
  show(ids[0]);

  const arrivals = [...marks.values(), ...stage.querySelectorAll(".shelf")];
  const watcher = new IntersectionObserver(
    (entries) => entries.forEach((entry) => entry.isIntersecting && entry.target.classList.add("in")),
    { root: stage, rootMargin: "0px -6% 0px 0px" },
  );
  function stageArrivals() {
    if (still.matches) return;
    stage.classList.add("moving");
    arrivals.forEach((el) => {
      el.classList.remove("in");
      watcher.unobserve(el);
      watcher.observe(el);
    });
  }

  const linked = location.hash.slice(1);
  if (events[linked]) {
    stage.scrollLeft = scrollFor(events[linked].x);
    trace(linked);
    show(linked);
    scrollTo(0, 0);
  } else if (!linked && !still.matches) {
    // Open on today, then sweep swiftly back to 1951 without flickering the HUD.
    rewinding = true;
    stage.scrollLeft = reach();
    glide(0, 1100, () => {
      rewinding = false;
      show(ids[0]);
      stageArrivals();
    });
  }
})();
