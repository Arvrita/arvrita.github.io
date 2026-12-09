// build.mjs — generates docs/index.html for the ARVRITA landing page.
// Run: node build.mjs   then: npx @tailwindcss/cli -i src/input.css -o docs/styles.css
//
// Page order: hero · PragmaMT · set it up · scores · approach · contact
import { readFileSync, writeFileSync } from "node:fs";

// ---------- Icons: real Lucide SVGs inlined as one sprite ----------
const iconNames = ["sun","moon","menu","x","arrow-down","mail","git-branch"];
const sprite = iconNames.map((n) => {
  const svg = readFileSync(`node_modules/lucide-static/icons/${n}.svg`, "utf8");
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return `<symbol id="i-${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</symbol>`;
}).join("");
const icon = (n, cls = "h-4 w-4") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

// Logo: the Resolve horizontal lockup from the ARVRITA brand kit (outlined paths, no live text).
// Colours come from the --logo-* tokens in src/input.css, so it follows the light/dark theme.
// "Small" is the 3-bar symbol cut for heights under 40 px (the top bar); "full" is the 5-bar drawing.
const logoFull = (cls) => `<svg class="${cls}" viewBox="0 0 809.44 200" aria-hidden="true" focusable="false"><g transform="translate(-31 -28)"><g><g><rect fill="var(--logo-bar)" x="31" y="194.67" width="6" height="33.33" rx="3"/><rect fill="var(--logo-bar)" x="45" y="161.33" width="7" height="66.67" rx="3.5"/><rect fill="var(--logo-bar)" x="59" y="128" width="8" height="85.71" rx="4"/><rect fill="var(--logo-bar)" x="73" y="94.67" width="9" height="83.33" rx="4.5"/><rect fill="var(--logo-bar)" x="87" y="61.33" width="10" height="80.95" rx="5"/></g><path fill="var(--logo-solid)" d="M101 28 H141 L225 228 H181 L121 85.14 L101 132.76 Z"/></g><g transform="translate(285 78) scale(1)"><path fill="var(--logo-word)" fill-rule="evenodd" d="M0 100 L38 0 H58 L96 100 H76 L69.16 82 H26.84 L20 100 Z M32.92 66 L48 26.32 L63.08 66 Z M108 0 H148 A28 28 0 0 1 159.12 53.7 L176.72 100 H156.72 L140 56 H126 V100 H108 Z M126 16 H148 A12 12 0 0 1 148 40 H126 Z M182.72 0 H202.72 L230.72 73.68 L258.72 0 H278.72 L240.72 100 H220.72 Z M288.72 0 H328.72 A28 28 0 0 1 339.84 53.7 L357.44 100 H337.44 L320.72 56 H306.72 V100 H288.72 Z M306.72 16 H328.72 A12 12 0 0 1 328.72 40 H306.72 Z M369.44 0 H387.44 V100 H369.44 Z M399.44 0 H479.44 V16 H448.44 V100 H430.44 V16 H399.44 Z M459.44 100 L497.44 0 H517.44 L555.44 100 H535.44 L528.6 82 H486.28 L479.44 100 Z M492.36 66 L507.44 26.32 L522.52 66 Z"/></g></g></svg>`;
const logoSmall = (cls) => `<svg class="${cls}" viewBox="0 0 809.44 200" aria-hidden="true" focusable="false"><g transform="translate(-31 -28)"><g><g><rect fill="var(--logo-bar)" x="32" y="192.29" width="12" height="35.71" rx="6"/><rect fill="var(--logo-bar)" x="54" y="139.9" width="14" height="71.43" rx="7"/><rect fill="var(--logo-bar)" x="77" y="85.14" width="16" height="66.67" rx="8"/></g><path fill="var(--logo-solid)" d="M101 28 H141 L225 228 H181 L121 85.14 L101 132.76 Z"/></g><g transform="translate(285 78) scale(1)"><path fill="var(--logo-word)" fill-rule="evenodd" d="M0 100 L38 0 H58 L96 100 H76 L69.16 82 H26.84 L20 100 Z M32.92 66 L48 26.32 L63.08 66 Z M108 0 H148 A28 28 0 0 1 159.12 53.7 L176.72 100 H156.72 L140 56 H126 V100 H108 Z M126 16 H148 A12 12 0 0 1 148 40 H126 Z M182.72 0 H202.72 L230.72 73.68 L258.72 0 H278.72 L240.72 100 H220.72 Z M288.72 0 H328.72 A28 28 0 0 1 339.84 53.7 L357.44 100 H337.44 L320.72 56 H306.72 V100 H288.72 Z M306.72 16 H328.72 A12 12 0 0 1 328.72 40 H306.72 Z M369.44 0 H387.44 V100 H369.44 Z M399.44 0 H479.44 V16 H448.44 V100 H430.44 V16 H399.44 Z M459.44 100 L497.44 0 H517.44 L555.44 100 H535.44 L528.6 82 H486.28 L479.44 100 Z M492.36 66 L507.44 26.32 L522.52 66 Z"/></g></g></svg>`;

