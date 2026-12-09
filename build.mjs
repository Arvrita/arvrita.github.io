// build.mjs — generates the Arvrita website into docs/: the home page and the inner pages.
// Run: node build.mjs   (it reads the Lucide icons from node_modules/lucide-static, or from the folder in LUCIDE_ICONS)
// Only if you add Tailwind classes that aren't used yet: npx @tailwindcss/cli -i src/input.css -o docs/styles.css
// The inner pages' own styles are the "pages" block at the end of src/input.css.
//
// Every page shares the same top bar, footer and moving side menu. On the inner pages the big page title plays the
// part of the ARVRITA wordmark: the side menu flies it into its list (docs/side.js).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

// ---------- Icons: real Lucide SVGs inlined as one sprite ----------
const ICONS = process.env.LUCIDE_ICONS || "node_modules/lucide-static/icons";
const iconNames = ["sun", "moon", "menu", "x", "arrow-down", "mail", "git-branch", "chevron-down"];
const sprite = iconNames.map((n) => {
  const svg = readFileSync(`${ICONS}/${n}.svg`, "utf8");
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return `<symbol id="i-${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</symbol>`;
}).join("");
const icon = (n, cls = "h-4 w-4") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

// Logo: the Resolve horizontal lockup from the ARVRITA brand kit (outlined paths, no live text).
// Colours come from the --logo-* tokens in src/input.css, so it follows the light/dark theme.
// "Small" is the 3-bar symbol cut for heights under 40 px (the top bar); "full" is the 5-bar drawing.
const logoFull = (cls) => `<svg class="${cls}" viewBox="0 0 809.44 200" aria-hidden="true" focusable="false"><g transform="translate(-31 -28)"><g><g><rect fill="var(--logo-bar)" x="31" y="194.67" width="6" height="33.33" rx="3"/><rect fill="var(--logo-bar)" x="45" y="161.33" width="7" height="66.67" rx="3.5"/><rect fill="var(--logo-bar)" x="59" y="128" width="8" height="85.71" rx="4"/><rect fill="var(--logo-bar)" x="73" y="94.67" width="9" height="83.33" rx="4.5"/><rect fill="var(--logo-bar)" x="87" y="61.33" width="10" height="80.95" rx="5"/></g><path fill="var(--logo-solid)" d="M101 28 H141 L225 228 H181 L121 85.14 L101 132.76 Z"/></g><g transform="translate(285 78) scale(1)"><path fill="var(--logo-word)" fill-rule="evenodd" d="M0 100 L38 0 H58 L96 100 H76 L69.16 82 H26.84 L20 100 Z M32.92 66 L48 26.32 L63.08 66 Z M108 0 H148 A28 28 0 0 1 159.12 53.7 L176.72 100 H156.72 L140 56 H126 V100 H108 Z M126 16 H148 A12 12 0 0 1 148 40 H126 Z M182.72 0 H202.72 L230.72 73.68 L258.72 0 H278.72 L240.72 100 H220.72 Z M288.72 0 H328.72 A28 28 0 0 1 339.84 53.7 L357.44 100 H337.44 L320.72 56 H306.72 V100 H288.72 Z M306.72 16 H328.72 A12 12 0 0 1 328.72 40 H306.72 Z M369.44 0 H387.44 V100 H369.44 Z M399.44 0 H479.44 V16 H448.44 V100 H430.44 V16 H399.44 Z M459.44 100 L497.44 0 H517.44 L555.44 100 H535.44 L528.6 82 H486.28 L479.44 100 Z M492.36 66 L507.44 26.32 L522.52 66 Z"/></g></g></svg>`;
const logoSmall = (cls) => `<svg class="${cls}" viewBox="0 0 809.44 200" aria-hidden="true" focusable="false"><g transform="translate(-31 -28)"><g><g><rect fill="var(--logo-bar)" x="32" y="192.29" width="12" height="35.71" rx="6"/><rect fill="var(--logo-bar)" x="54" y="139.9" width="14" height="71.43" rx="7"/><rect fill="var(--logo-bar)" x="77" y="85.14" width="16" height="66.67" rx="8"/></g><path fill="var(--logo-solid)" d="M101 28 H141 L225 228 H181 L121 85.14 L101 132.76 Z"/></g><g transform="translate(285 78) scale(1)"><path fill="var(--logo-word)" fill-rule="evenodd" d="M0 100 L38 0 H58 L96 100 H76 L69.16 82 H26.84 L20 100 Z M32.92 66 L48 26.32 L63.08 66 Z M108 0 H148 A28 28 0 0 1 159.12 53.7 L176.72 100 H156.72 L140 56 H126 V100 H108 Z M126 16 H148 A12 12 0 0 1 148 40 H126 Z M182.72 0 H202.72 L230.72 73.68 L258.72 0 H278.72 L240.72 100 H220.72 Z M288.72 0 H328.72 A28 28 0 0 1 339.84 53.7 L357.44 100 H337.44 L320.72 56 H306.72 V100 H288.72 Z M306.72 16 H328.72 A12 12 0 0 1 328.72 40 H306.72 Z M369.44 0 H387.44 V100 H369.44 Z M399.44 0 H479.44 V16 H448.44 V100 H430.44 V16 H399.44 Z M459.44 100 L497.44 0 H517.44 L555.44 100 H535.44 L528.6 82 H486.28 L479.44 100 Z M492.36 66 L507.44 26.32 L522.52 66 Z"/></g></g></svg>`;

// ---------- Facts used on more than one page ----------
// SITE_URL has no trailing slash; it feeds the canonical, og: and Twitter tags.
const SITE_URL = "https://arvrita.com";
const GITHUB = "https://github.com/Arvrita";
const CODE = `${GITHUB}/PragmaMT`;
const HF_ORG = "https://huggingface.co/ArvritaLabs";
const MODEL = `${HF_ORG}/PragmaMT-4B-v0.1-GGUF`;
const EMAIL = "support@arvrita.com";
const FILE = "PragmaMT-4B-v0.1-Q4_K_M.gguf";
const SHA256 = "23ea930edeeb44c5b80ae85dd3e75184cd25ffe1f8c8f2e68beb995c654a80bf"; // the same as Hugging Face's copy
const UPDATED = "8 December 2026";
const LLAMA = "https://github.com/ggml-org/llama.cpp";
// The system prompt the model was trained on. Keep it word for word the same as pragmamt.py.
const PROMPT = (lang) => `Translate ${lang} into English. Preserve meaning, tone, names, numbers, and emoji. Return only the translation.`;
// [what people type, the --from name, the language's name in the system prompt]. The same list as pragmamt.py.
const LANGUAGES = [
  ["Telugu in English letters (Tenglish)", "tenglish", "Tenglish (Romanized Telugu mixed with English)"],
  ["Hindi in English letters (Hinglish)", "hinglish", "Hinglish (Romanized Hindi mixed with English)"],
  ["Telugu", "telugu", "Telugu"],
  ["Hindi", "hindi", "Hindi"],
  ["Arabic", "arabic", "Arabic"],
  ["Chinese", "chinese", "Mandarin Chinese"],
  ["French", "french", "French"],
  ["Japanese", "japanese", "Japanese"],
  ["Korean", "korean", "Korean"],
  ["Portuguese", "portuguese", "Portuguese"],
  ["Russian", "russian", "Russian"],
  ["Spanish", "spanish", "Spanish"],
];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ---------- Shared class strings ----------
const BTN = "inline-flex w-fit items-center justify-center gap-2 rounded-none font-mono font-bold uppercase tracking-[0.12em] whitespace-nowrap text-xs";
const btnPrimary = `${BTN} duration-150 bg-invert-bg text-invert-fg transition-opacity hover:opacity-85 h-12 px-6`;
const btnSecondary = `${BTN} transition-colors duration-150 invert-block border border-line-strong text-ink hover:border-transparent h-12 px-6`;
// Headings use one scale on every page (src/input.css): .page-title, then .h-sec for sections, then .h-sub.
const LEAD = "mt-5 max-w-xl text-lg leading-relaxed text-muted";
const BUTTONS = "flex flex-col gap-3 max-sm:w-full max-sm:*:w-full sm:flex-row sm:flex-wrap";

const sectionOpen = (id) => `<section id="${id}" class="relative border-t border-line">`;
const sectionClose = `</section>`;
// The sticky bar at the top of each section. On pages without their own section headings, the label is the h2.
const bar = (n, label, right, h = "p") => `<div class="sticky top-12 z-30 border-y border-line bg-bg/90 backdrop-blur-md"><div class="gutter flex items-center justify-between gap-4 py-3"><${h} class="hud-label text-muted"><span class="text-faint" aria-hidden="true">${n}</span><span class="mx-2 text-faint" aria-hidden="true">/</span>${label}</${h}><p class="hud-label hidden text-faint sm:block">${right}</p></div></div>`;
const tag = (t) => `<li class="hud-label border border-line px-2.5 py-1 text-muted">${t}</li>`;
const para = (t, i = 0) => `<p class="mt-5 max-w-xl leading-relaxed text-muted" data-reveal style="--i:${i}">${t}</p>`;
const ticks = `<span class="tick -top-[5px] -left-[5px]"></span><span class="tick -top-[5px] -right-[5px]"></span><span class="tick -bottom-[5px] -left-[5px]"></span><span class="tick -bottom-[5px] -right-[5px]"></span>`;
// A framed card with corner marks and a one-line heading
const card = (label, right, inner, reveal = true) => `<figure class="relative border border-line bg-bg-raised"${reveal ? " data-reveal" : ""}>${ticks}<figcaption class="flex items-center justify-between gap-4 border-b border-line px-5 py-3 sm:px-8"><span class="hud-label text-muted">${label}</span><span class="hud-label text-faint">${right}</span></figcaption>${inner}</figure>`;
const cmd = (c) => `<code class="cmd" translate="no">${esc(c)}</code>`;
const block = (c) => `<pre class="cmd" translate="no">${esc(c)}</pre>`;
const code = (c) => `<code translate="no">${esc(c)}</code>`;
const link = (href, t) => `<a class="link" href="${href}">${t}</a>`;
const mail = `<a class="link" href="mailto:${EMAIL}">${EMAIL}</a>`;
const dash = (items, cls = "") => `<ul class="dash-list ${cls}">${items.map((t) => `<li>${t}</li>`).join("")}</ul>`;
// A section of running text on an inner page: the bar's label is its heading
const textSection = (id, n, label, right, inner) => sectionOpen(id) + bar(n, label, right, "h2") + `<div class="gutter py-14 md:py-20"><div class="prose">${inner}</div></div>` + sectionClose;

