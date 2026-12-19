// The hero's projector screen: moves on every few seconds until someone picks a game (or prefers less motion).
const slides = [...document.querySelectorAll(".screen img")];
const picks = [...document.querySelectorAll(".dots button")];
let at = 0;
function show(i) {
  at = i;
  slides[i].loading = "eager";
  slides.forEach((s, k) => s.classList.toggle("on", k === i));
  picks.forEach((b, k) => b.setAttribute("aria-pressed", k === i));
}
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const timer = still ? 0 : setInterval(() => document.hidden || show((at + 1) % slides.length), 4500);
picks.forEach((b, i) => b.addEventListener("click", () => { clearInterval(timer); show(i); }));

// Filter the games.
const grid = document.querySelector(".grid");
const chips = [...document.querySelectorAll(".chips button")];
grid.classList.add("all");
chips.forEach(chip => chip.addEventListener("click", () => {
  const f = chip.dataset.f;
  chips.forEach(c => c.setAttribute("aria-pressed", c === chip));
  grid.classList.toggle("all", !f);
  for (const card of grid.children) card.hidden = !!f && !card.dataset.g.split(" ").includes(f);
}));

// The current version, from GitHub: the download buttons get the latest zip (its name has the version in it, e.g.
// SimGolfArcade-v2026.12.1-win64.zip). Without it the buttons open the latest release's page, which reads fine as it is.
fetch("https://api.github.com/repos/kl534/sim-arcade/releases/latest")
  .then(r => r.ok ? r.json() : Promise.reject())
  .then(r => {
    const zip = r.assets.find(a => /^SimGolfArcade(-v[0-9][^/]*)?-win64\.zip$/.test(a.name));
    if (!zip) return;
    for (const link of document.querySelectorAll("[data-download]")) link.href = zip.browser_download_url;
    const size = Math.round(zip.size / 1e6);
    document.getElementById("version").textContent = `${r.tag_name} · ${size} MB`;
    document.getElementById("file").textContent = `${r.tag_name} for 64-bit Windows, ${size} MB. Unzip and play.`;
  })
  .catch(() => {});