// Links. SITE_URL has no trailing slash; it feeds the og: and Twitter tags.
const SITE_URL = "https://arvrita.com";
const GITHUB = "https://github.com/Arvrita";
const MODEL = "https://huggingface.co/ArvritaLabs/PragmaMT-4B-v0.1-GGUF";
const EMAIL = "support@arvrita.com";

// ---------- Shared class strings ----------
const BTN = "inline-flex w-fit items-center justify-center gap-2 rounded-none font-mono font-bold uppercase tracking-[0.12em] whitespace-nowrap text-xs";
const btnPrimary = `${BTN} duration-150 bg-invert-bg text-invert-fg transition-opacity hover:opacity-85 h-12 px-6`;
const btnSecondary = `${BTN} transition-colors duration-150 invert-block border border-line-strong text-ink hover:border-transparent h-12 px-6`;
const H2 = "font-display text-4xl font-medium leading-[1.02] tracking-[-0.035em] text-ink-strong sm:text-5xl md:text-6xl";
const LEAD = "mt-5 max-w-xl text-lg leading-relaxed text-muted";
const BUTTONS = "flex flex-col gap-3 max-sm:w-full max-sm:*:w-full sm:flex-row";

const sectionOpen = (id) => `<section id="${id}" class="relative border-t border-line">`;
const sectionClose = `</section>`;
const bar = (n, label, right) => `<div class="sticky top-12 z-30 border-y border-line bg-bg/90 backdrop-blur-md"><div class="gutter flex items-center justify-between gap-4 py-3"><p class="hud-label text-muted"><span class="text-faint">${n}</span><span class="mx-2 text-faint">/</span>${label}</p><p class="hud-label hidden text-faint sm:block">${right}</p></div></div>`;
const tag = (t) => `<li class="hud-label border border-line px-2.5 py-1 text-muted">${t}</li>`;
const para = (t, i = 0) => `<p class="mt-5 max-w-xl leading-relaxed text-muted" data-reveal style="--i:${i}">${t}</p>`;
const ticks = `<span class="tick -top-[5px] -left-[5px]"></span><span class="tick -top-[5px] -right-[5px]"></span><span class="tick -bottom-[5px] -left-[5px]"></span><span class="tick -bottom-[5px] -right-[5px]"></span>`;
// A framed card with corner marks and a one-line heading
const card = (label, right, inner) => `<figure class="relative border border-line bg-bg-raised" data-reveal>${ticks}<figcaption class="flex items-center justify-between gap-4 border-b border-line px-5 py-3 sm:px-8"><span class="hud-label text-muted">${label}</span><span class="hud-label text-faint">${right}</span></figcaption>${inner}</figure>`;