// ---------- Top bar ----------
const NAV = [["PragmaMT", "/model/"], ["Docs", "/docs/"], ["Research", "/research/"], ["About", "/about/"]];
// The button at the right of the top bar. The online demo isn't open yet, so it leads to the setup steps.
// When the demo opens, set DEMO_OPEN to true and it becomes "Try PragmaMT" again.
const DEMO_OPEN = false;
const CTA = DEMO_OPEN ? ["Try PragmaMT", "/try/"] : ["Get PragmaMT", "/docs/#setup"];
const here = (href, path) => (href === path ? ' aria-current="page"' : "");
const navLink = ([t, href], path) => `<li class="flex items-stretch"><a class="nav-link group flex h-full items-center px-2.5 hud-label whitespace-nowrap text-muted hover:text-ink" href="${href}"${here(href, path)}><span class="flex items-center gap-1.5 px-1.5 py-0.5 group-hover:bg-invert-bg group-hover:text-invert-fg">${t}</span></a></li>`;
const themeButton = `<button type="button" data-theme-toggle aria-label="Switch to light theme" class="invert-block flex items-center justify-center text-muted hover:text-invert-fg w-12 border-l border-line"><span data-theme-icon>${icon("sun")}</span></button>`;
const nav = (path) => `
<nav id="site-nav" aria-label="Main" class="sticky top-0 left-0 z-50 w-full border-b border-line bg-bg/90 backdrop-blur-sm">
 <div class="flex h-12 items-stretch justify-between">
  <div class="flex min-w-0 items-stretch">
   <a class="flex items-center gap-2.5 border-r border-line px-4 hover:opacity-70 sm:px-5" href="${path === "/" ? "#hero" : "/"}" aria-label="${path === "/" ? "Arvrita, top of the page" : "Arvrita home"}">${logoSmall("h-7 w-auto")}</a>
   <ul class="hidden h-full items-stretch lg:flex">${NAV.map((l) => navLink(l, path)).join("")}</ul>
  </div>
  <div class="flex shrink-0 items-stretch">
   ${themeButton}
   <a href="${CTA[1]}" class="nav-try ${BTN} duration-150 bg-invert-bg text-invert-fg transition-opacity hover:opacity-85 h-full border-l border-line px-5"${here(CTA[1], path)}>${CTA[0]}</a>
   <div class="flex items-stretch lg:hidden"><button id="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-menu" class="flex w-12 items-center justify-center border-l border-line text-muted hover:bg-invert-bg hover:text-invert-fg"><span class="sr-only">Menu</span>${icon("menu", "h-5 w-5")}</button></div>
  </div>
 </div>
 <div id="mobile-menu" hidden class="border-t border-line lg:hidden"><div class="flex flex-col">${[...NAV, CTA].map(([t, h]) => `<a class="mobile-link group flex hud-label whitespace-nowrap text-muted active:text-ink px-3 py-4" href="${h}"${here(h, path)}><span class="flex items-center px-1.5 py-0.5">${t}</span></a>`).join("")}</div></div>
</nav>`;

// ---------- Side menu (wide screens): side.js makes the names move. The page leaves room for them, so they never cover the text. ----------
// The first name is the page itself: ARVRITA on the home page, the page title everywhere else.
const side = (links, label = "On this page") => `<nav id="side-menu" class="side" aria-label="${label}">${links.map(([t, h]) => `<a href="${h}">${t}</a>`).join("")}</nav>`;

// ---------- Footer ----------
// The brand takes a full row until 64rem, with the three link lists side by side under it (footer rules in src/input.css).
// Labels stay short so no column wraps and stretches the row.
const col = (title, items) => `<nav aria-label="${title}" class="foot-col"><p class="hud-label text-faint">${title}</p><ul class="mt-4 flex flex-col gap-2.5">${items.map(([t, h]) => `<li><a class="text-muted hover:text-ink" href="${h}">${t}</a></li>`).join("")}</ul></nav>`;
const footer = `
<footer class="border-t border-line">
 <div class="side-room"><div class="foot-grid">
  <div class="footer-brand"><a class="inline-flex items-center hover:opacity-70" href="/" aria-label="Arvrita home">${logoFull("h-10 w-auto")}</a><p class="mt-4 max-w-xs leading-relaxed text-muted">The Science of Human Expression</p>
   <a href="mailto:${EMAIL}" class="mt-4 inline-block text-muted hover:text-ink">${EMAIL}</a></div>
  ${col("PragmaMT", [["Overview", "/model/"], ["Try it", "/try/"], ["Docs", "/docs/"], ["Research", "/research/"]])}
  ${col("Open source", [["Hugging Face", HF_ORG], ["GitHub", GITHUB], ["Licences", "/licences/"]])}
  ${col("Company", [["About", "/about/"], ["Contact", "/about/#contact"], ["Privacy", "/privacy/"], ["Terms", "/terms/"]])}
 </div></div>
 <div class="gutter border-t border-line py-4"><p class="hud-label text-faint">© 2026 Arvrita</p></div>
</footer>`;

// ---------- The page around the content ----------
const theme = `<script>document.documentElement.classList.add("js");try{var t=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="dark"}</script>`;
function page({ path, title, description, body, sideLinks, scripts = ["motion", "app", "side"], intro = false, found = true }) {
  const url = SITE_URL + path;
  return `<!doctype html>
<html lang="en"${intro ? " data-intro" : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">${found ? `
<link rel="canonical" href="${url}">` : `
<meta name="robots" content="noindex">`}
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Arvrita">${found ? `
<meta property="og:url" content="${url}">` : ""}
<meta property="og:image" content="${SITE_URL}/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE_URL}/og-image.png">
<meta name="theme-color" content="#0d0e10">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/styles.css">
${theme}
</head>
<body class="antialiased">
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${sprite}</defs></svg>
<a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:bg-invert-bg focus:px-3 focus:py-2 focus:text-invert-fg">Skip to content</a>
${nav(path)}
${sideLinks ? side(sideLinks, path === "/" ? "Sections" : "On this page") : ""}
<main id="main">
${body}
</main>
${footer}
${scripts.map((s) => `<script src="/${s}.js" defer></script>`).join("\n")}
</body>
</html>
`;
}

// The top of an inner page. The title is set like the ARVRITA wordmark, and the side menu takes it along (data-side-title).
const dot = `<span class="inline-block h-1.5 w-1.5 rounded-full bg-accent" style="box-shadow:0 0 8px var(--accent)"></span>`;
const pageHead = ({ kicker, title, lead, sub, actions, after = "", compact = false, side = true }) => `
<section id="top" class="relative">
 <div class="gutter page-head${compact ? " compact" : ""}">
  <p class="hud-label flex items-center gap-2.5 text-muted">${dot}${kicker}</p>
  <div class="page-title-box mt-6"><h1 class="page-title"${side ? " data-side-title" : ""}>${title}</h1></div>
  <p class="mt-6 max-w-3xl text-lg leading-snug text-ink sm:text-xl">${lead}</p>${sub ? `
  <p class="mt-3 max-w-3xl leading-relaxed text-muted">${sub}</p>` : ""}${actions ? `
  <div class="mt-8 ${BUTTONS}">${actions}</div>` : ""}${after}
 </div>
</section>`;

// A list of scores, each with a bar from 0 to 100 (so the lengths are fair). ours = PragmaMT's own row.
const bars = (rows) => `<ul class="bars px-5 py-2 sm:px-8">${rows.map(([who, note, v, ours]) => `<li${ours ? ' class="ours"' : ""}><p class="who">${who}<small>${note}</small></p><p class="val">${v.toFixed(1)}</p><div class="score-bar${ours ? " score-bar-ours" : ""}" aria-hidden="true"><span style="width:${v}%"></span></div></li>`).join("")}</ul>`;

