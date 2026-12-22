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

// Clips: every game card plays a short silent clip of the game, from img/clips/NAME.mp4 (NAME is the card picture's
// name). On a mouse the clip previews on hover, in place of the picture; a click or tap (or Enter) opens it larger, with
// previous and next to go through the games. The clips load only when watched, so the page costs the same as before.
(() => {
  const cards = [...document.querySelectorAll(".card")].filter(c => c.querySelector("img"));
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const mouse = matchMedia("(hover: hover) and (pointer: fine)");
  const make = (name, poster, extra = {}) => {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto", poster, ...extra });
    v.setAttribute("muted", "");
    v.src = `img/clips/${name}.mp4`;
    return v;
  };
  const info = card => {
    const img = card.querySelector("img");
    return { card, img, title: card.querySelector("h3").textContent, name: img.getAttribute("src").match(/([^/]+)\.webp$/)[1] };
  };

  // The lightbox.
  const box = document.createElement("dialog");
  box.className = "lightbox";
  box.innerHTML = `<div class="stage"></div><p class="cap"><b></b><span>Clip from the game, played with the simulator</span></p>
    <div class="bar"><button type="button" data-go="-1">← Previous</button><a class="btn" data-download href="https://github.com/kl534/sim-arcade/releases/latest">Download free</a><button type="button" data-go="1">Next →</button></div>
    <button type="button" class="x" aria-label="Close">×</button>`;
  document.body.append(box);
  const stage = box.querySelector(".stage");
  let at = 0;
  const open = i => {
    const shown = cards.filter(c => !c.hidden);
    const n = shown.length;
    at = (i + n) % n;
    const g = info(shown[at]);
    box.dataset.at = cards.indexOf(shown[at]);
    stage.replaceChildren(make(g.name, g.img.src, { autoplay: !calm.matches, controls: calm.matches }));
    box.querySelector("b").textContent = g.title;
    box.querySelector("[data-download]").href = document.querySelector("[data-download]").href;
    if (!box.open) box.showModal();
    const v = stage.firstChild;
    if (!calm.matches) v.play().catch(() => {});
  };
  const step = d => {
    const shown = cards.filter(c => !c.hidden);
    open(shown.indexOf(cards[box.dataset.at]) + d);
  };
  box.addEventListener("click", e => {
    if (e.target.closest(".x") || e.target === box) box.close();
    else if (e.target.dataset.go) step(+e.target.dataset.go);
    else if (e.target.matches("video") && !calm.matches) e.target.paused ? e.target.play() : e.target.pause();
  });
  box.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
  box.addEventListener("close", () => stage.replaceChildren());

  for (const card of cards) {
    const g = info(card);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "clip";
    b.setAttribute("aria-label", `Watch ${g.title} in action`);
    g.img.replaceWith(b);
    b.append(g.img, Object.assign(document.createElement("span"), { className: "watch", textContent: "▶ Watch" }));
    b.addEventListener("click", () => open(cards.filter(c => !c.hidden).indexOf(card)));
    let preview;
    b.addEventListener("pointerenter", e => {
      if (e.pointerType !== "mouse" || !mouse.matches || calm.matches || preview) return;
      preview = make(g.name, g.img.src, { autoplay: true });
      preview.className = "preview";
      b.append(preview);
      preview.play().catch(() => {});
    });
    b.addEventListener("pointerleave", () => { preview?.remove(); preview = null; });
  }
})();