// ---------- Nav ----------
const links = [["PragmaMT", "#pragmamt"], ["Set it up", "#setup"], ["Scores", "#scores"], ["Contact", "#contact"]];
const navLink = ([t, href]) => `<li class="flex items-stretch"><a class="group flex h-full items-center px-2.5 hud-label whitespace-nowrap text-muted hover:text-ink" href="${href}"><span class="flex items-center gap-1.5 px-1.5 py-0.5 group-hover:bg-invert-bg group-hover:text-invert-fg">${t}</span></a></li>`;
const themeButton = `<button type="button" data-theme-toggle aria-label="Switch to light theme" class="invert-block flex items-center justify-center text-muted hover:text-invert-fg w-12 border-l border-line"><span data-theme-icon>${icon("sun")}</span></button>`;
const nav = `
<nav id="site-nav" aria-label="Main" class="sticky top-0 left-0 z-50 w-full border-b border-line bg-bg/90 backdrop-blur-sm">
 <div class="flex h-12 items-stretch justify-between">
  <div class="flex min-w-0 items-stretch">
   <a class="flex items-center gap-2.5 border-r border-line px-4 hover:opacity-70 sm:px-5" href="#hero" aria-label="Arvrita, top of the page">${logoSmall("h-7 w-auto")}</a>
   <ul class="hidden h-full items-stretch lg:flex">${links.map(navLink).join("")}</ul>
  </div>
  <div class="flex shrink-0 items-stretch">
   ${themeButton}
   <a href="#setup" class="nav-try ${BTN} duration-150 bg-invert-bg text-invert-fg transition-opacity hover:opacity-85 h-full border-l border-line px-5">Try PragmaMT</a>
   <div class="flex items-stretch lg:hidden"><button id="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-menu" class="flex w-12 items-center justify-center border-l border-line text-muted hover:bg-invert-bg hover:text-invert-fg"><span class="sr-only">Menu</span>${icon("menu", "h-5 w-5")}</button></div>
  </div>
 </div>
 <div id="mobile-menu" hidden class="border-t border-line lg:hidden"><div class="flex flex-col">${links.map(([t, h]) => `<a class="group flex hud-label whitespace-nowrap text-muted active:text-ink px-3 py-4" href="${h}"><span class="flex items-center px-1.5 py-0.5">${t}</span></a>`).join("")}</div></div>
</nav>`;

// ---------- Side menu (wide screens): side.js makes the names move. The page leaves room for them, so they never cover the text. ----------
const sideLinks = [["Arvrita", "#hero"], ["PragmaMT", "#pragmamt"], ["Setup", "#setup"], ["Scores", "#scores"], ["Approach", "#approach"], ["Contact", "#contact"]];
const side = `<nav id="side-menu" class="side" aria-label="Sections">${sideLinks.map(([t, h]) => `<a href="${h}">${t}</a>`).join("")}</nav>`;

// ---------- Hero ----------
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
   <p class="hud-label flex items-center gap-2.5 text-muted"><span class="inline-block h-1.5 w-1.5 rounded-full bg-accent" style="box-shadow:0 0 8px var(--accent)"></span>Independent research &amp; technology initiative</p>
   <div class="pointer-events-none relative mt-6 w-full" style="container-type:inline-size">
    <div id="wordmark" role="img" aria-label="${WORD}" class="relative flex text-ink-strong" style="font-size:clamp(52px,11cqw,136px);height:0.9em">${wmLetters}</div>
   </div>
   <h1 class="relative mt-6 font-display text-2xl font-medium leading-[1.1] tracking-[-0.03em] text-ink-strong sm:text-4xl">Beyond words. <span class="text-muted">Toward understanding.</span></h1>
   <p class="relative mt-4 max-w-3xl text-lg leading-snug text-ink sm:text-xl">We build translation AI for the way people really text, like Telugu or Hindi typed in English letters.</p>
   <p class="relative mt-3 max-w-3xl leading-relaxed text-muted">Our first model, PragmaMT, turns those messages into English. It's free, and it runs on your own computer.</p>
   <div class="relative mt-6 flex flex-col gap-3 max-sm:*:w-full sm:flex-row sm:flex-wrap"><a href="#setup" class="${btnPrimary}">${icon("arrow-down")}Try PragmaMT</a><a class="${btnSecondary}" href="#scores">See how good it is</a></div>
  </div>
  <!-- A moving wave (decoration) with real translations under it, drawn by hero.js. The same kind of examples are in the next section as plain text. -->
  <div id="hero-signal" class="relative mt-4 min-h-[220px] w-full flex-1" aria-hidden="true">
   <canvas id="hero-canvas" class="viz-canvas absolute inset-0"></canvas>
   <div class="gutter pointer-events-none absolute inset-x-0 bottom-4 sm:bottom-5">
    <div class="flex items-center justify-between gap-4"><p id="cap-tag" class="hud-label text-faint">&nbsp;</p><p class="hud-label text-faint">Real output</p></div>
    <p id="cap-src" class="mt-1.5 min-h-[1.5em] font-display text-lg tracking-[-0.02em] text-ink sm:text-xl"></p>
    <p id="cap-out" class="mt-0.5 min-h-[1.4em] text-base text-accent-ink"></p>
   </div>
  </div>
 </div>
