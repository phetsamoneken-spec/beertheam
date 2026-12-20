// Optional effects stay separate from sign-in, saving and QR verification.
const root = document.documentElement;
const main = document.querySelector("main");
const system = matchMedia("(prefers-reduced-motion: reduce)");
const key = "event-hub.reduce-motion";
let reduced = false;
try {
  reduced = localStorage.getItem(key) === "1";
} catch {
  // In private browsing the switch can still control this tab.
}

function applyPreference() {
  root.toggleAttribute("data-reduce-motion", system.matches || reduced);
  const control = main.querySelector("#reduce-motion");
  if (control) {
    control.checked = system.matches || reduced;
    control.disabled = system.matches;
    main.querySelector(".motion-settings small").hidden = !system.matches;
  }
}

main.addEventListener("change", (event) => {
  if (event.target.id !== "reduce-motion") return;
  reduced = event.target.checked;
  try {
    localStorage.setItem(key, reduced ? "1" : "0");
  } catch {}
  mount();
});
system.addEventListener("change", mount);

// Never hide a row while waiting for an observer, or change its measured height.
const outside = new WeakSet();
const reveal =
  window.IntersectionObserver &&
  new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) {
        outside.add(target);
        continue;
      }
      reveal.unobserve(target);
      if (outside.delete(target) && !target.matches(":focus-within"))
        target.classList.add("revealed");
    }
  });

let artwork;
let frame;
function moveArtwork() {
  frame = 0;
  if (!artwork) return;
  const y = Math.max(0, Math.min(scrollY, 260));
  const depth = Math.round(y * 0.15) + "px";
  if (artwork.style.getPropertyValue("--depth") !== depth)
    artwork.style.setProperty("--depth", depth);
}
function scrollArtwork() {
  if (!frame) frame = requestAnimationFrame(moveArtwork);
}

function mount() {
  applyPreference();
  reveal?.disconnect();
  removeEventListener("scroll", scrollArtwork);
  artwork = null;
  if (root.hasAttribute("data-reduce-motion")) return;
  artwork = main.querySelector(".photo-window, .event-strip");
  if (artwork) {
    moveArtwork();
    addEventListener("scroll", scrollArtwork, { passive: true });
  }
  if (reveal) {
    const items = main.querySelectorAll(
      ":scope > section:not(.sheet-progress,.welcome,.member-list,.camera,.result,.pass), .person, .member, .settings-tiles button",
    );
    for (const item of items) reveal.observe(item);
  }
}

// Only watch view replacements and the separately loaded roster. Sync messages,
// the clock, and virtualized guest rows should not restart page animations.
const rosterChanges = new MutationObserver(mount);
function pageChanged() {
  rosterChanges.disconnect();
  const roster = main.querySelector("#roster");
  if (roster) rosterChanges.observe(roster, { childList: true });
  mount();
}
new MutationObserver(pageChanged).observe(main, { childList: true });
pageChanged();

// Keep the control's own click, focus and form behavior intact.
function press(event) {
  if (root.hasAttribute("data-reduce-motion")) return;
  const button = event.target.closest?.("button:enabled");
  if (!button?.animate || button.closest("[inert]")) return;
  button.animate(
    [
      { boxShadow: "0 0 0 1px #e9a60070" },
      { boxShadow: "0 0 0 7px #e9a60000" },
    ],
    { duration: 340, easing: "ease-out" },
  );
}
document.addEventListener("pointerdown", (event) => {
  if (event.isPrimary && event.button === 0) press(event);
});
document.addEventListener("keydown", (event) => {
  if (!event.repeat && (event.key === " " || event.key === "Enter"))
    press(event);
});
