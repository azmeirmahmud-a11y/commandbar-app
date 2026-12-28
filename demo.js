// The bar on the home page. It runs in the browser: sums, units, apps, the clipboard and pointing at this page work
// like the app. No AI is connected, and it says so rather than making an answer up.
(() => {
  const bar = $("#bar"), input = $("#q"), list = $("#list"), say = $("#say");
  if (!bar) return;
  const RATES = {"USD": 1.0, "MYR": 4.1871, "SGD": 1.3013, "EUR": 0.9346, "GBP": 0.7825, "JPY": 161.6863, "AUD": 1.5414, "IDR": 18406.2516, "THB": 34.1709, "CNY": 6.712, "INR": 92.4967, "KRW": 1333.0764};   // per US dollar; examples, the app fetches current ones
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const icon = p => `<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const I = {
    chat: icon('<path d="M4 3h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3.5V14H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM6 7h8M6 10h5"/>'),
    web: icon('<circle cx="10" cy="10" r="7.5"/><path d="M2.5 10h15M10 2.5c5 5 5 10 0 15M10 2.5c-5 5-5 10 0 15"/>'),
    app: icon('<rect x="3" y="3" width="14" height="14" rx="4"/>'), aim: icon('<circle cx="10" cy="10" r="6.5"/><path d="M10 1.5v4M10 14.5v4M1.5 10h4M14.5 10h4"/>'),
    page: icon('<path d="M5 2.5h7l3.5 3.5v11.5H5zM8 10h5M8 13h5"/>'), clip: icon('<path d="M7 3H4.5v14h11V3H13M7 1.800h6v3H7z"/>')
  };
  const pc = () => isWindows(), box = () => pc() ? "PC" : "Mac", ret = () => pc() ? "Enter" : "Return", keys = () => pc() ? "Alt+Space" : "Command+Space";
  // The three questions under the bar, with answers written in advance
  const SHOWN = {
    "where do i export this?": () => [{ icon: I.aim, title: "File, then Export", sub: "In the app, a ring lands on it. You do the clicking." }],
    "find the budget pdf": () => [{ icon: I.page, title: "Budget 2027.pdf", sub: `In Documents. ${ret()} opens it.` }],
    "make this email friendlier": () => [{ answer: ["Hi Sam, thanks for waiting. The budget is ready for you."], note: "An example. The app rewrites the words you highlight." }]
  };
  const clips = [["12 Jalan Bunga Raya, Ipoh", "Mail, 2 min. ago"], ["Invoice 2041 is attached", "Mail, 1 hr. ago"], ["See you at 7", "Messages, 3 hr. ago"]];
  const asked = [];
  let items = [], on = 0, run = 0, touched = false;

  // MARK: showing rows
  function show(rows, pick = 0) {
    items = rows; on = Math.min(pick, rows.length - 1);
    list.replaceChildren(...rows.map((r, i) => {
      if (r.answer) {
        const a = el("div", "answer"); r.answer.forEach(t => a.append(el("p", "", t))); if (r.note) a.append(el("small", "", r.note));
        a.setAttribute("role", "option"); a.id = "o" + i; return a;
      }
      const b = el("div", "row" + (r.big ? " big" : "")); b.id = "o" + i; b.setAttribute("role", "option");
      if (r.icon) { const t = el("span", "tile" + (r.icon === I.web ? " web" : "")); t.innerHTML = r.icon; b.append(t); }
      const s = el("span"); if (r.big) s.append(el("small", "", r.over)); s.append(el("b", "", r.title), el("small", "", r.sub || "")); b.append(s);
      b.onmousemove = () => { if (on !== i) { on = i; mark(); } };
      b.onclick = () => { input.focus({ preventScroll: true }); on = i; mark(); go(); };
      return b;
    }));
    input.setAttribute("aria-expanded", rows.length > 0); mark();
  }
  function mark() {
    [...list.children].forEach((c, i) => { c.classList.toggle("on", i === on && c.classList.contains("row")); c.setAttribute("aria-selected", i === on); });
    if (items.length) input.setAttribute("aria-activedescendant", "o" + on); else input.removeAttribute("aria-activedescendant");
  }
  const go = () => items[on] && items[on].run && items[on].run();
  const tell = (title, sub, ic = I.chat) => { show([{ icon: ic, title, sub }]); say.textContent = title + ". " + sub; };

  // MARK: sums, units and money
  function calc(src) {   // a small reader for sums; nothing typed here is ever run as code
    let s = src.toLowerCase().replace(/,/g, "").replace(/[×x](?=\s*[\d(])/g, "*").replace(/÷/g, "/").replace(/(\d(?:\.\d+)?)\s*%\s*of\s*/g, "$1/100*").replace(/=\s*$/, "").replace(/\s+/g, "");
    if (!/^[\d.+\-*/^()%]+$/.test(s) || !/\d/.test(s) || !/[+\-*/^%]/.test(s.slice(1))) return null;
    let i = 0;
    const expr = () => { let v = term(); while (s[i] === "+" || s[i] === "-") v = s[i++] === "+" ? v + term() : v - term(); return v; };
    const term = () => { let v = pow(); while (s[i] === "*" || s[i] === "/") v = s[i++] === "*" ? v * pow() : v / pow(); return v; };
    const pow = () => { const v = unary(); return s[i] === "^" ? (i++, v ** pow()) : v; };
    const unary = () => s[i] === "-" ? (i++, -unary()) : atom();
    const atom = () => {
      let v;
      if (s[i] === "(") { i++; v = expr(); if (s[i++] !== ")") throw 0; }
      else { const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; v = +m[0]; }
      while (s[i] === "%") { i++; v /= 100; }
      return v;
    };
    try { const v = expr(); return i === s.length && isFinite(v) ? v : null; } catch { return null; }
  }
  const num = (v, d = 6) => v.toLocaleString("en-US", { maximumFractionDigits: Math.abs(v) >= 1 ? Math.min(d, 4) : 8 });
  const UNITS = [
    { mm: .001, cm: .01, m: 1, km: 1000, in: .0254, ft: .3048, yd: .9144, mi: 1609.344 },
    { mg: 1e-6, g: .001, kg: 1, oz: .028349523125, lb: .45359237, st: 6.35029318 },
    { ml: .001, l: 1, cup: .2365882365, pt: .473176473, gal: 3.785411784 },
    { s: 1, min: 60, h: 3600, day: 86400, week: 604800 }, { kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12 }
  ];
  const ALSO = { metre: "m", meter: "m", kilometre: "km", kilometer: "km", centimetre: "cm", centimeter: "cm", inch: "in", inches: "in", '"': "in", foot: "ft", feet: "ft", yard: "yd", mile: "mi", gram: "g", kilo: "kg", kilogram: "kg", ounce: "oz", pound: "lb", stone: "st", litre: "l", liter: "l", gallon: "gal", second: "s", sec: "s", minute: "min", mins: "min", hour: "h", hr: "h", rm: "MYR", ringgit: "MYR", dollar: "USD", $: "USD", euro: "EUR", yen: "JPY", quid: "GBP" };
  const also = u => Object.hasOwn(ALSO, u) && ALSO[u];
  const unit = u => also(u) || also(u.replace(/s$/, "")) || (UNITS.some(g => Object.hasOwn(g, u)) || RATES[u.toUpperCase()] ? u : u.replace(/s$/, ""));
  function convert(q) {
    const m = /^(rm|\$)?\s*(-?[\d,]*\.?\d+)\s*°?\s*([a-z$"]*)\s+(?:to|in|into|as)\s+°?([a-z$"]+)\??$/i.exec(q.trim()); if (!m) return null;
    const v = +m[2].replace(/,/g, ""), a = unit((m[3] || m[1] || "").toLowerCase()), b = unit(m[4].toLowerCase()), A = a.toUpperCase(), B = b.toUpperCase();
    if (RATES[A] && RATES[B]) return { over: `${num(v)} ${A} =`, title: (v / RATES[A] * RATES[B]).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + B, sub: "An example rate. The app fetches a current one.", big: true };
    const T = { c: "C", celsius: "C", f: "F", fahrenheit: "F" };
    if (T[a] && T[b]) return { over: `${num(v)} °${T[a]} =`, title: num(T[a] === T[b] ? v : T[a] === "C" ? v * 9 / 5 + 32 : (v - 32) * 5 / 9, 2) + " °" + T[b], sub: `${ret()} to copy`, big: true };
    const g = UNITS.find(g => Object.hasOwn(g, a) && Object.hasOwn(g, b));
    return g ? { over: `${num(v)} ${a} =`, title: num(v * g[a] / g[b]) + " " + b, sub: `${ret()} to copy`, big: true } : null;
  }

  // MARK: this page
  const PLACES = [
    [/pric|cost|how much/, "#price h2", "The price is here"],
    [/buy|pay|purchase|order|get (it|this)|download|install/, "[data-get]", "The download is coming soon"], [/film|video|watch/, "#sound,#film", "Play the film here"],
    [/siri/, "#siri", "The comparison is here"], [/windows|\bpc\b/, "#when table", "Mac and Windows, side by side"], [/feature|what can|google|gmail|drive|calendar/, "#all", "Every feature is here"], [/question|faq|help/, "#questions h2", "Questions are here"]
  ];
  const FACTS = [
    [/\b(pric|cost|how much)/, () => "The download is coming soon: CommandBar is still in testing. You bring your own AI: a Claude plan, a ChatGPT plan (beta), or a key."],
    [/\bintel|which mac|what mac|macos|old mac/, () => "Any Mac with macOS 14 or later, with Apple silicon or Intel. A Windows version is planned."], [/windows|\bpc\b/, () => "A Windows version is planned. It starts with the main features: files, apps, clipboard, talking, the ring and your choice of AI."], [/iphone|ipad|android/, () => "It is for computers: the Mac first, and Windows after that."],
    [/siri/, () => "Both can answer questions about your screen, look things up and help you write. With CommandBar you pick the AI. Siri AI can also send messages and take actions in your apps, which CommandBar doesn't do."],
    [/private|privacy|safe|my data|see my screen/, () => "Your keys, saved chats and clipboard history stay on your computer. When you ask the AI something, what it needs to answer goes to the service you connected. Nothing comes to us."],
    [/google|gmail|\bdrive\b|calendar|microsoft|outlook/, () => "You will be able to connect more than one Google account and search Gmail, Drive and Calendar in all of them at once. It switches on once Google has approved the app. Microsoft accounts are coming soon."],
    [/which ai|api key|subscription|my plan|chatgpt|claude|gemini|openai|openrouter|groq|mistral|deepseek|grok|ollama|lm studio/, () => "It works with a Claude subscription, or with a key from OpenAI, Claude, Gemini, OpenRouter, Groq, Mistral, DeepSeek or Grok. Ollama and LM Studio run on your own computer. ChatGPT subscriptions are in beta and may not connect for everyone yet."],
    [/commandbar|what (is|does) (this|it)\b/, () => `CommandBar is a bar for your ${box()} that opens with ${keys()}. It finds apps and files, does sums, keeps what you copied, reads your screen when you ask, and passes questions to the AI you choose.`]
  ];
  let ringOff;
  function point([, sel, label]) {
    if (ringOff) ringOff();
    const t = $$(sel).find(e => !e.hidden && e.getClientRects().length); if (!t) return;
    clear(); input.blur();
    t.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    const ring = el("div", "spot"); ring.append(el("span", "", label)); document.body.append(ring);
    const place = () => { const r = t.getBoundingClientRect(); Object.assign(ring.style, { left: r.left + scrollX - 9 + "px", top: r.top + scrollY - 9 + "px", width: r.width + 18 + "px", height: r.height + 18 + "px" }); };
    place(); const timer = setTimeout(() => ringOff(), 7000); const watch = setInterval(place, 200);
    ringOff = () => { clearTimeout(timer); clearInterval(watch); ring.remove(); removeEventListener("mousedown", ringOff); ringOff = null; };
    setTimeout(() => ringOff && addEventListener("mousedown", ringOff), 300);
    say.textContent = label;
  }
  async function ask(q, answer, note, ms = 1500) {
    const me = ++run; asked.unshift(q); input.value = "";
    show([{ title: "Asking AI...", sub: "“" + q + "”" }]); bar.classList.add("working");
    await wait(ms); if (me !== run) return;
    bar.classList.remove("working"); show([{ answer, note }]); say.textContent = answer.join(" ");
  }
  const readPage = q => ask(q, [`CommandBar is a bar for your ${box()}. Press ${keys()} to find files, reuse things you copied, or ask the AI you choose about what is on your screen.`,
    "The Mac version is in testing and coming soon. A Windows version is planned. Both use your own AI plan or key for the AI features."], "Written in advance for this demo. The app reads whichever window you are in.", 1900);
  const noAI = q => ask(q, ["In the app, the AI you connected would answer that right here, and search the web first if it needed to.", "This demo has no AI behind it, so it won't pretend to know."], "Try a sum, “where do I download this?” or “summarise this page”.");

  // MARK: what you typed
  const APPS = "App Store,Calculator,Calendar,Contacts,Finder,Mail,Maps,Messages,Music,Notes,Photos,Preview,Reminders,Safari,System Settings,Terminal".split(","), WINAPPS = "Calculator,Calendar,Clock,File Explorer,Microsoft Edge,Notepad,Paint,Photos,Settings,Snipping Tool,Terminal".split(",");
  const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
  function clipboard() {
    input.value = ""; run++; bar.classList.remove("working");
    show(clips.map(([t, sub]) => ({ icon: I.clip, title: t, sub: sub + `.  ${ret()}: copy`, run: async () => tell(await copy(t) ? "Copied" : "Your browser didn't allow copying", t, I.clip) })));
    say.textContent = "Clipboard, " + clips.length + " items";
  }
  function search() {
    run++; bar.classList.remove("working");
    const q = input.value.trim(), l = q.toLowerCase(); if (!q) return show([]);
    if (Object.hasOwn(SHOWN, l)) return show(SHOWN[l]());
    const out = [], v = calc(q), c = v == null ? convert(q) : { over: q.replace(/=\s*$/, "").trim() + " =", title: num(v), sub: `${ret()} to copy the answer and keep calculating`, big: true };
    if (c) out.push({ ...c, run: async () => { const ok = await copy(c.title); if (v != null) { input.value = String(+v.toPrecision(12)); search(); } else { items[on].sub = ok ? "Copied" : "Your browser didn't allow copying"; show(items, on); } } });
    if (!c) (pc() ? WINAPPS : APPS).filter(a => a.toLowerCase().split(" ").some(w => w.startsWith(l)) || a.toLowerCase().startsWith(l)).slice(0, 3).forEach(a =>
      out.push({ icon: I.app, title: a, sub: "Open application", run: () => tell(`On your ${box()}, this opens ` + a, "A web page isn't allowed to open your apps", I.app) }));
    const fact = FACTS.find(f => f[0].test(l)), place = /\b(where|how do i|how can i|show me|find|point|take me)\b/.test(l) && PLACES.find(p => p[0].test(l));
    if (place) out.push({ icon: I.aim, title: "Point it out on this page", sub: `${ret()} and a ring shows you where`, run: () => point(place) });
    if (/summar|tl;?dr|this page|read (this|my screen)|my screen/.test(l)) out.push({ icon: I.page, title: "Summarise this page", sub: `${ret()} to read what's on the screen`, run: () => readPage(q) });
    if (q.length > 1) {
      out.push({ icon: I.chat, title: "Ask AI: " + q, sub: `${ret()} to get an answer`, run: () => fact ? ask(q, [fact[1]()], "Answered from this page.") : noAI(q) });
      out.push({ icon: I.web, title: "Search the web for " + q, sub: "google.com", run: () => open("https://www.google.com/search?q=" + encodeURIComponent(q), "_blank", "noopener") });
    }
    show(out);
  }
  function clear() { run++; bar.classList.remove("working"); input.value = ""; show([]); }

  input.addEventListener("input", search);
  input.addEventListener("keydown", e => {
    if (e.isComposing) return;
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && items.length) { e.preventDefault(); on = (on + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length; mark(); }
    else if (e.key === "Enter") { e.preventDefault(); go(); }
    else if (e.key === "Escape") clear();
    else if (e.key === "Tab" && !e.shiftKey && !input.value && !items.length) { e.preventDefault(); clipboard(); }   // a second Tab moves on as usual
  });
  document.addEventListener("copy", () => { const t = String(getSelection()).trim().slice(0, 120); if (t) clips.unshift([t, "This page, just now"]); });
  $$("[data-info]").forEach(b => b.onclick = () => {
    start(); input.value = "";
    if (b.dataset.info === "mic") tell(`Hold ${pc() ? "Alt+Space" : "Option+Command"} and talk`, "In the app, your words appear in the bar as you speak");
    else if (b.dataset.info === "chat") tell("Chats are saved in the app", "Pick one up later, or open it in its own window");
    else if (asked.length) show(asked.slice(0, 5).map(q => ({ icon: I.chat, title: q, sub: "Asked just now", run: () => { input.value = q; search(); } })));
    else tell("Nothing asked yet", "What you ask here is listed until you leave the page");
  });
  $$("[data-try]").forEach(b => b.onclick = async () => {
    start(); clear(); input.focus({ preventScroll: true });
    if (!b.dataset.try) return clipboard();
    const me = run; for (const ch of b.dataset.try) { if (me !== run) return; input.value += ch; if (!calm) await wait(24); }
    if (me === run) search();
  });

  addEventListener("os", () => { if (touched) clear(); });

  // Plays by itself until someone uses it
  function start() { if (!touched) { touched = true; clear(); } }
  bar.addEventListener("pointerdown", e => { if (e.target.closest(".row")) touched = true; else start(); }); input.addEventListener("focus", start);
  bar.addEventListener("click", e => { if (e.target.closest(".top") && !e.target.closest("button")) input.focus({ preventScroll: true }); });
  (async () => {
    if (calm) return;
    await wait(1200);
    for (let n = 0; !touched; n++) {
      const q = ["Where do I export this?", "Find the budget PDF", "Make this email friendlier", "summarise this page"][n % 4];
      input.value = ""; show([]);
      for (const ch of q) { if (touched) return; input.value += ch; await wait(55); }
      if (touched) return; search();
      if (n % 4 === 3) { await wait(700); if (touched) return; go(); asked.length = 0; await wait(3600); }
      await wait(2600);
    }
  })();
})();
