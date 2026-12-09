// hero.js — the moving voice wave at the top of the home page. Decoration only: it shows no words.
(() => {
  const M = window.Motion;
  const canvas = document.getElementById("hero-canvas");
  if (!M || !canvas) return;

  // The wave "speaks" in short phrases with pauses between them. Only the rhythm of these lines is used
  // (how many words, and how long each one is); the words themselves are never shown.
  const RHYTHMS = ["beyond words, toward understanding", "people mean more than they say", "from voice to meaning, and back"];
  const LEAD = 0.45, PAUSE = 1.8;
  let C = 0;
  const PHRASES = RHYTHMS.map((text) => {
    const S = M.schedule(text), period = LEAD + S.total + PAUSE;
    const p = { S, period, start: C }; C += period;              // where this phrase sits in the cycle
    return p;
  });
  const locate = (tau) => {                                     // global time -> {phrase, local time}
    const c = ((tau % C) + C) % C;
    for (const p of PHRASES) if (c >= p.start && c < p.start + p.period) return { p, u: c - p.start };
    return { p: PHRASES[0], u: 0 };
  };
  const speechAt = (tau) => { const { p, u } = locate(tau); const s = u - LEAD; return s >= 0 && s <= p.S.total ? M.envelope(p.S, s) : 0; };
  const prosodyAt = (tau) => {                                  // fades in/out at the phrase edges so the line is continuous
    const { p, u } = locate(tau); const s = u - LEAD, T = p.S.total;
    const w = M.smoothstep(0, 0.25, s) * (1 - M.smoothstep(T - 0.25, T, s));
    return 0.32 + w * (M.prosody(p.S, Math.max(0, Math.min(T, s))) - 0.32);
  };

  // ---- drawing ----
  const STEP = 1 / 18, PX_PER_SEC = 96, BAR_W = 2.2;           // 18 bars per second, 96 px per second of tape
  const stillT = () => PHRASES[0].start + LEAD + PHRASES[0].S.total + 0.3;  // reduced motion: just after the first phrase
  let pa = 0, pxs = 0, pointerX = null;                          // pointer presence + smoothed x (exponential smoothing)
  let view = M.fit(canvas, () => M.reduced && draw(stillT(), 0));
  addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); pointerX = e.clientY >= r.top && e.clientY <= r.bottom ? e.clientX - r.left : null; }, { passive: true });
  document.addEventListener("pointerleave", () => (pointerX = null));

  function draw(t, dt) {
    const { ctx, w, h } = view, c = M.theme();
    ctx.clearRect(0, 0, w, h);
    const xPlay = w * 0.62, yMid = h * 0.5, halfH = Math.min(h * 0.2, 72);
    // pointer: presence eases in/out; x follows with a short time constant
    if (pointerX != null) { if (pa < 0.02) pxs = pointerX; pxs = M.approach(pxs, pointerX, dt, 0.08); }
    pa = M.approach(pa, pointerX != null ? 1 : 0, dt, 0.18);

    M.drawTape(ctx, {
      x0: 0, x1: w, yMid, halfH, t, xPlay, pxPerSec: PX_PER_SEC, step: STEP, barW: BAR_W,
      val: (k) => 0.03 + 0.03 * M.hash(k) + speechAt(k * STEP) * (0.55 + 0.45 * M.hash(k * 7 + 3)),
      gain: (x) => 1 + 0.35 * pa * M.gauss(x, pxs, 70),
      ink: c.ink, live: c.accent, pastA: 0.5, futureA: 0.16,
    });

    // the amber line. Solid before the playhead, faint after it.
    const yOf = (tau) => yMid + halfH * (0.9 - 1.8 * prosodyAt(tau));
    const tauAt = (x) => t + (x - xPlay) / PX_PER_SEC;
    ctx.lineWidth = 1.6; ctx.lineJoin = "round"; ctx.strokeStyle = c.accent;
    const trace = (xa, xb) => { ctx.beginPath(); for (let x = xa; x <= xb; x += 3) { const y = yOf(tauAt(x)); x === xa ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); };
    ctx.shadowColor = c.accent; ctx.shadowBlur = 8; ctx.globalAlpha = 0.95; trace(0, xPlay);
    ctx.shadowBlur = 0; ctx.globalAlpha = 0.28; trace(xPlay, w);
    ctx.globalAlpha = 1;

    // playhead: a thin amber line and a dot where the contour crosses it
    const yP = yOf(t), top = Math.max(6, yMid - halfH - 28), bottom = yMid + halfH + 16;
    ctx.fillStyle = c.accent; ctx.globalAlpha = 0.9; ctx.fillRect(xPlay - 0.5, top, 1, bottom - top);
    ctx.globalAlpha = 1; ctx.shadowColor = c.accent; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(xPlay, yP, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;

    // fade the tape out toward both edges so it dissolves into the page
    ctx.globalCompositeOperation = "destination-out";
    let g = ctx.createLinearGradient(0, 0, w * 0.16, 0); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w * 0.16, h);
    g = ctx.createLinearGradient(w * 0.84, 0, w, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
    ctx.fillStyle = g; ctx.fillRect(w * 0.84, 0, w * 0.16, h);
    ctx.globalCompositeOperation = "source-over";
  }

  if (M.reduced) { draw(stillT(), 0); document.addEventListener("themechange", () => draw(stillT(), 0)); }
  else {
    let off = null;
    M.watch(canvas, (vis) => { if (vis && !off) off = M.loop.add(draw); else if (!vis && off) { off(); off = null; } });
  }
})();
