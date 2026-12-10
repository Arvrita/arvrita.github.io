// try.js — the translator on /try/: pick a language, type a message, and read the English as it's written.
//
// It talks to PragmaMT's demo service. On this computer (localhost) that's the local preview server's /api, which passes messages
// on to the service. On the live site it's the address in data-api, and only once the demo is open (data-open, set
// from DEMO_OPEN in build.mjs); until then the page says the demo isn't open yet and this script stays quiet.
// Nothing here stores your text, and the page remembers nothing between visits.
(() => {
  const box = document.getElementById("try");
  if (!box) return;
  const $ = (id) => document.getElementById(id);
  const form = box.querySelector("form"), text = $("tx-text"), clear = $("tx-clear"), count = $("tx-count");
  const go = $("tx-go"), more = $("tx-more"), moreName = $("tx-more-name"), out = $("tx-out");
  const result = $("tx-result"), copy = $("tx-copy");
  const radios = [...form.querySelectorAll('input[name="from"]')];
  const MAX = 500, NEAR = 400;
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const OPEN = box.dataset.open === "true";
  // When previewing locally, ?api=live sends messages to the real service at data-api instead of the preview server
  const LIVE = LOCAL && new URLSearchParams(location.search).get("api") === "live";
  const API = LIVE ? box.dataset.api : LOCAL ? "/api" : OPEN ? box.dataset.api : null;
  const NETWORK = "Couldn't reach the translator. Try again in a moment.";
  const GENERIC = "Something went wrong. Try again.";
  let running = null; // the translation in progress, so a new one can replace it

  const show = (state) => {
    box.dataset.state = state;
    box.querySelectorAll("[data-when]").forEach((el) => { el.hidden = el.dataset.when !== state; });
  };

  // ---- The language: four tabs, and "More" for the rest ----
  const current = () => (more.value ? more.selectedOptions[0] : radios.find((r) => r.checked));
  const paintLanguage = () => {
    const on = current();
    radios.forEach((r) => r.closest("label").classList.toggle("is-on", r === on));
    more.closest("label").classList.toggle("is-on", Boolean(more.value));
    moreName.textContent = more.value ? more.selectedOptions[0].textContent : "More";
    text.lang = on ? on.dataset.lang : "";
  };
  radios.forEach((r) => r.addEventListener("change", () => { more.selectedIndex = 0; paintLanguage(); stale(); }));
  more.addEventListener("change", () => { radios.forEach((r) => { r.checked = false; }); paintLanguage(); stale(); });
  const choose = (lang) => {
    const radio = radios.find((r) => r.value === lang);
    radios.forEach((r) => { r.checked = r === radio; });
    if (radio) more.selectedIndex = 0; else more.value = lang;
    paintLanguage();
  };

  // ---- Does the message fit the language? PragmaMT believes the language it's told, so catch the clear mix-ups ----
  // Telugu or Hindi picked for a message in English letters means Tenglish or Hinglish, and a message in another
  // language's own script means that language, so switch for the visitor. English letters can't be Korean, Chinese,
  // Japanese, Arabic or Russian, so explain instead of sending a guess. Tenglish, Hinglish, French, Spanish and
  // Portuguese all use English letters and can't be told apart this way, so those are left as picked.
  const SCRIPTS = {
    telugu: /\p{Script=Telugu}/gu, hindi: /\p{Script=Devanagari}/gu, arabic: /\p{Script=Arabic}/gu,
    russian: /\p{Script=Cyrillic}/gu, korean: /\p{Script=Hangul}/gu,
    japanese: /[\p{Script=Hiragana}\p{Script=Katakana}]/gu, chinese: /\p{Script=Han}/gu,
  };
  const ENGLISH_LETTERS = /\p{Script=Latin}/u;
  const TYPED_IN_ENGLISH_LETTERS = new Set(["tenglish", "hinglish", "french", "spanish", "portuguese"]);
  const IN_ENGLISH_LETTERS = { telugu: "tenglish", hindi: "hinglish" };
  const NEEDS = {
    arabic: "Type Arabic in Arabic letters", chinese: "Type Chinese in Chinese characters",
    japanese: "Type Japanese in Japanese characters", korean: "Type Korean in Korean letters",
    russian: "Type Russian in Russian letters",
  };
  // The language whose own script has the most letters in the message, "english letters" if it has only those, or ""
  const writtenIn = (words) => {
    const n = Object.fromEntries(Object.entries(SCRIPTS).map(([lang, re]) => [lang, (words.match(re) || []).length]));
    if (n.japanese) { n.japanese += n.chinese; n.chinese = 0; } // kana means Japanese, and its kanji count with it
    const [lang, most] = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    return most ? lang : ENGLISH_LETTERS.test(words) ? "english letters" : "";
  };
  // Before sending: null if the message fits, { to } for the language to switch to, or { stop } to explain instead
  const mismatch = (lang, words) => {
    const script = writtenIn(words);
    if (!script || script === lang || (lang === "japanese" && script === "chinese")) return null;
    if (script !== "english letters") return { to: script };
    if (TYPED_IN_ENGLISH_LETTERS.has(lang)) return null;
    if (IN_ENGLISH_LETTERS[lang]) return { to: IN_ENGLISH_LETTERS[lang] };
    return { stop: `That's typed in English letters. ${NEEDS[lang]}, or pick the language you typed.` };
  };

  // ---- The message: the box grows with the text, and the count shows only near the limit ----
  const fit = () => { text.style.height = "auto"; text.style.height = `${text.scrollHeight}px`; };
  const counter = () => {
    const n = text.value.length;
    count.textContent = n >= NEAR ? `${n} / ${MAX}` : "";
    count.toggleAttribute("data-full", n >= MAX);
    clear.hidden = n === 0;
  };

  // ---- The English ----
  const paint = (className, words) => {
    result.className = "tx-result";
    result.replaceChildren(Object.assign(document.createElement("p"), { className, textContent: words }));
  };
  const hint = (words = "Translation") => { paint("tx-hint", words); copy.hidden = true; };
  const fail = (words) => { paint("tx-error", words); copy.hidden = true; };
  // After a change to the message or the language, the English on screen no longer matches: grey it out
  function stale() { if (result.querySelector(".tx-output")) result.classList.add("stale"); }
  const busy = (on) => { out.setAttribute("aria-busy", String(on)); go.textContent = on ? "Translating…" : "Translate"; };
  const shown = (words) => Object.assign(new Error(words), { shown: true });
  const why = (status, body, wait) => {
    if (status === 413 || body.error === "too_long") return "That message is too long. Keep it under 500 characters.";
    if (status === 429) return wait > 90 ? "That's the limit for today. Try again tomorrow." : "That's a lot of messages at once. Try again in a minute.";
    if (body.error === "busy") return "It's busy right now. Try again in a minute.";
    if (status === 503) return "The translator isn't available right now. Try again later.";
    return GENERIC;
  };

  async function translate(e) {
    if (e) e.preventDefault();
    const words = text.value.trim();
    if (!words) { text.focus(); return; }
    if (running) running.abort();
    const off = mismatch(current().value, words);
    if (off && off.stop) { fail(off.stop); return; }
    if (off) choose(off.to);
    const job = (running = new AbortController());
    busy(true);
    hint("Translating…");
    let english = "", finished = false, cutOff = false;
    const asked = `${current().value}\n${words}`; // to tell, at the end, whether the message changed meanwhile
    try {
      // text/plain keeps this a "simple" request, so the browser doesn't ask the service first
      const r = await fetch(`${API}/translate`, {
        method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify({ from: current().value, text: words }), signal: job.signal,
      });
      if (!r.ok || !r.body) {
        const body = await r.json().catch(() => ({}));
        throw shown(why(r.status, body, Number(r.headers.get("Retry-After")) || 0));
      }
      const reader = r.body.getReader(), decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        for (let end = buffer.indexOf("\n\n"); end >= 0; end = buffer.indexOf("\n\n")) {
          const block = buffer.slice(0, end);
          buffer = buffer.slice(end + 2);
          if (!block.startsWith("data: ")) continue;
          const event = JSON.parse(block.slice(6));
          if (event.error) throw shown(event.error === "timeout" ? "That took too long. Try a shorter message." : GENERIC);
          if (event.delta) {
            english += event.delta;
            if (!result.classList.contains("writing")) { paint("tx-output", ""); result.classList.add("writing"); }
            result.firstChild.textContent = english.trimStart();
          }
          if (event.done) { finished = true; cutOff = event.cut_off; }
        }
      }
      if (!finished || !english.trim()) throw shown(GENERIC);
      paint("tx-output", english.trim());
      if (cutOff) result.append(Object.assign(document.createElement("p"), { className: "tx-cut", textContent: "The message was too long, so the end is cut off." }));
      if (`${current().value}\n${text.value.trim()}` !== asked) result.classList.add("stale");
      copy.textContent = "Copy";
      copy.hidden = false;
    } catch (err) {
      if (job.signal.aborted) return;
      fail(err.shown ? err.message : err instanceof TypeError ? NETWORK : GENERIC);
    } finally {
      if (running === job) { running = null; busy(false); }
    }
  }

  // ---- Copy, clear, keys ----
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
  copy.addEventListener("click", async () => {
    const output = result.querySelector(".tx-output");
    if (!output) return;
    try { await navigator.clipboard.writeText(output.textContent); copy.textContent = "Copied"; }
    catch (e) {
      // No clipboard access here (an older browser, or permission refused): select the English, so one keypress copies it
      const range = document.createRange();
      range.selectNodeContents(output);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      copy.textContent = matchMedia("(pointer: fine)").matches ? (MAC ? "Press ⌘C" : "Press Ctrl+C") : "Selected";
    }
    setTimeout(() => { copy.textContent = "Copy"; }, 2500);
  });
  clear.addEventListener("click", () => {
    if (running) running.abort();
    text.value = "";
    counter(); fit(); hint();
    text.focus();
  });
  text.addEventListener("input", () => { counter(); fit(); stale(); });
  text.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); form.requestSubmit(); }
  });
  go.title = `Translate (${MAC ? "⌘" : "Ctrl"} + Enter)`;
  addEventListener("resize", fit);
  form.addEventListener("submit", translate);
  paintLanguage(); counter(); fit();

  // ---- Is the service there? Asking also has it load the model, so the first message is quick ----
  (async () => {
    if (!API) return; // the live site before the demo opens: the page already says so
    try {
      const r = await fetch(`${API}/health`, { cache: "no-store" });
      const j = await r.json();
      if (r.ok && j.ready) { show("open"); fit(); return; }
    } catch (e) { /* not reachable */ }
    if (OPEN) { $("tx-closed-title").textContent = "The online demo isn't available right now."; show("closed"); }
  })();
})();