</section>`;

// ---------- 01 PragmaMT ----------
// Every translation here is real output from PragmaMT-4B-v0.1-Q4_K_M.gguf, word for word. None of these messages are in our tests.
const examples = [
  ["Telugu", "te-Latn", "nenu repu office ki raalenu, konchem fever ga undi", "I can't come to office tomorrow, I have a little fever."],
  ["Telugu", "te-Latn", "nuvvu cheppindi naaku artham kaaledu 😅", "I didn't understand what you said 😅"],
  ["Hindi", "hi-Latn", "mummy ne bola ghar jaldi aana", "mummy said to come home early"],
  ["Spanish", "es", "Hoy no puedo, mejor mañana.", "I can't do it today, let's do it tomorrow."],
];
const mistake = ["Telugu", "te-Latn", "intiki vellaka call chestha", "Call home", "I'll call after I get home."];
const typed = (lang, code, text) => `<p class="hud-label text-faint">Typed in ${lang}</p><p class="mt-2 font-display text-lg leading-snug tracking-[-0.01em] text-ink" lang="${code}" translate="no">${text}</p>`;
const pragma = sectionOpen("pragmamt") + bar("01", "PragmaMT", "Version 0.1") + `
<div class="gutter grid gap-10 py-14 md:py-24 lg:grid-cols-12 lg:gap-16">
 <div class="lg:col-span-5">
  <h2 class="font-display text-6xl font-medium leading-[0.92] tracking-[-0.05em] text-ink-strong sm:text-7xl" data-reveal>PragmaMT</h2>
  <p class="mt-5 max-w-md font-display text-xl leading-snug tracking-[-0.02em] text-ink" data-reveal style="--i:1">A small translation model for the way people really text.</p>
  <ul class="mt-6 flex flex-wrap gap-2" data-reveal style="--i:2">${["Free", "Works offline", "Text only"].map(tag).join("")}</ul>
  ${para("It starts with Tenglish, which is Telugu typed in English letters. It also reads Hinglish and ten more languages, and turns them all into English.", 3)}
  ${para("The name comes from pragmatics: the study of what people mean, not just what they say.", 4)}
  <div class="mt-8 border-t border-line pt-5" data-reveal><p class="hud-label text-faint">Status</p><p class="status status-tested mt-3 max-w-xl text-sm leading-relaxed text-ink"><span>Version 0.1, an early release. It sometimes loses a "not" or gets a name, date or number wrong, so don't rely on it for medical, legal or safety messages.</span></p></div>
 </div>
 <div class="lg:col-span-7 lg:pt-3">${card("Real translations", "One is wrong", `
  <ul>${examples.map(([lang, code, text, out]) => `<li class="border-b border-line px-5 py-5 sm:px-8">${typed(lang, code, text)}<p class="mt-1 text-accent-ink">${out}</p></li>`).join("")}
   <li class="px-5 py-5 sm:px-8">${typed(...mistake)}<p class="mt-1 text-muted">${mistake[3]}</p><p class="mt-3 text-sm leading-snug text-ink">It got this one wrong. It should say: ${mistake[4]}</p></li></ul>`)}</div>
</div>` + sectionClose;

// ---------- 02 Set it up (keep these steps the same as the README in Arvrita/PragmaMT) ----------
const steps = [
  ["1", "Install llama.cpp", "It's a free program that runs AI models on your computer. On a Mac, Homebrew can install it:", "brew install llama.cpp"],
  ["2", "Start PragmaMT", "Download the model (2.8 GB). Start it from the folder it's in, and leave it running:", "llama-server -m PragmaMT-4B-v0.1-Q4_K_M.gguf --jinja --ctx-size 2048"],
  ["3", "Translate a message", "Download our code from GitHub. Open a second terminal window in that folder:", `python3 pragmamt.py "nenu repu office ki raalenu" --from tenglish`],
];
const setup = sectionOpen("setup") + bar("02", "Set it up", "Tested on a Mac") + `
<div class="gutter py-14 md:py-20"><h2 class="${H2} max-w-3xl" data-reveal>Try it on <span class="text-muted">your own computer.</span></h2><p class="${LEAD}" data-reveal style="--i:1">Three steps, with a little typing in the terminal.</p>
 <div class="mt-9 ${BUTTONS}" data-reveal style="--i:2"><a href="${MODEL}" class="${btnPrimary}">${icon("arrow-down")}Download the model</a><a href="${GITHUB}/PragmaMT" class="${btnSecondary}">${icon("git-branch")}Code and full guide</a></div></div>
