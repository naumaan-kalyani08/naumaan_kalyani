// The "living" scrollbar (styles: the Scrollbars block in index.css).
//  - Auto-hide: <html>.is-scrolling while the page moves; the pill is faint at rest.
//  - Colour by progress: --sb-b slides blue → indigo → cyan down the page.
//  - Section colour: --sb-a takes the accent of the section at mid-screen.
// Every write restyles the whole page (the variables are inherited), so
// values are only written when they change: ~20 progress steps over the
// full page, one write per section entered, the class twice per gesture.

const SECTION_RGB = {
  home: "59 130 246", // blue
  process: "99 102 241", // indigo
  about: "139 92 246", // violet
  stats: "14 165 233", // sky
  services: "99 102 241", // indigo
  work: "236 72 153", // pink
  experience: "20 184 166", // teal
  skills: "6 182 212", // cyan
  contact: "59 130 246", // blue
};
const DEFAULT_RGB = SECTION_RGB.home;
const PROGRESS_STOPS = [
  [59, 130, 246], // blue
  [99, 102, 241], // indigo
  [6, 182, 212], // cyan
];
const STEPS = 20;
const IDLE_MS = 900; // after the last scroll event

const progressRgb = (t) => {
  const span = t * (PROGRESS_STOPS.length - 1);
  const i = Math.min(PROGRESS_STOPS.length - 2, Math.floor(span));
  const f = span - i;
  const [a, b] = [PROGRESS_STOPS[i], PROGRESS_STOPS[i + 1]];
  return a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(" ");
};

export function installScrollbar() {
  // Phones and tablets draw their own overlay scrollbars: nothing to drive.
  if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return () => {};

  const root = document.documentElement;
  let step = -1;
  let section = null;
  let scrolling = false;
  let idleTimer = 0;
  let frame = 0;

  const setSection = (name) => {
    if (name === section) return;
    section = name;
    root.style.setProperty("--sb-a", SECTION_RGB[name] ?? DEFAULT_RGB);
  };

  const updateProgress = () => {
    frame = 0;
    const max = root.scrollHeight - window.innerHeight;
    const next = max > 0 ? Math.round(Math.min(1, Math.max(0, window.scrollY / max)) * STEPS) : 0;
    if (next === step) return;
    step = next;
    root.style.setProperty("--sb-b", progressRgb(step / STEPS));
  };

  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(updateProgress);
    if (!scrolling) {
      scrolling = true;
      root.classList.add("is-scrolling");
    }
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      scrolling = false;
      root.classList.remove("is-scrolling");
    }, IDLE_MS);
  };

  // The section crossing the middle of the viewport sets the colour.
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (entry.isIntersecting) setSection(entry.target.id || entry.target.classList[0]);
      }),
    { rootMargin: "-50% 0px -50% 0px" }
  );
  document.querySelectorAll("main section").forEach((el) => io.observe(el));

  setSection("home");
  updateProgress();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    io.disconnect();
    clearTimeout(idleTimer);
    cancelAnimationFrame(frame);
    root.classList.remove("is-scrolling");
    root.style.removeProperty("--sb-a");
    root.style.removeProperty("--sb-b");
  };
}
