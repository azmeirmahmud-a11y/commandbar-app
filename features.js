// The small pictures on the features page. Each plays in a loop while it is on screen and starts over when you come back.
// With reduced motion nothing plays, and the page shows how each one ends.
(() => {
  if (calm || !("IntersectionObserver" in window)) return;
  const plays = {};
  const type = async (el, text, w, pace = 55) => {
    el.classList.add("live");
    for (let i = 1; i <= text.length; i++) { el.textContent = text.slice(0, i); await w(pace); }
    await w(260); el.classList.remove("live");
  };
  const hide = (...l) => l.flat().forEach(e => e.classList.add("gone")), reveal = (...l) => l.flat().forEach(e => e.classList.remove("gone"));
  const note = text => { const d = document.createElement("div"); d.className = "row waiting"; const s = document.createElement("span"), b = document.createElement("b"); b.textContent = text; s.append(b); d.append(s); return d; };

  // One bar that types, thinks and answers; most pictures are this
  const ask = async (box, w, text, { think = 0, says } = {}) => {
    const bar = $(".bar", box), list = $(".list", box), typed = $(".typed", box), rows = [...list.children];
    hide(rows); await type(typed, text, w);
    if (think) {
      bar.classList.add("working"); let wait;
      if (says) { wait = note(says); list.prepend(wait); rows.forEach(r => r.hidden = true); }
      await w(think);
      bar.classList.remove("working"); if (wait) { wait.remove(); rows.forEach(r => r.hidden = false); }
    }
    for (const r of rows) { void r.offsetWidth; reveal(r); await w(170); }
  };

  plays.google = async (box, w) => {
    const people = $$(".acct", box), typed = $(".typed", box), list = $(".list", box), rows = $$(".row", list), bar = $(".bar", box);
    people.forEach(p => { p.classList.add("off"); p.classList.remove("lit"); }); hide(rows); typed.textContent = "";
    await w(500);
    for (const p of people) { p.classList.remove("off"); await w(520); }
    await w(300); await type(typed, "kyoto", w, 95);
    for (const r of rows) {
      const p = people.find(p => p.dataset.a === r.dataset.a);
      reveal(r); if (p) p.classList.add("lit"); await w(480); if (p) p.classList.remove("lit");
    }
    await w(2600); hide(rows); await w(320); rows.forEach(r => r.hidden = true);
    await type(typed, "when is my flight to Kyoto?", w, 48);
    const wait = note("Checking Google, then asking AI..."); list.append(wait); bar.classList.add("working"); await w(1900);
    const a = document.createElement("div"); a.className = "answer gone"; a.textContent = "You fly on Thursday 8 April at 9:15 am. It’s in your calendar as “Kyoto trip: flight out”.";
    wait.remove(); bar.classList.remove("working"); list.append(a); void a.offsetWidth; reveal(a);
    await w(4200);
  };
  plays.google.reset = box => { $$(".list > :not([data-a])", box).forEach(e => e.remove()); };

  plays.read = async (box, w) => {
    const page = $(".page", box); page.classList.remove("scan"); hide($(".answer", box)); $(".typed", box).textContent = "";
    await w(700); setTimeout(() => page.classList.add("scan"), 1100);
    await ask(box, w, "summarise this", { think: 1500 }); await w(4200);
  };
  plays.point = async (box, w) => {
    const ring = $(".spot", box); hide(ring); $(".typed", box).textContent = "";
    await w(500); await ask(box, w, "where do I export this?", { think: 1100 }); reveal(ring); await w(4000);
  };
  plays.web = async (box, w) => { $(".typed", box).textContent = ""; hide([...$(".list", box).children]); await w(400); await ask(box, w, "when do cherry trees bloom?", { think: 1700, says: "Searching the web..." }); await w(4400); };
  plays.file = async (box, w) => {
    const chip = $(".chip", box); chip.classList.add("off"); $(".typed", box).textContent = ""; hide($(".answer", box));
    await w(600); chip.classList.remove("off"); await w(700); await ask(box, w, "when can I move out?", { think: 1300 }); await w(4400);
  };
  plays.voice = async (box, w) => {
    const wave = $(".wave", box), typed = $(".typed", box), row = $(".row", box); wave.classList.add("hush"); typed.textContent = ""; hide(row);
    await w(500); wave.classList.remove("hush"); await w(500);
    let said = ""; for (const word of ["20%", "of", "150"]) { said += (said && " ") + word; typed.textContent = said; await w(360); }
    await w(300); wave.classList.add("hush"); reveal(row); await w(3000);
  };
  plays.clip = async (box, w) => {
    const rows = $$(".row", box), pick = n => rows.forEach((r, i) => r.classList.toggle("on", i === n));
    for (const n of [0, 1, 2, 1]) { pick(n); await w(1000); }
    const small = $("small", rows[1]), was = small.textContent; small.textContent = "Copied"; await w(1500); small.textContent = was;
  };
  plays.clip.reset = box => { $("small", $$(".row", box)[1]).textContent = "Mail, 1 hr. ago"; };
  plays.rewrite = async (box, w) => {
    const [a, b] = $$(".win", box), text = plays.rewrite.text ||= b.textContent; hide(b); b.textContent = text; await w(1200); b.textContent = " "; reveal(b);
    await type(b, text, w, 30); await w(3200);
  };
  plays.rewrite.reset = box => { if (plays.rewrite.text) $(".after", box).textContent = plays.rewrite.text; };
  plays.sum = async (box, w) => {
    const out = $(".row b", box);
    for (const [q, a] of [["15% of 240", "36"], ["100 usd to myr", "418.71 MYR"], ["12 km in miles", "7.46 miles"]]) {
      hide($(".row", box)); $(".typed", box).textContent = ""; await w(350); out.textContent = a; await ask(box, w, q); await w(1700);
    }
  };

  const see = new IntersectionObserver(l => l.forEach(e => e.isIntersecting ? e.target.play() : e.target.stop()), { threshold: .35 });
  $$("[id^=d-]").forEach(box => {
    const play = plays[box.id.slice(2)]; let turn = 0;
    if (!play) return;
    const reset = () => {
      $$(".waiting", box).forEach(e => e.remove());
      $$(".working", box).forEach(e => e.classList.remove("working")); $$(".live", box).forEach(e => e.classList.remove("live"));
      $$(".list > *", box).forEach(e => e.hidden = false);
      if (play.reset) play.reset(box);
    };
    box.stop = () => { turn++; };   // whatever was waiting is simply never woken
    box.play = async () => {
      const me = ++turn, w = ms => new Promise(r => setTimeout(() => { if (me === turn) r(); }, ms));
      for (;;) { reset(); box.classList.remove("out"); await play(box, w); box.classList.add("out"); await w(320); }
    };
    see.observe(box);
  });
})();