<div class="side-room"><ol class="grid gap-px border-t border-line bg-line md:grid-cols-3">${steps.map(([n, t, p, cmd], i) => `<li class="bg-bg p-6 md:p-8"><div class="flex h-full flex-col" data-reveal style="--i:${i}"><p class="hud-label text-faint">Step ${n}</p><h3 class="mt-6 font-display text-2xl font-medium tracking-[-0.02em] text-ink-strong">${t}</h3><p class="mt-2 leading-relaxed text-muted">${p}</p><div class="mt-auto pt-5"><code class="cmd" translate="no">${cmd.replace(/"/g, "&quot;")}</code></div></div></li>`).join("")}</ol></div>` + sectionClose;

// ---------- 03 Scores (numbers come from the README in Arvrita/PragmaMT; bars run from 0 to 100) ----------
const scores = [["PragmaMT", "the file you download", 83.6, true], ["Qwen3.5-4B", "the model PragmaMT is built on", 74.9, false]];
const weaker = [
  ["Big online models are well ahead.", "Claude Opus 5.5 scores 92.2 on the same test."],
  ["There's another way to do it.", "Change the message to Telugu script first, and plain Qwen does about as well as PragmaMT."],
  ["Other languages are about level.", "In the ten other languages, PragmaMT and Qwen score about the same."],
  ["Formal Telugu isn't its strength.", "IndicTrans2 still does better there."],
];
const scoresSection = sectionOpen("scores") + bar("03", "Scores", "Higher is better") + `
<div class="gutter py-14 md:py-20">
 <h2 class="${H2} max-w-3xl" data-reveal>How good <span class="text-muted">is it?</span></h2>
 <p class="${LEAD}" data-reveal style="--i:1">We tested it on 100 hand-written chat messages, in Telugu typed in English letters.</p>
 <div class="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-16">
  <div class="lg:col-span-7">${card("100 chat messages", "COMET, 0 to 100", `
   <ul class="px-5 py-6 sm:px-8">${scores.map(([name, what, v, ours], i) => `<li class="${i ? "mt-8" : ""}"><div class="flex items-center justify-between gap-4"><p class="font-display text-xl leading-snug tracking-[-0.02em] text-ink-strong">${name}<span class="block text-sm text-muted">${what}</span></p><p class="font-display text-5xl font-medium leading-none tracking-[-0.04em] ${ours ? "text-ink-strong" : "text-muted"}">${v}</p></div><div class="score-bar${ours ? " score-bar-ours" : ""}" aria-hidden="true"><span style="width:${v}%"></span></div></li>`).join("")}</ul>
   <p class="border-t border-line px-5 py-4 text-sm leading-relaxed text-muted sm:px-8">COMET is an automatic check of how close a translation is to a human one.</p>`)}</div>
  <div class="lg:col-span-5"><h3 class="hud-label text-faint" data-reveal>Where it's weaker</h3><ul class="mt-4">${weaker.map(([t, p], i) => `<li class="border-t border-line py-4" data-reveal style="--i:${i}"><p class="text-ink">${t}</p><p class="mt-1 leading-relaxed text-muted">${p}</p></li>`).join("")}</ul></div>
 </div>
