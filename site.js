{
  const fitRules = () => document.querySelectorAll("img.rule").forEach(r => {
    let h = r.nextElementSibling; if (!h || !/^H[1-3]$/.test(h.tagName)) return;
    const rg = document.createRange(); rg.selectNodeContents(h);
    const w = rg.getBoundingClientRect().width; if (!w) return;
    r.style.width = Math.round(w) + "px"; r.style.height = Math.max(3, Math.round(w * .0085)) + "px";
    if (getComputedStyle(h).textAlign === "center") { r.style.marginInline = "auto"; }
  });
  fitRules(); addEventListener("resize", fitRules); if (document.fonts) document.fonts.ready.then(fitRules);
  const form = document.getElementById("f");
  const sent = document.getElementById("sent");
  if (form) form.addEventListener("submit", e => {
    e.preventDefault();
    const name = document.getElementById("f-name").value.trim();
    const email = document.getElementById("f-email").value.trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) {
      sent.textContent = "Please add your name and a valid email.";
    } else {
      sent.textContent = "Thanks, " + name + ". This prototype doesn't send messages yet, so please email HIATUSforartists@gmail.com for now.";
      form.reset();
    }
    sent.style.display = "block";
  });
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("solid", scrollY > 40);
  addEventListener("scroll", onScroll, {passive:true}); onScroll();

  // menu (phones) and the Advisory board drop-down
  const menuT = document.querySelector(".menu-t");
  if (menuT) menuT.addEventListener("click", () => {
    const o = nav.classList.toggle("open"); menuT.setAttribute("aria-expanded", o);
    document.documentElement.style.overflow = o ? "hidden" : "";
  });
  document.querySelectorAll(".links a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("open"); if (menuT) menuT.setAttribute("aria-expanded", false); document.documentElement.style.overflow = "";
  }));
  document.querySelectorAll(".dd").forEach(dd => {
    const b = dd.querySelector("button");
    b.addEventListener("click", () => { const o = dd.classList.toggle("open"); b.setAttribute("aria-expanded", o); });
    document.addEventListener("click", e => { if (!dd.contains(e.target)) { dd.classList.remove("open"); b.setAttribute("aria-expanded", false); } });
    dd.addEventListener("keydown", e => { if (e.key === "Escape") { dd.classList.remove("open"); b.setAttribute("aria-expanded", false); b.focus(); } });
  });

  // home page: each panel sticks, and the next one slides over it
  const stack = document.querySelector(".stack");
  if (stack && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const panels = [...stack.querySelectorAll(":scope > .panel")];
    const veils = panels.map(p => { const v = document.createElement("i"); v.className = "veil"; v.setAttribute("aria-hidden", "true"); p.appendChild(v); return v; });
    const size = () => panels.forEach(p => p.style.setProperty("--stick", Math.min(0, innerHeight - p.offsetHeight) + "px"));
    let tick = false;
    const dim = () => { tick = false; const h = innerHeight;
      panels.forEach((p, i) => { const n = panels[i + 1]; if (!n) return;
        const t = n.getBoundingClientRect().top; const k = Math.min(1, Math.max(0, 1 - t / h));
        veils[i].style.opacity = (k * .7).toFixed(3); });
    };
    size(); dim();
    addEventListener("resize", () => { size(); dim(); });
    addEventListener("load", size);
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(stack);
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(dim); } }, {passive:true});
  }
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), {rootMargin:"0px 0px -8% 0px"}) : null;
  document.querySelectorAll(".rv").forEach(el => io ? io.observe(el) : el.classList.add("in"));

  // smooth scrolling only after the page has settled, so arriving on a #link jumps straight there
  addEventListener("load", () => setTimeout(() => document.documentElement.classList.add("smooth"), 50));
  // browsers without view transitions: fade out before going to another page
  const root = document.documentElement;
  if (root.classList.contains("fade") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.addEventListener("click", e => {
      const a = e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.protocol === "mailto:" || (u.pathname === location.pathname && u.search === location.search)) return;
      e.preventDefault(); root.classList.add("leaving");
      setTimeout(() => { location.href = u.href; }, 220);
    });
    addEventListener("pageshow", () => root.classList.remove("leaving"));
  }
}
