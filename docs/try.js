// try.js — the "Try PragmaMT" page: pick a language, type a message, get English, say if it's right.
//
// The page starts in its "not open yet" state, which is what the live site shows until an online demo exists.
// On this computer (localhost), a small demo server answers /api/health, /api/translate and /api/rating; if it's
// running, the form opens. Nothing here stores your text: a rating sends only yes/no, the reason and the language.
(() => {
  const box = document.getElementById("try");
  if (!box) return;
  const $ = (id) => document.getElementById(id);
  const form = box.querySelector("form"), from = $("try-from"), text = $("try-text"), count = $("try-count");
  const error = $("try-error"), go = form.querySelector('button[type="submit"]'), pane = $("try-pane");
  const result = $("try-result"), read = $("try-read"), meta = $("try-meta"), copy = $("try-copy");
  const rate = $("try-rate"), why = $("try-why"), send = $("try-send"), thanks = $("try-thanks");
  const MAX = 500;
  // Which demo server to use. Only a local one exists for now; an online one gets added here when it opens.
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const API = LOCAL ? "/api" : null;
  // --from name -> what the demo server expects. The same languages as pragmamt.py.
  const LANG = {
    tenglish: ["te", "tenglish"], hinglish: ["hi", "hinglish"], telugu: ["te", "native"], hindi: ["hi", "native"],
    arabic: ["ar", "native"], chinese: ["zh", "native"], french: ["fr", "native"], japanese: ["ja", "native"],
    korean: ["ko", "native"], portuguese: ["pt", "native"], russian: ["ru", "native"], spanish: ["es", "native"],
  };
  let last = null; // the language of the translation on screen, for the rating

  const show = (state) => {
    box.dataset.state = state;
    box.querySelectorAll("[data-when]").forEach((el) => { el.hidden = el.dataset.when !== state; });
  };
  const say = (el, msg) => { el.textContent = msg || ""; el.hidden = !msg; };
  const counter = () => {
    const n = text.value.length;
    count.textContent = `${n} / ${MAX}`;
    count.toggleAttribute("data-full", n >= MAX);
  };
  const busy = (on) => {
    pane.setAttribute("aria-busy", String(on));
    go.disabled = on;
    go.textContent = on ? "Translating…" : "Translate";
  };
  const clearRating = () => {
    rate.querySelectorAll("[aria-pressed]").forEach((b) => { b.setAttribute("aria-pressed", "false"); b.disabled = false; });
    why.hidden = true; send.disabled = true; say(thanks, "");
  };
  const empty = (msg, isError) => {
    result.innerHTML = "";
    const p = document.createElement("p");
    p.className = isError ? "field-error" : "result-empty";
    p.textContent = msg;
    result.append(p);
    copy.hidden = true; read.hidden = true; meta.hidden = true; rate.hidden = true;
  };

  // ---- Open the form if a demo server answers ----
  async function check() {
    if (!API) return;
    try {
      const r = await fetch(`${API}/health`, { cache: "no-store" });
      const j = await r.json();
      if (r.ok && j.ready !== false) show("open");
    } catch (e) { /* no demo server: stay closed */ }
  }

  // ---- Translate ----
  async function translate(e) {
    e.preventDefault();
    const words = text.value.trim();
    if (!words) { say(error, "Type a message first."); text.focus(); return; }
    say(error, "");
    const [source_language, input_variant] = LANG[from.value];
    busy(true);
    try {
      const r = await fetch(`${API}/translate`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: words, source_language, target_language: "en", input_variant }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        throw new Error(r.status === 413 ? "That message is too long. Try a shorter one."
          : r.status === 504 ? "That took too long. Try a shorter message."
          : "The demo couldn't translate that. Try again in a moment.");
      }
      result.innerHTML = "";
      const out = Object.assign(document.createElement("p"), { className: "result-text", textContent: j.translation || "" });
      out.lang = "en";
      result.append(out);
      if (j.truncated) {
        const cut = Object.assign(document.createElement("p"), { className: "field-help mt-3", textContent: "The message was too long, so the end is cut off." });
        result.append(cut);
      }
      const script = j.converted_source && j.converted_source !== words ? j.converted_source : "";
      read.querySelector("span").textContent = script;
      read.hidden = !script;
      meta.textContent = j.elapsed_ms ? `${(j.elapsed_ms / 1000).toFixed(1)} s` : "";
      meta.hidden = !j.elapsed_ms;
      copy.hidden = false; copy.textContent = "Copy";
      last = from.value;
      clearRating(); rate.hidden = false;
    } catch (err) {
      empty(err instanceof TypeError ? "Couldn't reach the demo. Try again in a moment." : err.message, true);
    } finally {
      busy(false);
    }
  }

  // ---- Is this right? (counts only: never the text) ----
  async function sendRating(verdict, reason) {
    rate.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    try {
      const r = await fetch(`${API}/rating`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reason ? { verdict, reason, language: last } : { verdict, language: last }),
      });
      if (!r.ok) throw new Error();
      say(thanks, "Thanks. We counted your answer, not your text.");
    } catch (e) {
      say(thanks, "That didn't go through. Try again in a moment.");
      rate.querySelectorAll("button").forEach((b) => { b.disabled = false; });
      send.disabled = !why.querySelector('[aria-pressed="true"]');
    }
  }
  rate.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.dataset.verdict) {
      rate.querySelectorAll("[data-verdict]").forEach((v) => v.setAttribute("aria-pressed", String(v === b)));
      if (b.dataset.verdict === "yes") { why.hidden = true; sendRating("yes"); }
      else { why.hidden = false; say(thanks, ""); }
    } else if (b.dataset.reason) {
      why.querySelectorAll("[data-reason]").forEach((v) => v.setAttribute("aria-pressed", String(v === b)));
      send.disabled = false;
    } else if (b === send) {
      sendRating("no", why.querySelector('[aria-pressed="true"]')?.dataset.reason);
    }
  });

  // ---- Small helpers: examples, counter, copy, keyboard ----
  const fromHelp = $("try-from-help");
  const explain = () => say(fromHelp, from.selectedOptions[0]?.dataset.help);
  from.addEventListener("change", explain);
  box.querySelectorAll("[data-example]").forEach((b) => b.addEventListener("click", () => {
    from.value = b.dataset.example;
    text.value = b.dataset.text;
    explain(); counter(); say(error, ""); text.focus({ preventScroll: true });
  }));
  text.addEventListener("input", () => { counter(); if (text.value.trim()) say(error, ""); });
  text.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) form.requestSubmit(); });
  $("try-keys").textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? "or press ⌘ + Enter" : "or press Ctrl + Enter";
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(result.querySelector(".result-text")?.textContent || ""); copy.textContent = "Copied"; }
    catch (e) { copy.textContent = "Select the text to copy"; }
  });
  form.addEventListener("submit", translate);
  counter(); explain();
  check();
})();