// =====================================================================================================================
// HOME
// =====================================================================================================================
const WORD = "ARVRITA";
// The big wordmark is drawn from the brand kit's own letters (A R V R I T A), one SVG per letter so they can rise in one by one (app.js).
// Units: cap height 100. "gap" is the kit's optical kerning after the letter.
const WM_CAP = 0.7; // cap height as a fraction of the wordmark's font-size
const WM = [{"d":"M0 100 L38 0 H58 L96 100 H76 L69.16 82 H26.84 L20 100 Z M32.92 66 L48 26.32 L63.08 66 Z","adv":96,"gap":12},{"d":"M0 0 H40 A28 28 0 0 1 51.12 53.7 L68.72 100 H48.72 L32 56 H18 V100 H0 Z M18 16 H40 A12 12 0 0 1 40 40 H18 Z","adv":68.72,"gap":6},{"d":"M0 0 H20 L48 73.68 L76 0 H96 L58 100 H38 Z","adv":96,"gap":10},{"d":"M0 0 H40 A28 28 0 0 1 51.12 53.7 L68.72 100 H48.72 L32 56 H18 V100 H0 Z M18 16 H40 A12 12 0 0 1 40 40 H18 Z","adv":68.72,"gap":12},{"d":"M0 0 H18 V100 H0 Z","adv":18,"gap":12},{"d":"M0 0 H80 V16 H49 V100 H31 V16 H0 Z","adv":80,"gap":-20},{"d":"M0 100 L38 0 H58 L96 100 H76 L69.16 82 H26.84 L20 100 Z M32.92 66 L48 26.32 L63.08 66 Z","adv":96,"gap":0}];
const wmLetters = WM.map((l) => {
  const u = WM_CAP / 100;
  return `<span class="wm-letter" style="--w:${((l.adv + l.gap) * u).toFixed(4)}em"><svg viewBox="0 0 ${l.adv} 100" style="width:${(l.adv * u).toFixed(4)}em" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="${l.d}"/></svg></span>`;
}).join("");
const hero = `
<section id="hero" class="relative">
 <div class="relative flex min-h-[calc(100svh-3rem)] flex-col">
  <div class="gutter relative flex flex-col pt-8 md:pt-10">
   <p class="hud-label flex items-center gap-2.5 text-muted">${dot}Speech and language AI</p>
   <div class="pointer-events-none relative mt-6 w-full" style="container-type:inline-size">
    <div id="wordmark" role="img" aria-label="${WORD}" class="relative flex text-ink-strong" style="font-size:clamp(52px,11cqw,136px);height:0.9em">${wmLetters}</div>
   </div>
   <h1 class="relative mt-6 font-display text-2xl font-medium leading-[1.1] tracking-[-0.03em] text-ink-strong sm:text-4xl">Beyond words. <span class="text-muted">Toward understanding.</span></h1>
   <p class="relative mt-4 max-w-3xl text-lg leading-snug text-ink sm:text-xl">We're building AI that hears, understands and speaks the way people really talk.</p>
   <p class="relative mt-3 max-w-3xl leading-relaxed text-muted">Our first model, PragmaMT, is out now. It's free, open source, and runs on your own computer.</p>
   <div class="relative mt-6 flex flex-col gap-3 max-sm:*:w-full sm:flex-row sm:flex-wrap"><a href="/model/" class="${btnPrimary}">Meet PragmaMT</a><a class="${btnSecondary}" href="#mission">What we're building</a></div>
  </div>
  <!-- A moving voice wave, drawn by hero.js. It's decoration only: no words. Example translations are on the PragmaMT page. -->
  <div id="hero-signal" class="relative mt-4 min-h-[220px] w-full flex-1" aria-hidden="true">
   <canvas id="hero-canvas" class="viz-canvas absolute inset-0"></canvas>
  </div>
 </div>
</section>`;

// ---------- 01 Mission: where Arvrita is going, and how far it has got. Only step 2 exists; the others say "Planned" until they ship. ----------
const plan = [
  ["Speech to text", "Writes down what people say, even when they switch languages mid-sentence.", false],
  ["Translation", `Our first model, ${link("/model/", "PragmaMT")}, turns everyday messages into English, even when they're typed in English letters.`, true],
  ["Text to speech", "Reads text aloud in a natural voice, in the tone it was meant.", false],
];
const mission = sectionOpen("mission") + bar("01", "Mission", "1 of 3 out") + `
<div class="gutter py-14 md:py-20"><h2 class="h-sec max-w-3xl" data-reveal>From voice to meaning, <span class="quiet">and back.</span></h2><p class="${LEAD}" data-reveal style="--i:1">Our long-run work is speech: models that turn what people say into text, and text back into a natural voice. In between is meaning, what someone actually meant. That's where we started.</p></div>
<div class="side-room"><ol class="grid gap-px border-t border-line bg-line md:grid-cols-3">${plan.map(([t, p, out], i) => `<li class="bg-bg p-6 md:p-8${out ? " plan-now" : ""}"><div data-reveal style="--i:${i}"><div class="flex items-center justify-between gap-4"><p class="hud-label text-faint">Step ${i + 1}</p><p class="hud-label ${out ? "flex items-center gap-2 text-accent-ink" : "text-faint"}">${out ? `${dot}Out now` : "Planned"}</p></div><h3 class="h-sub mt-6">${t}</h3><p class="mt-2 leading-relaxed text-muted">${p}</p></div></li>`).join("")}</ol></div>` + sectionClose;

// ---------- 02 PragmaMT ----------
// Example messages, shown on the PragmaMT page (Examples and Limits), not on the home page.
// Every translation here is real output from PragmaMT-4B-v0.1-Q4_K_M.gguf, word for word. None of these messages are in our tests.
const examples = [
  ["Telugu, in English letters", "te-Latn", "nenu repu office ki raalenu, konchem fever ga undi", "I can't come to office tomorrow, I have a little fever."],
  ["Hindi, in English letters", "hi-Latn", "mummy ne bola ghar jaldi aana", "mummy said to come home early"],
  ["Russian", "ru", "Я завтра не приду.", "I won't come tomorrow."],
  ["Spanish", "es", "Hoy no puedo, mejor mañana.", "I can't do it today, let's do it tomorrow."],
  ["Telugu, in English letters", "te-Latn", "nuvvu cheppindi naaku artham kaaledu 😅", "I didn't understand what you said 😅"],
];
const mistake = ["Telugu, in English letters", "te-Latn", "intiki vellaka call chestha", "Call home", "I'll call after I get home."];
const typed = (lang, code, text) => `<p class="hud-label text-faint">${lang}</p><p class="mt-2 font-display text-lg leading-snug tracking-[-0.01em] text-ink" lang="${code}" translate="no">${text}</p>`;
const mistakeItem = `${typed(...mistake)}<p class="mt-1 text-muted">${mistake[3]}</p><p class="mt-3 text-sm leading-snug text-ink">It got this one wrong. It should say: ${mistake[4]}</p>`;
// The home page shows no example messages (they're on the PragmaMT page), and names no other model: the score card
// says "best other open model". It's Qwen3.5-4B at 74.9, the best of the six open models on the research page.
const homeScore = [["PragmaMT", "the 2.8 GB file you download", 83.6, true], ["Best other open model", "the best of six we tested", 74.9]];
const pragma = sectionOpen("pragmamt") + bar("02", "PragmaMT", "Version 0.1, December 2026") + `
<div class="gutter grid gap-10 py-14 md:py-20 lg:grid-cols-12 lg:gap-16">
 <div class="lg:col-span-5">
  <h2 class="h-sec h-name" data-reveal>PragmaMT</h2>
  <p class="mt-5 max-w-md font-display text-xl leading-snug tracking-[-0.02em] text-ink" data-reveal style="--i:1">Our first model: a small translator for the way people really text.</p>
  <ul class="mt-6 flex flex-wrap gap-2" data-reveal style="--i:2">${["Free", "Works offline", "Text only"].map(tag).join("")}</ul>
  ${para("It turns messages in ten languages into English: Arabic, Chinese, French, Hindi, Japanese, Korean, Portuguese, Russian, Spanish and Telugu.", 3)}
  ${para("Telugu and Hindi can also be typed in English letters, the way many people text. That's where it does best.", 4)}
  ${para("The name comes from pragmatics: the study of what people mean, not just what they say.", 5)}
  <div class="mt-8 ${BUTTONS}" data-reveal><a class="${btnPrimary}" href="${MODEL}">${icon("arrow-down")}Download the model</a><a class="${btnSecondary}" href="/model/">More about PragmaMT</a></div>
 </div>
 <div class="lg:col-span-7 lg:pt-3">
  ${card("100 chat messages", "Open models", bars(homeScore) + `<p class="border-t border-line px-5 py-4 text-sm leading-relaxed text-muted sm:px-8">Telugu typed in English letters, scored with COMET-22 from 0 to 100. ${link("/research/", "All the scores")}, including where we lose.</p>`)}
  <div class="mt-8 border-t border-line pt-5" data-reveal><p class="hud-label text-faint">Status</p><p class="status status-tested mt-3 max-w-xl text-sm leading-relaxed text-ink"><span>Version 0.1, an early release. It sometimes loses a "not" or gets a name, date or number wrong, so don't rely on it for medical, legal or safety messages.</span></p></div>
 </div>
</div>` + sectionClose;

// ---------- 03 Approach ----------
const principles = [
  ["A", "Open by default", "We publish our code, models and scores, including the tests where we lose. PragmaMT is Apache-2.0: free to use, change and share."],
  ["B", "Private by design", "PragmaMT runs on your own computer, so your messages stay there. This website has no cookies and no tracking."],
  ["C", "Support, not substitute", "Our models help you follow a conversation. When a mistake could hurt someone, ask a person who speaks the language."],
];
const approach = sectionOpen("approach") + bar("03", "Approach", "How we build") + `
<div class="gutter py-14 md:py-20"><h2 class="h-sec max-w-3xl" data-reveal>Practical systems. <span class="quiet">Open research.</span></h2><p class="${LEAD}" data-reveal style="--i:1">We want computers to get what people mean, not just the words they say.</p></div>
<div class="side-room"><div class="grid gap-px border-t border-line bg-line md:grid-cols-3">${principles.map(([k, t, p], i) => `<article class="bg-bg p-6 md:p-8"><div data-reveal style="--i:${i}"><p class="hud-label text-faint">${k}</p><h3 class="h-sub mt-6">${t}</h3><p class="mt-2 leading-relaxed text-muted">${p}</p></div></article>`).join("")}</div></div>` + sectionClose;

