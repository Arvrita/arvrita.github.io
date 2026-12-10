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
  // A message in another language's own script means that language, so switch for the visitor. In English letters, the
  // everyday words below tell Tenglish from Hinglish, so switch when they clearly say one. Otherwise Telugu or Hindi
  // picked means Tenglish or Hinglish, and French, Spanish and Portuguese are left as picked. English letters can't be
  // Korean, Chinese, Japanese, Arabic or Russian, so explain instead of sending a guess.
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
  // Everyday words of Tenglish and of Hinglish. Each is common in one and not used in the other, or in English, French,
  // Spanish or Portuguese, so words like "ki", "lo", "na", "sare" (in both) and "em", "ela", "se", "tu", "pata" (in
  // those) are left out on purpose. Common spellings are listed one by one.
  const wordSet = (list) => new Set(list.trim().split(/\s+/));
  const SAYS = {
    tenglish: wordSet(`
      nenu neenu naenu nuvvu nuvu meeru miru memu manam manamu vaadu vaaru vallu vaallu aame aayana ayana aavida atanu
      athanu atani athani idi idhi adi adhi ivi avi daani dhaani deeni vaari vaadi tana thana naku naaku neeku niku meeku
      miku maaku maku manaki vaadiki vaallaki vallaki daniki daaniki deeniki naadi needi meedi maadi manadi nannu ninnu
      mimmalni vaadini danni daanni ee mee loo
      ledu ledhu leedu laedu ledaa ledha leda ledhaa laedhaa kaadu kadu kaadhu kadhu kada kadaa kadha kadhaa avunu avnu
      aunu avuna avunaa vaddu vaddhu akkarledu parledu paravaledu paravaaledu
      emi emiti emti enti entii yenti yemi yemiti emaindi emayindi emaindhi emaina emanna emannav ekkada yekkada eppudu
      yeppudu epudu enduku endhuku yenduku endukante endhukante entha enta yentha evaru yevaru evadu evaro edo edho elaa
      yela elaga elagaa
      ippudu ipudu appudu apudu ikkada akkada malli chaala chalaa chaalaa baga baaga bagaa baagaa bagundi baagundi
      bagunnava bagunnara inkaa kuda kooda kudaa koodaa kuudaa mundu tarvata taruvata tarwata tharuvaatha ventane twaraga
      tondaraga nemmadiga repu ninna ivala ivvala eeroju roju rooju rojulu pakkana daggara lopala bayata
      kani kaani ayithe aithe aite ayite antey andukani anduke andhuke kabatti kaabatti lekapothe ani mariyu yokka
      kosam koosam gurinchi nundi nunchi varaku daaka lanti laanti vanti matrame maatrame maatram kante kantee
      undi undhi unna unnav unnava unnavu unnavaa unnanu unnaanu unnaru unnaaru unnadu unnaadu unnadi unnam unnamu
      unnaayi unnayi untadi untundi unte untey unda undaa
      cheyi cheyyi cheeyi cheyandi cheyyandi cheeyandi cheyali cheyyali chesa chesaa chesanu chesaanu chesav chesava
      chesadu chesindi chesaru chesam chesi chesina chestha chesta chestaa chestanu chesthanu chestav chesthav chestunav
      chesko cheskondi cheskunna chesukunna dayachesi cheppu cheppa cheppanu cheppandi cheppali cheppadu cheppindi
      chepta cheptha chudu choodu chudandi chusa chusaa chusanu chusav chusava chusindi chusadu chudali chusko chustha
      chusta vachanu vacha vachaa vachav vachava vachindi vachadu vacharu vachi vastha vastaa vastanu vasthanu
      vastav randi raadu raledu raaledu raavali vellu vellandi vellanu vellav vellava vellindi velladu velli vellali
      veltha velta veltanu poyindi poyanu poyadu potha potanu tinnava tinnanu tinali padukunna padukondi kavali kaavali
      kaavaali kavalante telusu telsu teliyadu teledu telidu ardham artham ardhamaindi arthamaindi ayyaka ayyindi ayindi
      aindi aipoyindi aipoindi avutundi avtundi avvadu avvaledu anukunta anukunnanu nachindi nachaledu ishtam istam
      matladu maatladu matladali kaligi chendina tirigi thirigi
      nanna naanna akka thammudu tammudu chelli annayya ammayi abbayi pillalu garu gaaru andi babai bava baava
      ayyo ayyayyo ra raa okati oka okka moodu naalugu konni anni manchi manchidi kotha kotta kottha pedda
      peddha chinna ekkuva takkuva avasaram dabbulu samayam intlo illu intiki chey kopam konchem nijamga nijanga nijam enni
      intha antha kalisi veldam veldaam tindam vastava chestava untava veltava istava cheptava chustava`),
    hinglish: wordSet(`
      hai hain hoon hun hu ho hota hoti hote tha thi raha rahi rahe rha rhi rhe nahi nahin nahii nhi nai
      kya kyaa kyu kyun kyon kyunki kyonki kyuki kaise kese kaisa kaisi kahan kahaan kaha kidhar idhar udhar yahan yaha
      wahan waha kab kaun kon kaunsa konsa kitna kitni kitne
      mujhe mujhko muje mujhse tujhe tujhse tumhe tumko tumse aapko aapse humko hume hame humein hamein usko isko unko
      usse isse unhe usne maine humne tumne aapne unhone mera meri mere tera teri tere tumhara tumhari tumhare hamara
      hamari hamare humara humari humare aapka aapki aapke apka apki apke apko uska uski uske unka unki unke iska iski
      iske apna apni apne khud tum aap hum woh wo yeh ye
      ko ka ke mein pe liye saath sath tak wala wali wale waala waali waale bhi aur lekin magar agar toh matlab mtlb
      isliye warna phir fir ab abhi kabhi tabhi hamesha aaj kal parso pehle pahle baad bahut bohot bahot bhot bht zyada
      jyada thoda thodi thode kam sirf bilkul zaroor shayad accha achha achcha theek thik sahi galat haan haa yaar
      bhai bhaiya didi ji dost kuch kuchh sab sabko sabhi sabse koi kisi kisko
      kar kr karo kro karna krna karke krke karte krte karta krta karti karne krne kiya kiye diya diye dena deta deti dete
      liya lena leta lete gaya gayi gaye gya gyi gye jaana jao jaata jaate jaake jayega aao aaya aayi aaye aana aate aaja
      hua hue hoga hogi honge hogaya hogya sakta sakte skta skte chahiye chaiye chahta chahte dekh dekho dekha
      dekhna dekhte suno suna sunna samjha samjhe samjho samajh batao bataya batana socho socha soch pucho rakho rakha
      bhejo bheja ruko baitho utho khao khaya khana chalo chal chalte chalta milte milta milenge milega karenge karega
      karegi karoge karunga dekhenge rahega
      baat baatein ghar kaam din raat subah shaam saal naam paisa paise zindagi duniya pyaar pyar dil yaad ek har jo jis
      jisko jiska jaisa jaise jaisi waisa waise aisa aisi`),
  };
  // Words that are Tenglish but also something else (Portuguese "em" and "ela", Hindi "chala"): they count, but only
  // next to a word from the list above
  const ALSO = { tenglish: wordSet("em ela chala ga"), hinglish: new Set() };
  // Word endings that only one of them has. Tenglish: chesthunna, vastunnaru, raaledu, vastundi, chestanu, chesanu,
  // vachadu, tinnava, cheyyochu, cheyyakunda, cheyyalani, cheyadaniki, chesukunna, pillalaku, vachindi. Hinglish: kijiye,
  // chahiye, dekhiyega
  const ENDS = {
    tenglish: new RegExp("^\\p{L}{2,}(?:(?:s?thunn?|s?tunn)aa?(?:v|vu|va|nu|ru|du|di|m|mu|yi)?|aa?ledh?u|th?undh?i|th?aa?(?:nu|du|ru)"
      + "|(?:s|ch|nn|y|pp)aa?(?:v|vu|nu|du|ru)|nnava|thaa?va|(?:va|o)(?:cch|cc|chh|ch)u|(?:dd|dh)aa?ma?|daam|akunda|aa?lani|aa?niki|kunn?aa?(?:nu|du|ru|v|vu|m|mu)?"
      + "|la(?:ku|nu))$|^\\p{L}{3,}indh?i$", "u"),
    hinglish: /^\p{L}+(?:jiy|khiy|thiy|hiy|niy|aiy)(?:e|ega)$/u,
  };
  // "tenglish" or "hinglish" when the message's words clearly say so, or "" when they don't
  const wordsSay = (message) => {
    const found = { tenglish: new Set(), hinglish: new Set() }, sure = { tenglish: 0, hinglish: 0 };
    const all = message.toLowerCase().match(/\p{L}+/gu) || [];
    for (const word of all) {
      // "nahiii" and "haaan" count as "nahi" and "haan"
      for (const form of [word, word.replace(/(\p{L})\1{2,}/gu, "$1"), word.replace(/(\p{L})\1{2,}/gu, "$1$1")]) {
        const lang = ["tenglish", "hinglish"].find((l) => SAYS[l].has(form) || ENDS[l].test(form) || ALSO[l].has(form));
        if (!lang) continue;
        if (!found[lang].has(form) && !ALSO[lang].has(form)) sure[lang]++;
        found[lang].add(form);
        break;
      }
    }
    const te = found.tenglish.size, hi = found.hinglish.size;
    const [lead, most, least] = te > hi ? ["tenglish", te, hi] : ["hinglish", hi, te];
    // Clearly: at least two of its words (one is enough in a message of one or two words), at least one of them from its
    // own list, and far more than the other's
    return most > 2 * least && sure[lead] > 0 && (most >= 2 || all.length <= 2) ? lead : "";
  };
  // Before sending: null if the message fits, { to } for the language to switch to, or { stop } to explain instead
  const mismatch = (lang, message) => {
    const script = writtenIn(message);
    if (!script || script === lang || (lang === "japanese" && script === "chinese")) return null;
    if (script !== "english letters") return { to: script };
    const to = wordsSay(message) || (TYPED_IN_ENGLISH_LETTERS.has(lang) ? lang : IN_ENGLISH_LETTERS[lang]);
    if (!to) return { stop: `That's typed in English letters. ${NEEDS[lang]}, or pick the language you typed.` };
    return to === lang ? null : { to };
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