</div>` + sectionClose;

// ---------- 04 Approach ----------
const principles = [
  ["A", "Open by default", "PragmaMT's code and model are Apache-2.0: free to use, change and share. We publish its weak spots along with its scores."],
  ["B", "Private by design", "PragmaMT runs on your own computer, so your messages stay there."],
  ["C", "Support, not substitute", "It helps you follow a conversation. When a mistake could hurt someone, ask a person who speaks the language."],
];
const approach = sectionOpen("approach") + bar("04", "Approach", "How we build") + `
<div class="gutter py-14 md:py-20"><h2 class="${H2} max-w-3xl" data-reveal>Practical systems. <span class="text-muted">Open research.</span></h2><p class="${LEAD}" data-reveal style="--i:1">We want computers to get what people mean, not just the words they type.</p></div>
<div class="side-room"><div class="grid gap-px border-t border-line bg-line md:grid-cols-3">${principles.map(([k, t, p], i) => `<article class="bg-bg p-6 md:p-8"><div data-reveal style="--i:${i}"><p class="hud-label text-faint">${k}</p><h3 class="mt-6 font-display text-2xl font-medium tracking-[-0.02em] text-ink-strong">${t}</h3><p class="mt-2 leading-relaxed text-muted">${p}</p></div></article>`).join("")}</div></div>` + sectionClose;

// ---------- 05 Contact ----------
const contact = sectionOpen("contact") + `
<div class="gutter flex flex-col items-start py-20 md:py-32">
 <p class="hud-label text-faint" data-reveal>05 <span class="mx-2">/</span> Contact</p>
 <h2 class="mt-6 max-w-5xl font-display text-5xl font-medium leading-[0.98] tracking-[-0.04em] text-ink-strong sm:text-6xl md:text-8xl" data-reveal style="--i:1">Beyond words. <span class="text-muted">Toward understanding.</span></h2>
 <p class="mt-6 max-w-lg text-lg leading-relaxed text-muted" data-reveal style="--i:2">Arvrita is an independent research and technology initiative. If you work on translation or how people communicate, we'd like to hear from you.</p>
 <div class="mt-9 ${BUTTONS}" data-reveal style="--i:3"><a href="mailto:${EMAIL}" class="${btnPrimary}">${icon("mail")}Get in touch</a><a href="${GITHUB}" class="${btnSecondary}">${icon("git-branch")}Follow the research</a></div>
</div>` + sectionClose;

// ---------- Footer ----------
const col = (title, items) => `<nav aria-label="${title}" class="bg-bg p-6 md:p-8"><p class="hud-label text-faint">${title}</p><ul class="mt-4 flex flex-col gap-2.5">${items.map(([t, h]) => `<li><a class="text-muted hover:text-ink" href="${h}">${t}</a></li>`).join("")}</ul></nav>`;
const footer = `
<footer class="border-t border-line">
 <div class="side-room"><div class="grid gap-px bg-line md:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
  <div class="footer-brand bg-bg p-6 md:p-10"><div class="flex items-center">${logoFull("h-10 w-auto")}</div><p class="mt-4 max-w-xs leading-relaxed text-muted">The Science of Human Expression</p>
   <a href="mailto:${EMAIL}" class="mt-6 inline-block text-muted hover:text-ink">${EMAIL}</a></div>
  ${col("PragmaMT", [["What it does", "#pragmamt"], ["Set it up", "#setup"], ["Scores", "#scores"]])}
  ${col("Get it", [["Model on Hugging Face", MODEL], ["Code on GitHub", GITHUB + "/PragmaMT"]])}
  ${col("Arvrita", [["Approach", "#approach"], ["Contact", "#contact"]])}
 </div></div>
 <div class="gutter border-t border-line py-4"><p class="hud-label text-faint">© 2026 Arvrita</p></div>
</footer>`;

const DESCRIPTION = "Arvrita builds translation AI for the way people really text, like Telugu or Hindi typed in English letters. PragmaMT is free and runs on your own computer.";
const TITLE = "ARVRITA: Beyond words. Toward understanding.";
const html = `<!doctype html>
<html lang="en" data-intro>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE}</title>
<meta name="description" content="${DESCRIPTION}">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${DESCRIPTION}">
<meta property="og:type" content="website">
<meta name="theme-color" content="#0d0e10">
<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">${SITE_URL ? `
<meta property="og:url" content="${SITE_URL}/">
<meta property="og:image" content="${SITE_URL}/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE_URL}/og-image.png">` : ""}
<link rel="stylesheet" href="styles.css">
<script>document.documentElement.classList.add("js");try{var t=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="dark"}</script>
</head>
<body class="antialiased">
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${sprite}</defs></svg>
<a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:bg-invert-bg focus:px-3 focus:py-2 focus:text-invert-fg">Skip to content</a>
${nav}
${side}
<main id="main">
${hero}
${pragma}
${setup}
${scoresSection}
${approach}
${contact}
</main>
${footer}
<script src="motion.js" defer></script>
<script src="app.js" defer></script>
<script src="hero.js" defer></script>
<script src="side.js" defer></script>
</body>
</html>`;

writeFileSync("docs/index.html", html);
console.log("docs/index.html written:", html.length, "bytes");