// ---------- 04 Contact ----------
const contact = sectionOpen("contact") + `
<div class="gutter sign-off flex flex-col items-start">
 <p class="hud-label text-faint" data-reveal>04 <span class="mx-2">/</span> Contact</p>
 <h2 class="h-end mt-6" data-reveal style="--i:1">Beyond words.<br> <span class="quiet">Toward understanding.</span></h2>
 <p class="mt-6 max-w-lg text-lg leading-relaxed text-muted" data-reveal style="--i:2">If you work on speech, translation or how people communicate, we'd like to hear from you.</p>
 <div class="mt-9 ${BUTTONS}" data-reveal style="--i:3"><a href="mailto:${EMAIL}" class="${btnPrimary}">${icon("mail")}Get in touch</a><a href="${GITHUB}" class="${btnSecondary}">${icon("git-branch")}Follow the research</a></div>
</div>` + sectionClose;

const home = page({
  path: "/", intro: true,
  title: "Arvrita | Speech and language AI",
  description: "Arvrita is building speech and language AI for the way people really talk. Its first model, PragmaMT, turns messages in ten languages into English, including Telugu and Hindi typed in English letters. It's free and runs on your own computer.",
  sideLinks: [["Arvrita", "#hero"], ["Mission", "#mission"], ["PragmaMT", "#pragmamt"], ["Approach", "#approach"], ["Contact", "#contact"]],
  scripts: ["motion", "app", "hero", "side"],
  body: [hero, mission, pragma, approach, contact].join("\n"),
});

// =====================================================================================================================
// MODEL
// =====================================================================================================================
const specs = [["Version", "0.1, an early release"], ["Built on", "Qwen3.5-4B"], ["File", "2.8 GB, 4-bit GGUF"], ["Runs with", "llama.cpp"], ["Translates into", "English"], ["Licence", "Apache-2.0"]];
const strengths = [
  ["Its strength", "Telugu in English letters", "Tenglish. On 100 chat messages it scores 83.6, against 74.9 for Qwen3.5-4B, the model it's built on."],
  ["Also reads", "Hindi in English letters", "Hinglish. We've tested it less, and we don't have a score we trust yet."],
  ["About level", "Ten languages, written the usual way", "Arabic, Chinese, French, Hindi, Japanese, Korean, Portuguese, Russian, Spanish and Telugu. On WMT24++ it averages 82.5, against 82.4 for Qwen3.5-4B."],
];
const limits = [
  `It sometimes loses a "not", which flips what a message means.`,
  "It can get a name, date or number wrong.",
  "It only translates into English.",
  "It's made for messages and short paragraphs. Longer text gets cut off, and our tool tells you when that happens.",
  "It reads text only: no voice, no pictures.",
];
const making = [
  ["Start from Qwen3.5-4B", "An open model from Alibaba's Qwen team, under Apache-2.0."],
  ["Teach it to translate", "About 160,000 translation examples, trained with LoRA, a light way to adjust a big model."],
  ["Teach it what not to do", "Pairs of right and wrong translations, so it loses fewer negations."],
  ["Mix and shrink", "A weighted mix of two of our trained versions, squeezed to 4 bits: 2.8 GB."],
];
const modelPage = page({
  path: "/model/",
  title: "PragmaMT, a translation model | Arvrita",
  description: "PragmaMT is a small, free translation model that runs on your own computer. It turns ten languages into English and is best at Telugu typed in English letters.",
  sideLinks: [["PragmaMT", "#top"], ["Examples", "#examples"], ["Languages", "#languages"], ["Limits", "#limits"], ["Training", "#training"], ["Files", "#files"]],
  body: [
    pageHead({
      kicker: "Version 0.1, an early release", title: "PragmaMT",
      lead: "A small translation model for the way people really text.",
      sub: "It turns messages in ten languages into English, and it's best at Telugu typed in English letters. It's free, and it runs on your own computer, so your messages stay there.",
      actions: `<a href="${MODEL}" class="${btnPrimary}">${icon("arrow-down")}Download the model</a><a href="/docs/" class="${btnSecondary}">Set it up</a>`,
      after: `<dl class="specs mt-10 max-w-3xl" data-reveal>${specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`,
    }),
    sectionOpen("examples") + bar("01", "Examples", "Real output") + `
<div class="gutter grid gap-10 py-14 md:py-20 lg:grid-cols-12 lg:gap-16">
 <div class="lg:col-span-5">
  <h2 class="h-sec" data-reveal>Real messages, <span class="quiet">as people type them.</span></h2>
  <p class="mt-5 max-w-xl leading-relaxed text-muted" data-reveal style="--i:1">Each English line is what the file you download wrote back, unedited. None of these messages are in our tests.</p>
  <p class="mt-5 max-w-xl leading-relaxed text-muted" data-reveal style="--i:2">To translate your own, ${link("/docs/", "set it up")} on your computer. It takes five steps.</p>
 </div>
 <div class="lg:col-span-7 lg:pt-3">${card("Real translations", "Word for word", `
  <ul>${examples.map(([lang, code, text, out], i) => `<li class="${i ? "border-t border-line " : ""}px-5 py-5 sm:px-8">${typed(lang, code, text)}<p class="mt-1 text-accent-ink">${out}</p></li>`).join("")}</ul>`)}</div>
</div>` + sectionClose,
    sectionOpen("languages") + bar("02", "Languages", "Into English only") + `
<div class="gutter py-14 md:py-20">
 <h2 class="h-sec max-w-3xl" data-reveal>What it reads, <span class="quiet">and how well.</span></h2>
 <p class="${LEAD}" data-reveal style="--i:1">Compared with Qwen3.5-4B, the model it's built on. The numbers are COMET-22 scores, from 0 to 100.</p>
 <ul class="rows mt-10 max-w-5xl">${strengths.map(([k, t, p], i) => `<li data-reveal style="--i:${i}"><p class="step-no">${k}</p><div><h3 class="h-sub">${t}</h3><p class="mt-2 max-w-2xl leading-relaxed text-muted">${p}</p></div></li>`).join("")}</ul>
 <p class="mt-6 text-muted" data-reveal>${link("/research/", "All the scores")}, with the other models we tested.</p>
</div>` + sectionClose,
    sectionOpen("limits") + bar("03", "Limits", "Know them first") + `
<div class="gutter grid gap-10 py-14 md:py-20 lg:grid-cols-12 lg:gap-16">
 <div class="lg:col-span-5">
  <h2 class="h-sec" data-reveal>Where it goes wrong.</h2>
  <p class="mt-5 max-w-xl leading-relaxed text-muted" data-reveal style="--i:1">It's an early release. Don't rely on it for medical, legal or safety messages, and check anything important with a person who speaks the language.</p>
  ${dash(limits, "mt-6 max-w-xl leading-relaxed text-muted")}
 </div>
 <div class="lg:col-span-7 lg:pt-3">${card("A real mistake", "Version 0.1", `<div class="px-5 py-6 sm:px-8">${mistakeItem}</div>`)}</div>
</div>` + sectionClose,
    sectionOpen("training") + bar("04", "How it was made", "Four steps") + `
<div class="gutter py-14 md:py-20">
 <h2 class="h-sec max-w-3xl" data-reveal>How we made it.</h2>
 <p class="${LEAD}" data-reveal style="--i:1">PragmaMT is Qwen3.5-4B with extra training. The training data and its licences are on the ${link("/licences/#data", "licences page")}.</p>
</div>
<div class="side-room"><ol class="cols cols-4 border-t border-line">${making.map(([t, p], i) => `<li class="p-6 md:p-8"><div data-reveal style="--i:${i}"><p class="hud-label text-faint">Step ${i + 1}</p><h3 class="h-sub mt-6">${t}</h3><p class="mt-2 leading-relaxed text-muted">${p}</p></div></li>`).join("")}</ol></div>` + sectionClose,
    sectionOpen("files") + bar("05", "Files", "On Hugging Face") + `
<div class="gutter py-14 md:py-20">
 <h2 class="h-sec max-w-3xl" data-reveal>Get the file.</h2>
 <p class="${LEAD}" data-reveal style="--i:1">One file, for ${link(LLAMA, "llama.cpp")}. The ${link("/docs/", "docs")} show how to run it, and how to use it from other apps.</p>
 <div class="table-box mt-10" data-reveal><table class="data-table stack">
  <thead><tr><th scope="col">File</th><th scope="col">Size</th><th scope="col">SHA-256</th></tr></thead>
  <tbody><tr><th scope="row"><a href="${MODEL}">${FILE}</a></th><td data-label="Size">2.78 GB</td><td data-label="SHA-256"><span class="code hash">${SHA256}</span></td></tr></tbody>
 </table></div>
 <div class="table-box mt-6" data-reveal><table class="data-table stack">
  <thead><tr><th scope="col">Version</th><th scope="col">Released</th><th scope="col">What changed</th></tr></thead>
  <tbody><tr><th scope="row">0.1</th><td data-label="Released">December 2026</td><td data-label="What changed">First release.</td></tr></tbody>
 </table></div>
</div>` + sectionClose,
  ].join("\n"),
});

