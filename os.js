// Mac or Windows? Runs before the page is drawn, so nobody sees the wrong one first. The switch (app.js) remembers a choice.
(() => {
  let os = new URLSearchParams(location.search).get("os");
  try { os = os || localStorage.getItem("os"); } catch {}
  if (os !== "mac" && os !== "windows") os = /Windows/.test(navigator.userAgent) ? "windows" : "mac";
  document.documentElement.dataset.os = document.documentElement.dataset.only || os;   // the pages for one computer say which
})();

// Addresses without .html: /features, not /features.html. GitHub Pages answers both, so an old link still opens and is tidied here
if (location.protocol === "https:" && /\.html$/.test(location.pathname))
  history.replaceState(null, "", location.pathname.replace(/(index)?\.html$/, "") + location.search + location.hash);
