// motion.js — the shared "physics" every animation on the page uses.
//
// Rules (so the page never feels inconsistent):
//  1. ONE clock. Every animation reads the same time `t` (seconds). Nothing counts frames.
//  2. dt-based. Movement is distance = speed x dt, so it looks identical at 30, 60 or 144 fps.
//  3. Smoothing uses exponential decay:  x += (target - x) * (1 - e^(-dt/tau)).
//     That is frame-rate independent (a plain "x += 0.1*(target-x)" is not).
//  4. Only two easing curves: easeOutExpo (travel, reveals) and easeInOutCubic (morphs, flips).
//  5. Data is deterministic (seeded hash), so a waveform bar never "shimmers" or re-rolls.
//  6. Offscreen = paused. Reduced-motion = a single still frame.
window.Motion = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const smoothstep = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const easeOutExpo = (e) => (e >= 1 ? 1 : 1 - Math.pow(2, -10 * e));
  const easeInOutCubic = (e) => (e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2);
  const approach = (cur, target, dt, tau) => cur + (target - cur) * (1 - Math.exp(-dt / tau));
  const gauss = (x, mu, sigma) => Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));
  const fmtTime = (s) => { s = Math.max(0, Math.floor(s)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };

  // Deterministic randomness: the same input always gives the same output.
  const hash = (n) => { let x = (n | 0) + 0x9e3779b9; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  const prng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---- The one clock + one animation loop ----
  const t0 = performance.now();
  const subs = new Set();
  let raf = 0, last = 0;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.1) || 0.016; last = now;
    const t = (now - t0) / 1000;
    for (const fn of subs) fn(t, dt);
  }
  const loop = {
    add(fn) { subs.add(fn); if (!raf && !reduced) { last = performance.now(); raf = requestAnimationFrame(tick); } return () => { subs.delete(fn); if (!subs.size) { cancelAnimationFrame(raf); raf = 0; } }; },
  };
  const now = () => (performance.now() - t0) / 1000;

  // ---- Theme colours for canvas drawing (CSS variables resolved to strings) ----
  let cache = null;
  const readTheme = () => {
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
    cache = { bg: v("--bg"), raised: v("--bg-raised"), sunken: v("--bg-sunken"), ink: v("--ink"), inkStrong: v("--ink-strong"), muted: v("--muted"), faint: v("--faint"), line: v("--line"), lineStrong: v("--line-strong"), accent: v("--accent"), accentInk: v("--accent-ink"), teal: v("--teal"), coral: v("--coral"), violet: v("--violet") };
    return cache;
  };
  const theme = () => cache || readTheme();
  document.addEventListener("themechange", readTheme);

  // ---- Canvas helper: sizes the canvas to its box at the right pixel density ----
  function fit(canvas, onResize) {
    const o = { canvas, ctx: canvas.getContext("2d"), w: 0, h: 0, dpr: 1 };
    let first = true; // the very first sizing happens during setup, so don't call back into code that isn't ready yet
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      o.dpr = Math.min(devicePixelRatio || 1, 2); o.w = r.width; o.h = r.height;
      canvas.width = Math.max(1, Math.round(r.width * o.dpr)); canvas.height = Math.max(1, Math.round(r.height * o.dpr));
      o.ctx.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
      if (!first) onResize && onResize(o);
    };
    new ResizeObserver(resize).observe(canvas); resize(); first = false;
    return o;
  }
  // Run `fn` only while `el` is on screen.
  function watch(el, cb) { const io = new IntersectionObserver(([e]) => cb(e.isIntersecting), { rootMargin: "80px" }); io.observe(el); }

  // ---- Speech model: words -> timings -> envelope + prosody ----
  // A phrase is split into words; each word gets a duration from its syllable count. Everything the
  // page draws about speech (waveform, pitch line, captions) is computed from this one schedule.
  const syllables = (w) => /\d/.test(w) ? 2 : Math.max(1, (w.toLowerCase().match(/[aeiouy]+/g) || []).length);
  function schedule(text) {
    let t = 0; const words = [];
    for (const raw of text.split(/\s+/)) {
      const syl = syllables(raw), d = 0.15 * syl + 0.1;
      words.push({ w: raw, t0: t, d, syl, accent: 0.25 + 0.5 * hash(raw.length * 131 + raw.charCodeAt(0)) });
      t += d + 0.07 + (/[,.]$/.test(raw) ? 0.2 : 0);
    }
    return { words, total: t };
  }
  // Loudness at local time `tau` (0..1): inside a word it swells and dips at each syllable.
  function envelope(sch, tau) {
    for (const wd of sch.words) {
      if (tau >= wd.t0 && tau <= wd.t0 + wd.d) {
        const u = (tau - wd.t0) / wd.d;
        const swell = Math.pow(Math.sin(Math.PI * u), 0.7);
        const syl = 0.6 + 0.4 * Math.abs(Math.cos(Math.PI * u * wd.syl));
        return swell * syl;
      }
    }
    return 0;
  }
  // Pitch-like contour: a gentle declination plus a Gaussian accent on every word.
  function prosody(sch, tau) {
    let p = 0.32 - 0.04 * (tau / Math.max(1, sch.total));
    for (const wd of sch.words) p += wd.accent * 0.5 * gauss(tau, wd.t0 + wd.d * 0.55, 0.16);
    return p;
  }

  // ---- Waveform "tape": bars are fixed to the recording and slide past a fixed playhead ----
  // Bar k always represents time k*step, so it keeps its height while it moves (no shimmer).
  function drawTape(ctx, o) {
    const { x0, x1, yMid, halfH, t, xPlay, pxPerSec, step, barW, val, ink, pastA = 0.6, futureA = 0.2, live, liveSigma = 36, gain, hideBelow = 0 } = o;
    const kMin = Math.floor((t - (xPlay - x0) / pxPerSec) / step) - 1, kMax = Math.ceil((t + (x1 - xPlay) / pxPerSec) / step) + 1;
    const bars = [];
    for (let k = kMin; k <= kMax; k++) {
      const x = xPlay + (k * step - t) * pxPerSec;
      if (x < x0 - barW || x > x1 + barW) continue;
      const raw = val(k) * (gain ? gain(x) : 1);
      if (raw < hideBelow) continue;              // lets a second pass draw only "loud" bars in another colour
      bars.push([x, Math.min(1, Math.max(0.025, raw)) * halfH]);
    }
    ctx.fillStyle = ink;
    ctx.globalAlpha = pastA; for (const [x, h] of bars) if (x <= xPlay) ctx.fillRect(x - barW / 2, yMid - h, barW, h * 2);
    ctx.globalAlpha = futureA; for (const [x, h] of bars) if (x > xPlay) ctx.fillRect(x - barW / 2, yMid - h, barW, h * 2);
    if (live) { // bars at the playhead light up and fade with distance (a Gaussian falloff)
      ctx.fillStyle = live;
      for (const [x, h] of bars) { const a = gauss(x, xPlay, liveSigma); if (a > 0.04) { ctx.globalAlpha = a; ctx.fillRect(x - barW / 2, yMid - h, barW, h * 2); } }
    }
    ctx.globalAlpha = 1;
  }

  return { reduced, clamp01, lerp, smoothstep, easeOutExpo, easeInOutCubic, approach, gauss, fmtTime, hash, prng, loop, now, theme, readTheme, fit, watch, schedule, envelope, prosody, drawTape };
})();