// =====================================================================================================================
// DOCS (keep these the same as the README in Arvrita/PragmaMT)
// =====================================================================================================================
const docSteps = [
  ["Install llama.cpp", `It's a free program that runs AI models on your computer. On a Mac, ${link("https://brew.sh", "Homebrew")} can install it:`, cmd("brew install llama.cpp"), `On Windows or Linux, follow the install guide on ${link(LLAMA, "llama.cpp's GitHub page")}.`],
  ["Download the model", `Get ${code(FILE)} (2.8 GB) from ${link(MODEL, "our Hugging Face page")}. To check the download, run this in its folder:`, cmd(`shasum -a 256 ${FILE}`), `It should print ${code(SHA256)}.`],
  ["Start the model", "From the same folder, start it and leave the window open:", cmd(`llama-server -m ${FILE} --jinja --ctx-size 2048`), "It's ready when it says it's listening."],
  ["Get our code", "Open a second terminal window and download the code from GitHub:", cmd(`git clone ${CODE}.git && cd PragmaMT`), "There's nothing else to install. It needs Python 3, which Macs come with."],
  ["Translate", "Give it a message and say what language it's in:", cmd(`python3 pragmamt.py "nenu repu office ki raalenu, konchem fever ga undi" --from tenglish`), "It prints: I can't come to office tomorrow, I have a little fever."],
];
const faq = [
  ["It says no model is running", `Start llama-server first (step 3) and leave that window open. If it runs on another port, add ${code("--url")}, for example ${code("--url http://127.0.0.1:8081")}.`],
  ["It says the translation is cut off", "PragmaMT is made for messages and short paragraphs. Translate long text in smaller pieces."],
  ["It says the model refused the text", `The text is probably too long for ${code("--ctx-size 2048")}. Try a shorter piece.`],
  ["Does it work on Windows or Linux?", "llama.cpp runs on both, and pragmamt.py only needs Python 3. We've only tested on a Mac with Apple silicon, so tell us how it goes."],
  ["Does it need the internet?", "Only for the downloads. After that, everything runs on your computer. The optional Telugu-script converter downloads its own model the first time you use it."],
  ["Something else?", `Open an issue on ${link(`${CODE}/issues`, "GitHub")}, or email ${mail}. Leave out anything private.`],
];
const docsPage = page({
  path: "/docs/",
  title: "Set up PragmaMT | Arvrita",
  description: "Run PragmaMT on your own computer with llama.cpp, then translate from the terminal, from Python or from another app.",
  sideLinks: [["Docs", "#top"], ["Setup", "#setup"], ["Languages", "#languages"], ["Python", "#python"], ["Apps", "#apps"], ["Script", "#script"], ["Help", "#help"]],
  body: [
    pageHead({
      kicker: "Tested on a Mac with Apple silicon", title: "Docs",
      lead: "Set up PragmaMT on your own computer, then translate from the terminal, from Python or from another app.",
      sub: "You need about 3 GB of free space and a little typing in the terminal. After the downloads, it works offline.",
      actions: `<a href="${MODEL}" class="${btnPrimary}">${icon("arrow-down")}Download the model</a><a href="${CODE}" class="${btnSecondary}">${icon("git-branch")}Code on GitHub</a>`,
    }),
    sectionOpen("setup") + bar("01", "Set it up", "Five steps", "h2") + `
<div class="gutter py-14 md:py-20"><ol class="rows max-w-5xl">${docSteps.map(([t, p, c, after], i) => `<li><p class="step-no">Step ${i + 1}</p><div class="prose"><h3 class="h-sub">${t}</h3><p>${p}</p>${c}<p>${after}</p></div></li>`).join("")}</ol></div>` + sectionClose,
    sectionOpen("languages") + bar("02", "Languages", "For --from", "h2") + `
<div class="gutter py-14 md:py-20">
 <p class="max-w-2xl leading-relaxed text-muted">Pick the language the message is in. The translation is always English. If you use another app, put the name from the last column into the system prompt.</p>
 <div class="table-box mt-8 max-w-5xl"><table class="data-table stack">
  <thead><tr><th scope="col">You type</th><th scope="col">--from</th><th scope="col">Name in the system prompt</th></tr></thead>
  <tbody>${LANGUAGES.map(([t, from, name]) => `<tr><th scope="row">${t}</th><td data-label="--from"><span class="code">${from}</span></td><td data-label="System prompt">${name}</td></tr>`).join("")}</tbody>
 </table></div>
</div>` + sectionClose,
    textSection("python", "03", "From Python", "Same folder", `
<p>${code("pragmamt.py")} works as a module too. ${code("translate()")} gives back the English, and whether it was cut off:</p>
${block(`from pragmamt import translate\n\nenglish, cut_off = translate("kal main nahi aa paunga yaar", "hinglish")`)}
<p>The second argument takes the same names as ${code("--from")}. If llama-server runs somewhere else, pass ${code('url="http://127.0.0.1:8081"')}.</p>`),
    textSection("apps", "04", "Other apps", "Any chat API", `
<p>llama-server speaks the same chat API as many other tools, so any app that can talk to it can use PragmaMT. Set three things:</p>
<ul><li><strong>Thinking off.</strong> With llama-server, send ${code('"chat_template_kwargs": {"enable_thinking": false}')}.</li><li><strong>Temperature 0.</strong></li><li><strong>This system prompt</strong>, with the language's name from the ${link("#languages", "table above")}:</li></ul>
${block(PROMPT("Tenglish (Romanized Telugu mixed with English)"))}
<p>Keep the wording as it is. It's what the model was trained on, and other wordings give worse translations.</p>
<p>For example, with curl:</p>
${block(`curl http://127.0.0.1:8080/v1/chat/completions \\\n  -H "Content-Type: application/json" \\\n  -d '{"temperature": 0, "chat_template_kwargs": {"enable_thinking": false},\n       "messages": [\n         {"role": "system", "content": "${PROMPT("Hinglish (Romanized Hindi mixed with English)")}"},\n         {"role": "user", "content": "kal main nahi aa paunga yaar"}]}'`)}`),
    textSection("script", "05", "Telugu script first", "Optional", `
<p>${link("https://github.com/AI4Bharat/IndicXlit", "IndicXlit")} can rewrite Tenglish in Telugu script before the model reads it. On our 100 chat messages, that lifts PragmaMT from 83.6 to 86.4. Plain Qwen3.5-4B gains even more (74.9 to 87.2), so with this step the two are about level.</p>
<p>It needs its own Python 3.10 setup. With ${link("https://docs.astral.sh/uv/", "uv")}, from the PragmaMT folder:</p>
${block(`uv venv --python 3.10 converter\nuv pip install --python converter/bin/python --no-deps -r converter-requirements.txt\nuv pip install --python converter/bin/python --no-deps --no-build-isolation "git+https://github.com/facebookresearch/fairseq@v0.12.2"`)}
<p>Then add ${code("--converter")}:</p>
${block(`python3 pragmamt.py "nenu repu office ki raalenu" --from tenglish --converter converter/bin/python`)}
<p>The first run downloads IndicXlit's model. We've only set this up on one Mac, so the steps may need a tweak on yours.</p>`),
    sectionOpen("help") + bar("06", "Help", "Common problems", "h2") + `
<div class="gutter py-14 md:py-20"><div class="faq max-w-3xl">${faq.map(([q, a]) => `<details><summary>${q}${icon("chevron-down")}</summary><div class="answer prose"><p>${a}</p></div></details>`).join("")}</div></div>` + sectionClose,
  ].join("\n"),
});

// =====================================================================================================================
// RESEARCH: our test results so far (every number here is in the README or the research logs; bars run from 0 to 100)
// =====================================================================================================================
const chatTyped = [
  ["Claude Opus 5.5", "big hosted model, through its API", 92.2],
  ["PragmaMT", "4-bit, the file you download", 83.6, true],
  ["Qwen3.5-4B", "full size, the model PragmaMT is built on", 74.9],
  ["TranslateGemma 4B", "4-bit", 71.9],
  ["Aya Expanse 8B", "4-bit", 70.3],
  ["HY-MT1.5 7B", "4-bit", 66.9],
  ["Sarvam-Translate", "4-bit", 63.2],
  ["IndicTrans2 1B", "made for Indian languages", 59.7],
];
const chatConverted = [
  ["Qwen3.5-4B", "full size", 87.2],
  ["PragmaMT", "4-bit, the file you download", 86.4, true],
  ["TranslateGemma 4B", "4-bit", 86.4],
  ["Qwen3.5-4B", "4-bit", 85.5],
  ["IndicTrans2 1B", "made for Indian languages", 83.6],
  ["HY-MT1.5 7B", "4-bit", 74.4],
  ["Aya Expanse 8B", "4-bit", 59.2],
];
const in22 = [
  ["Typed in English letters", [["PragmaMT", "full size", 79.1, true], ["TranslateGemma 4B", "4-bit", 61.4], ["Qwen3.5-4B", "full size", 54.9]]],
  ["Converted to Telugu script", [["TranslateGemma 4B", "4-bit", 85.5], ["IndicTrans2 1B", "", 85.3], ["PragmaMT", "full size", 84.7, true], ["Qwen3.5-4B", "full size", 84.3]]],
  ["Telugu script, as published", [["IndicTrans2 1B", "", 87.6], ["TranslateGemma 4B", "4-bit", 87.4], ["PragmaMT", "full size", 87.0, true], ["Qwen3.5-4B", "full size", 86.9]]],
];
const wmt = [["Arabic", 77.9, 77.7], ["Chinese", 82.5, 82.6], ["French", 83.6, 83.5], ["Hindi", 83.4, 83.4], ["Japanese", 82.3, 82.3], ["Korean", 83.0, 83.2], ["Portuguese", 84.5, 84.5], ["Russian", 79.6, 79.6], ["Spanish", 84.5, 84.3], ["Telugu", 83.9, 83.4]];
const diff = (a, b) => { const d = Math.round((a - b) * 10) / 10; return d > 0 ? `+${d.toFixed(1)}` : d < 0 ? `−${(-d).toFixed(1)}` : "0.0"; };
const note = (t) => `<li class="border-t border-line py-4"><p class="status status-alpha leading-relaxed text-muted"><span>${t}</span></p></li>`;
const researchPage = page({
  path: "/research/",
  title: "Research | Arvrita",
  description: "Our test results so far: how PragmaMT does on chat messages, everyday sentences and ten languages, next to other models, including where it loses.",
  sideLinks: [["Research", "#top"], ["Messages", "#chat"], ["Sentences", "#in22"], ["Languages", "#languages"], ["Method", "#method"]],
  body: [
    pageHead({
      kicker: "COMET-22, from 0 to 100, higher is better", title: "Research",
      lead: "Our test results so far: how PragmaMT does on three tests, next to other models, including where it loses.",
      sub: "COMET-22 is an automatic score. It compares each translation with one a person made.",
      actions: `<a href="${CODE}/tree/main/bench" class="${btnSecondary}">${icon("git-branch")}Test scripts on GitHub</a>`,
    }),
    sectionOpen("chat") + bar("01", "100 chat messages", "Telugu in English letters") + `
<div class="gutter py-14 md:py-20">
 <h2 class="h-sec max-w-3xl" data-reveal>Chat messages, <span class="quiet">the way people type them.</span></h2>
 <p class="${LEAD}" data-reveal style="--i:1">100 messages in Telugu typed in English letters, written by hand for this test. We'll publish them later. Each model read them as typed, and again after a tool rewrote them in Telugu script.</p>
 <div class="mt-10 grid gap-6 md:grid-cols-2">${card("As typed", "8 systems", bars(chatTyped))}${card("Telugu script first", "7 systems", bars(chatConverted))}</div>
 <ul class="mt-8 max-w-3xl">${note("Big hosted models are well ahead. Claude Opus 5.5 scores 92.2 on the messages as typed.")}${note("Convert the messages to Telugu script first, and plain Qwen3.5-4B does about as well as PragmaMT: 87.2 at full size and 85.5 at 4 bits, against 86.4.")}</ul>
</div>` + sectionClose,
    sectionOpen("in22") + bar("02", "1,503 everyday sentences", "IN22-Conv") + `
<div class="gutter py-14 md:py-20">
 <h2 class="h-sec max-w-3xl" data-reveal>Everyday sentences, <span class="quiet">three ways.</span></h2>
 <p class="${LEAD}" data-reveal style="--i:1">IN22-Conv is a public test of everyday conversation, from AI4Bharat. We respelled its Telugu in English letters and scored each model three ways.</p>
 <div class="trio mt-10">${in22.map(([t, rows]) => card(t, "", bars(rows))).join("")}</div>
 <ul class="mt-8 max-w-3xl">${note("This test favours us. The same tool respelled these sentences and some of our training data.")}${note("In Telugu script, as the test was published, IndicTrans2 is still best.")}</ul>
</div>` + sectionClose,
    sectionOpen("languages") + bar("03", "Ten languages", "WMT24++") + `
<div class="gutter py-14 md:py-20">
 <h2 class="h-sec max-w-3xl" data-reveal>Ten languages, <span class="quiet">written the usual way.</span></h2>
 <p class="${LEAD}" data-reveal style="--i:1">WMT24++ has 926 sentences per language: social media posts, stories, news and speech. Here PragmaMT is level with the model it's built on. Both are full size.</p>
 <div class="table-box mt-10 max-w-3xl" data-reveal><table class="data-table fit">
  <thead><tr><th scope="col">Language</th><th scope="col" class="num">PragmaMT</th><th scope="col" class="num">Qwen3.5-4B</th><th scope="col" class="num extra">Difference</th></tr></thead>
  <tbody>${wmt.map(([l, a, b]) => `<tr><th scope="row">${l}</th><td class="num ours">${a.toFixed(1)}</td><td class="num">${b.toFixed(1)}</td><td class="num extra">${diff(a, b)}</td></tr>`).join("")}</tbody>
  <tfoot><tr><th scope="row">Average</th><td class="num">82.5</td><td class="num">82.4</td><td class="num extra">+0.1</td></tr></tfoot>
 </table></div>
 <ul class="mt-8 max-w-3xl">${note("Hinglish isn't here. We've tested it less, and we don't have a score we trust yet.")}</ul>
</div>` + sectionClose,
    textSection("method", "04", "How we test", "Rerun it yourself", `
<p>Every score here is ${link("https://huggingface.co/Unbabel/wmt22-comet-da", "COMET-22")}, shown from 0 to 100. It compares each translation with one a person made, and reads the original sentence too.</p>
<p>For IN22, COMET always reads the original Telugu-script sentence, even when a model read it in English letters. That way every model is judged against the same thing.</p>
<p>The small note under each name says how it ran. 4-bit means squeezed the same way as the PragmaMT file you download; full size means not squeezed.</p>
<p>Automatic scores can miss a single lost "not", which flips what a message means. That's why we list the ${link("/model/#limits", "limits")} next to the numbers.</p>
<p>The scripts to rerun the IN22 test are in ${link(`${CODE}/tree/main/bench`, "bench/ on GitHub")}. We'll publish the 100 chat messages later.</p>`),
  ].join("\n"),
});

// =====================================================================================================================
// ABOUT
// =====================================================================================================================
const howWeWork = [
  ["A", "Open by default", `The code and the model are Apache-2.0. Every dataset we trained on is listed with its licence, and you can rerun our public test. ${link("/licences/", "Licences")}`],
  ["B", "Private by design", `PragmaMT runs on your computer, so your messages stay there. This website has no cookies, no analytics and no ads. ${link("/privacy/", "Privacy")}`],
  ["C", "Support, not substitute", "Our models help you follow a conversation. When a mistake could hurt someone, ask a person who speaks the language."],
];
const contactWays = [
  ["Questions and ideas", `Email ${mail}.`],
  ["Bugs and wrong translations", `Open an issue on ${link(`${CODE}/issues`, "GitHub")} with the message, the language and what you expected. Leave out anything private.`],
  ["Security problems", `Email ${mail} with "Security" in the subject. Please don't post it in public.`],
];
// At a glance: company facts only. No names and no location.
const glance = [
  ["Focus", "Speech and language AI"],
  ["First model", link("/model/", "PragmaMT")],
  ["Released", "December 2026"],
  ["Next", "Speech to text and text to speech"],
  ["Licence", "Apache-2.0"],
  ["Contact", `<a class="link" href="mailto:${EMAIL}">${EMAIL.replace("@", "@<wbr>")}</a>`],
];
const aboutPage = page({
  path: "/about/",
  title: "About Arvrita",
  description: "Arvrita works on speech and language AI for the way people really talk. Its first model is PragmaMT, a small translator that runs on your own computer.",
  sideLinks: [["About", "#top"], ["Work", "#work"], ["Principles", "#principles"], ["Contact", "#contact"]],
  body: [
    pageHead({
      kicker: "Speech and language AI", title: "About",
      lead: "Arvrita works on AI that hears, understands and speaks the way people really talk.",
      sub: "We've started with text. Our first model, PragmaMT, is free, and it runs on your own computer.",
      after: `<dl class="specs mt-10 max-w-3xl" aria-label="At a glance" data-reveal>${glance.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`,
    }),
    textSection("work", "01", "What we do", "Text first, speech next", `
<p>People don't talk the way textbooks write. They switch languages mid-sentence, type Telugu or Hindi in English letters, and mean more than their words say. Most translation tools learn from formal text, and they stumble on messages like these.</p>
<p>Our long-run work is speech: turning what people say into text, and text back into a natural voice. In between sits meaning, so that's where we started. PragmaMT is a small model that runs on a laptop and translates everyday messages into English, from ten languages and from Telugu and Hindi typed in English letters. On chat messages in Telugu typed in English letters, it scores higher than every other open model we tested.</p>
<p>We publish the code, the model and the scores, including the tests where it loses. See the ${link("/model/", "model")} and our ${link("/research/", "research")}.</p>`),
    sectionOpen("principles") + bar("02", "How we work", "Three rules", "h2") + `
<div class="side-room"><div class="cols cols-3">${howWeWork.map(([k, t, p], i) => `<article class="p-6 md:p-8"><div data-reveal style="--i:${i}"><p class="hud-label text-faint">${k}</p><h3 class="h-sub mt-6">${t}</h3><p class="mt-2 leading-relaxed text-muted">${p}</p></div></article>`).join("")}</div></div>` + sectionClose,
    sectionOpen("contact") + bar("03", "Contact", "Email or GitHub", "h2") + `
<div class="side-room"><div class="cols cols-3">${contactWays.map(([t, p], i) => `<article class="p-6 md:p-8"><div data-reveal style="--i:${i}"><h3 class="h-sub">${t}</h3><p class="mt-2 leading-relaxed text-muted">${p}</p></div></article>`).join("")}</div></div>` + sectionClose,
  ].join("\n"),
});

// =====================================================================================================================
// LICENCES (the same facts as CREDITS.md in Arvrita/PragmaMT)
// =====================================================================================================================
const data = [
  [link("https://tatoeba.org", "Tatoeba"), "via " + link("https://opus.nlpl.eu", "OPUS"), "Tatoeba contributors", "CC-BY 2.0 FR", "Everyday sentences in many languages"],
  [link("https://doi.org/10.5281/zenodo.3605597", "PHINC"), "", "Srivastava and Singh", "CC-BY-4.0", "Hinglish"],
  [link("https://github.com/alexa/massive", "MASSIVE 1.1"), "", "Amazon", "CC-BY-4.0", "Short everyday requests"],
  [link("https://github.com/AI4Bharat/IndicTrans2", "BPCC"), "Daily, Wiki, MASSIVE", "AI4Bharat", "CC-BY-4.0", "Telugu"],
  ["BPCC", "mined part", "AI4Bharat", "CC0", "Telugu"],
  [link("https://github.com/google-research-datasets/dakshina", "Dakshina"), "v1.0, Telugu spelling list", "Google Research", "CC BY-SA 4.0", "Respelling Telugu in English letters"],
  [link("https://huggingface.co/datasets/openlanguagedata/flores_plus", "FLORES+"), "dev split", "Open Language Data Initiative", "CC BY-SA 4.0", "Sentences for the model to practise on"],
];
const tools = [
  [link("https://huggingface.co/datasets/ai4bharat/IN22-Conv", "IN22"), "AI4Bharat", "CC-BY-4.0", "Testing"],
  [link("https://huggingface.co/datasets/google/wmt24pp", "WMT24++"), "Google", "Apache-2.0", "Testing"],
  [link("https://huggingface.co/Unbabel/wmt22-comet-da", "COMET-22"), "Unbabel", "Apache-2.0", "Scoring"],
  [link("https://github.com/AI4Bharat/IndicXlit", "IndicXlit"), "AI4Bharat", "MIT", "Converting Tenglish to Telugu script"],
  [link(LLAMA, "llama.cpp"), "ggml-org", "MIT", "Running the model"],
];
const papers = [
  "Gala et al., 2023, <em>IndicTrans2</em>, TMLR (BPCC, IN22)",
  "Srivastava and Singh, 2020, <em>PHINC: A Parallel Hinglish Social Media Code-Mixed Corpus for Machine Translation</em>, W-NUT",
  "FitzGerald et al., 2023, <em>MASSIVE</em>, ACL",
  "Roark et al., 2020, <em>Processing South Asian Languages Written in the Latin Script: the Dakshina Dataset</em>, LREC",
  "NLLB Team, 2022, <em>No Language Left Behind</em>, arXiv:2207.04672 (FLORES)",
  "Madhani et al., 2023, <em>Aksharantar</em>, Findings of EMNLP (IndicXlit)",
  "Rei et al., 2022, <em>COMET-22</em>, WMT",
];
const tableSection = (id, n, label, right, intro, head, rows, outro = "") => sectionOpen(id) + bar(n, label, right, "h2") + `
<div class="gutter py-14 md:py-20">${intro ? `<p class="max-w-2xl leading-relaxed text-muted">${intro}</p>` : ""}
 <div class="table-box${intro ? " mt-8" : ""}"><table class="data-table stack">
  <thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead>
  <tbody>${rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c, i) => `<td data-label="${head[i + 1]}">${c}</td>`).join("")}</tr>`).join("")}</tbody>
 </table></div>${outro ? `<p class="mt-6 max-w-2xl leading-relaxed text-muted">${outro}</p>` : ""}
