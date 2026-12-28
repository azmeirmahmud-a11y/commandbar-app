const S = window.SITE, $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Currency: remembered; ringgit to begin with for visitors in Malaysia
let saved; try { saved = localStorage.getItem("currency"); } catch {}
const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
const wanted = new URLSearchParams(location.search).get("currency") || saved;
let currency = wanted && Object.hasOwn(S.price, wanted) ? wanted : ["Asia/Kuala_Lumpur", "Asia/Kuching"].includes(here) ? "MYR" : "USD";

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

// The Mac and Windows switch. The words themselves are swapped by styles.css
const isWindows = () => document.documentElement.dataset.os === "windows";
const showPick = () => $$("[data-pick]").forEach(b => b.setAttribute("aria-pressed", b.dataset.pick === document.documentElement.dataset.os));
$$("[data-pick]").forEach(b => b.onclick = () => {
  document.documentElement.dataset.os = b.dataset.pick;
  try { localStorage.setItem("os", b.dataset.pick); } catch {}
  showPick(); dispatchEvent(new Event("os"));
});
showPick();

// Downloads: each version switches on by itself once it has an address in config.js
const out = os => /^https:\/\//.test(S.release[os]), names = { mac: "Mac", windows: "Windows" };
const isOut = os => os === "any" ? out("mac") || out("windows") : out(os);
$$("[data-get]").forEach(e => { const os = e.dataset.get; if (!out(os)) return; e.href = S.release[os]; e.removeAttribute("role"); e.removeAttribute("aria-disabled"); e.textContent = "Download for " + names[os]; });
$$("[data-soon]").forEach(e => e.hidden = isOut(e.dataset.soon)); $$("[data-live]").forEach(e => e.hidden = !isOut(e.dataset.live));

// On a phone, the dots under the swiped cards follow along
const four = $("#four");
if (four) four.addEventListener("scroll", () => {
  const most = four.scrollWidth - four.clientWidth; if (most < 1) return;
  const n = Math.round(four.scrollLeft / most * (four.children.length - 1));
  $$(".dotrow i").forEach((d, i) => d.classList.toggle("on", i === n));
}, { passive: true });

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

// The waves and the light in the footer move only while you can see them
if (!calm && "IntersectionObserver" in window) {
  const seen = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle("away", !e.isIntersecting)));
  $$(".flow, footer").forEach(e => seen.observe(e));
}

// The page's own colour follows the footer: it shows below the page in iPhone Safari
const foot = $("footer .giant") && $("footer");
if (foot && "IntersectionObserver" in window) new IntersectionObserver(([e]) => document.documentElement.classList.toggle("end", e.isIntersecting)).observe(foot);
