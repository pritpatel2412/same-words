// Custom dark-canvas pill dropdown (replaces native OS <select> popups) + tab prefetch.
const openMenus = new Set();

function closeAll(except) {
  for (const fn of openMenus) if (fn !== except) fn();
}

export function enhanceSelect(select) {
  if (!select || select.dataset.enhanced) return;
  select.dataset.enhanced = "1";
  const wrap = document.createElement("div");
  wrap.className = "sw-dd";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sw-dd-btn";
  btn.setAttribute("aria-haspopup", "listbox");
  btn.setAttribute("aria-expanded", "false");
  const label = document.createElement("span");
  const chev = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  chev.setAttribute("viewBox", "0 0 24 24");
  chev.setAttribute("aria-hidden", "true");
  chev.innerHTML = '<path d="m6 9 6 6 6-6"/>';
  btn.append(label, chev);

  const menu = document.createElement("div");
  menu.className = "sw-dd-menu";
  menu.setAttribute("role", "listbox");
  menu.hidden = true;

  select.parentNode.insertBefore(wrap, select);
  wrap.append(select, btn, menu);
  select.classList.add("sw-native-select");
  select.tabIndex = -1;
  select.setAttribute("aria-hidden", "true");

  const close = () => {
    menu.hidden = true;
    wrap.classList.remove("open", "align-end");
    btn.setAttribute("aria-expanded", "false");
  };
  openMenus.add(close);

  function sync() {
    const selected = select.options[select.selectedIndex] || select.options[0];
    label.textContent = selected ? selected.textContent : "";
    btn.disabled = select.disabled;
    btn.setAttribute("aria-label", select.getAttribute("aria-label") || label.textContent);
    menu.replaceChildren(...[...select.options].map((opt, idx) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "sw-dd-opt";
      item.setAttribute("role", "option");
      const active = idx === select.selectedIndex;
      item.setAttribute("aria-selected", String(active));
      item.textContent = opt.textContent;
      if (opt.lang) item.lang = opt.lang;
      if (active) {
        const check = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        check.setAttribute("viewBox", "0 0 24 24");
        check.setAttribute("aria-hidden", "true");
        check.innerHTML = '<path d="m5 12 4.5 5L20 6"/>';
        item.append(check);
      }
      item.onclick = () => {
        const changed = select.value !== opt.value;
        select.value = opt.value;
        sync();
        close();
        btn.focus();
        if (changed) select.dispatchEvent(new Event("change", { bubbles: true }));
      };
      return item;
    }));
  }

  function open() {
    if (btn.disabled) return;
    closeAll(close);
    sync();
    menu.hidden = false;
    const rect = btn.getBoundingClientRect();
    wrap.classList.toggle("align-end", rect.left + 170 > window.innerWidth);
    wrap.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
    (menu.querySelector('[aria-selected="true"]') || menu.firstElementChild)?.focus();
  }

  btn.onclick = () => (menu.hidden ? open() : close());
  btn.onkeydown = e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(); }
  };
  menu.onkeydown = e => {
    const items = [...menu.querySelectorAll(".sw-dd-opt")];
    const idx = items.indexOf(document.activeElement);
    if (e.key === "Escape") { e.preventDefault(); close(); btn.focus(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); items[(idx + 1) % items.length]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[(idx - 1 + items.length) % items.length]?.focus(); }
  };

  const obs = new MutationObserver(sync);
  obs.observe(select, { childList: true, attributes: true, attributeFilter: ["disabled", "aria-label"] });
  sync();
  return { sync };
}

document.addEventListener("pointerdown", e => {
  if (!e.target.closest?.(".sw-dd")) closeAll();
});

const prefetched = new Set();
const CACHE_PREFIX = "sw-swr:";

function readCache(url) {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + url);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearCache(...prefixes) {
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const key = sessionStorage.key(i);
      if (key?.startsWith(CACHE_PREFIX) && (!prefixes.length || prefixes.some(p => key.startsWith(CACHE_PREFIX + p)))) {
        sessionStorage.removeItem(key);
      }
    }
  } catch { /* ignore storage restrictions */ }
}

// Stale-while-revalidate JSON fetch: paints cached data on frame 1, updates only if changed.
export async function cachedFetch(url, { ttlMs = 30000, onData } = {}) {
  const cached = readCache(url);
  if (cached && onData) onData(cached.data, true);
  if (cached && Date.now() - cached.at < ttlMs) return cached.data;
  const res = await fetch(url, { cache: "default" });
  if (!res.ok) throw new Error("fetch_failed");
  const text = await res.text();
  const data = JSON.parse(text);
  try {
    sessionStorage.setItem(CACHE_PREFIX + url, JSON.stringify({ at: Date.now(), raw: text, data }));
  } catch { /* quota full — continue uncached */ }
  if (onData && (!cached || cached.raw !== text)) onData(data, false);
  return data;
}

const ROUTES = ["/", "/duel", "/ranks", "/language-wars", "/report", "/lab"];
export function preferredUi() {
  try {
    const saved = localStorage.getItem("sw-ui");
    return ["hi", "gu", "en"].includes(saved) ? saved : "hi";
  } catch {
    return "hi";
  }
}
export function playHref(extra = "") {
  const ui = preferredUi();
  const params = new URLSearchParams(extra);
  if (ui !== "hi") params.set("ui", ui);
  const query = params.toString();
  return query ? "/?" + query : "/";
}
export function prefetchTabs() {
  // Keep Play links aligned with the player's chosen interface language across tabs.
  if (location.pathname !== "/") {
    const target = playHref();
    document.querySelectorAll('a[href="/"]').forEach(link => { link.href = target; });
  }
  const routeUrls = ROUTES.map(u => u === "/" ? playHref() : u);
  if (HTMLScriptElement.supports?.("speculationrules") && !document.getElementById("sw-spec")) {
    const spec = document.createElement("script");
    spec.id = "sw-spec";
    spec.type = "speculationrules";
    spec.textContent = JSON.stringify({
      prerender: [{ source: "list", urls: routeUrls.filter(u => u !== location.pathname + location.search), eagerness: "moderate" }],
    });
    document.head.append(spec);
  }
  const warmRoute = href => {
    if (!href || prefetched.has(href) || href === location.pathname + location.search) return;
    prefetched.add(href);
    const tag = document.createElement("link");
    tag.rel = "prefetch";
    tag.href = href;
    document.head.append(tag);
  };
  document.querySelectorAll(".tabs a[href]").forEach(link => {
    const href = link.getAttribute("href");
    const run = () => warmRoute(href);
    link.addEventListener("pointerenter", run, { once: true, passive: true });
    link.addEventListener("touchstart", run, { once: true, passive: true });
  });
  // Warm sibling tabs and lightweight read APIs on idle so mobile switches are instant.
  const idle = window.requestIdleCallback || (fn => setTimeout(fn, 450));
  idle(() => {
    routeUrls.forEach(warmRoute);
    ["/api/report", "/api/lab"].forEach(url => {
      if (!readCache(url)) cachedFetch(url, { ttlMs: 30000 }).catch(() => {});
    });
  });
}
