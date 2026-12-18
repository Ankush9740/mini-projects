const curves = [
  { badge:"O(1)", name:"Constant", idx:"01", path:"M10 80 L190 80", desc:"No growth. One operation whether you have ten items or ten million.", code:"array[0] → 1 step" },
  { badge:"O(log n)", name:"Logarithmic", idx:"02", path:"M10 82 C 46 46, 78 38, 190 16", desc:"Cuts the problem down each step. Doubling input adds just one step.", code:"binary search → halves" },
  { badge:"O(n)", name:"Linear", idx:"03", path:"M10 82 L190 14", desc:"Grows in direct proportion to the input. One pass over every item.", code:"for (i of items) → n steps" },
  { badge:"O(n log n)", name:"Linearithmic", idx:"04", path:"M10 82 C 70 74, 132 50, 190 10", desc:"Linear passes that split and merge. The sweet spot for sorting.", code:"merge sort → n·log n" },
  { badge:"O(n²)", name:"Quadratic", idx:"05", path:"M10 88 Q 102 86 190 10", desc:"Every item meets every item. Doubling input quadruples the work.", code:"nested loops → n² steps" },
  { badge:"O(2ⁿ)", name:"Exponential", idx:"06", path:"M10 90 C 132 89, 168 84, 190 8", desc:"Each new element doubles the work. Fine for n = 20, impossible at 100.", code:"all subsets → 2ⁿ" }
];

const grid = document.getElementById("curveGrid");
grid.innerHTML = curves.map(c => `
  <article class="curve-card" tabindex="0">
    <div class="cc-top"><span class="cc-idx mono">${c.idx}</span><span class="cc-badge mono">${c.badge}</span></div>
    <svg class="cc-chart" viewBox="0 0 200 100" aria-hidden="true">
      <path class="cc-axis" d="M10 6 V90 H192" />
      <path class="cc-line" d="${c.path}" />
    </svg>
    <div class="cc-name">${c.name}</div>
    <p class="cc-desc">${c.desc}</p>
    <div class="cc-code mono">${c.code}</div>
  </article>
`).join("");

const revealObserver = new IntersectionObserver((entries, obs) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("in-view");
      obs.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

document.querySelectorAll(".reveal, .curve-card").forEach(el => revealObserver.observe(el));

const sections = [...document.querySelectorAll("section[id]")];
const navLinks = [...document.querySelectorAll(".topnav a")];
const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.id;
      navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + id));
    }
  });
}, { threshold: 0.35 });
sections.forEach(s => sectionObserver.observe(s));

const fill = document.getElementById("progressFill");
let ticking = false;
function updateProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
  fill.style.height = pct + "%";
  ticking = false;
}
window.addEventListener("scroll", () => {
  if (!ticking) { requestAnimationFrame(updateProgress); ticking = true; }
}, { passive: true });
updateProgress();

const memSlider = document.getElementById("memSlider");
const memN = document.getElementById("memN");
const memConst = document.getElementById("memConst");
const memLinear = document.getElementById("memLinear");
function renderMemory() {
  const n = Number(memSlider.value);
  memN.textContent = n;
  memConst.innerHTML = Array.from({ length: 2 }, (_, i) => `<i style="animation-delay:${i * 40}ms"></i>`).join("");
  memLinear.innerHTML = Array.from({ length: n }, (_, i) => `<i style="animation-delay:${i * 9}ms"></i>`).join("");
}
memSlider.addEventListener("input", renderMemory);
renderMemory();

const labData = [
  { label:"O(1)", fn:n => 1 },
  { label:"O(log n)", fn:n => Math.log2(n) + 1 },
  { label:"O(n)", fn:n => n },
  { label:"O(n log n)", fn:n => n < 2 ? 1 : n * Math.log2(n) },
  { label:"O(n²)", fn:n => n * n },
  { label:"O(2ⁿ)", fn:n => Math.pow(2, n) }
];
const labSlider = document.getElementById("labSlider");
const labN = document.getElementById("labN");
const bars = document.getElementById("bars");
bars.innerHTML = labData.map((d, i) => `
  <div class="bar-row">
    <span class="bar-label">${d.label}</span>
    <div class="bar-track"><div class="bar-fill" id="bar${i}"></div></div>
    <span class="bar-value" id="val${i}">—</span>
  </div>
`).join("");
function formatCount(x) {
  if (!isFinite(x)) return "∞";
  if (x >= 1e6) return x.toExponential(1).replace("e+", "e");
  return Math.round(x).toLocaleString("en-US");
}
function renderLab() {
  const v = Number(labSlider.value);
  const n = Math.max(1, Math.round(Math.pow(10, v / 25)));
  labN.textContent = n.toLocaleString("en-US");
  const logs = labData.map(d => {
    const ops = d.fn(n);
    return isFinite(ops) ? Math.log10(Math.max(ops, 1)) : 300;
  });
  const maxLog = Math.max(...logs, 1);
  labData.forEach((d, i) => {
    const ops = d.fn(n);
    document.getElementById("bar" + i).style.width = Math.pow(logs[i] / maxLog, 0.45) * 100 + "%";
    document.getElementById("val" + i).textContent = formatCount(ops);
  });
}
labSlider.addEventListener("input", renderLab);
renderLab();

const cheat = [
  ["O(1)","Constant","Flat","array[0], hash lookup"],
  ["O(log n)","Logarithmic","Slow rise","binary search"],
  ["O(n)","Linear","Steady","one loop over n"],
  ["O(n log n)","Linearithmic","Steady +","merge / heap sort"],
  ["O(n²)","Quadratic","Steep","nested loops"],
  ["O(2ⁿ)","Exponential","Wall","all subsets"],
  ["O(n!)","Factorial","Wall","all permutations"]
];
document.getElementById("cheatBody").innerHTML = cheat.map(r => `
  <tr><td class="c-not">${r[0]}</td><td class="c-name">${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>
`).join("");

document.querySelectorAll(".word-in").forEach(el => {
  const text = el.textContent;
  el.textContent = "";
  [...text].forEach((ch, i) => {
    const span = document.createElement("span");
    span.className = "ch";
    span.style.setProperty("--i", i);
    span.textContent = ch;
    el.appendChild(span);
  });
});

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const hero = document.querySelector(".hero");
  const curve = document.querySelector(".hero-curve");
  const grid = document.querySelector(".hero-grid");
  let tx = 0, ty = 0, cx = 0, cy = 0;
  hero.addEventListener("mousemove", e => {
    tx = (e.clientX / window.innerWidth - .5) * 2;
    ty = (e.clientY / window.innerHeight - .5) * 2;
  });
  hero.addEventListener("mouseleave", () => { tx = 0; ty = 0; });
  (function drift() {
    cx += (tx - cx) * .05;
    cy += (ty - cy) * .05;
    curve.style.transform = `translate3d(${cx * 9}px,${cy * 7}px,0)`;
    grid.style.transform = `translate3d(${cx * -5}px,${cy * -4}px,0)`;
    requestAnimationFrame(drift);
  })();
}
