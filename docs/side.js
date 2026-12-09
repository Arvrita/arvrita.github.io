// side.js — the moving side menu and the ruler on the right edge (wide screens with a mouse or trackpad).
//
// Section names wait in a list at the bottom right. When a section comes up, its name turns sideways and rides the
// ruler beside it, then folds letter by letter into a second list at the top right. The big ARVRITA joins that list too.
// On the other pages the big page title (marked data-side-title) takes ARVRITA's place.
// Every position is worked out from how far the page is scrolled, so nothing runs while the page is still.
// On phones the menu is off. With "reduce motion" on, it stays a plain list.
(() => {
  const menu = document.getElementById("side-menu");
  const mark = document.getElementById("wordmark") || document.querySelector("[data-side-title]");
  if (!menu || !mark || !window.Motion) return;
  const drawn = mark.id === "wordmark"; // ARVRITA is drawn from the brand kit's letters; a page title is plain text
  const { clamp01, easeInOutCubic, lerp, fmtTime } = window.Motion;
  const root = document.documentElement;
  const wide = matchMedia("(min-width: 64rem) and (hover: hover) and (pointer: fine)"); // the same test is in src/input.css
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // Sizes in px
  const TOP_BAR = 48, RULER = 60, END = 12;                // top bar height, ruler width, gap at each end of the ruler
  const BIG = 34, RIDING = 20, SMALL = 16;                 // the current name, a name on the ruler, all other names
  const ROW = 20, ROOM = 26, TOP_PAD = 28, BOTTOM_PAD = 36; // the two lists; ROOM is extra space above the current name
  const FOLD = 200, LEAVE = 240, FLY = 320;                // how much scrolling each move takes
  const LAG = 0.16, BOW = 14, DIM = 0.55;                  // delay between letters, curve of their path, strength of quiet names
  const PAGE_SECONDS = 120;                                // the ruler reads the page like a two-minute recording

  const names = [...menu.querySelectorAll("a")].map((link, i) => ({ link, section: document.querySelector(link.hash), text: (i === 0 && !drawn ? mark.textContent : link.textContent).toUpperCase(), isMark: i === 0, letters: [] }));
  let layer, strip, needle, ghost, digits = [], times = [], view = null, home = null, waiting = 0;
  const redraw = () => { if (layer && !waiting) waiting = requestAnimationFrame(draw); };

  // ---- Build and remove ----
  function build() {
    layer = document.createElement("div");
    layer.className = "side-layer"; layer.setAttribute("aria-hidden", "true");
    const reel = `<i>${[..."0123456789"].join("<br>")}</i>`;
    layer.innerHTML = `<div class="ruler"><div class="ruler-strip"></div><div class="ruler-ghost"></div><div class="ruler-needle"><span class="ruler-clock">${reel}${reel}<b>:</b>${reel}${reel}</span></div></div>`;
    const ruler = layer.firstChild;
    [strip, ghost, needle] = ruler.children;
    digits = [...needle.querySelectorAll("i")];
    times = [];
    for (let p = 0; p <= 100; p++) {
      const tick = document.createElement("i");
      tick.style.top = p + "%";
      if (p % 5 === 0) { tick.dataset.time = fmtTime(Math.round((p / 100) * PAGE_SECONDS)); times.push({ tick, at: p / 100 }); }
      strip.append(tick);
    }
    for (const n of names) {
      n.letters = n.isMark && drawn ? [...mark.children].map((l) => l.cloneNode(true)) : [...n.text].map((c) => Object.assign(document.createElement("span"), { textContent: c }));
      layer.append(...n.letters);
    }
    // The ruler works like a scrollbar: point to see where you'd land, click to go there.
    ruler.addEventListener("pointermove", (e) => { ghost.style.transform = `translateY(${e.clientY}px)`; });
    ruler.addEventListener("click", (e) => scrollTo({ top: clamp01((e.clientY - TOP_BAR - END) / (view.h - TOP_BAR - 2 * END)) * view.end }));
    document.body.append(layer);
    root.dataset.side = "moving";
  }
  function remove() {
    if (!layer) return;
    cancelAnimationFrame(waiting); waiting = 0;
    layer.remove(); layer = null;
    mark.style.opacity = "";
    names.forEach((n) => n.link.removeAttribute("style"));
    delete root.dataset.side;
  }

  // ---- Measure (after loading, and whenever the page changes size) ----
  function measure() {
    if (!layer) return;
    view = { w: root.clientWidth, h: innerHeight, end: Math.max(1, root.scrollHeight - innerHeight), page: root.scrollHeight };
    const box = mark.getBoundingClientRect(), size = parseFloat(getComputedStyle(mark).fontSize);
    home = { x: box.left, y: box.top + box.height / 2 + scrollY, size };
    home.from = Math.max(0, home.y - size / 2 - TOP_BAR - 100);
    const pen = document.createElement("canvas").getContext("2d");
    pen.font = '500 100px "Space Grotesk"';
    for (const n of names) {
      const widths = n.isMark && drawn ? [...mark.children].map((l) => parseFloat(l.style.getPropertyValue("--w"))) : [...n.text].map((c) => pen.measureText(c).width / 100);
      let x = 0;
      n.middle = widths.map((w) => (x += w) - w / 2); // the middle of each letter, in font sizes from the start of the name
      n.widths = widths; n.length = x; n.base = n.isMark ? size : BIG;
      // A page title sits in the page with its own letter spacing, so take each letter's real place from the page
      if (n.isMark && !drawn) n.homeX = glyphMiddles(mark, widths, size);
      n.letters.forEach((l) => { l.style.fontSize = n.base + "px"; });
      n.start = n.section.getBoundingClientRect().top + scrollY;
      n.line = Math.max(0.12 * view.h, n.start - view.end - END + 24); // where it folds; higher up for a last section that can't reach the top
    }
    strip.style.height = view.page + "px";
    redraw();
  }

  // ---- Where a letter can be ----
  const inList = (n, k, y, size, strength) => ({ x: view.w - RULER - (n.length - n.middle[k]) * size, y, turn: 0, size, strength });
  const onRuler = (n, k, top) => ({ x: view.w - RULER / 2, y: top + (n.length - n.middle[k]) * RIDING, turn: -90, size: RIDING, strength: DIM });
  const atHome = (n, k) => ({ x: n.homeX ? n.homeX[k] : home.x + n.middle[k] * home.size, y: home.y - scrollY, turn: 0, size: home.size, strength: 1 });
  // Where the middle of each letter of a text title is on screen: its left edge, plus half the letter's own width
  function glyphMiddles(el, widths, size) {
    const text = el.firstChild, range = document.createRange();
    return widths.map((w, k) => { range.setStart(text, k); range.setEnd(text, k + 1); return range.getBoundingClientRect().left + (w * size) / 2; });
  }

  // ---- Draw one frame ----
  function draw() {
    waiting = 0;
    if (!layer || !view) return;
    const done = clamp01(scrollY / view.end);
    const shift = TOP_BAR + END - done * (TOP_BAR + 2 * END); // keeps the ruler's marks in step with the needle
    strip.style.transform = `translateY(${shift - scrollY}px)`;
    const at = TOP_BAR + END + done * (view.h - TOP_BAR - 2 * END), shown = clamp01(done / 0.03), clock = at + (done > 0.97 ? -14 : 4);
    needle.style.transform = `translateY(${at}px)`;
    needle.style.opacity = shown;
    needle.classList.toggle("near-end", done > 0.97);
    [...fmtTime(Math.round(done * PAGE_SECONDS)).replace(":", "")].forEach((d, i) => digits[i].style.setProperty("--digit", d));

    for (const n of names) {
      n.top = n.start - scrollY + shift;
      n.fold = n.isMark ? clamp01((scrollY - home.from) / FLY) : clamp01((n.line + FOLD - n.top) / FOLD);
    }
    const riding = [{ top: clock, bottom: clock + 9, strength: shown }];
    names.forEach((n, i) => {
      const length = n.length * RIDING;
      const slot = view.h - BOTTOM_PAD - ROW * (names.length - 1 - i);               // its place in the bottom list
      const left = n.isMark ? 1 : clamp01((slot + LEAVE - n.top - length) / LEAVE);   // how far it has left that list
      let from, to, t;
      if (n.fold > 0) {
        const passed = n.fold === 1 && names[i + 1] ? names[i + 1].fold : 0;          // shrinks while the next name folds in
        const y = TOP_BAR + TOP_PAD + i * ROW + ROOM * (1 - passed), size = lerp(BIG, SMALL, passed), strength = lerp(1, DIM, passed);
        from = n.isMark ? atHome : (m, k) => onRuler(m, k, n.top);
        to = (m, k) => inList(m, k, y, size, strength);
        t = n.fold;
      } else {
        from = n.isMark ? atHome : (m, k) => inList(m, k, slot, SMALL, DIM);
        to = n.isMark ? atHome : (m, k) => onRuler(m, k, left < 1 ? slot - length : n.top);
        t = left;
      }
      const last = n.letters.length - 1, box = [Infinity, Infinity, -Infinity, -Infinity];
      n.letters.forEach((letter, k) => {
        const a = from(n, k), b = to(n, k), m = easeInOutCubic(clamp01(t * (1 + last * LAG) - (last - k) * LAG)); // the last letter goes first
        const x = lerp(a.x, b.x, m) - BOW * Math.sin(Math.PI * m), y = lerp(a.y, b.y, m), turn = lerp(a.turn, b.turn, m), size = lerp(a.size, b.size, m);
        letter.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translate(-50%, -50%) rotate(${turn.toFixed(2)}deg) scale(${(size / n.base).toFixed(4)})`;
        letter.style.color = `color-mix(in srgb, var(--ink-strong) ${Math.round((n.hot ? 1 : lerp(a.strength, b.strength, m)) * 100)}%, var(--bg))`;
        const across = (n.widths[k] * size) / 2, half = size / 2, [dx, dy] = turn < -45 ? [half, across] : [across, half];
        box[0] = Math.min(box[0], x - dx); box[1] = Math.min(box[1], y - dy); box[2] = Math.max(box[2], x + dx); box[3] = Math.max(box[3], y + dy);
      });
      const away = !n.isMark || n.fold > 0; // until it flies, the big ARVRITA is the one on the page
      if (n.isMark) { mark.style.opacity = away ? "0" : ""; n.letters.forEach((l) => { l.style.visibility = away ? "" : "hidden"; }); }
      Object.assign(n.link.style, { left: box[0] + "px", top: box[1] + "px", width: box[2] - box[0] + "px", height: box[3] - box[1] + "px", visibility: away ? "" : "hidden" });
      if (!n.isMark) riding.push({ top: n.top, bottom: n.top + length, strength: left * (1 - n.fold) });
    });

    // The ruler's times step aside for the needle's clock, and for a name that rides past them
    for (const { tick, at } of times) {
      const y = at * view.page - scrollY + shift;
      const cover = Math.max(...riding.map((r) => r.strength * (1 - clamp01(Math.max(r.top - y, y - r.bottom, 0) / 24))));
      tick.style.setProperty("--time", (0.6 * (1 - cover)).toFixed(2));
    }
  }

  // ---- Start, and keep up with changes ----
  for (const n of names) {
    const heat = (on) => () => { n.hot = on; redraw(); };
    n.link.addEventListener("pointerenter", heat(true)); n.link.addEventListener("pointerleave", heat(false));
    n.link.addEventListener("focus", heat(true)); n.link.addEventListener("blur", heat(false));
  }
  const setMode = () => { if (wide.matches && !calm.matches) { if (!layer) build(); measure(); } else remove(); };
  addEventListener("scroll", redraw, { passive: true });
  addEventListener("resize", measure);
  wide.addEventListener("change", setMode); calm.addEventListener("change", setMode);
  new ResizeObserver(measure).observe(document.body);
  document.fonts.load('500 100px "Space Grotesk"').then(measure, () => {});
  setMode();
})();