</div>` + sectionClose;
const licencesPage = page({
  path: "/licences/",
  title: "Licences | Arvrita",
  description: "PragmaMT's code and model are Apache-2.0. Here's what that means, and the data, tools and papers it's built on.",
  sideLinks: [["Licences", "#top"], ["PragmaMT", "#apache"], ["Data", "#data"], ["Tools", "#tools"], ["Papers", "#papers"], ["Website", "#website"], ["Security", "#security"]],
  body: [
    pageHead({
      kicker: "Apache-2.0", title: "Licences",
      lead: "PragmaMT's code and model are free to use, change and share, for work too.",
      sub: "Here's what that means, and the work it's built on. Thank you to everyone who made and shared it.",
    }),
    textSection("apache", "01", "PragmaMT", "Apache-2.0", `
<p>The ${link(CODE, "code on GitHub")} and the ${link(MODEL, "model on Hugging Face")} are both under the Apache License 2.0. So is ${link("https://huggingface.co/Qwen/Qwen3.5-4B", "Qwen3.5-4B")}, the model PragmaMT is built on, made by Alibaba's Qwen team. In short, you can:</p>
<ul><li>use them for anything, including work you're paid for,</li><li>change them and share your changes,</li><li>build them into your own products.</li></ul>
<p>If you share them, keep the licence and the copyright notices, and say what you changed. The licence doesn't let you use our names or logo, and it comes with no warranty.</p>
<p>This is a summary. The licence itself is the ${link(`${CODE}/blob/main/LICENSE`, "full text on GitHub")}.</p>`),
    tableSection("data", "02", "Training data", "Seven sources", "We trained PragmaMT on this data. We changed some of it: we filtered it, and respelled some Telugu and Russian in English letters.", ["What", "Part", "By", "Licence", "Used for"], data),
    tableSection("tools", "03", "Tests and tools", "Five", "", ["What", "By", "Licence", "Used for"], tools),
    textSection("papers", "04", "Papers", "Please cite them", `<ul>${papers.map((p) => `<li>${p}</li>`).join("")}</ul>`),
    textSection("website", "05", "This website", "© 2026 Arvrita", `
