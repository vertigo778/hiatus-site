{
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nav = document.getElementById("nav");
  const menuT = document.querySelector(".menu-t");

  // ---------- once per visit ----------
  const fitRules = () => document.querySelectorAll("img.rule").forEach(r => {
    let h = r.nextElementSibling; if (!h || !/^H[1-3]$/.test(h.tagName)) return;
    const rg = document.createRange(); rg.selectNodeContents(h);
    const w = rg.getBoundingClientRect().width; if (!w) return;
    r.style.width = Math.round(w) + "px"; r.style.height = Math.max(3, Math.round(w * .0085)) + "px";
    if (getComputedStyle(h).textAlign === "center") { r.style.marginInline = "auto"; }
  });
  addEventListener("resize", fitRules); if (document.fonts) document.fonts.ready.then(fitRules);
  const onScroll = () => nav.classList.toggle("solid", scrollY > 40);
  addEventListener("scroll", onScroll, {passive:true}); onScroll();

  // phone menu and the Advisory board drop-down
  const closeMenu = () => { nav.classList.remove("open"); if (menuT) menuT.setAttribute("aria-expanded", false); root.style.overflow = ""; };
  const closeDd = () => document.querySelectorAll(".dd.open").forEach(dd => { dd.classList.remove("open"); dd.querySelector("button").setAttribute("aria-expanded", false); });
  if (menuT) menuT.addEventListener("click", () => {
    const o = nav.classList.toggle("open"); menuT.setAttribute("aria-expanded", o); root.style.overflow = o ? "hidden" : "";
  });
  document.addEventListener("click", e => {
    const ddb = e.target.closest(".dd > button");
    if (ddb) { const dd = ddb.parentElement, o = !dd.classList.contains("open"); closeDd(); dd.classList.toggle("open", o); ddb.setAttribute("aria-expanded", o); return; }
    if (!e.target.closest(".dd")) closeDd();
    if (e.target.closest(".links a")) closeMenu();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeDd(); });
  addEventListener("load", () => setTimeout(() => root.classList.add("smooth"), 50));

  // ---------- per page ----------
  let ctl = null;
  const init = () => {
    if (ctl) ctl.abort();
    ctl = new AbortController(); const signal = ctl.signal;
    if (window.renderBoard) window.renderBoard();
    fitRules();

    const form = document.getElementById("f"), sent = document.getElementById("sent");
    if (form) form.addEventListener("submit", e => {
      e.preventDefault();
      const name = document.getElementById("f-name").value.trim();
      const email = document.getElementById("f-email").value.trim();
      if (!name || !/^\S+@\S+\.\S+$/.test(email)) sent.textContent = "Please add your name and a valid email.";
      else { sent.textContent = "Thanks, " + name + ". This prototype doesn't send messages yet, so please email HIATUSforartists@gmail.com for now."; form.reset(); }
      sent.style.display = "block";
    });

    // home page: each panel sticks, and the next one slides over it
    const stack = document.querySelector(".stack");
    if (stack && !reduce) {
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
      addEventListener("resize", () => { size(); dim(); }, {signal});
      addEventListener("load", size, {signal});
      if ("ResizeObserver" in window) { const ro = new ResizeObserver(size); ro.observe(stack); signal.addEventListener("abort", () => ro.disconnect()); }
      addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(dim); } }, {passive:true, signal});
    }
    // home page: Page Down / Page Up step one slide at a time
    if (stack) document.addEventListener("keydown", e => {
      if ((e.key !== "PageDown" && e.key !== "PageUp") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target.closest && e.target.closest("input,textarea,select,dialog,[contenteditable]")) return;
      const panels = [...stack.querySelectorAll(":scope > .panel")];
      let top = stack.offsetTop; const tops = [], hs = [];
      panels.forEach(p => { tops.push(top); hs.push(p.offsetHeight); top += p.offsetHeight; });
      const y = scrollY, vh = innerHeight, end = top;
      if (y >= end - 2 && e.key === "PageDown") return;
      let i = 0; tops.forEach((t, k) => { if (t <= y + 2) i = k; });
      const tall = hs[i] > vh + 2;
      let target = null;
      if (e.key === "PageDown") {
        if (tall && y + vh < tops[i] + hs[i] - 2) target = Math.min(y + vh, tops[i] + hs[i] - vh);
        else target = i + 1 < tops.length ? tops[i + 1] : null;
      } else {
        if (y > end + 2) target = null;
        else if (y > tops[i] + 2) target = tall ? Math.max(tops[i], y - vh) : tops[i];
        else target = i > 0 ? (hs[i - 1] > vh + 2 ? tops[i - 1] + hs[i - 1] - vh : tops[i - 1]) : 0;
      }
      if (target == null) return;
      e.preventDefault();
      scrollTo({top: target, behavior: reduce ? "auto" : "smooth"});
    }, {signal});
    const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), {rootMargin:"0px 0px -8% 0px"}) : null;
    if (io) signal.addEventListener("abort", () => io.disconnect());
    document.querySelectorAll(".rv").forEach(el => io ? io.observe(el) : el.classList.add("in"));
  };
  init();

  // ---------- instant page changes: the other pages are loaded in the background and swapped in ----------
  const cache = new Map();
  let cur = location.pathname + location.search;
  const keyOf = u => u.pathname + u.search;
  const get = u => {
    const k = keyOf(u);
    if (!cache.has(k)) cache.set(k, fetch(u.href.split("#")[0], {credentials:"same-origin"}).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(html => { const doc = new DOMParser().parseFromString(html, "text/html");
        if (!doc.querySelector("main") || !doc.querySelector("#nav .links")) throw new Error("not a page");
        doc.querySelectorAll('img[fetchpriority="high"]').forEach(i => { const im = new Image(); im.src = new URL(i.getAttribute("src"), u).href; });
        return html; })
      .catch(err => { cache.delete(k); throw err; }));
    return cache.get(k);
  };
  const internal = a => {
    if (!a || a.target || a.hasAttribute("download")) return null;
    const u = new URL(a.getAttribute("href"), location.href);
    if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return null;
    if (!/(\/|\.html|\/[^./]+)$/.test(u.pathname)) return null;
    return u;
  };
  const scrollToHash = hash => {
    root.classList.remove("smooth");
    const t = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (t) t.scrollIntoView(); else scrollTo(0, 0);
    requestAnimationFrame(() => root.classList.add("smooth"));
  };
  const swapIn = (html, u, push, y) => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    document.querySelector("main").replaceWith(document.adoptNode(doc.querySelector("main")));
    document.querySelector("footer").replaceWith(document.adoptNode(doc.querySelector("footer")));
    nav.querySelector(".links").innerHTML = doc.querySelector("#nav .links").innerHTML;
    nav.querySelector(".logo").setAttribute("href", doc.querySelector("#nav .logo").getAttribute("href"));
    document.title = doc.title;
    if (push) history.pushState({y:0}, "", u.href);
    cur = keyOf(u);
    closeMenu(); closeDd();
    init();
    if (y != null) { root.classList.remove("smooth"); scrollTo(0, y); requestAnimationFrame(() => root.classList.add("smooth")); }
    else scrollToHash(u.hash);
    onScroll();
  };
  const go = async (u, push, y) => {
    let html;
    try { html = await get(u); } catch { location.href = u.href; return; }
    if (document.startViewTransition && !reduce) document.startViewTransition(() => swapIn(html, u, push, y));
    else swapIn(html, u, push, y);
  };
  if (window.fetch && window.DOMParser && history.pushState) {
    history.scrollRestoration = "manual";
    history.replaceState({y: scrollY}, "");
    document.addEventListener("click", e => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest("a[href]"); const u = internal(a); if (!u) return;
      if (keyOf(u) === keyOf(location)) return;  // same page: let #links scroll normally
      e.preventDefault();
      history.replaceState({y: scrollY}, "");
      go(u, true);
    });
    addEventListener("popstate", e => {
      const u = new URL(location.href);
      if (cur === keyOf(u)) return;  // only the #part changed
      go(u, false, e.state && typeof e.state.y === "number" ? e.state.y : null);
    });
    // warm the other pages once this one has settled
    const warm = () => document.querySelectorAll("#nav a[href]").forEach(a => { const u = internal(a); if (u && keyOf(u) !== keyOf(location)) get(u).catch(() => {}); });
    if (document.readyState === "complete") setTimeout(warm, 300); else addEventListener("load", () => setTimeout(warm, 300));
  }
}
