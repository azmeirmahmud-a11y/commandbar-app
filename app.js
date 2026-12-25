const S = window.SITE, $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Currency: remembered; ringgit to begin with for visitors in Malaysia
let saved; try { saved = localStorage.getItem("currency"); } catch {}
const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
const wanted = new URLSearchParams(location.search).get("currency") || saved;
let currency = S.price[wanted] ? wanted : ["Asia/Kuala_Lumpur", "Asia/Kuching"].includes(here) ? "MYR" : "USD";

function showCurrency() {
  const p = S.price[currency];
  $$("[data-now]").forEach(e => e.textContent = p.now);
  $$("[data-was]").forEach(e => e.textContent = p.was);
  $$("[data-currency]").forEach(b => b.setAttribute("aria-pressed", b.dataset.currency === currency));
  $$("[data-methods]").forEach(e => e.textContent = S.methods[currency]);
  const pay = $("#pay");
  if (pay) {
    const link = /^https:\/\//.test(S.pay[currency]) ? S.pay[currency] : "";
    $("#closed").hidden = !!link;
    pay.setAttribute("aria-disabled", !link);
    if (link) pay.href = link; else pay.removeAttribute("href");
  }
}
$$("[data-currency]").forEach(b => b.onclick = () => {
  currency = b.dataset.currency;
  try { localStorage.setItem("currency", currency); } catch {}
  showCurrency();
});
showCurrency();

$$("[data-email]").forEach(e => { if (S.email) { e.href = "mailto:" + S.email; e.textContent = S.email; } });
const dl = $("#download");
if (dl) { const ok = /^https:\/\//.test(S.download); $("#nofile").hidden = ok; dl.setAttribute("aria-disabled", !ok); if (ok) dl.href = S.download; }

// The download page starts the download by itself when you came from a Download button, on a Mac
const dmg = $("#dmg");
if (dmg) {
  const mac = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints < 2;   // an iPad also calls itself a Mac
  if (!mac) $("#how").textContent = "CommandBar is only for the Mac. Open this page on one to install it.";
  else if (document.referrer.startsWith(location.origin) && performance.getEntriesByType("navigation")[0]?.type === "navigate") {
    $("h1").textContent = "Your download is starting"; dmg.textContent = "Download again"; setTimeout(() => dmg.click(), 600);
  }
}

// Sections rise in as you reach them
if (!calm && "IntersectionObserver" in window) {
  const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  $$("[data-rise]").forEach(e => { e.classList.add("rise"); io.observe(e); });
}

// The film loops silently for as long as it is on screen; the one button turns its sound on and off
const film = $("#film");
if (film) {
  const sound = $("#sound");
  sound.onclick = () => {
    film.muted = !film.muted;
    sound.textContent = film.muted ? "Play Sound" : "Sound Off";
    if (calm && film.muted) film.pause(); else film.play().catch(() => {});   // with reduced motion, it moves only while you listen
  };
  if (!calm) new IntersectionObserver(([e]) => { if (e.isIntersecting) film.play().catch(() => {}); else film.pause(); }, { threshold: .4 }).observe(film);

  // The light around the film: its picture drawn very small, each frame melting into the last
  const light = $("#glow").getContext("2d");
  const paint = (from, how) => { light.globalAlpha = how; light.drawImage(from, 0, 0, 48, 27); };
  const still = new Image();
  still.onload = () => { if (film.currentTime === 0) paint(still, 1); };
  still.src = film.poster;
  let glowing = false, last = 0;
  const glow = now => {
    if (film.paused) { glowing = false; return; }
    if (now - last > 32) { last = now; if (film.readyState > 1) paint(film, .12); }
    requestAnimationFrame(glow);
  };
  film.addEventListener("playing", () => { if (!glowing) { glowing = true; requestAnimationFrame(glow); } });
}

// The waves between sections drift only while you can see them
if (!calm) {
  const seen = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle("live", e.isIntersecting)));
  $$(".flow").forEach(e => seen.observe(e));
}