<p>The text and images on this site are © 2026 Arvrita. The fonts are ${link("https://github.com/floriankarsten/space-grotesk", "Space Grotesk")}, ${link("https://github.com/rsms/inter", "Inter")} and ${link("https://github.com/JetBrains/JetBrainsMono", "JetBrains Mono")}, all under the SIL Open Font License 1.1, and they load from this site. The icons are from ${link("https://lucide.dev", "Lucide")} (ISC), and the styles are built with ${link("https://tailwindcss.com", "Tailwind CSS")} (MIT).</p>`),
    textSection("security", "06", "Security", "Report it privately", `
<p>If you find a security problem in our code or on this site, email ${mail} with "Security" in the subject. Please don't post it in public until we've fixed it.</p>
<p>Our contact details are also in ${link("/.well-known/security.txt", "security.txt")}.</p>`),
  ].join("\n"),
});

// =====================================================================================================================
// TRY IT. Locally, try.js talks to a demo server on the same address; the live site has none yet, so it shows "not open".
// =====================================================================================================================
// The language picker shows short names; the line under it explains the two that are typed in English letters.
const TRY_LANGS = [
  ["tenglish", "Tenglish", "Telugu typed in English letters, often mixed with English words."],
  ["hinglish", "Hinglish", "Hindi typed in English letters, often mixed with English words."],
  ["telugu", "Telugu", "In Telugu script. For Telugu typed in English letters, pick Tenglish."],
  ["hindi", "Hindi", "In Devanagari. For Hindi typed in English letters, pick Hinglish."],
  ...["Arabic", "Chinese", "French", "Japanese", "Korean", "Portuguese", "Russian", "Spanish"].map((t) => [t.toLowerCase(), t, ""]),
];
const tryExamples = [["Tenglish", "tenglish", "nenu repu office ki raalenu, konchem fever ga undi"], ["Hinglish", "hinglish", "kal main nahi aa paunga yaar"], ["Russian", "russian", "Я завтра не приду."], ["Spanish", "spanish", "Hoy no puedo, mejor mañana."]];
const reasons = [["meaning", "Wrong meaning"], ["detail", "Wrong name, date or number"], ["negation", `Lost a "not"`], ["tone", "Wrong tone"], ["other", "Something else"]];
const tool = `
<div id="try" class="gutter try-wrap" data-state="closed">
 <div data-when="closed" class="relative border border-line bg-bg-raised">${ticks}
  <div class="px-5 py-6 md:p-10">
   <p class="status status-alpha text-lg text-ink"><span>The online demo isn't open yet.</span></p>
   <p class="mt-3 max-w-xl leading-relaxed text-muted">You can run PragmaMT on your own computer today. It takes five steps in the terminal, and your messages never leave your computer.</p>
   <div class="mt-8 ${BUTTONS}"><a href="/docs/" class="${btnPrimary}">Set it up</a><a href="${MODEL}" class="${btnSecondary}">${icon("arrow-down")}Download the model</a></div>
  </div>
 </div>
 <form data-when="open" hidden class="relative border border-line bg-bg-raised" novalidate>${ticks}
  <div class="try-panes">
   <div class="p-5 md:p-8">
    <label for="try-from" class="field-label">Language</label>
    <div class="select-box mt-2"><select id="try-from" class="select" aria-describedby="try-from-help">${TRY_LANGS.map(([v, t, help]) => `<option value="${v}" data-help="${help}">${t}</option>`).join("")}</select>${icon("chevron-down")}</div>
    <p id="try-from-help" class="field-help mt-2">${TRY_LANGS[0][2]}</p>
    <div class="mt-6 flex items-center justify-between gap-4"><label for="try-text" class="field-label">Message</label><span id="try-count" class="counter" aria-live="polite">0 / 500</span></div>
    <textarea id="try-text" class="textarea mt-2" maxlength="500" rows="5" placeholder="Type or paste a message" aria-describedby="try-help try-error" spellcheck="false"></textarea>
    <p id="try-help" class="field-help mt-2">Don't type anything private. Up to 500 characters.</p>
    <p id="try-error" class="field-error mt-2" role="alert" hidden></p>
    <div class="mt-6 flex flex-wrap items-center gap-4"><button type="submit" class="${btnPrimary}">Translate</button><span id="try-keys" class="field-help hidden sm:block"></span></div>
    <div class="mt-8 border-t border-line pt-5"><p class="field-label" id="try-examples-label">Or start from an example</p><div class="mt-3 flex flex-wrap gap-2" role="group" aria-labelledby="try-examples-label">${tryExamples.map(([t, v, text]) => `<button type="button" class="chip" data-example="${v}" data-text="${esc(text)}">${t}</button>`).join("")}</div></div>
   </div>
   <div id="try-pane" class="relative p-5 md:p-8" aria-busy="false">
    <span class="busy-line" aria-hidden="true"></span>
    <div class="flex items-center justify-between gap-4"><p class="field-label">English</p><button type="button" id="try-copy" class="hud-label text-muted hover:text-ink" hidden>Copy</button></div>
    <div id="try-result" class="result mt-3" aria-live="polite"><p class="result-empty">Your translation will show here.</p></div>
    <p id="try-read" class="field-help mt-4" hidden>Read as: <span lang="te" class="text-ink"></span></p>
    <p id="try-meta" class="counter mt-2" hidden></p>
    <div id="try-rate" class="mt-8 border-t border-line pt-5" hidden>
     <p class="field-label" id="try-rate-label">Is this right?</p>
     <div class="mt-3 flex gap-2" role="group" aria-labelledby="try-rate-label"><button type="button" class="chip" data-verdict="yes" aria-pressed="false">Yes</button><button type="button" class="chip" data-verdict="no" aria-pressed="false">No</button></div>
     <div id="try-why" class="mt-5" hidden>
      <p class="field-help" id="try-why-label">What's wrong with it?</p>
      <div class="mt-2 flex flex-wrap gap-2" role="group" aria-labelledby="try-why-label">${reasons.map(([v, t]) => `<button type="button" class="chip" data-reason="${v}" aria-pressed="false">${t}</button>`).join("")}</div>
      <button type="button" id="try-send" class="${btnSecondary} mt-5" disabled>Send</button>
     </div>
     <p id="try-thanks" class="field-help mt-4" role="status" hidden></p>
    </div>
   </div>
  </div>
 </form>
 <noscript><p class="mt-4 text-muted">The demo needs JavaScript.</p></noscript>
