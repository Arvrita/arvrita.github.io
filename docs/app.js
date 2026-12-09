// app.js — page chrome: theme toggle, menus, intro, scroll reveal. (Motion rules live in motion.js.)
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const icon = (n, c = "h-4 w-4") => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

  /* 1. Theme toggle (dark <-> light) */
  function paintThemeButtons() {
    const dark = root.dataset.theme === "dark";
    $$("[data-theme-toggle]").forEach((b) => {
      b.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      $("[data-theme-icon]", b).innerHTML = icon(dark ? "sun" : "moon");
    });
  }
  $$("[data-theme-toggle]").forEach((b) =>
    b.addEventListener("click", () => {
      root.classList.add("theme-anim");
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
      paintThemeButtons();
      document.dispatchEvent(new Event("themechange")); // canvases re-read their colours
      setTimeout(() => root.classList.remove("theme-anim"), 450);
    })
  );
  paintThemeButtons();

  /* 2. Menu on small screens */
  const mBtn = $("#menu-btn"), mMenu = $("#mobile-menu");
  const setMenu = (open) => { mMenu.hidden = !open; mBtn.setAttribute("aria-expanded", open); $("svg", mBtn).innerHTML = `<use href="#i-${open ? "x" : "menu"}"/>`; };
  mBtn.addEventListener("click", () => setMenu(mMenu.hidden));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  $$("a", mMenu).forEach((a) => a.addEventListener("click", () => setMenu(false)));

  /* 3. Intro: wordmark letters rise in one by one (same curve token as everything else) */
  const letters = $$(".wm-letter");
  const runIntro = () => {
    root.removeAttribute("data-intro");
    if (reduced) return;
    letters.forEach((el, i) =>
      el.animate(
        [{ opacity: 0, transform: "translate3d(0,0.3em,0)" }, { opacity: 1, transform: "translate3d(0,0,0)" }],
        { duration: 800, delay: 100 + i * 70, easing: "cubic-bezier(0.16,1,0.3,1)", fill: "backwards" }
      )
    );
  };
  (document.fonts?.ready ?? Promise.resolve()).then(runIntro);

  /* 4. Scroll reveal: blocks fade up once, siblings stagger via the --i CSS variable */
  const items = $$("[data-reveal]");
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    items.forEach((el) => io.observe(el));
  } else items.forEach((el) => el.classList.add("in"));
})();