</div>`;
const tryPage = page({
  path: "/try/",
  title: "Try PragmaMT | Arvrita",
  description: "Try PragmaMT in your browser: pick the language, type a message, and get it in English.",
  sideLinks: [["Translate", "#top"], ["Your text", "#your-text"], ["Limits", "#limits"]],
  scripts: ["motion", "app", "side", "try"],
  body: [
    pageHead({ kicker: "PragmaMT 0.1, in your browser", title: "Translate", lead: "Pick the language, type a message, and get it in English.", compact: true, after: "" }).replace("</section>", tool + "\n</section>"),
    textSection("your-text", "01", "Your text", "What we keep", `
<p>Your message goes to PragmaMT, which sends back the English. We don't save your message or the translation.</p>
<p>If you answer "Is this right?", we count your answer and the reason you pick, with the language. That's all we keep: no text, no account, no cookies.</p>
<p>For anything private, ${link("/docs/", "run PragmaMT on your own computer")} instead. More in our ${link("/privacy/", "privacy notice")}.</p>`),
    textSection("limits", "02", "Limits", "Version 0.1", `
<ul><li>It only translates into English.</li><li>It's made for messages and short paragraphs: up to 500 characters here.</li><li>It sometimes loses a "not", or gets a name, date or number wrong.</li><li>Don't rely on it for medical, legal or safety messages.</li></ul>`),
  ].join("\n"),
});

// =====================================================================================================================
// PRIVACY and TERMS (plain-language drafts; have them checked before the online demo opens)
// =====================================================================================================================
const privacyPage = page({
  path: "/privacy/",
  title: "Privacy | Arvrita",
  description: "PragmaMT runs on your own computer, so we never see what you translate. This website has no cookies, no analytics and no ads.",
  sideLinks: [["Privacy", "#top"], ["PragmaMT", "#model"], ["Website", "#website"], ["Demo", "#demo"], ["Email", "#email"], ["Rights", "#rights"], ["Changes", "#changes"]],
  body: [
    pageHead({
      kicker: `Last updated ${UPDATED}`, title: "Privacy",
      lead: "PragmaMT runs on your own computer, so we never see what you translate with it.",
      sub: "This website has no cookies, no analytics and no ads. Here's the full picture.",
    }),
    textSection("model", "01", "PragmaMT", "On your computer", `
<p>When you run PragmaMT yourself, the model and our code work on your computer. They don't send your text, or anything else, to us or to anyone.</p>
<p>The downloads are different: Hugging Face and GitHub host the files, and their own privacy policies cover your visit there.</p>
<p>The optional Telugu-script converter downloads its own model the first time you use it. After that, it works offline too.</p>`),
    textSection("website", "02", "This website", "No cookies", `
<p>We don't use cookies, analytics, trackers or ads. Nothing on these pages loads from another company's servers: the fonts and images come from this site.</p>
<p>The site is hosted on GitHub Pages. GitHub records visitors' IP addresses for security, and its ${link("https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement", "privacy statement")} covers that.</p>
<p>If you switch between light and dark, your browser remembers the choice in its own storage. It never leaves your device.</p>`),
    textSection("demo", "03", "Online demo", "Not open yet", `
<p>The online demo on the ${link("/try/", "Try page")} isn't open yet. Before it opens, this section will say who runs it and where your text goes.</p>
<p>Our plan: it won't save what you type. If you answer "Is this right?", it will count your answer and the reason you pick, without your text.</p>`),
    textSection("email", "04", "Email", "Only to reply", `
<p>If you email ${mail}, we get your email address and what you write. We use them only to reply to you, and we don't sell or share them.</p>
<p>We delete them when we no longer need them, or sooner if you ask.</p>`),
    textSection("rights", "05", "Your rights", "Ask any time", `
<p>You can ask what we hold about you, and ask us to correct or delete it. Email ${mail}. In most cases, the only thing we could hold is an email you sent us.</p>`),
    textSection("changes", "06", "Changes", "Dated", `
<p>If we change how we handle data, we'll update this page and the date at the top first.</p>`),
  ].join("\n"),
});
const termsPage = page({
  path: "/terms/",
  title: "Terms of use | Arvrita",
  description: "The rules for using the Arvrita website, the PragmaMT demo and our downloads, in plain words.",
  sideLinks: [["Terms", "#top"], ["Licence", "#licence"], ["Mistakes", "#mistakes"], ["Demo", "#demo"], ["Website", "#website"], ["Liability", "#liability"], ["Changes", "#changes"]],
  body: [
    pageHead({
      kicker: `Last updated ${UPDATED}`, title: "Terms",
      lead: "The rules for using this website, the online demo and our downloads, in plain words.",
    }),
    textSection("licence", "01", "The licence", "Apache-2.0", `
<p>PragmaMT's code and model are under the Apache License 2.0. If you download them, that licence is the agreement between us, and nothing on this page takes anything away from it. See ${link("/licences/", "licences")}.</p>`),
    textSection("mistakes", "02", "Mistakes", "Check what matters", `
<p>PragmaMT is an early release, and machine translation makes mistakes. It sometimes loses a "not", or gets a name, date or number wrong.</p>
<p>Don't rely on it for medical, legal, financial or safety decisions. When it matters, ask a person who speaks the language.</p>
<p>We provide the website, the demo and the downloads as they are, without promises that they're accurate, always available or right for your purpose.</p>`),
    textSection("demo", "03", "Online demo", "When it opens", `
<p>When the demo is open, please don't use it to:</p>
<ul><li>break the law or hurt anyone,</li><li>translate other people's private information without their permission,</li><li>overload it, scrape it or get around its limits.</li></ul>
<p>We may limit or stop the demo at any time, for example to keep it working for everyone.</p>`),
    textSection("website", "04", "This website", "© 2026 Arvrita", `
<p>The text and images here are © 2026 Arvrita, unless we say otherwise. You're welcome to quote them and link to them.</p>
<p>Arvrita, PragmaMT and our logo are our names. You can say your work uses PragmaMT, but please don't suggest we made it or endorse it.</p>`),
    textSection("liability", "05", "Liability", "As far as the law allows", `
<p>As far as the law allows, we aren't responsible for losses that come from using the website, the demo or the model, including losses from a wrong translation. Some places don't allow these limits, so they may not all apply to you.</p>`),
    textSection("changes", "06", "Changes", "Dated", `
<p>We may update these terms. When we do, we'll change the date at the top, and the new terms apply from then on.</p>
<p>Questions? Email ${mail}.</p>`),
  ].join("\n"),
});

// =====================================================================================================================
// 404 (GitHub Pages serves this for any missing address, so every link and file path is absolute)
// =====================================================================================================================
const notFound = page({
  path: "/404.html", found: false,
  title: "Page not found | Arvrita",
  description: "There's no page at this address.",
  scripts: ["app"],
  body: pageHead({
    kicker: "Error 404", title: "Not found", side: false,
    lead: "There's no page at this address. It may have moved, or the link may have a typo.",
    actions: `<a href="/" class="${btnPrimary}">Go to the home page</a><a href="/docs/" class="${btnSecondary}">Read the docs</a>`,
  }),
});

// ---------- Write everything ----------
const pages = [["/", home], ["/model/", modelPage], ["/docs/", docsPage], ["/research/", researchPage], ["/about/", aboutPage], ["/try/", tryPage], ["/licences/", licencesPage], ["/privacy/", privacyPage], ["/terms/", termsPage]];
const write = (file, text) => { mkdirSync(file.replace(/\/[^/]*$/, ""), { recursive: true }); writeFileSync(file, text); console.log(file.padEnd(28), text.length, "bytes"); };
for (const [path, html] of pages) write(`docs${path}index.html`, html);
write("docs/404.html", notFound);
write("docs/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
write("docs/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(([path]) => `  <url><loc>${SITE_URL}${path}</loc><lastmod>2026-12-08</lastmod></url>`).join("\n")}\n</urlset>\n`);
write("docs/.well-known/security.txt", `Contact: mailto:${EMAIL}\nExpires: 2027-12-08T00:00:00.000Z\nPreferred-Languages: en\nCanonical: ${SITE_URL}/.well-known/security.txt\nPolicy: ${SITE_URL}/licences/#security\n`);
